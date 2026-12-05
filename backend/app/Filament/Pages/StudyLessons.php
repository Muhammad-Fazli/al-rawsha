<?php

namespace App\Filament\Pages;

use App\Filament\Actions\ProposalActions;
use App\Filament\Support\ContentLabels;
use App\Filament\Support\StudyContent;
use App\Models\Lesson;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Pages\Page;
use Filament\Support\Icons\Heroicon;
use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\Collection;
use Livewire\Attributes\Computed;
use Livewire\Attributes\Url;

/**
 * Where natives read the course the way learners see it and propose corrections (D-45).
 * `?lesson={id}` opens one lesson; without it the levels and their lessons are listed.
 */
class StudyLessons extends Page
{
    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedBookOpen;

    protected static string|\UnitEnum|null $navigationGroup = ContentLabels::REVIEW_GROUP;

    protected static ?string $navigationLabel = 'مطالعه‌ی درس‌ها';

    protected static ?int $navigationSort = 1;

    protected string $view = 'filament.pages.study-lessons';

    #[Url(as: 'lesson')]
    public ?int $lessonId = null;

    public function getTitle(): string|Htmlable
    {
        return $this->lessonId ? ContentLabels::lesson($this->lesson) : static::$navigationLabel;
    }

    #[Computed]
    public function lesson(): ?Lesson
    {
        return $this->lessonId ? StudyContent::lesson($this->lessonId) : null;
    }

    #[Computed]
    public function levels(): Collection
    {
        return StudyContent::levels();
    }

    public function proposeWordAction(): Action
    {
        return ProposalActions::proposeWord();
    }

    public function proposeDialogueAction(): Action
    {
        return ProposalActions::proposeDialogue();
    }

    public function proposePassageAction(): Action
    {
        return ProposalActions::proposePassage();
    }

    public function proposeOrderAction(): Action
    {
        return ProposalActions::proposeOrder();
    }
}
