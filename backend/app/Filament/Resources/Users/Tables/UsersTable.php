<?php

namespace App\Filament\Resources\Users\Tables;

use App\Filament\Support\Format;
use App\Filament\Support\LearnerLabels;
use App\Models\User;
use App\Support\LearnerOverview;
use App\Support\Shamsi;
use Filament\Actions\ViewAction;
use Filament\Forms\Components\DatePicker;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\Filter;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Filters\TernaryFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

class UsersTable
{
    /** Choices of the "logged in recently" filter, in days. */
    private const LOGIN_WINDOWS = [7, 30, 90];

    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')
                    ->label('نام')
                    ->state(fn (User $record) => LearnerLabels::name($record))
                    ->searchable(['first_name', 'last_name', 'name'])
                    ->sortable(['last_name', 'first_name']),
                TextColumn::make('phone')->label('تلفن')->searchable()->placeholder('—'),
                TextColumn::make('email')->label('ایمیل')->searchable()->placeholder('—')->toggleable(),
                TextColumn::make('location')
                    ->label('استان / شهر')
                    ->state(fn (User $record) => LearnerLabels::location($record))
                    ->placeholder('—')
                    ->toggleable(),
                TextColumn::make('created_at')
                    ->label('ثبت‌نام')
                    ->formatStateUsing(fn ($state) => Format::moment($state))
                    ->sortable(),
                TextColumn::make('last_login_at')
                    ->label('آخرین ورود')
                    ->formatStateUsing(fn ($state) => Format::moment($state))
                    ->placeholder('—')
                    ->sortable(),
                TextColumn::make(LearnerOverview::LAST_ACTIVE_DAY)
                    ->label('آخرین روز فعالیت')
                    ->formatStateUsing(fn ($state) => Format::moment($state, Shamsi::DATE))
                    ->placeholder('—')
                    ->sortable(),
                TextColumn::make(LearnerOverview::COMPLETED_LESSONS)->label('درس‌های کامل‌شده')->numeric()->sortable(),
                TextColumn::make(LearnerOverview::TOTAL_SCORE)->label('امتیاز کل')->numeric()->sortable(),
                TextColumn::make(LearnerOverview::ACCESS_ENDS_AT)
                    ->label('اشتراک')
                    ->state(fn (User $record) => LearnerLabels::access($record))
                    ->badge()
                    ->color(fn (User $record) => LearnerLabels::accessColor($record))
                    ->sortable(),
            ])
            ->filters([
                TernaryFilter::make('subscribed')
                    ->label('اشتراک فعال')
                    ->trueLabel('دارد')
                    ->falseLabel('ندارد')
                    ->queries(
                        true: fn (Builder $query) => $query->whereHas('subscriptions', fn (Builder $q) => $q->activeAt()),
                        false: fn (Builder $query) => $query->whereDoesntHave('subscriptions', fn (Builder $q) => $q->activeAt()),
                        blank: fn (Builder $query) => $query,
                    ),
                self::registeredBetween(),
                SelectFilter::make('logged_in')
                    ->label('ورود در')
                    ->options(array_combine(self::LOGIN_WINDOWS, array_map(fn (int $days) => "{$days} روز اخیر", self::LOGIN_WINDOWS)))
                    ->query(fn (Builder $query, array $data) => $query->when(
                        $data['value'],
                        fn (Builder $q, string $days) => $q->where('last_login_at', '>=', now()->subDays((int) $days)),
                    )),
            ])
            ->defaultSort('created_at', 'desc')
            ->recordActions([ViewAction::make()]);
    }

    /** The dates are picked as Gregorian days and read in Tehran time. */
    private static function registeredBetween(): Filter
    {
        $boundary = fn (string $day): Carbon => Carbon::parse($day, config('learning.timezone'));

        return Filter::make('registered')
            ->label('تاریخ ثبت‌نام')
            ->schema([
                DatePicker::make('from')->label('از'),
                DatePicker::make('until')->label('تا'),
            ])
            ->query(fn (Builder $query, array $data) => $query
                ->when($data['from'], fn (Builder $q, string $day) => $q->where('created_at', '>=', $boundary($day)->startOfDay()->utc()))
                ->when($data['until'], fn (Builder $q, string $day) => $q->where('created_at', '<=', $boundary($day)->endOfDay()->utc())))
            ->indicateUsing(fn (array $data) => array_filter([
                $data['from'] ? 'ثبت‌نام از '.Format::moment($boundary($data['from']), Shamsi::DATE) : null,
                $data['until'] ? 'ثبت‌نام تا '.Format::moment($boundary($data['until']), Shamsi::DATE) : null,
            ]));
    }
}
