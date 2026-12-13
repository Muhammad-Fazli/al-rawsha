<?php

namespace App\Filament\Support;

use Closure;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** Table columns every publishable content list shares. Queries must eager-load `draft`. */
final class ContentColumns
{
    public static function status(): TextColumn
    {
        return TextColumn::make('status')->label('وضعیت')->badge();
    }

    /**
     * Query modifier for relation-manager tables: loads `draft` (and more) for the «pending» column.
     *
     * @param  list<string>  $relations
     */
    public static function withDraft(array $relations = []): Closure
    {
        return fn (Builder $query) => $query->with(['draft', ...$relations]);
    }

    /** The native or admin who reviewed a proposal or inbox entry; the record needs a `reviewer` relation. */
    public static function reviewer(): TextColumn
    {
        return TextColumn::make('reviewer.name')
            ->label('بررسی‌کننده')
            ->state(fn (Model $record) => $record->reviewer?->getFilamentName())
            ->placeholder('—');
    }

    /** Marks a row that has an edit waiting for publication. */
    public static function pending(): IconColumn
    {
        return IconColumn::make('pending')
            ->label('تغییر منتشرنشده')
            ->icon(fn (Model $record) => $record->draft ? Heroicon::OutlinedPencilSquare : null)
            ->color('warning')
            ->tooltip(fn (Model $record) => $record->draft ? 'این مورد تغییر منتشرنشده دارد.' : null);
    }
}
