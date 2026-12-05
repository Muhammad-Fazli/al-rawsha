<?php

namespace App\Filament\Support;

use App\Models\User;
use App\Support\LearnerOverview;
use App\Support\Shamsi;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** CSV of learners for the admin list (D-46): UTF-8 with a BOM so Excel shows Persian, dates in Shamsi. */
final class LearnerExport
{
    private const BOM = "\xEF\xBB\xBF";

    private const CHUNK_SIZE = 500;

    private const HEADERS = [
        'شناسه', 'نام', 'نام خانوادگی', 'تلفن', 'ایمیل', 'استان', 'شهر', 'سال تولد', 'ثبت‌نام', 'آخرین ورود',
        'آخرین روز فعالیت', 'درس‌های کامل‌شده', 'امتیاز کل', 'کلمه‌های ذخیره‌شده', 'کارت‌های لایتنر', 'پایان اشتراک',
    ];

    /** @param  Builder<User>  $learners  the users query, with the LearnerOverview columns */
    public static function download(Builder $learners): StreamedResponse
    {
        $filename = 'learners-'.Shamsi::format(now(), 'yyyy-MM-dd').'.csv';

        return response()->streamDownload(function () use ($learners) {
            $out = fopen('php://output', 'w');
            fwrite($out, self::BOM);
            fputcsv($out, self::HEADERS);

            $learners->chunkById(self::CHUNK_SIZE, function ($chunk) use ($out) {
                $chunk->each(fn (User $learner) => fputcsv($out, self::row($learner)));
            }, 'users.id', 'id');

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return list<mixed> */
    private static function row(User $learner): array
    {
        return [
            $learner->id,
            $learner->first_name,
            $learner->last_name,
            $learner->phone,
            $learner->email,
            $learner->province?->name,
            $learner->city?->name,
            $learner->birth_year,
            Format::moment($learner->created_at),
            Format::moment($learner->last_login_at),
            Format::moment($learner->getAttribute(LearnerOverview::LAST_ACTIVE_DAY), Shamsi::DATE),
            $learner->getAttribute(LearnerOverview::COMPLETED_LESSONS),
            $learner->getAttribute(LearnerOverview::TOTAL_SCORE),
            $learner->getAttribute(LearnerOverview::SAVED_WORDS),
            $learner->getAttribute(LearnerOverview::LEITNER_CARDS),
            Format::moment($learner->getAttribute(LearnerOverview::ACCESS_ENDS_AT)),
        ];
    }
}
