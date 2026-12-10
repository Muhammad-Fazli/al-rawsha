<?php

namespace App\Filament\Resources\GrammarCategories;

use App\Filament\RelationManagers\RevisionsRelationManager;
use App\Filament\Resources\ContentResource;
use App\Filament\Resources\GrammarCategories\Pages\CreateGrammarCategory;
use App\Filament\Resources\GrammarCategories\Pages\EditGrammarCategory;
use App\Filament\Resources\GrammarCategories\Pages\ListGrammarCategories;
use App\Filament\Resources\GrammarCategories\Pages\ViewGrammarCategory;
use App\Filament\Resources\GrammarCategories\RelationManagers\SectionsRelationManager;
use App\Filament\Resources\GrammarCategories\Schemas\GrammarCategoryForm;
use App\Filament\Resources\GrammarCategories\Tables\GrammarCategoriesTable;
use App\Models\GrammarCategory;
use BackedEnum;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use UnitEnum;

class GrammarCategoryResource extends ContentResource
{
    protected static ?string $model = GrammarCategory::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBookOpen;

    protected static string|UnitEnum|null $navigationGroup = 'محتوا';

    protected static ?string $modelLabel = 'گروه گرامر';

    protected static ?string $pluralModelLabel = 'گروه‌های گرامر';

    protected static ?string $recordTitleAttribute = 'title';

    protected static ?int $navigationSort = 6;

    public static function form(Schema $schema): Schema
    {
        return GrammarCategoryForm::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return GrammarCategoriesTable::configure($table);
    }

    public static function getRelations(): array
    {
        return [

            SectionsRelationManager::class,
            RevisionsRelationManager::class,
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListGrammarCategories::route('/'),
            'create' => CreateGrammarCategory::route('/create'),
            'view' => ViewGrammarCategory::route('/{record}'),
            'edit' => EditGrammarCategory::route('/{record}/edit'),
        ];
    }
}
