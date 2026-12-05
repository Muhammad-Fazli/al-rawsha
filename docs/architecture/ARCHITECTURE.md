# ARCHITECTURE — وضعیت فعلی و معماری هدف

> بخش اول (§۱–۸): وضعیت **واقعی فعلی** (Gate 0). بخش دوم (§۹ به بعد): **معماری هدف** — Gate 1، پیشنهادی و منتظر تأیید؛ تا تأیید، کدی بر اساس آن نوشته نمی‌شود.

## ۱. نمای کلی

```text
lebanese-course.html ──(npm run data / scripts/extract-data.mjs)──> src/data/*.json
                                                                      │ (bundle، lazy-load)
                                                                      v
                       Preact PWA (static، آفلاین) ── state ──> localStorage (sf:*)
                                                     ── صدا ──> public/audio/*.mp3 → fallback Web Speech API
```

هیچ سرور، API، احراز هویت یا دیتابیسی وجود ندارد. Build خروجی static با `base: './'` است (از هر زیرپوشه، مثلاً XAMPP، کار می‌کند).

## ۲. Frontend

- **Stack:** Preact 11، Vite 8، Tailwind CSS 4 (`@tailwindcss/vite`)، vite-plugin-pwa 2 (Workbox generateSW)، lucide-preact. JavaScript (نه TypeScript).
- **روتر:** hash (`src/lib/router.js`)؛ صفحه‌ها code-split (`src/app.jsx`).
- **صفحه‌ها:** Home, Learn, Lesson, Grammar, Reading, Words, Topic, Verbs, Search, Saved (کلمات من), Word, Practice, Session (فلش‌کارت), Profile, Login (فقط UI).
- **Service Worker:** precache کل app shell و داده؛ runtime cache برای `/api/` (NetworkFirst — از قبل پیش‌بینی شده)، صدا (CacheFirst) و تصویر.

## ۳. داده‌ی آموزشی (از `src/data/`)

| مفهوم | منبع | تعداد | فیلدها |
|---|---|---|---|
| Level (سطح) | `meta.levels` | ۳ | `l`, `intro` |
| Lesson (درس/فصل) | `meta.levels[].lessons` + `lessons/l{1,2,3}.json` | ۳۰ (۱۰ در هر سطح) | `h` (شماره در سطح), `t`, `intro`, `secs` |
| Section (بخش درس) | `lessons/lN.json` | ۱۵۹ | `k`: `d` گفتگو (۶۴، `lines[{ar,fa}]`)، `g` گرامر (۷۵، `html` آماده)، `p` متن (۲۰)؛ `t` عنوان |
| Item (واژه/عبارت/جمله/فعل) | `items.json` | ۴۲۵۳ | `id`, `a` عربی, `m` معنی فارسی, `s` نوع, `l`, `h`, `e[]` مثال‌های عربی, `pl` جمع (۶۰), `p` الگوی فعل (۱۱۰) |
| نوع Item (`s`) | — | word ۳۲۴۳، idiom ۲۹۹، sentence ۴۷۹، verb ۲۳۲ | |
| Topic | hard-code در `src/lib/data.js` | ۱۰ | فقط گروه‌بندی درس‌ها |
| Course | — | وجود ندارد (یک دوره) | |

- هر Item دقیقاً به یک (سطح، درس) تعلق دارد.
- **شناسه‌ی Item:** `{l}{hh}{djb2(a|m|s) base36}` و در صورت برخورد، `x` اضافه می‌شود (۱۰۲ مورد). یعنی: تغییر متن عربی/معنی ⇒ id تغییر می‌کند؛ و پسوند `x` به ترتیب پردازش وابسته است. همه‌ی state کاربر و نام فایل‌های صوتی به این id وابسته‌اند.
- شناسه‌ی درس: جفت `(l, h)`؛ کلید state: `"l-h"`.

## ۴. صدا

