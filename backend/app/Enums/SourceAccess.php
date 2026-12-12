<?php

namespace App\Enums;

/** How messages reach us. Only `export` is implemented in Phase 1. */
enum SourceAccess: string
{
    case Export = 'export';
    case Mtproto = 'mtproto';
    case Bot = 'bot';
}
