<?php

namespace Tests\Feature\Admin;

use App\Enums\ContentStatus;
use App\Enums\PanelRole;
use App\Filament\Resources\Items\ItemResource;
use App\Filament\Resources\Items\Pages\EditItem;
use App\Filament\Resources\Lessons\LessonResource;
use App\Filament\Resources\Lessons\Pages\CreateLesson;
use App\Filament\Resources\Lessons\RelationManagers\ItemsRelationManager;
use App\Filament\Resources\Lessons\RelationManagers\SectionsRelationManager;
use App\Filament\Resources\Levels\LevelResource;
use App\Filament\Resources\Levels\RelationManagers\LessonsRelationManager;
use App\Filament\Resources\Topics\TopicResource;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\Level;
use App\Models\Topic;
use App\Models\User;
use Filament\Facades\Filament;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class ContentResourcesTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        Filament::setCurrentPanel('admin');
    }

    private function admin(): User
    {
        return User::factory()->panelRole(PanelRole::Admin)->create();
    }

    private function native(): User
    {
        return User::factory()->panelRole(PanelRole::Native)->create();
    }

    /** @return array<string, array{0: class-string, 1: class-string<Model>}> */
    public static function resources(): array
    {
        return [
            'levels' => [LevelResource::class, Level::class],
            'lessons' => [LessonResource::class, Lesson::class],
            'items' => [ItemResource::class, Item::class],
            'topics' => [TopicResource::class, Topic::class],
        ];
    }

    #[DataProvider('resources')]
    public function test_admin_renders_list_view_and_edit_pages(string $resource, string $model): void
    {
        $record = $model::query()->firstOrFail();
        $this->actingAs($this->admin());

        $this->get($resource::getUrl('index'))->assertOk();
        $this->get($resource::getUrl('create'))->assertOk();
        $this->get($resource::getUrl('view', ['record' => $record]))->assertOk();
        $this->get($resource::getUrl('edit', ['record' => $record]))->assertOk();
    }

    #[DataProvider('resources')]
    public function test_native_reads_but_cannot_create_or_edit(string $resource, string $model): void
    {
        $record = $model::query()->firstOrFail();
        $this->actingAs($this->native());

        $this->get($resource::getUrl('index'))->assertOk();
        $this->get($resource::getUrl('view', ['record' => $record]))->assertOk();
        $this->get($resource::getUrl('create'))->assertForbidden();
        $this->get($resource::getUrl('edit', ['record' => $record]))->assertForbidden();
    }

    public function test_relation_managers_render_for_admin(): void
    {
        $this->actingAs($this->admin());
        $level = Level::query()->firstOrFail();
        $lesson = Lesson::query()->firstOrFail();

        Livewire::test(LessonsRelationManager::class, ['ownerRecord' => $level, 'pageClass' => LevelResource\Pages\EditLevel::class])
            ->assertSuccessful()
            ->assertCanSeeTableRecords($level->lessons);
        Livewire::test(SectionsRelationManager::class, ['ownerRecord' => $lesson, 'pageClass' => LessonResource\Pages\EditLesson::class])
            ->assertSuccessful()
            ->assertCanSeeTableRecords($lesson->sections);
        Livewire::test(ItemsRelationManager::class, ['ownerRecord' => $lesson, 'pageClass' => LessonResource\Pages\EditLesson::class])
            ->assertSuccessful()
            ->assertCanSeeTableRecords($lesson->items);
    }

    public function test_editing_a_published_item_creates_a_draft_and_keeps_the_live_meaning(): void
    {
        $item = Item::where('public_id', '101abc')->sole();
        $this->actingAs($this->admin());

        Livewire::test(EditItem::class, ['record' => $item->getRouteKey()])
            ->fillForm(['meaning' => 'درود'])
            ->call('save')
            ->assertHasNoFormErrors();

        $this->assertSame('سلام', $item->fresh()->meaning);
        $this->assertSame('درود', $item->fresh()->draft->payload['meaning']);
    }

    public function test_creating_a_lesson_makes_a_draft_under_the_chosen_level(): void
    {
        $level = Level::query()->firstOrFail();
        $this->actingAs($this->admin());

        Livewire::test(CreateLesson::class)
            ->fillForm(['level_id' => $level->id, 'title' => 'درس تازه'])
            ->call('create')
            ->assertHasNoFormErrors();

        $lesson = Lesson::where('title', 'درس تازه')->sole();
        $this->assertSame($level->id, $lesson->level_id);
        $this->assertSame(ContentStatus::Draft, $lesson->status);
    }
}
