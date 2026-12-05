<?php

namespace App\Filament\Resources\InboxEntries\Schemas;

use App\Enums\InboxEntryKind;
use App\Filament\Support\ContentLabels;
use App\Filament\Support\Format;
use App\Filament\Support\InboxPresenter;
use App\Models\InboxEntry;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Components\View;
use Filament\Schemas\Schema;

class InboxEntryInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Section::make('مورد رسیده')
                    ->columns(2)
                    ->schema([
                        TextEntry::make('kind')->label('نوع')->badge(),
                        TextEntry::make('status')->label('وضعیت')->badge(),
                        TextEntry::make('lesson')
                            ->label('درس')
                            ->state(fn (InboxEntry $record) => InboxPresenter::lesson($record))
                            ->badge(fn (InboxEntry $record) => InboxPresenter::needsLesson($record))
                            ->color(fn (InboxEntry $record) => InboxPresenter::needsLesson($record) ? 'warning' : null),
                        TextEntry::make('item.arabic')
                            ->label(fn (InboxEntry $record) => InboxPresenter::itemLabel($record))
                            ->visible(fn (InboxEntry $record) => $record->item_id !== null)
                            ->extraAttributes(ContentLabels::ARABIC_ATTRIBUTES),
                        TextEntry::make('batch.file_name')->label('فایل'),
                        TextEntry::make('batch.created_at')->label('تاریخ بارگذاری')->formatStateUsing(fn ($state) => Format::moment($state)),
                        TextEntry::make('external_key')->label('کلید مبدأ')->extraAttributes(['dir' => 'ltr']),
                    ]),

                View::make('filament.proposals.comparison')
                    ->viewData(fn (InboxEntry $record) => [
                        'rows' => InboxPresenter::comparison($record),
                        'columns' => InboxPresenter::columns($record),
                    ]),

                Section::make('بررسی')
                    ->columns(2)
                    ->visible(fn (InboxEntry $record) => ! $record->isPending())
                    ->schema([
                        TextEntry::make('reviewer')
                            ->label('بررسی‌کننده')
                            ->state(fn (InboxEntry $record) => $record->reviewer?->getFilamentName()),
                        TextEntry::make('reviewed_at')->label('زمان بررسی')->formatStateUsing(fn ($state) => Format::moment($state)),
                        TextEntry::make('review_note')->label('توضیح مدیر')->placeholder('—'),
                        TextEntry::make('result')
                            ->label('نتیجه')
                            ->state(fn (InboxEntry $record) => InboxPresenter::resultLabel($record->result))
                            ->url(fn (InboxEntry $record) => InboxPresenter::resultUrl($record->result))
                            ->visible(fn (InboxEntry $record) => $record->result_id !== null)
                            ->extraAttributes(fn (InboxEntry $record) => $record->kind !== InboxEntryKind::Section ? ContentLabels::ARABIC_ATTRIBUTES : []),
                    ]),
            ])
            ->columns(1);
    }
}