- `public/audio/<voice>/<id>.mp3` — دو صدای لبنانی (`layla` پیش‌فرض، `rami`)، هرکدام ۱۰۱۱ کلیپ؛ ساخته‌شده با Edge TTS (Azure `ar-LB-LaylaNeural` / `ar-LB-RamiNeural`) با `tools/tts-compare/edge_bulk.py`. متن ورودی = اعراب لبنانی (`tashkeel/all.json`) + بازنویسی تلفظ (ق→ء، ث→ت، ذ→د، ظ→ض). کلیپ‌های قدیمی Fish در `tools/tts-compare/archive-fish/` بایگانی شده‌اند.
- انتخاب صدا در «تنظیمات» (`prefs.voice`، فقط روی دستگاه؛ به API ارسال نمی‌شود).
- ⚠️ Edge TTS یک endpoint غیررسمی است؛ برای تولید رسمی/تجاری باید به Azure Speech API رفت.
- `public/audio/manifest.json`: **متن عربی → id** (۱۰۱۱ ورودی). پخش بر اساس متن است، نه id.
- نبود کلیپ ⇒ Web Speech API (صدای `ar-LB` یا نزدیک‌ترین).

## ۵. State کاربر (localStorage، `src/lib/store.js`)

| کلید | ساختار | معنی |
|---|---|---|
| `sf:prefs` | `{ theme: system/light/dark, showFa, avatar }` | تنظیمات |
| `sf:progress` | `{ last: {l,h,s,at}, done: {"l-h": ts}, visited: {"l-h": true} }` | پیشرفت درس‌ها |
| `sf:saved` | `{ ids: {itemId: ts} }` | **کلمات من** (علاقه‌مندی) |
| `sf:srs` | `{ cards: {itemId: {b: 1..5, d: dueTs, r: reviews}} }` | **لایتنر** (در حال تمرین) |
| `sf:activity` | `{ days: {"YYYY-MM-DD": reviewCount} }` | روزهای فعال (پایه‌ی Streak) |
| `sf:score` | `{ total, awarded: {onceKey: ts} }` | امتیاز |
| `sf:account` | `{ phone, at }` | ورود نمایشی (بدون تأیید واقعی) |
| `sf:quiz` | `{ best: {"l-h": 0..100} }` | بهترین نمره‌ی آزمون هر درس |

## ۶. منطق دامنه که الان در Client است

- **لایتنر (SRS) — پیدا شد:** ۵ جعبه؛ فاصله‌ها `[0, 1, 3, 7, 16]` روز برای جعبه‌ی ۱..۵.
  - `know` ⇒ جعبه +۱ (حداکثر ۵)؛ `review` ⇒ جعبه همان (حداقل ۱)؛ `hard` ⇒ جعبه ۱ و ۱۰ دقیقه بعد.
  - اگر فاصله ۰ باشد ⇒ ۱۰ دقیقه بعد. «یادگرفته» = جعبه ≥ ۳.
  - افزودن به لایتنر ⇒ جعبه ۱، due همین الان.
- **آزمون درس (اضافه شد 2026-12-04):** بهترین نمره در `sf:quiz.best["l-h"]`؛ اولین قبولی (≥۷۰) +۱۰.
- **دسترسی گام‌ها (اضافه شد):** `src/lib/access.js` — بدون Backend هیچ‌کس اشتراک ندارد، پس از درس ۲ به بعد فقط مرور لغات باز است.
- **امتیاز:** درس تمام‌شده +۱۰ (یک‌بار برای هر درس)، واژه‌ای که اولین بار به جعبه ۳ برسد +۵ (یک‌بار)، پایان هر دور مرور (deck=due) +۵، پایان هر دور تمرین آزاد +۱۰ — **این دو آخری بدون محدودیت تکرار می‌شوند**. کاربران قدیمی: امتیاز اولیه یک‌بار از درس‌ها و واژه‌های یادگرفته ساخته می‌شود.
- **مرحله (رشد کاربر):** آستانه‌های ۰/۵۰/۱۵۰/۳۰۰/۵۰۰/۸۰۰ امتیاز (۶ مرحله). جدا از «سطح» دوره.
- **Streak:** تعداد روزهای پیاپی با فعالیت، تا امروز یا دیروز. «فعالیت» = هر ارزیابی کارت یا باز کردن/تمام کردن درس. تاریخ = **تاریخ محلی دستگاه** (بدون timezone ذخیره‌شده).
- **درصد دوره:** درس‌های تمام‌شده ÷ ۳۰.
- **ورود:** شماره‌ی ایران (`+98`، `0098`، `9…` → `09xxxxxxxxx`)، مرحله‌ی کد ۶ رقمی فقط ظاهری.

