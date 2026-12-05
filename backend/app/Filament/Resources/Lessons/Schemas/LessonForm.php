<?php

namespace App\Filament\Resources\Lessons\Schemas;

use App\Enums\LessonStep;
use App\Filament\Support\ContentLabels;
use App\Models\Level;
use Filament\Forms\Components\CheckboxList;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class LessonForm
{
    /** @param  bool  $pickLevel  show the level select (a lesson's level is chosen once, when it is created) */
    public static function configure(Schema $schema, bool $pickLevel = false): Schema
    {
        return $schema
            ->components([
                Select::make('level_id')
                    ->label('سطح')
                    ->relationship('level', 'title', fn ($query) => $query->orderBy('number'))
                    ->getOptionLabelFromRecordUsing(fn (Level $level) => "{$level->number} — {$level->title}")
                    ->required()
                    ->visible($pickLevel)
                    ->visibleOn('create'),
                TextInput::make('title')->label('عنوان')->required()->maxLength(150),
                Textarea::make('intro')->label('مقدمه')->rows(3),
                CheckboxList::make('free_steps')
                    ->label('مرحله‌های رایگان')
                    ->options(ContentLabels::lessonSteps())
                    ->default([LessonStep::Words->value])
                    ->columns(4),
            ])
            ->columns(1);
    }
}
