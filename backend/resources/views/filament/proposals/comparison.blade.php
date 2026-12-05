@php
    // Callers may pass their own `$columns` (row key => title); a line with `html` is already cleaned.
    $columns ??= ['before' => 'مقدار قبلی (هنگام پیشنهاد)', 'now' => 'مقدار فعلی', 'proposed' => 'پیشنهاد'];
@endphp

<div class="sf-stack">
    @foreach ($rows as $row)
        <x-filament::section :heading="$row['label']">
            <div class="sf-compare">
                @foreach ($columns as $key => $title)
                    <div @class(['sf-compare-col', 'is-proposed' => $key === 'proposed'])>
                        <span class="sf-compare-title">{{ $title }}</span>
                        @forelse ($row[$key] as $line)
                            @if (isset($line['html']))
                                <div class="fi-prose">{!! $line['html'] !!}</div>
                            @elseif ($line['arabic'])
                                <p lang="ar" dir="rtl" class="sf-ar">{{ $line['text'] }}</p>
                            @else
                                <p>{{ $line['text'] }}</p>
                            @endif
                        @empty
                            <p class="sf-muted">—</p>
                        @endforelse
                    </div>
                @endforeach
            </div>
        </x-filament::section>
    @endforeach
</div>