## ۷. Package‌ها

dependencies: `preact`, `lucide-preact`, `@fontsource-variable/noto-naskh-arabic` (ظاهراً بلااستفاده).
devDependencies: `vite`, `@preact/preset-vite`, `tailwindcss`, `@tailwindcss/vite`, `vite-plugin-pwa`.
فونت‌ها لوکال: IRANYekanX (تجاری؛ لایسنس باید وارد شود) و Tajrid (فایل‌های کاربر).

## ۸. ابزارهای جانبی

- `scripts/extract-data.mjs` — استخراج داده (`npm run data`).
- `scripts/make-icons.mjs` — آیکون‌های PWA.
- `tools/tts-compare/` — مقایسه و تولید TTS (Fish، Azure، Inworld، Edge)؛ خروجی نهایی در `public/audio/`.

---

# بخش دوم — معماری هدف (Gate 1، پیشنهادی)

> مبنا: D-01 تا D-23. پیشنهادهای این بخش با تأیید Gate 1 به DECISIONS.md (G1-xx) می‌روند.
> این بخش مفهومی است؛ Schema دقیق، ستون‌ها، Indexها و Request/Response در Gate 2 (`API.md`) می‌آیند.

## ۹. نمای کلی

```text
              ┌──────────── /  (Preact PWA — همین پروژه‌ی فعلی)
 کاربر ──────>│
              └──────────── /api/v1/*  ──>  backend/ (Laravel)  ──>  MySQL/MariaDB
 ادمین ──────────────────── /admin     ──>  Filament (داخل همان Laravel)
 Android (آینده) ────────── /api/v1/*  (Bearer Token)
```

- **ساختار پوشه:** Frontend سر جای فعلی؛ Laravel در `backend/` (D-09). یک git repo.
- **API:** REST و JSON، نسخه‌دار با پیشوند `/api/v1`. پاسخ‌ها با Laravel API Resources.
- **دامنه‌ها، Originها و همه‌ی Credentialها فقط از `.env`** (D-17).
- **پکیج‌های Backend (فقط این‌ها):** `laravel/sanctum` (رسمی، احراز هویت)، `laravel/socialite` (رسمی، Google)، `filament/filament` (D-16). Laravel Pint همراه Laravel هست. پکیج دیگری بدون دلیل ثبت‌شده نصب نمی‌شود.

## ۱۰. Moduleها (منطقی، نه package)

ساختار استاندارد Laravel: `Models/`، `Http/Controllers/Api/V1/`، `Http/Requests/`، `Http/Resources/`، `Policies/`، `Filament/`. کلاس سرویس (`app/Services/`) فقط جایی ساخته می‌شود که منطق واقعی دامنه هست:

| Module | مسئولیت | کلاس سرویس؟ |
|---|---|---|
| Auth | OTP موبایل، Google، خروج، اتصال روش دوم (D-14) | `OtpService` (تولید، هش، انقضا، تلاش‌ها) |
| Users | پروفایل، آواتار، تنظیمات | — |
| Content | سطح، درس، بخش، Item، موضوع؛ Import اولیه | `ContentImporter` |
| Access | تشخیص رایگان/پولی و دسترسی | — (یک Policy) |
| Learning | کلمات من، پیشرفت درس، فعالیت روزانه، Streak، امتیاز، مرحله | `ScoreService`، `ActivityService` (تاریخ تهران، Streak) |
| SRS | کارت‌های لایتنر، ثبت ارزیابی، دورها | `LeitnerScheduler` (همان الگوریتم فعلی، D-22) |
| Sync | انتقال یک‌باره‌ی داده‌ی محلی (D-11) | `LocalImportService` |
| Subscription | Plan، اشتراک کاربر (فعلاً اعطا از ادمین، D-18) | — |
| Payment | **فعلاً ساخته نمی‌شود** (D-18) | — |
| Audio | فعلاً فقط فایل‌های static Frontend (OQ-15) | — |
| Admin | Filament Resources برای محتوا، کاربران، اشتراک | — |

Repository Pattern، Interface و DTO اضافه ساخته نمی‌شود (پرامپت §۱۹).

## ۱۱. Entityها و رابطه‌ها (مفهومی)

