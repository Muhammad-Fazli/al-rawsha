<?php

namespace App\Filament\Resources\Lessons\RelationManagers;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ReordersThroughReorderer;
use App\Filament\Resources\Items\Schemas\ItemForm;
use App\Filament\Resources\Items\Tables\ItemsTable;
use App\Models\Item;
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

class ItemsRelationManager extends RelationManager
{
    use ReordersThroughReorderer;

    protected static string $relationship = 'items';

    protected static ?string $title = 'کلمه‌ها';

    protected static ?string $modelLabel = 'کلمه';

    public function form(Schema $schema): Schema
    {
        return ItemForm::configure($schema);
    }

    public function table(Table $table): Table
    {
        return $table
            ->recordTitleAttribute('arabic')
            ->modifyQueryUsing(fn (Builder $query) => $query->with('draft'))
            ->columns([
                TextColumn::make('position')->label('ترتیب'),
                ...ItemsTable::columns(),
            ])
            ->reorderable('position')
            ->defaultSort('position')
            ->headerActions([
                CreateAction::make()
                    ->fillForm(fn () => ['lesson_id' => $this->getOwnerRecord()->getKey()])
                    // `lesson_id` is an editable word attribute, so the form's lesson select carries it.
                    ->using(fn (array $data) => app(ContentPublisher::class)->create(Item::class, $data, auth()->user())),
            ])
            ->recordActions([
                ViewAction::make()->fillForm(fn (Item $record) => app(ContentPublisher::class)->formData($record)),
                EditAction::make()
                    ->fillForm(fn (Item $record) => app(ContentPublisher::class)->formData($record))
                    ->using(fn (Item $record, array $data) => app(ContentPublisher::class)->save($record, $data, auth()->user())),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
