<?php

namespace Tests\Feature\Admin;

use App\Enums\ContentStatus;
use App\Enums\PanelRole;
use App\Enums\RevisionAction;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\User;
use App\Services\Content\CardImageStore;
use App\Services\Content\ContentPublisher;
use App\Services\Content\ContentReorderer;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class ContentPublishingTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private ContentPublisher $publisher;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        $this->publisher = app(ContentPublisher::class);
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
    }

    private function item(string $publicId = '101abc'): Item
    {
        return Item::where('public_id', $publicId)->sole();
    }

    private function apiMeaning(string $publicId): ?string
    {
        return collect($this->getJson('/api/v1/items')->json('data'))->firstWhere('id', $publicId)['m'] ?? null;
    }

    public function test_imported_content_is_published(): void
    {
        $this->assertSame(ContentStatus::Published, $this->item()->status);
        $this->assertSame(1, Lesson::where('number', 1)->value('position'));
    }

    public function test_editing_a_published_item_waits_in_a_draft_until_published(): void
    {
        $item = $this->item();

        $this->publisher->save($item, ['meaning' => 'درود'], $this->admin);

        $this->assertSame('سلام', $item->fresh()->meaning);
        $this->assertSame('سلام', $this->apiMeaning('101abc'));
        $this->assertSame('درود', $this->publisher->formData($item->fresh())['meaning']);

        $this->publisher->publish($item->fresh(), $this->admin);

        $this->assertSame('درود', $item->fresh()->meaning);
        $this->assertNull($item->fresh()->draft);
        $this->assertSame('درود', $this->apiMeaning('101abc'));
        $this->assertSame(
            [RevisionAction::Published, RevisionAction::DraftSaved],
            $item->fresh()->revisions->pluck('action')->all(),
        );
        $this->assertSame(['سلام', 'درود'], $item->revisions()->first()->changes['meaning']);
    }

    public function test_keys_cannot_be_changed_through_the_publisher(): void
    {
        $item = $this->item();

        $this->publisher->save($item, ['public_id' => 'hacked', 'rank' => 999, 'meaning' => 'سلام'], $this->admin);

        $this->assertSame('101abc', $item->fresh()->public_id);
        $this->assertNull($item->fresh()->draft);
    }

    public function test_discarding_a_draft_keeps_the_live_row(): void
    {
        $item = $this->item();
        $this->publisher->save($item, ['meaning' => 'درود'], $this->admin);

        $this->publisher->discardDraft($item->fresh(), $this->admin);

        $this->assertSame('سلام', $item->fresh()->meaning);
        $this->assertNull($item->fresh()->draft);
    }

    public function test_a_new_item_starts_as_a_hidden_draft_with_generated_keys(): void
    {
        $lesson = Lesson::where('number', 1)->sole();

        $item = $this->publisher->create(Item::class, [
            'lesson_id' => $lesson->id, 'kind' => 'word', 'arabic' => 'بيت', 'meaning' => 'خانه',
        ], $this->admin);

        $this->assertSame(ContentStatus::Draft, $item->status);
        $this->assertSame(9, strlen($item->public_id));
        $this->assertGreaterThan(Item::where('public_id', '101abcx')->value('position'), $item->position);
        $this->assertNull($this->apiMeaning($item->public_id));

        $this->publisher->publish($item, $this->admin);

        $this->assertSame('خانه', $this->apiMeaning($item->public_id));
    }

    public function test_hiding_removes_from_the_app_and_keeps_learner_data(): void
    {
        $learner = User::factory()->create();
        $this->actingAs($learner)->putJson('/api/v1/me/saved/101abc')->assertSuccessful();

        $this->publisher->hide($this->item(), $this->admin);

        $this->assertNull($this->apiMeaning('101abc'));
        $this->assertDatabaseHas('saved_items', ['user_id' => $learner->id]);

        $this->publisher->restore($this->item(), $this->admin);

        $this->assertSame('سلام', $this->apiMeaning('101abc'));
    }

    public function test_a_hidden_lesson_is_not_in_the_api(): void
    {
        $this->publisher->hide(Lesson::where('number', 2)->sole(), $this->admin);

        $this->getJson('/api/v1/lessons/1-2')->assertNotFound();
        $this->assertCount(1, $this->getJson('/api/v1/catalog')->json('data.levels.0.lessons'));
        $this->assertNull($this->apiMeaning('102xyz'));
    }

    public function test_publish_lesson_publishes_its_drafts_and_pending_edits_only(): void
    {
        $lesson = Lesson::where('number', 1)->sole();
        $new = $this->publisher->create(Item::class, ['lesson_id' => $lesson->id, 'kind' => 'word', 'arabic' => 'بيت', 'meaning' => 'خانه'], $this->admin);
        $this->publisher->save($this->item(), ['meaning' => 'درود'], $this->admin);
        $this->publisher->hide($this->item('101abcx'), $this->admin);

        $count = $this->publisher->publishLesson($lesson, $this->admin);

        $this->assertSame(2, $count);
        $this->assertTrue($new->fresh()->isPublished());
        $this->assertSame('درود', $this->item()->meaning);
        $this->assertSame(ContentStatus::Hidden, $this->item('101abcx')->status);
    }

    public function test_reordering_items_renumbers_and_is_logged(): void
    {
        $lesson = Lesson::where('number', 1)->sole();
        $ids = $lesson->items()->orderBy('position')->pluck('id')->all();

        app(ContentReorderer::class)->reorder($lesson, 'items', array_reverse($ids), $this->admin);

        $this->assertSame(array_reverse($ids), $lesson->items()->orderBy('position')->pluck('id')->all());
        $this->assertSame(RevisionAction::Reordered, $lesson->revisions()->first()->action);
    }

    public function test_reordering_sections_respects_their_unique_position(): void
    {
        $lesson = Lesson::where('number', 1)->sole();
        $ids = $lesson->sections()->pluck('id')->all();

        app(ContentReorderer::class)->reorder($lesson, 'sections', array_reverse($ids), $this->admin);

        $this->assertSame(array_reverse($ids), $lesson->sections()->pluck('id')->all());
    }

    public function test_reordering_refuses_a_list_from_another_parent(): void
    {
        $lesson = Lesson::where('number', 1)->sole();

        $this->expectException(InvalidArgumentException::class);
        app(ContentReorderer::class)->reorder($lesson, 'items', [$this->item('102xyz')->id], $this->admin);
    }

    public function test_replacing_a_picture_deletes_the_old_file_once_published(): void
    {
        Storage::fake(config('content.images.disk'));
        $store = app(CardImageStore::class);
        $first = $store->store(UploadedFile::fake()->image('a.png', 2000, 1000));
        $second = $store->store(UploadedFile::fake()->image('b.png', 300, 300));
        [$width] = getimagesizefromstring(Storage::disk(config('content.images.disk'))->get($first));
        $this->assertSame(config('content.images.max_side_px'), $width);

        $item = $this->item();
        $this->publisher->save($item, ['image_path' => $first], $this->admin);
        $this->publisher->publish($item->fresh(), $this->admin);
        $this->publisher->save($item->fresh(), ['image_path' => $second], $this->admin);
        $this->publisher->publish($item->fresh(), $this->admin);

        Storage::disk(config('content.images.disk'))->assertMissing($first);
        Storage::disk(config('content.images.disk'))->assertExists($second);
        $this->assertStringEndsWith($second, collect($this->getJson('/api/v1/items')->json('data'))->firstWhere('id', '101abc')['img']);
    }

    public function test_only_admins_may_change_content(): void
    {
        $native = User::factory()->panelRole(PanelRole::Native)->create();
        $item = $this->item();

        $this->assertTrue($native->can('view', $item));
        $this->assertFalse($native->can('update', $item));
        $this->assertFalse($native->can('publish', $item));
        $this->assertTrue($this->admin->can('publish', $item));
        $this->assertFalse($this->admin->can('delete', $item));
    }
}