### محتوا
```text
Level (۳) 1──* Lesson (۳۰) 1──* LessonSection (۱۵۹)
                  1──* Item (۴۲۵۳)
Topic (۱۰) *──* Lesson
```
- **Level:** شماره (۱..۳)، نام، intro.
- **Lesson:** سطح، شماره در سطح (`h`)، عنوان، intro، ترتیب. کلید عمومی سازگار با Frontend: `"{l}-{h}"`.
- **دسترسی گام‌ها (D-24):** برای هر درس، فهرست گام‌های رایگان (`free_steps`؛ پیش‌فرض: درس ۱ هر سطح = همه، بقیه = فقط `words`). گام‌ها: `words`، `lesson`، `flashcards`، `reverse`، `verbs`، `dictation`، `quiz` (D-25). قابل تغییر در پنل.
- **LessonSection:** درس، ترتیب، نوع (`dialogue` | `grammar` | `passage`)، عنوان، دسته‌ی گرامر (`g`)، **body به‌صورت JSON** بر اساس نوع: گفتگو `lines[{ar,fa}]`، گرامر `{html}`، متن `{ar,fa}`. خط‌های گفتگو Entity جدا نیستند (هیچ‌جا مستقل استفاده نمی‌شوند).
- **Item:** `public_id` منجمد (D-23)، درس، نوع (`word`/`idiom`/`sentence`/`verb`)، عربی، معنی، مثال‌ها (JSON، حداکثر ۲)، جمع، الگوی فعل، رتبه‌ی فراوانی (ترتیب فعلی). سطح از درس می‌آید.
- **Topic:** عنوان، آیکن، ترتیب و درس‌هایش. الان hard-code در `src/lib/data.js` است؛ طبق D-15 به DB می‌رود و در پنل قابل ویرایش است.
- Course: Entity نمی‌شود (فقط یک دوره داریم؛ پرامپت §۱۱).

### کاربر و یادگیری
```text
User 1──* SavedItem *──1 Item              (کلمات من — D-01)
User 1──* SrsCard *──1 Item                (لایتنر — D-01)
User 1──* SrsReview  (لاگ ارزیابی‌ها؛ هر کدام با client_event_id یکتا)
User 1──* StudyRound (دور مرور/تمرین؛ پایه‌ی امتیاز دور — D-20)
User 1──* LessonProgress *──1 Lesson       (visited / completed / آخرین بخش و زمان)
User 1──* ActivityDay  (تاریخ تهران، تعداد ارزیابی — D-21)
User 1──* ScoreEvent   (دفتر امتیاز؛ once_key یکتا برای امتیازهای یک‌باره)
User 1──* QuizResult *──1 Lesson   (نمره‌ی هر آزمون؛ بهترین نمره = بیشینه — D-31)
User 1──* Subscription *──0..1 Plan
OtpCode (بر اساس شماره، نه User)
```
- **User:** phone (یکتا، اختیاری)، google_id (یکتا، اختیاری)، email (از Google)، آواتار، تنظیمات (JSON: theme، showFa)، `panel_role` (D-42)، password (فقط برای کاربران پنل). حداقل یکی از phone/google_id یا (برای ادمین) email لازم است. **پیشنهاد G1-02:** دو ستون به‌جای جدول identity جدا، چون فقط دو روش ورود داریم.
- **امتیاز کل و مرحله** جدا ذخیره نمی‌شوند: کل = جمع ScoreEventها (در صورت نیاز یک ستون cache روی User)؛ مرحله از روی کل حساب می‌شود (همان آستانه‌های فعلی، D-02).
- **Streak** ذخیره نمی‌شود؛ از ActivityDayها حساب می‌شود (همان تعریف فعلی).
- **آخرین درس** = LessonProgress با جدیدترین `last_opened_at`.

### اشتراک
- **Plan:** نام، مدت (روز)، فعال/غیرفعال. **Subscription:** کاربر، plan (اختیاری)، شروع، پایان، منبع (فعلاً `admin`، بعداً `payment`)، ادمینِ اعطاکننده.
- «اشتراک فعال» = اشتراکی که زمان حال بین شروع و پایان آن است.
- **Payment** در این فاز Entity و Migration ندارد. وقتی درگاه انتخاب شد اضافه می‌شود و فقط Subscription می‌سازد (Subscription جدا از Payment — پرامپت §۱۶).

