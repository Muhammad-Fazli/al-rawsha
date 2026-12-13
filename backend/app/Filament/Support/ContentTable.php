<?php

namespace App\Filament\Support;

use App\Filament\Actions\ContentActions;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\Column;
use Filament\Tables\Table;

/** The list every ordered content group (topics, phrase and grammar categories) shares: its own columns, status, pending mark, position order and publish actions. */
final class ContentTable
{
    /** @param  list<Column>  $columns  the columns specific to the content type */
    public static function configure(Table $table, array $columns): Table
    {
        return $table
            ->columns([...$columns, ContentColumns::status(), ContentColumns::pending()])
            ->defaultSort('position')
            ->recordActions([
                ViewAction::make(),
                EditAction::make(),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
