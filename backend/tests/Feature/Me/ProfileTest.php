<?php

namespace Tests\Feature\Me;

use App\Models\City;
use App\Models\Province;
use App\Models\User;
use App\Support\Shamsi;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $tehran = Province::create(['name' => 'تهران']);
        City::create(['province_id' => $tehran->id, 'code' => '70031', 'name' => 'تهران']);
        $fars = Province::create(['name' => 'فارس']);
        City::create(['province_id' => $fars->id, 'code' => '70500', 'name' => 'شیراز']);
        Sanctum::actingAs($this->user = User::create(['phone' => '09121234567']));
    }

    public function test_the_profile_can_be_filled_in_and_cleared(): void
    {
        $this->patchJson('/api/v1/me', [
            'first_name' => '  مریم ', 'last_name' => 'رضایی', 'avatar' => '08-cat',
            'province' => 'تهران', 'city' => '70031', 'birth_year' => 1375,
            'settings' => ['theme' => 'dark', 'showFa' => false],
        ])->assertOk()
            ->assertJsonPath('data.user.first_name', 'مریم')
            ->assertJsonPath('data.user.avatar', '08-cat')
            ->assertJsonPath('data.user.province', 'تهران')
            ->assertJsonPath('data.user.city', ['code' => '70031', 'name' => 'تهران'])
            ->assertJsonPath('data.user.age', Shamsi::year() - 1375)
            ->assertJsonPath('data.user.settings', ['theme' => 'dark', 'showFa' => false]);

        $this->patchJson('/api/v1/me', ['first_name' => null, 'province' => null])->assertOk()
            ->assertJsonPath('data.user.first_name', null)
            ->assertJsonPath('data.user.last_name', 'رضایی')
            ->assertJsonPath('data.user.province', null)
            ->assertJsonPath('data.user.city', null);
    }

    public function test_a_city_must_belong_to_its_province(): void
    {
        $this->patchJson('/api/v1/me', ['province' => 'تهران', 'city' => '70500'])->assertStatus(422)
            ->assertJsonPath('errors.city.0', 'این شهر در استان انتخاب‌شده نیست.');
    }

    public function test_bad_values_are_rejected_in_persian(): void
    {
        $this->patchJson('/api/v1/me', ['birth_year' => 1200, 'avatar' => 'nope', 'province' => 'آتلانتیس'])
            ->assertStatus(422)
            ->assertJsonPath('errors.birth_year.0', 'سال تولد را درست وارد کن (مثلاً ۱۳۷۵).')
            ->assertJsonPath('errors.province.0', 'این استان در فهرست نیست.')
            ->assertJsonValidationErrors('avatar');
    }

    public function test_a_photo_is_resized_kept_private_and_removable(): void
    {
        Storage::fake('local');

        $this->post('/api/v1/me/photo', ['photo' => UploadedFile::fake()->image('me.jpg', 800, 600)], ['Accept' => 'application/json'])
            ->assertNoContent();
        $path = $this->user->refresh()->photo_path;
        Storage::disk('local')->assertExists($path);
        [$w, $h] = getimagesizefromstring(Storage::disk('local')->get($path));
        $this->assertSame([256, 256], [$w, $h]);

        $url = $this->getJson('/api/v1/me')->json('data.user.photo_url');
        $this->assertStringContainsString('/api/v1/me/photo?v=', $url);
        $this->get('/api/v1/me/photo')->assertOk()->assertHeader('Content-Type', 'image/webp');

        $this->deleteJson('/api/v1/me/photo')->assertNoContent();
        Storage::disk('local')->assertMissing($path);
        $this->assertNull($this->user->refresh()->photo_path);
    }

    public function test_only_small_images_are_accepted(): void
    {
        Storage::fake('local');

        $this->post('/api/v1/me/photo', ['photo' => UploadedFile::fake()->create('cv.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonPath('errors.photo.0', 'فقط عکس jpg، png یا webp.');
        $this->post('/api/v1/me/photo', ['photo' => UploadedFile::fake()->image('big.jpg', 900, 900)->size(3000)], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonPath('errors.photo.0', 'حجم عکس حداکثر ۲ مگابایت است.');
    }

    public function test_guests_cannot_touch_profiles(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->patchJson('/api/v1/me', ['first_name' => 'x'])->assertStatus(401);
    }
}