## ۱۲. مرز Public / Authenticated

| | مهمان | کاربر واردشده |
|---|---|---|
| فهرست سطح‌ها، درس‌ها (عنوان، intro، عنوان بخش‌ها، وضعیت قفل) و موضوع‌ها | ✅ | ✅ |
| گام‌های رایگان درس (درس ۱ هر سطح: همه؛ بقیه: مرور لغات) | ✅ | ✅ |
| بقیه‌ی گام‌ها (درس‌نامه، فلش‌کارت، تمرین‌ها، آزمون) | ❌ (قفل، قابل دیدن) | فقط با اشتراک فعال |
| Itemها: معنی، مثال، تلفظ، جستجو، جزئیات واژه | ✅ همیشه (D-13) | ✅ |
| کلمات من، لایتنر و فلش‌کارت، پیشرفت، امتیاز، Streak، پروفایل، تنظیمات | ❌ ⇒ ورود ⇒ ادامه‌ی همان اقدام (D-10) | ✅ |

- **مالکیت داده:** همه‌ی مسیرهای `/me/*` کاربر را فقط از Session/Token می‌گیرند؛ هیچ `user_id` از Client پذیرفته نمی‌شود (پرامپت §۲۰). Filament فقط برای کاربران دارای `panel_role` (D-42).
- **قفل محتوا:** یک Policy واحد (`LessonPolicy@useStep`): گام رایگان آن درس ⇒ همه؛ بقیه ⇒ کاربر واردشده + اشتراک فعال. Frontend همین قانون را فعلاً در `src/lib/access.js` دارد. پاسخ محتوای قفل: `401` برای مهمان، `403` با کد خطای `subscription_required` برای کاربر بدون اشتراک.
- **دیتاست Itemها برای جستجوی آفلاین:** رفتار فعلی حفظ می‌شود: کل Itemها (عمومی‌اند) یک‌جا با نسخه/ETag دانلود و در Client جستجو می‌شوند. API جستجوی سروری فقط اگر لازم شد.

## ۱۳. احراز هویت (Sanctum)

- **وب (PWA):** Sanctum SPA (کوکی Session + CSRF) وقتی PWA و API هم‌سایت‌اند؛ در توسعه هم صادق است (`localhost:5173` و `localhost:8000`). **Android و کلاینت‌های غیرمرورگری:** Sanctum Personal Access Token. هر دو با یک middleware (`auth:sanctum`) و همان endpointها (D-17). اگر Production هم‌سایت نبود، وب هم به Token می‌رود، بدون تغییر API.
- **OTP موبایل (D-19):** درخواست کد ⇒ کد ۶ رقمی، **هش‌شده** ذخیره می‌شود؛ انقضا و فاصله‌ی ارسال مجدد ۱۲۰ ثانیه (همان `RESEND_SECONDS` در UI فعلی)؛ حداکثر ۵ تلاش؛ Rate limit بر اساس شماره و IP با RateLimiter خود Laravel. تأیید ⇒ اگر کاربری با این شماره نیست، ساخته می‌شود ⇒ ورود. ارسال پیامک پشت یک Notification Channel؛ در توسعه `log`.
- **Google (D-07، D-14):** Socialite با redirect/callback برای وب؛ ورود یا ساخت کاربر با `google_id`. اتصال: کاربر واردشده همان مسیر را در حالت «اتصال» طی می‌کند؛ اگر آن Google یا شماره به حساب دیگری وصل بود ⇒ خطا، بدون ادغام خودکار. (Android آینده: تأیید ID Token گوگل در Backend؛ بعداً.)
- **ادمین:** ورود Filament با ایمیل + رمز (G1-05) برای کاربران دارای `panel_role` (`admin` یا `native`، D-42). پنل فارسی و راست‌به‌چپ است (`config/admin.php`)؛ زبان API تغییر نمی‌کند. ساخت/لغو دسترسی: `php artisan panel:user`.
- **بازگشت به اقدام (D-10):** Frontend قبل از رفتن به صفحه‌ی ورود، اقدام را (مسیر + نوع + شناسه) در `sessionStorage` نگه می‌دارد و بعد از ورود اجرا می‌کند. Backend نقشی ندارد.

