<?php

namespace App\Filament\Support;

use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Illuminate\Database\Eloquent\Model;

/** Table columns every publishable content list shares. Queries must eager-load `draft`. */
final class ContentColumns
{
    public static function status(): TextColumn
    {
        return TextColumn::make('status')->label('وضعیت')->badge();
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
