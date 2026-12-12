<?php

namespace App\Models;

use App\Enums\SourceAccess;
use App\Enums\SourceKind;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['title', 'kind', 'access', 'tg_peer_id', 'username', 'is_protected_content', 'permission_basis', 'is_active', 'sync_interval_min', 'created_by'])]
class TgSource extends Model
{
    protected function casts(): array
    {
        return [
            'kind' => SourceKind::class,
            'access' => SourceAccess::class,
            'is_protected_content' => 'boolean',
            'is_active' => 'boolean',
            'last_synced_at' => 'datetime',
        ];
    }
}
