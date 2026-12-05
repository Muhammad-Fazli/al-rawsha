<?php

namespace App\Services\Inbox;

use App\Enums\InboxEntryKind;

/** One entry read from an inbox source, before it is stored (D-48). */
final readonly class InboxCandidate
{
    /**
     * @param  string  $externalKey  "{origin}:{id there}", unique across imports
     * @param  string|null  $lessonKey  "{level}-{lesson}", or null when the origin did not assign one
     * @param  string|null  $itemPublicId  the word to merge into, or a similar word on the site
     * @param  array<string, mixed>  $payload  see App\Models\InboxEntry
     */
    public function __construct(
        public string $externalKey,
        public InboxEntryKind $kind,
        public ?string $lessonKey,
        public ?string $itemPublicId,
        public array $payload,
    ) {}
}
