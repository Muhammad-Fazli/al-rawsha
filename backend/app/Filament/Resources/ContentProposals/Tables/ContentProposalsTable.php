<?php

namespace App\Filament\Resources\ContentProposals\Tables;

use App\Enums\ProposalKind;
use App\Enums\ProposalStatus;
use App\Filament\Support\ContentLabels;
use App\Filament\Support\ProposalPresenter;
use App\Models\ContentProposal;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class ContentProposalsTable
{
    public static function configure(Table $table): Table
    {
        return $table
            // Natives list their own; opening someone else's is refused by the policy, not hidden.
            ->modifyQueryUsing(fn (Builder $query) => $query
                ->with([...ProposalPresenter::eagerLoadTarget(), 'user', 'reviewer'])
                ->unless(auth()->user()->can('viewAll', ContentProposal::class), fn (Builder $own) => $own->whereBelongsTo(auth()->user())))
            ->columns([
                TextColumn::make('created_at')->label('تاریخ ثبت')->dateTime()->sortable(),
                TextColumn::make('user.name')->label('نویسنده')->state(fn (ContentProposal $record) => $record->user->getFilamentName()),
                TextColumn::make('kind')->label('نوع')->badge(),
                TextColumn::make('target')
                    ->label('مورد')
                    ->state(fn (ContentProposal $record) => ProposalPresenter::target($record))
                    ->extraAttributes(fn (ContentProposal $record) => ProposalPresenter::targetIsArabic($record) ? ContentLabels::ARABIC_ATTRIBUTES : []),
                TextColumn::make('status')->label('وضعیت')->badge(),
                TextColumn::make('reviewer.name')
                    ->label('بررسی‌کننده')
                    ->state(fn (ContentProposal $record) => $record->reviewer?->getFilamentName())
                    ->placeholder('—'),
            ])
            ->filters([
                SelectFilter::make('status')->label('وضعیت')->options(ProposalStatus::class)->default(ProposalStatus::Pending->value),
                SelectFilter::make('kind')->label('نوع')->options(ProposalKind::class),
            ])
            ->defaultSort('created_at', 'desc')
            ->recordActions([ViewAction::make()]);
    }
}
