<?php

namespace App\Filament\Resources\InboxEntries;

use App\Filament\Resources\InboxEntries\Pages\ListInboxEntries;
use App\Filament\Resources\InboxEntries\Pages\ViewInboxEntry;
use App\Filament\Resources\InboxEntries\Schemas\InboxEntryInfolist;
use App\Filament\Resources\InboxEntries\Tables\InboxEntriesTable;
use App\Filament\Support\ContentLabels;
use App\Filament\Support\InboxPresenter;
use App\Models\InboxEntry;
use BackedEnum;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Database\Eloquent\Model;
use UnitEnum;

/** The content inbox (D-48): entries come from imports and are only approved or rejected, never created or edited here. */
class InboxEntryResource extends Resource
{
    protected static ?string $model = InboxEntry::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedInboxArrowDown;

    protected static string|UnitEnum|null $navigationGroup = ContentLabels::REVIEW_GROUP;

    protected static ?string $modelLabel = 'مورد';

    protected static ?string $pluralModelLabel = 'صندوق محتوا';

    protected static ?int $navigationSort = 3;

    public static function canCreate(): bool
    {
        return false;
    }

    public static function getRecordTitle(?Model $record): string|Htmlable|null
    {
        return $record instanceof InboxEntry ? InboxPresenter::title($record) : null;
    }

    /** The entries waiting for an admin. */
    public static function getNavigationBadge(): ?string
    {
        return (string) InboxEntry::pending()->count() ?: null;
    }

    public static function getNavigationBadgeColor(): string
    {
        return 'warning';
    }

    public static function infolist(Schema $schema): Schema
    {
        return InboxEntryInfolist::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return InboxEntriesTable::configure($table);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListInboxEntries::route('/'),
            'view' => ViewInboxEntry::route('/{record}'),
        ];
    }
}