## ۱۴. منطق دامنه روی سرور (Client فقط اقدام می‌فرستد)

```text
Client Action → Form Request (Validation) → Policy → Service (Business Rule) → DB → Resource
```
- **ارزیابی کارت:** `{item, grade: know|review|hard, round_id, client_event_id, at}` ⇒ `LeitnerScheduler` جعبه و زمان مرور بعدی را حساب می‌کند (D-22) ⇒ SrsReview + SrsCard + ActivityDay(+۱) ⇒ اگر کارت اولین بار به جعبه‌ی ۳ رسید: ScoreEvent `word:{id}` (+۵، یک‌بار).
- **پایان دور:** `round_id` ⇒ اگر سرور دست‌کم یک ارزیابی با این round ثبت کرده و سقف روزانه (D-34) پر نشده ⇒ ScoreEvent (+۵ مرور، +۱۰ تمرین). تکرار همان round ⇒ امتیاز ندارد.
- **آزمون:** نمره را **سرور** از روی پاسخ‌ها حساب می‌کند (سؤال‌ها در Client ساخته و پاسخ‌ها در سرور با Itemها تطبیق داده می‌شوند — `API.md` §۳.۷) ⇒ QuizResult ⇒ اولین نمره‌ی ≥۷۰ ⇒ ScoreEvent `quiz:{l-h}` (+۱۰، یک‌بار).
- **پایان درس:** ScoreEvent `lesson:{l-h}` (+۱۰، یک‌بار) + completed + ActivityDay. برگرداندن درس به «تمام‌نشده» امتیاز را پس نمی‌گیرد (رفتار فعلی).
- **باز کردن درس:** LessonProgress (visited، آخرین بخش) + ActivityDay.
- **تاریخ همه‌ی روزها:** `Asia/Tehran` (D-21)؛ زمان‌ها در DB به UTC.
- **Idempotency:** همه‌ی اقدام‌های قابل تکرار `client_event_id` (UUID) دارند؛ ارسال دوباره نتیجه‌ی قبلی را برمی‌گرداند. این پایه‌ی صف آفلاین و Sync است.

## ۱۵. Import محتوا (D-06، D-15، D-23)

- منبع Import: **JSONهای `src/data/`** (خروجی فعلی `npm run data`)، نه مستقیم HTML؛ چون idهای منجمد (D-23) همان‌جا هستند و استخراج دوباره لازم نیست. موضوع‌ها از `TOPICS` در `src/lib/data.js` می‌آیند.
- دستور Artisan `content:import`: upsert بر اساس کلید طبیعی (`public_id`، `(level, h)`، ترتیب بخش) ⇒ تکرارپذیر، بدون duplicate، بدون حذف.
- **حالت پیش‌فرض فقط «افزودن موارد جدید»** است: رکوردی که ادمین ویرایش کرده هرگز بازنویسی نمی‌شود؛ بازنویسی فقط با گزینه‌ی صریح و فقط روی محیط توسعه (پیشنهاد G1-06).
- `free_steps` درس‌ها هنگام Import: درس ۱ هر سطح = همه‌ی گام‌ها، بقیه = `["words"]` (D-24).
- `lebanese-course.html` و `npm run data` بعد از Import اولیه فقط تاریخچه‌اند؛ تا Frontend به API وصل نشده دست نمی‌خورند.

## ۱۶. مسیر انتقال Frontend (مرحله‌ای — پرامپت §۲۶ و §۲۷)

