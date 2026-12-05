<?php

namespace App\Filament\Resources\Users\Pages;

use App\Filament\Resources\Users\UserResource;
use App\Filament\Support\LearnerExport;
use App\Models\User;
use Filament\Actions\Action;
use Filament\Resources\Pages\ListRecords;
use Filament\Support\Icons\Heroicon;

class ListUsers extends ListRecords
{
    protected static string $resource = UserResource::class;

    protected function getHeaderActions(): array
    {
        return [
            // Exports what the table currently shows: its filters and search apply.
            Action::make('export')
                ->label('خروجی اکسل')
                ->icon(Heroicon::OutlinedArrowDownTray)
                ->authorize('export', User::class)
                ->action(fn () => LearnerExport::download($this->getFilteredTableQuery())),
        ];
    }
}
