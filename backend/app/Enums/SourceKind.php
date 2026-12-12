<?php

namespace App\Enums;

enum SourceKind: string
{
    case Channel = 'channel';
    case Group = 'group';
    case Supergroup = 'supergroup';
    case Export = 'export';
}
