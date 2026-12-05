@php
    use App\Enums\ContentStatus;
    use App\Filament\Pages\StudyLessons;
    use App\Filament\Support\ContentLabels;

    $lesson = $this->lesson;
    $kinds = ContentLabels::itemKinds();
    $sectionTypes = ContentLabels::sectionTypes();
@endphp

<x-filament-panels::page>
    @if (! $lesson)
        @foreach ($this->levels as $level)
            <x-filament::section :heading="$level->number . ' — ' . $level->title" :description="$level->intro">
                <ul class="sf-stack">
                    @foreach ($level->lessons as $item)
                        <li class="sf-row">
                            <x-filament::link :href="StudyLessons::getUrl(['lesson' => $item->id])">
                                {{ ContentLabels::lesson($item) }}
                            </x-filament::link>
                            @if ($item->status === ContentStatus::Draft)
                                <x-filament::badge color="warning" size="sm">{{ ContentStatus::Draft->getLabel() }}</x-filament::badge>
                            @endif
                        </li>
                    @endforeach
                </ul>
            </x-filament::section>
        @endforeach
    @else
        <x-filament::section :description="$lesson->intro">
            <x-slot name="afterHeader">
                {{ ($this->proposeOrderAction)(['lesson' => $lesson->id]) }}
            </x-slot>
            <x-slot name="heading">
                {{ ContentLabels::lesson($lesson) }}
                @if ($lesson->status === ContentStatus::Draft)
                    <x-filament::badge color="warning" size="sm">{{ ContentStatus::Draft->getLabel() }}</x-filament::badge>
                @endif
            </x-slot>
        </x-filament::section>

        @foreach ($lesson->sections as $section)
            <x-filament::section :heading="$section->title">
                <x-slot name="afterHeader">
                    <div class="sf-row">
                        <x-filament::badge size="sm">{{ $sectionTypes[$section->type] ?? $section->type }}</x-filament::badge>
                        @if ($section->status === ContentStatus::Draft)
                            <x-filament::badge color="warning" size="sm">{{ ContentStatus::Draft->getLabel() }}</x-filament::badge>
                        @endif
                        @if ($section->type === 'dialogue')
                            {{ ($this->proposeDialogueAction)(['section' => $section->id]) }}
                        @elseif ($section->type === 'passage')
                            {{ ($this->proposePassageAction)(['section' => $section->id]) }}
                        @endif
                    </div>
                </x-slot>

                @if ($section->type === 'dialogue')
                    <div class="sf-stack">
                        @foreach ($section->body['lines'] as $line)
                            <div>
                                <p lang="ar" dir="rtl" class="sf-ar">{{ $line['ar'] }}</p>
                                <p class="sf-muted">{{ $line['fa'] }}</p>
                            </div>
                        @endforeach
                    </div>
                @elseif ($section->type === 'passage')
                    <p lang="ar" dir="rtl" class="sf-ar">{{ $section->body['ar'] }}</p>
                    <p class="sf-muted sf-gap-top">{{ $section->body['fa'] }}</p>
                @else
                    {{-- Grammar notes are cleaned against an allowlist when they are saved (GrammarHtml). --}}
                    <div class="fi-prose">{!! $section->body['html'] !!}</div>
                @endif
            </x-filament::section>
        @endforeach

        <x-filament::section heading="کلمه‌ها">
            <div class="sf-words">
                @foreach ($lesson->items as $word)
                    <div class="sf-word">
                        <div class="sf-word-main">
                            @if ($word->image_url)
                                <img src="{{ $word->image_url }}" alt="" class="sf-thumb" loading="lazy">
                            @endif
                            <div class="sf-word-body">
                                <div class="sf-row">
                                    <span lang="ar" dir="rtl" class="sf-ar-strong">{{ $word->arabic }}</span>
                                    @if ($word->plural)
                                        <span lang="ar" dir="rtl" class="sf-muted">{{ $word->plural }}</span>
                                    @endif
                                    <x-filament::badge size="sm">{{ $kinds[$word->kind] ?? $word->kind }}</x-filament::badge>
                                    @if ($word->status === ContentStatus::Draft)
                                        <x-filament::badge color="warning" size="sm">{{ ContentStatus::Draft->getLabel() }}</x-filament::badge>
                                    @endif
                                </div>
                                <span class="sf-word-meaning">{{ $word->meaning }}</span>
                                @if ($word->examples)
                                    <div class="sf-examples">
                                        @foreach ($word->examples as $example)
                                            <p lang="ar" dir="rtl" class="sf-muted">{{ $example }}</p>
                                        @endforeach
                                    </div>
                                @endif
                            </div>
                        </div>
                        {{ ($this->proposeWordAction)(['item' => $word->id]) }}
                    </div>
                @endforeach
            </div>
        </x-filament::section>
    @endif
</x-filament-panels::page>
