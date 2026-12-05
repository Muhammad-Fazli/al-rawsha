<?php

namespace App\Filament\Resources\Levels\RelationManagers;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ReordersThroughReorderer;
use App\Filament\Resources\Lessons\LessonResource;
use App\Filament\Resources\Lessons\Schemas\LessonForm;
use App\Filament\Resources\Lessons\Tables\LessonsTable;
use App\Filament\Support\ContentColumns;
use App\Models\Lesson;
use App\Services\Content\ContentPublisher;
use Filament\Actions\ActionGroup;
use Filament\Actions\CreateAction;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class LessonsRelationManager extends RelationManager
{
    use ReordersThroughReorderer;

    protected static string $relationship = 'lessons';

    protected static ?string $title = 'درس‌ها';

    protected static ?string $modelLabel = 'درس';

    public function form(Schema $schema): Schema
    {
        return LessonForm::configure($schema);
    }

    public function table(Table $table): Table
    {
        return $table
            ->recordTitleAttribute('title')
            ->modifyQueryUsing(fn (Builder $query) => $query->with(['draft', 'level']))
            ->columns([
                TextColumn::make('position')->label('ترتیب'),
                LessonsTable::keyColumn(),
                TextColumn::make('title')->label('عنوان'),
                ContentColumns::status(),
                ContentColumns::pending(),
            ])
            ->reorderable('position')
            ->defaultSort('position')
            ->headerActions([
                CreateAction::make()->using(fn (array $data) => app(ContentPublisher::class)
                    ->create(Lesson::class, $data, auth()->user(), ['level_id' => $this->getOwnerRecord()->getKey()])),
            ])
            ->recordActions([
                ViewAction::make()->url(fn (Lesson $record) => LessonResource::getUrl('view', ['record' => $record])),
                EditAction::make()
                    ->fillForm(fn (Lesson $record) => app(ContentPublisher::class)->formData($record))
                    ->using(fn (Lesson $record, array $data) => app(ContentPublisher::class)->save($record, $data, auth()->user())),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
