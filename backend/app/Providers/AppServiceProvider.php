<?php

namespace App\Providers;

use App\Models\Book;
use App\Models\BookChapter;
use App\Models\Character;
use App\Models\GrammarCategory;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\Level;
use App\Models\PhraseCategory;
use App\Models\Shelf;
use App\Models\Topic;
use App\Services\Content\ImageEnhancer;
use App\Services\Content\PassThroughImageEnhancer;
use App\Support\Phone;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Card-picture enhancement (D-43): no AI service yet; swap the binding when one is chosen.
        $this->app->bind(ImageEnhancer::class, PassThroughImageEnhancer::class);
    }

    public function boot(): void
    {
        // Short, stable type names in content_drafts / content_revisions instead of class names.
        Relation::morphMap([
            'level' => Level::class,
            'lesson' => Lesson::class,
            'lesson_section' => LessonSection::class,
            'item' => Item::class,
            'topic' => Topic::class,
            'phrase_category' => PhraseCategory::class,
            'grammar_category' => GrammarCategory::class,
            'character' => Character::class,
            'shelf' => Shelf::class,
            'book' => Book::class,
            'book_chapter' => BookChapter::class,
        ]);

        // Sending login codes (G2-06): per number and per IP, all values from config/otp.php.
        RateLimiter::for('otp-send', function (Request $request) {
            $phone = Phone::normalize($request->input('phone'));

            return [
                Limit::perSecond(1, config('otp.resend_seconds'))->by('otp:phone:'.$phone),
                Limit::perHour(config('otp.per_phone_per_hour'))->by('otp:phone-hour:'.$phone),
                Limit::perHour(config('otp.per_ip_per_hour'))->by('otp:ip:'.$request->ip()),
            ];
        });

        // Checking codes: each code already allows only 5 tries; this only slows down scripted guessing.
        RateLimiter::for('otp-verify', fn (Request $request) => Limit::perMinute(10)->by('otp:verify:'.$request->ip()));
    }
}
