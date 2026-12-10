<?php

namespace App\Filament\Resources\PhraseCategories;

use App\Filament\RelationManagers\RevisionsRelationManager;
use App\Filament\Resources\ContentResource;
use App\Filament\Resources\PhraseCategories\Pages\CreatePhraseCategory;
use App\Filament\Resources\PhraseCategories\Pages\EditPhraseCategory;
use App\Filament\Resources\PhraseCategories\Pages\ListPhraseCategories;
use App\Filament\Resources\PhraseCategories\Pages\ViewPhraseCategory;
use App\Filament\Resources\PhraseCategories\RelationManagers\ItemsRelationManager;
use App\Filament\Resources\PhraseCategories\Schemas\PhraseCategoryForm;
use App\Filament\Resources\PhraseCategories\Tables\PhraseCategoriesTable;
use App\Models\PhraseCategory;
use BackedEnum;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use UnitEnum;

class PhraseCategoryResource extends ContentResource
{
    protected static ?string $model = PhraseCategory::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedRectangleStack;

    protected static string|UnitEnum|null $navigationGroup = 'محتوا';

    protected static ?string $modelLabel = 'گروه عبارت';

    protected static ?string $pluralModelLabel = 'گروه‌های عبارت';

    protected static ?string $recordTitleAttribute = 'title';

    protected static ?int $navigationSort = 5;

    public static function form(Schema $schema): Schema
    {
        return PhraseCategoryForm::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return PhraseCategoriesTable::configure($table);
    }

    public static function getRelations(): array
    {
        return [

            ItemsRelationManager::class,
            RevisionsRelationManager::class,
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListPhraseCategories::route('/'),
            'create' => CreatePhraseCategory::route('/create'),
            'view' => ViewPhraseCategory::route('/{record}'),
            'edit' => EditPhraseCategory::route('/{record}/edit'),
        ];
    }
}
