<?php

namespace App\Filament\Resources\ContentProposals\Schemas;

use App\Filament\Support\ContentLabels;
use App\Filament\Support\ProposalPresenter;
use App\Models\ContentProposal;
use App\Services\Content\ProposalService;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Components\Callout;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\View;
use Filament\Schemas\Schema;

class ContentProposalInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Callout::make('این مورد پس از ثبت پیشنهاد تغییر کرده است؛ قبل از تأیید مقایسه کنید.')
                    ->warning()
                    ->visible(fn (ContentProposal $record) => $record->isPending() && app(ProposalService::class)->isOutdated($record)),

                Section::make('پیشنهاد')
                    ->columns(2)
                    ->schema([
                        TextEntry::make('user')
                            ->label('نویسنده')
                            ->state(fn (ContentProposal $record) => $record->user->getFilamentName()),
                        TextEntry::make('created_at')->label('تاریخ ثبت')->dateTime(),
                        TextEntry::make('kind')->label('نوع')->badge(),
                        TextEntry::make('target')
                            ->label('مورد')
                            ->state(fn (ContentProposal $record) => ProposalPresenter::target($record))
                            ->extraAttributes(fn (ContentProposal $record) => ProposalPresenter::targetIsArabic($record) ? ContentLabels::ARABIC_ATTRIBUTES : []),
                        TextEntry::make('note')->label('توضیح نویسنده')->placeholder('—')->columnSpanFull(),
                    ]),

                View::make('filament.proposals.comparison')
                    ->viewData(fn (ContentProposal $record) => [
                        'rows' => ProposalPresenter::comparison($record, app(ProposalService::class)),
                    ]),

                Section::make('بررسی')
                    ->columns(2)
                    ->visible(fn (ContentProposal $record) => ! $record->isPending())
                    ->schema([
                        TextEntry::make('status')->label('وضعیت')->badge(),
                        TextEntry::make('reviewer')
                            ->label('بررسی‌کننده')
                            ->state(fn (ContentProposal $record) => $record->reviewer?->getFilamentName()),
                        TextEntry::make('reviewed_at')->label('زمان بررسی')->dateTime(),
                        TextEntry::make('review_note')->label('توضیح مدیر')->placeholder('—'),
                    ]),
            ])
            ->columns(1);
    }
}
