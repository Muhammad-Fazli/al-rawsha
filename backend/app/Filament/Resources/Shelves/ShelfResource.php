<?php

namespace App\Filament\Resources\Shelves;

use App\Filament\RelationManagers\RevisionsRelationManager;
use App\Filament\Resources\ContentResource;
use App\Filament\Resources\Shelves\Pages\CreateShelf;
use App\Filament\Resources\Shelves\Pages\EditShelf;
use App\Filament\Resources\Shelves\Pages\ListShelves;
use App\Filament\Resources\Shelves\Pages\ViewShelf;
use App\Filament\Resources\Shelves\RelationManagers\BooksRelationManager;
use App\Filament\Resources\Shelves\Schemas\ShelfForm;
use App\Filament\Resources\Shelves\Tables\ShelvesTable;
use App\Models\Shelf;
use BackedEnum;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use UnitEnum;

class ShelfResource extends ContentResource
{
    protected static ?string $model = Shelf::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedArchiveBox;

    protected static string|UnitEnum|null $navigationGroup = 'خواندن';

    protected static ?string $modelLabel = 'قفسه';

    protected static ?string $pluralModelLabel = 'قفسه‌ها';

    protected static ?string $recordTitleAttribute = 'title';

    protected static ?int $navigationSort = 1;

    public static function form(Schema $schema): Schema
    {
        return ShelfForm::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return ShelvesTable::configure($table);
    }

    public static function getRelations(): array
    {
        return [

            BooksRelationManager::class,
            RevisionsRelationManager::class,
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListShelves::route('/'),
            'create' => CreateShelf::route('/create'),
            'view' => ViewShelf::route('/{record}'),
            'edit' => EditShelf::route('/{record}/edit'),
        ];
    }
}
