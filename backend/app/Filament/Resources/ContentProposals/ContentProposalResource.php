<?php

namespace App\Filament\Resources\ContentProposals;

use App\Filament\Resources\ContentProposals\Pages\ListContentProposals;
use App\Filament\Resources\ContentProposals\Pages\ViewContentProposal;
use App\Filament\Resources\ContentProposals\Schemas\ContentProposalInfolist;
use App\Filament\Resources\ContentProposals\Tables\ContentProposalsTable;
use App\Filament\Support\ContentLabels;
use App\Models\ContentProposal;
use BackedEnum;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;
use UnitEnum;

/** Natives' correction proposals (D-45): proposals are made on the study page, never created or edited here. */
class ContentProposalResource extends Resource
{
    protected static ?string $model = ContentProposal::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedChatBubbleLeftRight;

    protected static string|UnitEnum|null $navigationGroup = ContentLabels::REVIEW_GROUP;

    protected static ?string $modelLabel = 'پیشنهاد';

    protected static ?string $pluralModelLabel = 'پیشنهادها';

    protected static ?int $navigationSort = 2;

    public static function canCreate(): bool
    {
        return false;
    }

    /** Admins review every proposal; the badge counts the ones waiting for them. */
    public static function getNavigationBadge(): ?string
    {
        if (! auth()->user()?->can('viewAll', ContentProposal::class)) {
            return null;
        }

        return (string) ContentProposal::pending()->count() ?: null;
    }

    public static function getNavigationBadgeColor(): string
    {
        return 'warning';
    }

    public static function infolist(Schema $schema): Schema
    {
        return ContentProposalInfolist::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return ContentProposalsTable::configure($table);
    }

    public static function getPages(): array
    {
        return [
            'index' => ListContentProposals::route('/'),
            'view' => ViewContentProposal::route('/{record}'),
        ];
    }
}
