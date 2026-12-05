<?php

namespace App\Filament\Resources\Users\RelationManagers;

use App\Filament\Support\Format;
use App\Filament\Support\SubscriptionLabels;
use App\Models\Subscription;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Livewire\Attributes\On;

/** The learner's subscription history: every grant, with who gave it and who took it back. Read-only. */
class SubscriptionsRelationManager extends RelationManager
{
    /** Dispatched by the grant and revoke actions so the history reloads. */
    public const CHANGED_EVENT = 'subscriptions-changed';

    protected static string $relationship = 'subscriptions';

    protected static ?string $title = 'سابقه‌ی اشتراک';

    #[On(self::CHANGED_EVENT)]
    public function reload(): void {}

    public function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with(['plan', 'grantedBy', 'revokedBy']))
            ->columns([
                TextColumn::make('plan.name')->label('پلن'),
                TextColumn::make('starts_at')->label('شروع')->formatStateUsing(fn ($state) => Format::moment($state))->sortable(),
                TextColumn::make('ends_at')->label('پایان')->formatStateUsing(fn ($state) => Format::moment($state))->sortable(),
                TextColumn::make('status')
                    ->label('وضعیت')
                    ->state(fn (Subscription $record) => SubscriptionLabels::status($record))
                    ->badge()
                    ->color(fn (Subscription $record) => SubscriptionLabels::statusColor($record)),
                TextColumn::make('source')->label('منبع')->formatStateUsing(fn (string $state) => SubscriptionLabels::source($state)),
                TextColumn::make('grantedBy.name')
                    ->label('اعطاکننده')
                    ->state(fn (Subscription $record) => $record->grantedBy?->getFilamentName())
                    ->placeholder('—'),
                TextColumn::make('revoked_at')
                    ->label('زمان لغو')
                    ->formatStateUsing(fn ($state) => Format::moment($state))
                    ->placeholder('—'),
                TextColumn::make('revokedBy.name')
                    ->label('لغوکننده')
                    ->state(fn (Subscription $record) => $record->revokedBy?->getFilamentName())
                    ->placeholder('—'),
                TextColumn::make('note')->label('توضیح')->placeholder('—')->wrap(),
            ])
            ->defaultSort('starts_at', 'desc');
    }
}
