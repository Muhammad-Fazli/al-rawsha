<?php

namespace App\Filament\Resources\Users\Schemas;

use App\Filament\Support\Format;
use App\Filament\Support\LearnerLabels;
use App\Models\User;
use App\Support\LearnerOverview;
use App\Support\Shamsi;
use Filament\Infolists\Components\TextEntry;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;

class UserInfolist
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Section::make('پروفایل')
                    ->columns(3)
                    ->schema([
                        TextEntry::make('first_name')->label('نام')->placeholder('—'),
                        TextEntry::make('last_name')->label('نام خانوادگی')->placeholder('—'),
                        TextEntry::make('name')->label('نام حساب')->placeholder('—'),
                        TextEntry::make('phone')->label('تلفن')->placeholder('—'),
                        TextEntry::make('email')->label('ایمیل')->placeholder('—'),
                        TextEntry::make('location')
                            ->label('استان / شهر')
                            ->state(fn (User $record) => LearnerLabels::location($record))
                            ->placeholder('—'),
                        TextEntry::make('birth_year')
                            ->label('سال تولد')
                            ->formatStateUsing(fn (int $state) => $state.' ('.Shamsi::age($state).' ساله)')
                            ->placeholder('—'),
                    ]),
                Section::make('فعالیت')
                    ->columns(3)
                    ->schema([
                        TextEntry::make('created_at')->label('ثبت‌نام')->formatStateUsing(fn ($state) => Format::moment($state)),
                        TextEntry::make('last_login_at')->label('آخرین ورود')->formatStateUsing(fn ($state) => Format::moment($state))->placeholder('—'),
                        TextEntry::make(LearnerOverview::LAST_ACTIVE_DAY)
                            ->label('آخرین روز فعالیت')
                            ->formatStateUsing(fn ($state) => Format::moment($state, Shamsi::DATE))
                            ->placeholder('—'),
                    ]),
                Section::make('پیشرفت')
                    ->columns(4)
                    ->schema([
                        TextEntry::make(LearnerOverview::COMPLETED_LESSONS)->label('درس‌های کامل‌شده')->numeric(),
                        TextEntry::make(LearnerOverview::TOTAL_SCORE)->label('امتیاز کل')->numeric(),
                        TextEntry::make(LearnerOverview::SAVED_WORDS)->label('کلمه‌های ذخیره‌شده')->numeric(),
                        TextEntry::make(LearnerOverview::LEITNER_CARDS)->label('کارت‌های لایتنر')->numeric(),
                    ]),
                Section::make('اشتراک')
                    ->schema([
                        TextEntry::make('subscription')
                            ->label('وضعیت')
                            ->state(fn (User $record) => LearnerLabels::access($record))
                            ->badge()
                            ->color(fn (User $record) => LearnerLabels::accessColor($record)),
                    ]),
            ]);
    }
}
