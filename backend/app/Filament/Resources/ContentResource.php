<?php

namespace App\Filament\Resources;

use Filament\Resources\Resource;
use Illuminate\Database\Eloquent\Builder;
use UnitEnum;

/** Base of the course content resources: one navigation group, and drafts eager-loaded for the publish actions. */
abstract class ContentResource extends Resource
{
    protected static string|UnitEnum|null $navigationGroup = 'محتوا';

    public static function getEloquentQuery(): Builder
    {
        return parent::getEloquentQuery()->with('draft');
    }
}
