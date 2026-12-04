# docs/architecture — حافظه‌ی دائمی Backend الروشه

> در هر Session جدید اول این چهار فایل را بخوان، بعد فقط فایل‌های لازم Task.

| فایل | محتوا |
|---|---|
| `README.md` | همین راهنما + خلاصه‌ی Audit (Gate 0) |
| `ARCHITECTURE.md` | معماری **واقعی فعلی** سیستم (الان: فقط Frontend) |
| `DECISIONS.md` | تصمیم‌های تأییدشده (بدون دلیل تغییر نده) |
| `OPEN_QUESTIONS.md` | سؤال‌های باز؛ Blockingها با `[BLOCKING]` |
| `API.md` | Schema دیتابیس + قرارداد API (Gate 2) |

## وضعیت Gateها

| Gate | وضعیت |
|---|---|
| 0 — Audit | ✅ تأیید شد (2026-12-04)؛ سؤال‌های Blocking پاسخ گرفتند (D-08 تا D-23) |
| 1 — Architecture | ✅ تأیید شد (2026-12-04)؛ G1-01…G1-11 و D-24…D-34 |
| 2 — Data + API Contract | ✅ تأیید شد (2026-12-04)؛ G2-01…G2-11 و D-35 |
| 3 — Implementation | در حال انجام — مرحله‌ی ۱ ✅ (محتوا + Import + API عمومی + اتصال Frontend)؛ **مرحله‌ی ۲ ✅** (ورود OTP + Sanctum، ۳۵ تست)؛ **مرحله‌ی ۳ ✅** (`/me`، `/me/state`، انتقال یک‌باره‌ی داده‌ی محلی، پروفایل و عکس؛ ۴۹ تست)؛ **مرحله‌ی ۴ ✅** (کلمات من روی حساب، قفل ورود D-10، صف آفلاین؛ ۵۴ تست)؛ **مرحله‌ی ۵ ✅** (لایتنر، دورها با سقف روزانه، امتیاز و Streak روی سرور؛ ۶۳ تست)؛ بعدی: مرحله‌ی ۶ (پیشرفت درس و آزمون) |

## خلاصه‌ی Audit (Gate 0)

**Backend:** وجود ندارد. هیچ `composer.json`، `artisan`، فایل PHP، API یا دیتابیسی در پروژه نیست. پروژه git repository هم نیست.

**Frontend:** PWA با Preact 11 + Vite 8 + Tailwind 4 + vite-plugin-pwa، روتر hash، کاملاً آفلاین. جزئیات در `ARCHITECTURE.md`.

**محیط محلی (XAMPP):**
- PHP **8.0.30** — برای Laravel فعلی کافی نیست (نسخه‌های جدید Laravel دست‌کم PHP 8.2 لازم دارند). → OQ-01
- MariaDB **10.4.32** (نه MySQL)، Composer نصب است، Node 22.18 (خارج از PATH سیستم).
- اکستنشن‌های PHP موجود: pdo_mysql، pdo_sqlite، mbstring، openssl، curl، fileinfo، bcmath، zip، gd، intl **ندارد**.

**یافته‌هایی که با پرامپت/README فعلی تناقض دارند (گزارش، نه تغییر):**
1. **صدای واقعی وجود دارد.** `public/audio/` شامل ۱۰۱۷ فایل mp3 (حدود ۱۴MB) و `manifest.json` (متن عربی → id) است که با Fish TTS (`tools/tts-compare/bulk.mjs`) ساخته شده؛ `src/lib/speech.js` اول کلیپ را پخش می‌کند و فقط در نبود آن سراغ Web Speech API می‌رود. README و پرامپت می‌گویند «فایل صوتی واقعی وجود ندارد».
2. **هیچ قابلیتی پشت ورود نیست.** کلمات من، لایتنر، امتیاز، Streak و پروفایل همه برای مهمان در localStorage کار می‌کنند. «ورود» فقط UI است و شماره را در `sf:account` ذخیره می‌کند. پرامپت می‌گوید «قابلیت‌های شخصی نیازمند ورود هستند». → OQ-04
3. **ورود با Google در UI وجود ندارد**؛ فقط موبایل + OTP (فقط فرمت ایران `09xxxxxxxxx`).
4. مفهوم **Course** به‌عنوان موجودیت وجود ندارد: یک دوره‌ی واحد با ۳ سطح.
5. **Topic** در داده نیست؛ ۱۰ موضوع به‌صورت hard-code در `src/lib/data.js` (گروه‌بندی درس‌ها) تعریف شده.

**نکته‌های ایمنی:**
- `tools/tts-compare/.env` کلید API سرویس TTS دارد (محتوا خوانده نشد). در `.gitignore` هست و در دو zip ریشه‌ی پروژه (`shami-fars.zip`، `shami-fars-light.zip`) نیست (بررسی شد؛ فقط `.env.example`).
- پکیج `@fontsource-variable/noto-naskh-arabic` در `package.json` هست ولی طبق `docs/ux-redesign.md` دیگر استفاده نمی‌شود (حذف نشد؛ فقط ثبت شد).

## محیط Backend (Gate 3)

- **PHP:** `C:\php\8.3\php.exe` (8.3.35، intl، pdo_mysql، sqlite). PATH سیستم هنوز به `C:\xampp\php` (8.0.30) اشاره می‌کند؛ پس همه‌ی دستورها با مسیر کامل: `C:\php\8.3\php.exe artisan …`. (`C:\php83\` هم 8.3.35 است ولی sqlite/sodium ندارد.) Apache لازم نیست؛ `artisan serve`.
- **Laravel 13.45** در `backend/`؛ Composer 2.8 (`C:\composer\composer.phar`).
- **DB:** MariaDB 10.4.32؛ dev = `shami_fars`، تست = `shami_fars_testing` (در `phpunit.xml`). ستون JSON روی 10.4 = `LONGTEXT CHECK(json_valid)` (بررسی شد).
- **git:** `git init` در ریشه (D-09)؛ هنوز commit نشده. `*.zip` و `.claude/settings.local.json` به `.gitignore` اضافه شد.
- **ورود در توسعه:** کد ورود در `backend/storage/logs/laravel.log` نوشته می‌شود (خط `[sms] to 09…`)؛ پیامک واقعی بعد از انتخاب سرویس (D-19).
- **داده‌ی اولیه (هر دو insert-only؛ تکرارشان بی‌خطر است):** `C:\php\8.3\php.exe artisan content:import` (درس‌ها و واژه‌ها) و `C:\php\8.3\php.exe artisan places:import` (۳۱ استان و ۱۲۴۲ شهر از `src/data/iran-places.json`، D-41).
- **عکس پروفایل:** خصوصی روی `backend/storage/app/private/profile-photos/` (gitignored)؛ فقط از `GET /api/v1/me/photo` و فقط برای خود کاربر.
