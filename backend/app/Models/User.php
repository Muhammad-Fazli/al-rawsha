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
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'first_name', 'last_name', 'phone', 'phone_verified_at', 'email', 'avatar', 'settings', 'province_id', 'city_id', 'birth_year', 'password'])]
#[Hidden(['password', 'remember_token', 'photo_path'])]
class User extends Authenticatable implements FilamentUser, HasName
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /** hasActiveSubscription() for the lifetime of this instance (a policy asks up to seven times per request). */
    private ?bool $activeSubscription = null;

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
            'last_login_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /** Panel access (D-42): only users with a panel role; learners never enter /admin. */
    public function canAccessPanel(Panel $panel): bool
    {
        return $this->hasPanelRole();
    }

    public function hasPanelRole(): bool
    {
        return $this->panel_role !== null;
    }

    /** Learners are the users without a panel role (D-42). */
    #[Scope]
    protected function learners(Builder $query): void
    {
        $query->whereNull('panel_role');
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

    /** Hold this user's row for the rest of the transaction, so two requests of the same user never interleave. */
    public static function lockFor(self $user): void
    {
        static::whereKey($user->id)->lockForUpdate()->first();
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /** The learner's own state: cards, reviews, rounds, saved and recent words, progress, quizzes, activity, points. */
    public function srsCards(): HasMany
    {
        return $this->hasMany(SrsCard::class);
    }

    public function srsReviews(): HasMany
    {
        return $this->hasMany(SrsReview::class);
    }

    public function studyRounds(): HasMany
    {
        return $this->hasMany(StudyRound::class);
    }

    public function savedItems(): HasMany
    {
        return $this->hasMany(SavedItem::class);
    }

    public function recentItems(): HasMany
    {
        return $this->hasMany(RecentItem::class);
    }

    public function lessonProgress(): HasMany
    {
        return $this->hasMany(LessonProgress::class);
    }

    public function quizResults(): HasMany
    {
        return $this->hasMany(QuizResult::class);
    }

    public function activityDays(): HasMany
    {
        return $this->hasMany(ActivityDay::class);
    }

    public function scoreEvents(): HasMany
    {
        return $this->hasMany(ScoreEvent::class);
    }

    public function localImports(): HasMany
    {
        return $this->hasMany(LocalImport::class);
    }

    /** Active subscription (D-24, D-46): one whose period covers now. Unlocks paid lesson steps. */
    public function hasActiveSubscription(): bool
    {
        return $this->activeSubscription ??= $this->subscriptions()->activeAt()->exists();
    }

    /** Drop the remembered answer of hasActiveSubscription(); call when this user's subscriptions change. */
    public function forgetActiveSubscription(): void
    {
        $this->activeSubscription = null;
    }

    public function refresh(): static
    {
        $this->forgetActiveSubscription();

        return parent::refresh();
    }

    /**
     * When access runs out, counting extensions queued after the current period (they are
     * granted back to back, D-46). Null when there is no active subscription.
     */
    public function subscriptionEndsAt(): ?Carbon
    {
        if (! $this->hasActiveSubscription()) {
            return null;
        }

        return Carbon::parse($this->subscriptions()->notEnded()->max('ends_at'));
    }
}
