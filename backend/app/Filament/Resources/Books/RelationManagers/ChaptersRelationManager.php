<?php

namespace App\Filament\Resources\Books\RelationManagers;

use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use App\Models\BookChapter;
use App\Models\Character;
use App\Services\Content\ContentPublisher;
use Filament\Actions\ActionGroup;
use Filament\Actions\CreateAction;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class ChaptersRelationManager extends RelationManager
{
    protected static string $relationship = 'chapters';

    protected static ?string $title = 'فصل‌ها';

    protected static ?string $modelLabel = 'فصل';

    public function form(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('title')->label('عنوان')->required()->maxLength(150),
                TextInput::make('title_fa')->label('عنوان فارسی')->maxLength(150),
                Repeater::make('paragraphs')->label('متن (بند‌ها)')->columns(2)->schema([
                    Textarea::make('ar')->label('عربی')->required()->rows(3)->extraInputAttributes(['dir' => 'rtl']),
                    Textarea::make('fa')->label('فارسی')->required()->rows(3),
                ])->addActionLabel('افزودن بند'),
                Repeater::make('answers')->label('پاسخ‌ها')->columns(3)->schema([
                    Select::make('who')->label('گوینده')->required()
                        ->options(fn () => Character::orderBy('position')->pluck('name', 'slug')->all()),
                    TextInput::make('ar')->label('عربی')->required()->extraInputAttributes(['dir' => 'rtl']),
                    TextInput::make('fa')->label('فارسی')->required(),
                ])->addActionLabel('افزودن پاسخ'),
                Repeater::make('words')->label('واژه‌ها')->columns(2)->schema([
                    TextInput::make('a')->label('عربی')->required()->extraInputAttributes(['dir' => 'rtl']),
                    TextInput::make('m')->label('معنی')->required(),
                ])->addActionLabel('افزودن واژه'),
                Repeater::make('quiz')->label('آزمون')->schema([
                    TextInput::make('q')->label('پرسش')->required(),
                    Repeater::make('o')->label('گزینه‌ها')->simple(TextInput::make('option')->required())->minItems(2)->live()->addActionLabel('افزودن گزینه'),
                    Select::make('a')->label('گزینه درست')->required()
                        ->options(fn (Get $get) => collect($get('o') ?? [])->values()->mapWithKeys(fn ($o, $i) => [$i => ($i + 1).' — '.$o])->all()),
                ])->addActionLabel('افزودن پرسش'),
            ])
            ->columns(1);
    }

    public function table(Table $table): Table
    {
        return $table
            ->recordTitleAttribute('title')
            ->modifyQueryUsing(fn (Builder $query) => $query->with('draft'))
            ->columns([
                TextColumn::make('number')->label('شماره'),
                TextColumn::make('title')->label('عنوان'),
                TextColumn::make('title_fa')->label('عنوان فارسی'),
                ContentColumns::status(),
                ContentColumns::pending(),
            ])
            ->defaultSort('number')
            ->headerActions([
                CreateAction::make()->using(fn (array $data) => app(ContentPublisher::class)
                    ->create(BookChapter::class, $data, auth()->user(), ['book_id' => $this->getOwnerRecord()->getKey()])),
            ])
            ->recordActions([
                ViewAction::make()->fillForm(fn (BookChapter $record) => app(ContentPublisher::class)->formData($record)),
                EditAction::make()
                    ->fillForm(fn (BookChapter $record) => app(ContentPublisher::class)->formData($record))
                    ->using(fn (BookChapter $record, array $data) => app(ContentPublisher::class)->save($record, $data, auth()->user())),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