| مرحله | Backend | Frontend | localStorage |
|---|---|---|---|
| ۱ | محتوا + Import + API عمومی | `src/lib/api.js`؛ داده‌ی محتوا از API با fallback به bundle | بدون تغییر |
| ۲ | OTP + Sanctum | ورود واقعی؛ `sf:account` کنار می‌رود | بدون تغییر |
| ۳ ✅ | `/me` + انتقال محلی (D-11) + پروفایل (D-36…D-41) | بعد از اولین ورود: «پیشرفت این دستگاه به حسابت منتقل شود؟» ⇒ یک درخواست idempotent؛ فرم «مشخصات من» و عکس | بعد از موفقیت: cache وضعیت سرور برای همان کاربر؛ نسخه‌ی قبلی در `sf:backup` می‌ماند |
| ۴ ✅ | کلمات من | قفل ورود (D-10) + اتصال به API؛ مهمان ⇒ ورود ⇒ همان واژه ذخیره می‌شود | cache + صف آفلاین `sf:outbox` |
| ۵ ✅ | لایتنر + دورها + امتیاز + Streak | Session، Practice و Profile به API؛ مهمان: فقط فلش‌کارت درس رایگان، بدون ذخیره | همان |
| ۶ ✅ | پیشرفت درس + آزمون | Lesson، Exercise (آزمون) و Home | همان |
| ۷ | قفل درس پولی + اشتراک | نمایش قفل؛ محتوای درس فقط از API؛ **حذف `lessons/*.json` از bundle** | محتوای درس‌های در دسترس در کش SW |
| ۸ | Google + اتصال | دکمه‌ی Google در ورود و پروفایل | — |
| ۹ | Filament | — | — |

- **وضعیت مرحله‌ی ۱ (2026-12-04، انجام شد):**
  - `VITE_API_URL` (فقط از `.env.*` Vite؛ نمونه در `.env.example`) ⇒ Itemها از `/items` و درس‌نامه از `/lessons/{l-h}/sections`. هر خطا (شبکه، API خاموش، 401/403) ⇒ همان داده‌ی bundle. بدون `VITE_API_URL` (build فعلی production) ⇒ رفتار قبلی، بدون درخواست شبکه.
  - درس‌نامه‌ی قفل اصلاً درخواست نمی‌شود. `meta.json` (فهرست درس‌ها) و ترجمه‌ی مثال‌ها در صفحه‌ی واژه (`Word.jsx` ← `loadLevel`) هنوز از bundle می‌آیند؛ هر دو در مرحله‌ی ۷ (حذف درس‌نامه از bundle) جابه‌جا می‌شوند.
  - CORS: فقط Originهای `CORS_ALLOWED_ORIGINS` در `.env` Backend.
- **وضعیت مرحله‌ی ۲ (2026-12-04، انجام شد):**
  - Backend: `POST /auth/otp`، `POST /auth/otp/verify` (Session برای وب، Token با `device_name`)، `POST /auth/logout`، `GET /me`؛ جدول `otp_codes` و ستون‌های ورود روی `users`.
  - Frontend: `src/lib/auth.js`؛ صفحه‌ی ورود به API وصل است؛ `sf:account` فقط cache جلسه‌ی سرور است و در شروع برنامه با `/me` به‌روز می‌شود (401 ⇒ خارج‌شده). خروج اول روی سرور، بعد محلی.
  - هنوز هیچ قابلیتی پشت ورود قفل نشده و داده‌ی یادگیری همان localStorage است (مرحله‌های ۳ تا ۶).
- هر مرحله: endpoint ⇒ تست ⇒ Frontend ⇒ بررسی (پرامپت §۲۶). ترتیب ۸ و ۹ قابل جابه‌جایی است.
- **آفلاین برای کاربر واردشده:** اقدام‌ها اول در UI اعمال و در صف محلی (`sf:outbox`) با `client_event_id` ذخیره می‌شوند؛ با برگشت اینترنت ارسال و با پاسخ سرور هماهنگ می‌شوند. سرور مرجع نهایی است.
- **خروج از حساب:** cache شخصی از دستگاه پاک می‌شود.
- **کاربر فعلی که هنوز وارد نشده:** داده‌ی محلی‌اش حذف نمی‌شود؛ فقط تا ورود، قابلیت‌های شخصی برایش قفل است (D-10، D-11).

## ۱۷. ایمنی داده و تست

- روی DB واقعی هیچ `migrate:fresh` / `db:wipe` / `truncate` اجرا نمی‌شود (پرامپت §۱۳). Migrationها فقط افزایشی‌اند.
- تست‌ها روی دیتابیس جدای `testing` اجرا می‌شوند (MariaDB محلی؛ پیشنهاد: `shami_fars_testing`) و `RefreshDatabase` فقط همان‌جا.
- نسخه‌ی Laravel و سازگاری آن با MariaDB 10.4 هنگام نصب بررسی می‌شود؛ اگر ناسازگار بود ⇒ STOP و گزارش.
