<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\PanelRole;
use Database\Factories\UserFactory;
use Filament\Models\Contracts\FilamentUser;
use Filament\Models\Contracts\HasName;
use Filament\Panel;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'first_name', 'last_name', 'phone', 'phone_verified_at', 'email', 'avatar', 'settings', 'province_id', 'city_id', 'birth_year', 'password'])]
#[Hidden(['password', 'remember_token', 'photo_path'])]
class User extends Authenticatable implements FilamentUser, HasName
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'settings' => 'array',
            'panel_role' => PanelRole::class,
            'password' => 'hashed',
        ];
    }

    /** Panel access (D-42): only users with a panel role; learners never enter /admin. */
    public function canAccessPanel(Panel $panel): bool
    {
        return $this->panel_role !== null;
    }

    public function getFilamentName(): string
    {
        $fullName = trim($this->first_name.' '.$this->last_name);

        return $this->name ?: ($fullName ?: (string) $this->email);
    }

    public function isPanelAdmin(): bool
    {
        return $this->panel_role === PanelRole::Admin;
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    /**
     * Active subscription (D-24). Subscriptions arrive in stage 7 of the migration plan
     * (ARCHITECTURE.md §16); until then nobody has one, so paid steps stay locked (D-32).
     */
    public function hasActiveSubscription(): bool
    {
        return false;
    }
}
