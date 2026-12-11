<?php

namespace App\Filament\Support;

use App\Models\Item;
use Filament\Tables\Columns\TextColumn;

/** Table columns the analytics word lists share. Items must be loaded with `lesson.level` and `level`. */
final class AnalyticsColumns
{
    /** @return list<TextColumn> the word in Arabic, its meaning and its lesson */
    public static function word(): array
    {
        return [
            TextColumn::make('arabic')->label('عربی')->extraAttributes(ContentLabels::ARABIC_ATTRIBUTES),
            TextColumn::make('meaning')->label('معنی'),
            TextColumn::make('lesson')
                ->label('درس')
                ->state(fn (Item $record) => ContentLabels::itemPlace($record)),
        ];
    }

    /** A numeric column for a figure counted per word. */
    public static function count(string $name, string $label): TextColumn
    {
        return TextColumn::make($name)->label($label)->numeric();
    }
}
