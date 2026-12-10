<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Filament\Resources\Books\Pages\ListBooks;
use App\Filament\Resources\Characters\Pages\ListCharacters;
use App\Filament\Resources\GrammarCategories\Pages\ListGrammarCategories;
use App\Filament\Resources\GrammarCategories\Pages\ViewGrammarCategory;
use App\Filament\Resources\GrammarCategories\RelationManagers\SectionsRelationManager;
use App\Filament\Resources\PhraseCategories\Pages\ListPhraseCategories;
use App\Filament\Resources\PhraseCategories\Pages\ViewPhraseCategory;
use App\Filament\Resources\PhraseCategories\RelationManagers\ItemsRelationManager;
use App\Filament\Resources\Shelves\Pages\ListShelves;
use App\Models\GrammarCategory;
use App\Models\PhraseCategory;
use App\Models\Shelf;
use App\Models\Topic;
use App\Models\User;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ReadingScreensTest extends TestCase
{
    use RefreshDatabase;

    public static function lists(): array
    {
        return [
            'phrase categories' => [ListPhraseCategories::class, 'phrase-categories'],
            'grammar categories' => [ListGrammarCategories::class, 'grammar-categories'],
            'characters' => [ListCharacters::class, 'characters'],
            'shelves' => [ListShelves::class, 'shelves'],
            'books' => [ListBooks::class, 'books'],
        ];
    }

    #[DataProvider('lists')]
    public function test_admin_opens_the_list(string $page, string $path): void
    {
        Filament::setCurrentPanel('admin');
        $admin = User::factory()->panelRole(PanelRole::Admin)->create();

        $this->actingAs($admin)->get('/'.config('admin.path').'/'.$path)->assertOk();
        Livewire::actingAs($admin)->test($page)->assertOk();
    }

    #[DataProvider('lists')]
    public function test_native_cannot_create(string $page, string $path): void
    {
        Filament::setCurrentPanel('admin');
        $native = User::factory()->panelRole(PanelRole::Native)->create();

        $this->actingAs($native)->get('/'.config('admin.path').'/'.$path.'/create')->assertForbidden();
    }

    /** Each group page lists what it holds (D-50). */
    public function test_group_pages_show_their_contents(): void
    {
        $this->artisan('content:import')->assertSuccessful();
        $admin = User::factory()->panelRole(PanelRole::Admin)->create();
        $base = '/'.config('admin.path');

        $phrase = PhraseCategory::has('items')->first();
        $this->actingAs($admin)->get("{$base}/phrase-categories/{$phrase->id}")->assertOk()
            ->assertSeeLivewire(ItemsRelationManager::class);
        Livewire::actingAs($admin)->test(ItemsRelationManager::class,
            ['ownerRecord' => $phrase, 'pageClass' => ViewPhraseCategory::class])
            ->assertOk()->assertCanSeeTableRecords($phrase->items()->orderBy('rank')->limit(5)->get());

        $grammar = GrammarCategory::where('number', 0)->first();
        Livewire::actingAs($admin)->test(SectionsRelationManager::class,
            ['ownerRecord' => $grammar, 'pageClass' => ViewGrammarCategory::class])
            ->assertOk()->assertCountTableRecords($grammar->sections()->count());
        $this->assertGreaterThan(0, $grammar->sections()->count());

        $topic = Topic::first();
        $this->actingAs($admin)->get("{$base}/topics/{$topic->id}")->assertOk();
        $shelf = Shelf::has('books')->first();
        $this->actingAs($admin)->get("{$base}/shelves/{$shelf->id}")->assertOk();
    }
}
