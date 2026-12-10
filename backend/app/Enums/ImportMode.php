<?php

namespace App\Enums;

/** How content:import treats rows that already exist (G1-06, D-49). */
enum ImportMode: string
{
    /** Insert what is missing; never change existing rows. Safe anywhere. */
    case Insert = 'insert';

    /** Also refresh the text of existing rows. Local/testing only. */
    case Update = 'update';

    /**
     * Make the course match the files: refresh text, move words to their lesson and order, hide
     * words and sections the files no longer have, and replace topic links. Learner data stays,
     * since nothing is deleted (D-44). Local/testing only.
     */
    case Sync = 'sync';

    /** Whether existing rows are overwritten from the files; then the panel's edits are lost. */
    public function overwrites(): bool
    {
        return $this !== self::Insert;
    }
}
