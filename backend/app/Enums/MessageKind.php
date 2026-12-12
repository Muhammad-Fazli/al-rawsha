<?php

namespace App\Enums;

enum MessageKind: string
{
    case Text = 'text';
    case Photo = 'photo';
    case Voice = 'voice';
    case Audio = 'audio';
    case Video = 'video';
    case Document = 'document';
    case Poll = 'poll';
    case Other = 'other';
}
