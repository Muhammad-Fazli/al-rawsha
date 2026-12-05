<?php

namespace App\Filament\Resources\Lessons\RelationManagers;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ReordersThroughReorderer;
use App\Filament\Resources\Lessons\Schemas\SectionForm;
use App\Filament\Support\ContentColumns;
use App\Filament\Support\ContentLabels;
use App\Models\LessonSection;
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

class SectionsRelationManager extends RelationManager
{
    use ReordersThroughReorderer;

    protected static string $relationship = 'sections';

    protected static ?string $title = 'بخش‌ها';

    protected static ?string $modelLabel = 'بخش';

    public function form(Schema $schema): Schema
    {
        return SectionForm::configure($schema);
    }

    public function table(Table $table): Table
    {
        return $table
            ->recordTitleAttribute('title')
            ->modifyQueryUsing(fn (Builder $query) => $query->with('draft'))
            ->columns([
                TextColumn::make('position')->label('ترتیب'),
                TextColumn::make('title')->label('عنوان'),
                TextColumn::make('type')
                    ->label('نوع')
                    ->badge()
                    ->formatStateUsing(fn (string $state) => ContentLabels::sectionTypes()[$state] ?? $state),
                ContentColumns::status(),
                ContentColumns::pending(),
            ])
            ->reorderable('position')
            ->defaultSort('position')
            ->headerActions([
                CreateAction::make()->using(fn (array $data) => app(ContentPublisher::class)
                    ->create(LessonSection::class, $data, auth()->user(), ['lesson_id' => $this->getOwnerRecord()->getKey()])),
            ])
            ->recordActions([
                ViewAction::make()->fillForm(fn (LessonSection $record) => app(ContentPublisher::class)->formData($record)),
                EditAction::make()
                    ->fillForm(fn (LessonSection $record) => app(ContentPublisher::class)->formData($record))
                    ->using(fn (LessonSection $record, array $data) => app(ContentPublisher::class)->save($record, $data, auth()->user())),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
