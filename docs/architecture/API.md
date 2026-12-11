# API.md — Data + API Contract (Gate 2)

> وضعیت: **✅ تأییدشده در Gate 2** (2026-12-04). مبنا: D-01…D-35، G1-01…G1-11، `ARCHITECTURE.md` §۹–۱۷.
> پیشنهادهای فنی این فایل با برچسب **G2-xx** آمده‌اند و با تأیید Gate 2 به `DECISIONS.md` می‌روند.
> تغییر این قرارداد فقط با ثبت تصمیم جدید در `DECISIONS.md`.

## ۰. قراردادهای کلی

| موضوع | قرارداد |
|---|---|
| پایه | `/api/v1`، فقط JSON (`Accept: application/json`) |
| بدنه‌ی پاسخ موفق | `{ "data": … }` (API Resources لاراول)؛ فهرست‌ها بدون صفحه‌بندی، چون حجم‌شان کوچک و ثابت است |
| زمان | ISO 8601 به UTC (`2026-12-04T09:30:00Z`)؛ در DB هم UTC |
| «روز» | رشته‌ی `YYYY-MM-DD` در تقویم **Asia/Tehran** (D-21) |
| شناسه‌ی درس | `"{l}-{h}"` مثل `"2-5"` (همان کلید فعلی Frontend) |
| شناسه‌ی Item | `public_id` منجمد (D-23)، مثل `"206dzn197"`؛ id عددی DB بیرون نمی‌رود (G2-01) |
| مالکیت | مسیرهای `/me/*` کاربر را فقط از Session/Token می‌گیرند؛ هیچ `user_id` در هیچ Request پذیرفته نمی‌شود |
| Idempotency | هر اقدام قابل تکرار `client_event_id` (UUID v4) دارد؛ تکرار ⇒ همان پاسخ قبلی با `200` و بدون اثر دوباره (G1-08) |
| زمان اقدام آفلاین | فیلد اختیاری `at`؛ پذیرفته فقط اگر بین «۷ روز پیش» و «اکنون» باشد، وگرنه زمان سرور (G2-02) |

### شکل خطا (G2-03)

```json
{ "message": "برای این گام اشتراک لازم است.", "code": "subscription_required" }
```

| HTTP | `code` | کی |
|---|---|---|
| 401 | `unauthenticated` | مسیر نیازمند ورود، بدون Session/Token |
| 403 | `subscription_required` | گام پولی درس برای کاربر واردشده‌ی بدون اشتراک فعال |
| 403 | `forbidden` | بقیه‌ی رد Policy |
| 404 | `not_found` | درس/Item ناموجود |
| 409 | `already_linked` | آن Google یا شماره به حساب دیگری وصل است (D-14) |
| 422 | `validation_failed` | به‌اضافه‌ی `errors: { field: [پیام فارسی] }` |
| 422 | `otp_invalid` / `otp_expired` | کد اشتباه / منقضی؛ با `attempts_left` |
| 429 | `too_many_requests` | Rate limit؛ با `retry_after` (ثانیه) و هدر `Retry-After` |

پیام‌ها فارسی‌اند و Frontend می‌تواند مستقیم نشانشان دهد؛ منطق Frontend فقط روی `code` تصمیم می‌گیرد.

---

## ۱. Schema دیتابیس (MariaDB 10.4، InnoDB، utf8mb4_unicode_ci)

> کلید اصلی همه‌ی جدول‌ها `id BIGINT UNSIGNED` مگر جایی که ذکر شده. `timestamps` = `created_at`, `updated_at`.
> طول ستون‌ها از داده‌ی واقعی اندازه گرفته شد (بیشترین طول: عربی ۸۱، معنی ۱۰۲، مثال ۱۳۰، جمع ۱۹، الگوی فعل ۵۲، id ۱۰، HTML گرامر ۵۰۰۰ کاراکتر).
> ستون JSON در MariaDB یعنی `LONGTEXT` با `CHECK (JSON_VALID)` — Laravel خودش همین را می‌سازد.

### ۱.۱ محتوا

**`levels`**
| ستون | نوع | نکته |
|---|---|---|
| number | TINYINT UNSIGNED | **unique**؛ ۱..۳ |
| title | VARCHAR(100) | |
| intro | TEXT NULL | |
| status | ENUM('draft','published','hidden') | پیش‌فرض ستون `published` (Import)؛ ساخته‌شده در پنل ⇒ `draft` (D-44) |
| timestamps | | |

**`lessons`**
| ستون | نوع | نکته |
|---|---|---|
| level_id | FK → levels | `restrictOnDelete` |
| number | TINYINT UNSIGNED | شماره‌ی درس در سطح (`h`)؛ **کلید پایدار** (`key`)، با جابه‌جایی عوض نمی‌شود (D-44) |
| position | SMALLINT UNSIGNED | ترتیب نمایش در سطح؛ فقط با کشیدن در پنل (D-44) |
| title | VARCHAR(150) | |
| intro | TEXT NULL | |
| free_steps | JSON | فهرست گام‌های رایگان (D-24)؛ Import: درس ۱ ⇒ همه‌ی گام‌ها، بقیه ⇒ `["words"]` |
| status | ENUM | مثل `levels` |
| timestamps | | |
| | | **unique (level_id, number)** |

**`lesson_sections`**
| ستون | نوع | نکته |
|---|---|---|
| lesson_id | FK → lessons | `cascadeOnDelete` |
| position | SMALLINT UNSIGNED | ترتیب بخش (۰ از اول) |
| type | ENUM('dialogue','grammar','passage') | داده‌ی فعلی: `d`/`g`/`p` |
| title | VARCHAR(150) | |
| grammar_cat | TINYINT UNSIGNED NULL | فیلد `g` فعلی: شماره‌ی دسته‌ی گرامر (۰..۴ در `GRAMMAR_CATS`) — G3-01 |
| body | JSON | dialogue: `{"lines":[{"ar","fa"}]}`، grammar: `{"html"}`، passage: `{"ar","fa"}` |
| status | ENUM | مثل `levels` |
| timestamps | | |
| | | **unique (lesson_id, position)** |

**`items`**
| ستون | نوع | نکته |
|---|---|---|
| public_id | VARCHAR(16) | **unique**؛ هرگز تغییر نمی‌کند (D-23) |
| lesson_id | FK → lessons NULL | `restrictOnDelete`؛ خالی = کلمه‌ی بی‌درس (D-52) |
| level_id | FK → levels NULL | `restrictOnDelete`؛ فقط برای کلمه‌ی بی‌درس (سطح کلمه‌ی درسی همان سطح درس است) |
| topic_id | FK → topics NULL | `nullOnDelete`؛ موضوع کلمه/فعل (D-52) |
| kind | ENUM('word','idiom','sentence','verb') | |
| arabic | VARCHAR(255) | |
| meaning | VARCHAR(255) | |
| examples | JSON NULL | آرایه‌ی رشته، حداکثر ۲ |
| example_translations | JSON NULL | ترجمه‌ی فارسی مثال‌ها، موازی `examples` (`ef`؛ ممکن است کوتاه‌تر باشد) |
| plural | VARCHAR(64) NULL | |
| verb_pattern | VARCHAR(128) NULL | الگوی حرف اضافه (`p`) |
| rank | INT UNSIGNED | ترتیب فعلی (فراوانی) |
| position | INT UNSIGNED | ترتیب دستی در درس (D-44)؛ Import = rank |
| image_path | VARCHAR(255) NULL | عکس کارت (WebP روی دیسک `content.images`) |
| status | ENUM | مثل `levels` |
| timestamps | | |
| | | **index (lesson_id, kind)**، index (rank)، index (lesson_id, position) |

**`topics`** — `slug VARCHAR(50) unique` (داده‌ی فعلی slug ندارد؛ Import می‌سازد: `t1`…`t10` به ترتیب فعلی)، `title VARCHAR(100)`، `icon VARCHAR(50)`، `position SMALLINT`، `status` (مثل `levels`)، timestamps.
موضوع‌ها از درس‌ها مستقل‌اند (D-52): هر کلمه/فعل با `items.topic_id` به یک موضوع می‌رسد؛ جدول `lesson_topic` حذف شد.

**`content_drafts`** — تغییر منتشرنشده‌ی یک ردیف منتشرشده (D-43): `draftable` (morph: `level`/`lesson`/`lesson_section`/`item`/`topic`)، `payload JSON` (فقط فیلدهای تغییرکرده)، `user_id`؛ **unique (draftable_type, draftable_id)**.
**`content_revisions`** — تاریخچه: `revisionable` (morph)، `action` (`created`/`updated`/`draft_saved`/`draft_discarded`/`published`/`hidden`/`restored`/`reordered`)، `changes JSON` (`{فیلد: [قبل، بعد]}`)، `user_id`، `created_at`.

**`content_proposals`** — پیشنهاد اصلاح نیتیو (D-45): `proposable` (morph: `item`/`lesson_section`/`lesson`)، `kind` (`edit`/`reorder`)، `original JSON` (مقدار هنگام پیشنهاد)، `proposed JSON` (ویرایش: `{فیلد: مقدار}`؛ ترتیب: `{"items": [id…]}`)، `note`، `status` (`pending`/`approved`/`rejected`)، `user_id` (نیتیو)، `reviewer_id`، `review_note`، `reviewed_at`.

> API عمومی فقط ردیف‌های `published` را نشان می‌دهد (درس پنهان ⇒ `404`)؛ داده‌ی کاربران روی ردیف پنهان می‌ماند (D-44).

> Course، Audio و Payment جدول ندارند (پرامپت §۱۱، OQ-15، G1-10).

### ۱.۲ کاربر و احراز هویت

**`users`**
| ستون | نوع | نکته |
|---|---|---|
| name | VARCHAR(100) NULL | |
| phone | VARCHAR(11) NULL | **unique**؛ همیشه نرمال‌شده `09xxxxxxxxx` |
| phone_verified_at | TIMESTAMP NULL | |
| google_id | VARCHAR(64) NULL | **unique** (G1-02) |
| email | VARCHAR(191) NULL | **unique**؛ از Google یا ایمیل ادمین |
| avatar | VARCHAR(32) | پیش‌فرض `'arch'` (کلید آواتارهای فعلی) |
| settings | JSON NULL | `{"theme":"system|light|dark","showFa":true}` |
| first_name, last_name | VARCHAR(50) NULL | D-36 |
| photo_path | VARCHAR NULL | فایل خصوصی روی دیسک `local` (`profile-photos/…webp`)؛ هرگز در خروجی API نیست (D-37) |
| province_id, city_id | FK NULL → provinces / cities (`nullOnDelete`) | D-38 |
| birth_year | SMALLINT NULL | سال شمسی (D-39) |

**`provinces`** (`name` unique) و **`cities`** (`province_id`، `code` unique = کد تقسیمات کشوری، `name`) — از `places:import` (D-41).
| panel_role | VARCHAR(16) NULL، index | `admin` \| `native`؛ NULL = زبان‌آموز (D-42، جای `is_admin` G1-05) |
| password | VARCHAR(255) NULL | فقط ادمین |
| remember_token | | استاندارد لاراول |
| last_login_at | TIMESTAMP NULL | با هر ورود موفق OTP ثبت می‌شود؛ فقط برای ادمین (D-46) |
| timestamps | | |

قانون (در کد، نه DB): کاربر عادی دست‌کم یکی از `phone`/`google_id` را دارد؛ ادمین `email` + `password`.

**`otp_codes`**
| ستون | نوع | نکته |
|---|---|---|
| phone | VARCHAR(11) | |
| purpose | ENUM('login','link') | |
| code_hash | VARCHAR(255) | `Hash::make` — کد خام هیچ‌جا ذخیره یا لاگ نمی‌شود (جز driver `log` در توسعه) |
| attempts | TINYINT UNSIGNED | پیش‌فرض ۰؛ سقف ۵ |
| expires_at | TIMESTAMP | +۱۲۰ ثانیه (G1-04) |
| consumed_at | TIMESTAMP NULL | |
| ip | VARCHAR(45) NULL | |
| timestamps | | |
| | | **index (phone, purpose, created_at)** |

کدهای مصرف‌شده یا منقضی با `model:prune` روزانه پاک می‌شوند (فقط همین جدول؛ داده‌ی کاربر نیست).

جدول‌های استاندارد لاراول هم ساخته می‌شوند: `sessions`، `cache`، `jobs`، `personal_access_tokens` (Sanctum)، `password_reset_tokens` (فقط ادمین).

### ۱.۳ یادگیری (همه با `user_id` FK → users، `cascadeOnDelete`)

**`saved_items`** — کلمات من (D-01)
`user_id`، `item_id` FK، `created_at`؛ **PK (user_id, item_id)**.

**`recent_items`** — اخیراً دیده شده (G3-25)
`user_id`، `item_id` FK، `viewed_at`؛ **PK (user_id, item_id)**؛ حداکثر ۲۰ ردیف برای هر کاربر (قدیمی‌ترین‌ها پاک می‌شوند).

**`srs_cards`** — لایتنر
| ستون | نوع | نکته |
|---|---|---|
| user_id, item_id | FK | **unique (user_id, item_id)** |
| box | TINYINT UNSIGNED | ۱..۵ |
| due_at | TIMESTAMP | |
| reviews | INT UNSIGNED | |
| learned_at | TIMESTAMP NULL | اولین رسیدن به جعبه‌ی ۳ |
| timestamps | | **index (user_id, due_at)** |

**`study_rounds`** — دور مرور/تمرین (پایه‌ی امتیاز دور، D-20)
| ستون | نوع | نکته |
|---|---|---|
| user_id | FK | |
| uuid | CHAR(36) | ساخت Client؛ **unique (user_id, uuid)** |
| deck | ENUM('due','lesson','saved','level') | همان decks فعلی |
| kind | ENUM('review','practice') | `due` ⇒ review، بقیه ⇒ practice |
| lesson_id | FK NULL | فقط deck=lesson |
| level_number | TINYINT NULL | فقط deck=level |
| reviews_count | SMALLINT UNSIGNED | با هر ارزیابی +۱ |
| finished_at | TIMESTAMP NULL | |
| points | TINYINT UNSIGNED | ۰ اگر سقف پر بوده |
| timestamps | | |

**`srs_reviews`** — لاگ ارزیابی‌ها
| ستون | نوع | نکته |
|---|---|---|
| user_id, item_id | FK | |
| study_round_id | FK NULL | `nullOnDelete` |
| client_event_id | CHAR(36) | **unique (user_id, client_event_id)** |
| grade | ENUM('know','review','hard') | |
| box_before, box_after | TINYINT UNSIGNED | |
| points | TINYINT UNSIGNED | امتیاز «یادگرفته» همین ارزیابی (G3-19) |
| reviewed_at | TIMESTAMP | |
| day | DATE | روز تهران |
| created_at | | **index (user_id, day)** |

**`lesson_progress`**
`user_id`، `lesson_id` FK، `last_section SMALLINT UNSIGNED`، `last_opened_at TIMESTAMP`، `completed_at TIMESTAMP NULL`، timestamps؛ **unique (user_id, lesson_id)**، index (user_id, last_opened_at).
(«آخرین درس» = جدیدترین `last_opened_at`؛ «دیده‌شده» = وجود ردیف.)

**`activity_days`**
`user_id`، `day DATE`، `reviews SMALLINT UNSIGNED` (پیش‌فرض ۰)؛ **PK (user_id, day)**. Streak از روی همین حساب می‌شود (G1-07).

**`quiz_results`**
| ستون | نوع | نکته |
|---|---|---|
| user_id, lesson_id | FK | |
| client_event_id | CHAR(36) | **unique (user_id, client_event_id)** |
| score | TINYINT UNSIGNED | ۰..۱۰۰ |
| correct, total | TINYINT UNSIGNED | |
| source | ENUM('app','import') | |
| created_at | | **index (user_id, lesson_id, score)** |

**`score_events`** — دفتر امتیاز (G1-07)
| ستون | نوع | نکته |
|---|---|---|
| user_id | FK | |
| reason | ENUM('lesson','word','quiz','review_round','practice_round') | |
| points | SMALLINT UNSIGNED | |
| once_key | VARCHAR(64) | `lesson:2-5`، `word:206dzn197`، `quiz:2-5`، `round:{uuid}`؛ **unique (user_id, once_key)** |
| day | DATE | روز تهران؛ برای سقف روزانه |
| created_at | | **index (user_id, reason, day)** |

**`local_imports`** — انتقال یک‌باره (D-11)
`user_id`، `import_id CHAR(36)` (ساخت Client، یکی برای هر دستگاه)، `summary JSON`، `created_at`؛ **unique (user_id, import_id)**.

### ۱.۴ اشتراک

**`plans`** — `name VARCHAR(100)`، `duration_days SMALLINT UNSIGNED`، `price_toman INT UNSIGNED NULL` (فقط نمایشی، D-46)، `is_active BOOLEAN` (پلن غیرفعال اعطا نمی‌شود)، timestamps. حذف ندارد.

**`subscriptions`**
| ستون | نوع | نکته |
|---|---|---|
| user_id | FK | |
| plan_id | FK NULL | `nullOnDelete` |
| starts_at, ends_at | DATETIME | فعال ⇔ `starts_at ≤ now < ends_at`؛ اعطای جدید از پایان دسترسی فعلی شروع می‌شود (D-46) |
| source | ENUM('admin','payment') | فعلاً فقط admin (D-18) |
| granted_by | FK NULL → users | ادمین اعطاکننده |
| note | VARCHAR(255) NULL | |
| revoked_at, revoked_by | TIMESTAMP NULL، FK NULL → users | لغو: `ends_at` = اکنون (یا `starts_at` برای تمدید در صف)؛ ردیف می‌ماند |
| timestamps | | **index (user_id, ends_at)** |

### ۱.۵ رابطه‌ها (Eloquent)

```text
Level hasMany Lesson · Lesson belongsTo Level, hasMany LessonSection, hasMany Item, belongsToMany Topic
User hasMany SavedItem, SrsCard, SrsReview, StudyRound, LessonProgress, ActivityDay, QuizResult, ScoreEvent, Subscription, LocalImport
SrsCard/SavedItem/SrsReview belongsTo Item · StudyRound hasMany SrsReview · Subscription belongsTo Plan
```

---

## ۲. قرارداد دسترسی به محتوا (D-24، D-25، D-33)

گام‌ها: `words`، `lesson`، `flashcards`، `reverse`، `verbs`، `dictation`، `quiz`.

```text
LessonPolicy@useStep(?User, Lesson, step):
  step ∈ lesson.free_steps            ⇒ مجاز (مهمان هم)
  مهمان                               ⇒ 401 unauthenticated
  اشتراک فعال                         ⇒ مجاز
  وگرنه                               ⇒ 403 subscription_required
```

- **Itemها همیشه عمومی‌اند** (D-13). پس سؤال‌های تمرین و آزمون مثل امروز در Client از Itemها ساخته می‌شوند و سرور سؤال نمی‌سازد. قفل روی دو چیز اعمال می‌شود: **(۱) محتوای درس‌نامه** (`/lessons/{key}/sections`) و **(۲) ثبت هر نتیجه** (دور فلش‌کارت درس، تمرین‌ها، آزمون). (G2-04)
- **مهمان** (D-33) در گام‌های رایگان تمرین و آزمون را بدون ذخیره انجام می‌دهد: هیچ endpoint ثبتی برای مهمان نیست (همه زیر `auth:sanctum`).
- **وضعیت قفل هر گام** در پاسخ درس برای همان بیننده برمی‌گردد (`steps[].access`) تا Frontend قانون را تکرار نکند (`src/lib/access.js` بعد از اتصال فقط fallback آفلاین می‌ماند).
- **دسته‌های تمرین آزاد (D-35):** فقط «فلش‌کارت درس» قفل گام دارد؛ دسته‌های «سطح»، «کلمات من» و مرور لایتنر برای هر کاربر واردشده با واژه‌های همه‌ی درس‌ها آزادند.

---

## ۳. Endpointها

`🌐` عمومی · `🔒` نیازمند ورود (`auth:sanctum`) · `🔑` + `LessonPolicy@useStep`

### ۳.۱ محتوا

#### `🌐 GET /api/v1/catalog`
سطح‌ها، درس‌ها (بدون بدنه‌ی بخش‌ها) و موضوع‌ها (فقط `slug`، `title`، `icon`؛ کلمه‌های هر موضوع با `tp` در `/items` می‌آیند). نسخه فقط در هدر `ETag` (G3-02)؛ `If-None-Match` ⇒ `304`.
```json
{ "data": {
  "levels": [{ "number": 1, "title": "مقدماتی", "intro": "…",
    "lessons": [{ "key": "1-1", "number": 1, "position": 1, "title": "سلام و احوال‌پرسی", "intro": "…",
      "sections": [{ "position": 0, "type": "dialogue", "title": "…", "grammar_cat": null }],
      "counts": { "word": 120, "idiom": 10, "sentence": 15, "verb": 0 },
      "free_steps": ["words","lesson","flashcards","reverse","verbs","dictation","quiz"] }] }],
  "topics": [{ "slug": "greetings", "title": "…", "icon": "hand" }]
} }
```
`free_steps` قانون عمومی است؛ دسترسی واقعی بیننده در endpoint درس.

#### `🌐 GET /api/v1/items`
کل دیتاست Item (G1-09)، همان شکل فشرده‌ی فعلی تا Frontend تغییر کمی بخواهد. `ETag` + `Cache-Control: public, max-age=3600`.
```json
{ "data": [{ "id": "206dzn197", "a": "كيف بخدمك؟", "m": "چطور خدمت کنم؟", "s": "verb", "l": 2, "h": 6, "o": 41, "e": [], "img": "https://…/storage/cards/01J….webp" }] }
```
`o` = ترتیب دستی در درس (D-44)؛ `img` فقط وقتی عکس دارد. فیلدهای خالی حذف می‌شوند. `ef` = ترجمه‌ی فارسی مثال‌ها، موازی `e` (حذف اگر خالی). `tp` = `slug` موضوعِ منتشرشده‌ی کلمه/فعل. کلمه‌ی بی‌درس (D-52) `h` ندارد و `l` را از `items.level_id` می‌گیرد (سطح باید منتشرشده باشد).

#### `🌐 GET /api/v1/lessons/{key}`
یک درس + وضعیت گام‌ها برای همین بیننده (مهمان یا کاربر).
```json
{ "data": { "key": "2-5", "title": "…", "intro": "…",
  "steps": [
    { "step": "words", "access": "free" },
    { "step": "lesson", "access": "locked", "reason": "subscription_required" },
    { "step": "verbs", "access": "hidden" } ] } }
```
`access`: `free` | `subscribed` | `locked` (`reason`: `login_required` یا `subscription_required`) | `hidden` (افعال در درس بی‌فعل، D-29).

#### `🔑 GET /api/v1/lessons/{key}/sections` (گام `lesson`)
بدنه‌ی کامل بخش‌ها (گفتگو، گرامر، متن). قفل ⇒ `401` / `403 subscription_required`.
```json
{ "data": [
  { "position": 0, "type": "dialogue", "title": "…", "grammar_cat": null, "body": { "lines": [{ "ar": "…", "fa": "…" }] } },
  { "position": 1, "type": "grammar", "title": "…", "grammar_cat": 0, "body": { "html": "<p>…</p>" } } ] }
```
HTML گرامر فقط از ادمین/Import می‌آید و هنگام ذخیره در پنل با فهرست مجاز تگ‌ها پاک‌سازی می‌شود (G2-05).

### ۳.۲ احراز هویت

وب (هم‌سایت): اول `GET /sanctum/csrf-cookie`، بعد درخواست‌ها با کوکی. Android: هدر `Authorization: Bearer …` (G1-03).

#### `🌐 POST /api/v1/auth/otp`
```json
{ "phone": "09121234567", "purpose": "login" }
```
- `phone`: ارقام فارسی/عربی و `+98`/`0098` نرمال می‌شوند؛ بعد باید `^09\d{9}$` باشد.
- `purpose`: `login` (مهمان) یا `link` (کاربر واردشده، D-14).
- `200` ⇒ `{ "data": { "resend_in": 120, "expires_in": 120 } }` — پاسخ برای شماره‌ی موجود و ناموجود یکسان است.
- Rate limit (G2-06، از config): هر شماره ۱ بار در ۱۲۰ ثانیه و ۵ بار در ساعت؛ هر IP ۲۰ بار در ساعت ⇒ `429`.
- `link` با شماره‌ای که مال حساب دیگری است ⇒ `409 already_linked` (قبل از ارسال پیامک).

#### `🌐 POST /api/v1/auth/otp/verify`
```json
{ "phone": "09121234567", "code": "123456", "device_name": "android-pixel" }
```
- کد درست ⇒ کاربر با این شماره پیدا یا ساخته می‌شود ⇒ ورود.
- **بدون `device_name`** ⇒ ورود با Session (وب)، `session()->regenerate()`. **با `device_name`** ⇒ توکن Sanctum در پاسخ (`"token": "…"`)؛ الگوی مستندات Sanctum (G2-07).
- `200` ⇒ `{ "data": { "user": {…UserResource}, "created": true } }`
- اشتباه ⇒ `422 otp_invalid` + `attempts_left`؛ بعد از ۵ اشتباه یا انقضا ⇒ `422 otp_expired` (کد جدید لازم).

#### `🔒 POST /api/v1/me/phone`
اتصال شماره به حساب فعلی (بعد از `auth/otp` با `purpose: link`): `{ "phone", "code" }` ⇒ `200` UserResource؛ `409 already_linked`.

#### `GET /auth/google/redirect?intent=login|link` و `GET /auth/google/callback`
مسیر **web** (نه api)، با Socialite (D-07، D-14).
- callback موفق ⇒ redirect به `FRONTEND_URL` از `.env` + `#/profile?google=ok` (یا `#/` برای login).
- خطا ⇒ `#/login?error=already_linked|google_failed`.
- `intent=link` فقط برای کاربر واردشده. `state` و CSRF با خود Socialite.
- Android (آینده): `POST /api/v1/auth/google/token` با ID Token — **در این فاز ساخته نمی‌شود.**

#### `🔒 POST /api/v1/auth/logout`
وب ⇒ Session باطل؛ توکن ⇒ همان توکن حذف. `204`.

### ۳.۳ حساب من

#### `🔒 GET /api/v1/me`
```json
{ "data": {
  "user": { "name": null, "phone": "09121234567", "google": { "linked": true, "email": "x@gmail.com" },
            "avatar": "arch", "settings": { "theme": "system", "showFa": true } },
  "subscription": { "active": true, "ends_at": "2027-01-04T00:00:00Z" },
  "stats": { "score": 245, "stage": 2, "streak": 4, "learned": 31, "due": 12, "next_due_at": "…", "active_today": true },
  "needs_local_import": false } }
```
`stage` با همان آستانه‌های فعلی (۰/۵۰/۱۵۰/۳۰۰/۵۰۰/۸۰۰) و Streak با همان تعریف فعلی، از روی داده‌ی سرور.

#### `🔒 PATCH /api/v1/me`
`{ "first_name"?, "last_name"?, "avatar"?, "province"?, "city"?, "birth_year"?, "settings"?: { "theme"?, "showFa"? } }` ⇒ `200` همان `/me` (G3-11).
- همه اختیاری (D-40)؛ `null` یعنی پاک کردن. نام‌ها حداکثر ۵۰ حرف (فاصله‌های اضافه حذف می‌شود).
- `avatar` فقط از `config('learning.avatars')`. `province` = نام استان؛ `city` = کد شهر و باید در همان استان باشد (۴۲۲ با پیام فارسی). تغییر استان بدون `city` شهر قبلی را پاک می‌کند.
- `birth_year` شمسی، بین «امسال − ۱۰۰» و «امسال − ۵». خروجی `user` این‌ها را هم دارد: `first_name, last_name, photo_url, province, city {code, name}, birth_year, age`.

#### `🔒 POST /api/v1/me/photo` · `🔒 GET /api/v1/me/photo` · `🔒 DELETE /api/v1/me/photo`
- POST (multipart، فیلد `photo`): jpg/png/webp، حداکثر ۲MB، ۶۴ تا ۶۰۰۰ پیکسل ⇒ برش مربعی و ۲۵۶×۲۵۶ webp در سرور ⇒ `204`. عکس قبلی حذف می‌شود. ۱۰ بار در دقیقه.
- GET فقط عکس خود کاربر (با کوکی نشست)؛ `Cache-Control: private, immutable`؛ `photo_url` پارامتر نسخه دارد، پس عکس جدید فوراً دیده می‌شود. بدون عکس ⇒ `404`.
- DELETE ⇒ `204` و فایل پاک می‌شود؛ آواتار انتخابی دوباره نمایش داده می‌شود.

#### `🔒 GET /api/v1/me/state`
تصویر کامل وضعیت شخصی برای cache Frontend (جایگزین کلیدهای `sf:` بعد از ورود). شکل عمداً نزدیک به store فعلی است:
```json
{ "data": {
  "saved": ["206dzn197", "…"],
  "recent": ["206dzn197", "…"],
  "cards": { "206dzn197": { "b": 3, "d": "2026-12-07T09:30:00Z", "r": 5 } },
  "progress": { "last": { "key": "2-5", "s": 3, "at": "…" }, "visited": ["1-1","2-5"], "done": ["1-1"] },
  "quiz": { "best": { "1-1": 85 } },
  "activity": { "2026-12-03": 14, "2026-12-04": 0 },
  "score": { "total": 245, "today": { "review_rounds": 2, "practice_rounds": 5 } } } }
```
`activity` فقط ۹۰ روز اخیر (برای Streak و نمودار کافی است؛ G2-08).

### ۳.۴ کلمات من

| | مسیر | پاسخ |
|---|---|---|
| 🔒 | `PUT /api/v1/me/saved/{item}` | `204` (تکرار بی‌اثر) |
| 🔒 | `DELETE /api/v1/me/saved/{item}` | `204` (نبودن هم `204`) |

`{item}` = `public_id`؛ Item ناموجود ⇒ `404` با شکل خطای §۰. کاربر فقط از نشست/Token می‌آید. ۱۲۰ درخواست در دقیقه (صف آفلاین بعد از وصل شدن یک‌جا ارسال می‌کند). فهرست کامل در `GET /me/state` (`saved`، به ترتیب زمان ذخیره) و تعداد در `stats.saved`.

### ۳.۴a اخیراً دیده شده (G3-25)

| | مسیر | پاسخ |
|---|---|---|
| 🔒 | `PUT /api/v1/me/recent/{item}` | `204` (تکرار فقط واژه را به ابتدای فهرست می‌آورد) |

`{item}` = `public_id`؛ Item ناموجود ⇒ `404`. فقط ۲۰ واژه‌ی آخر نگه داشته می‌شود. فهرست (جدیدترین اول) در `GET /me/state` با کلید `recent` است. ۱۲۰ درخواست در دقیقه (همراه کلمات من).

### ۳.۵ لایتنر و دورها (D-20، D-22، D-34)

#### `🔒 POST /api/v1/me/cards`
افزودن به لایتنر (کارت جدید: جعبه ۱، due = اکنون؛ کارت موجود دست نمی‌خورد): `{ "items": ["206dzn197", …] }` (حداکثر ۵۰۰) ⇒ `{ "data": { "added": 12 } }`.

#### `🔒 DELETE /api/v1/me/cards/{item}` ⇒ `204`

#### `🔒 POST /api/v1/me/reviews`
یک ارزیابی کارت. دور با اولین ارزیابی‌اش ساخته می‌شود (`firstOrCreate` روی `round.uuid`).
```json
{ "client_event_id": "6f1c…", "item": "206dzn197", "grade": "know", "at": "2026-12-04T09:30:00Z",
  "round": { "uuid": "a3b9…", "deck": "lesson", "lesson": "2-5" } }
```
- `round.level` (عدد سطح) برای `deck=level` لازم است (G3-20). `at` قدیمی‌تر از ۷ روز ⇒ `422` (G2-02)؛ `at` آینده ⇒ همین حالا. همان `client_event_id` دوباره ⇒ همان پاسخ اول، بدون اثر.
- `deck=lesson` ⇒ `🔑` گام `flashcards` همان درس. deck=`due`/`level`/`saved` ⇒ فقط 🔒، بدون قفل گام (D-35).
- `LeitnerScheduler` (D-22): know ⇒ جعبه+۱ (سقف ۵)؛ review ⇒ همان (کف ۱)؛ hard ⇒ جعبه ۱ و ۱۰ دقیقه؛ فاصله‌ها `[0,1,3,7,16]` روز، ۰ ⇒ ۱۰ دقیقه. کارت نبود ⇒ ساخته می‌شود (رفتار فعلی).
- اثرها در یک Transaction: SrsCard، SrsReview، `activity_days.reviews +1`، `round.reviews_count +1`، و اگر کارت **اولین بار** به جعبه‌ی ۳ رسید ⇒ ScoreEvent `word:{id}` (+۵).
```json
{ "data": { "card": { "b": 3, "d": "2026-12-07T09:30:00Z", "r": 5 }, "learned": true, "points": 5 } }
```

#### `🔒 POST /api/v1/me/rounds/{uuid}/finish`
- دور باید وجود داشته باشد و دست‌کم یک ارزیابی ثبت‌شده داشته باشد؛ وگرنه `422`.
- اگر سقف روزانه‌ی همان نوع (۵ مرور / ۵ تمرین، روز تهران، از config) پر نشده ⇒ ScoreEvent `round:{uuid}` (+۵ مرور، +۱۰ تمرین).
- تکرار ⇒ همان پاسخ.
```json
{ "data": { "points": 10, "capped": false, "today": { "review_rounds": 2, "practice_rounds": 3 } } }
```

### ۳.۶ پیشرفت درس

| | مسیر | بدنه | اثر |
|---|---|---|---|
| 🔑 (گام `lesson`) | `POST /api/v1/me/lessons/{key}/open` | `{ "section": 3 }` | LessonProgress (آخرین بخش، زمان) + ActivityDay |
| 🔑 (گام `lesson`) | `POST /api/v1/me/lessons/{key}/complete` | — | `completed_at` + ScoreEvent `lesson:{key}` (+۱۰، یک‌بار) + ActivityDay ⇒ `{ "points": 10 }` |
| 🔒 | `DELETE /api/v1/me/lessons/{key}/complete` | — | `completed_at = null`؛ امتیاز پس گرفته نمی‌شود (رفتار فعلی) |

این‌ها ذاتاً idempotent‌اند و `client_event_id` لازم ندارند.

### ۳.۷ تمرین‌ها و آزمون (D-28…D-31)

#### `🔑 POST /api/v1/me/exercises` (گام همان `kind`)
پایان یک دور ترجمه‌ی معکوس / افعال / املا. امتیاز ندارد (رفتار فعلی)؛ فقط روز فعال.
`{ "client_event_id", "lesson": "2-5", "kind": "reverse|verbs|dictation", "correct": 8, "total": 10 }` ⇒ `204`.
(نتیجه ذخیره نمی‌شود؛ فقط ActivityDay — Scope جدید اضافه نمی‌شود.)

#### `🔑 POST /api/v1/me/quizzes` (گام `quiz`)
سؤال‌ها در Client ساخته می‌شوند؛ **نمره را سرور حساب می‌کند** (G2-09):
```json
{ "client_event_id": "…", "lesson": "2-5",
  "answers": [ { "item": "206dzn197", "dir": "ar_fa", "choice": "چطور خدمت کنم؟" },
               { "item": "…", "dir": "fa_ar", "choice": "…" } ] }
```
- اعتبارسنجی: Itemها متمایز و همه از همین درس؛ تعداد پاسخ‌ها = `min(20, تعداد Itemهای درس)` (جلوی آزمون یک‌سؤالی برای نمره‌ی ۱۰۰).
- درست ⇔ `normalize(choice) == normalize(item.meaning)` برای `ar_fa` یا `item.arabic` برای `fa_ar`. نرمال‌سازی همان `norm()` فعلی Frontend (اعراب، الف/همزه، ی/ى، ة/ه).
- QuizResult ⇒ اگر نمره ≥ ۷۰ و اولین قبولی ⇒ ScoreEvent `quiz:{key}` (+۱۰).
```json
{ "data": { "score": 85, "correct": 17, "total": 20, "passed": true, "best": 85, "points": 10,
            "wrong": ["…public_id"] } }
```

### ۳.۸ انتقال یک‌باره‌ی داده‌ی محلی (D-11)

#### `🔒 POST /api/v1/me/import`
بعد از اولین ورود روی هر دستگاه، با تأیید کاربر. بدنه = همان کلیدهای localStorage فعلی:
```json
{ "import_id": "dev-uuid…",
  "saved": ["…"], "cards": { "206dzn197": { "b": 2, "d": 1733300000000, "r": 4 } },
  "progress": { "last": { "l": 2, "h": 5, "s": 3, "at": 1733300000000 }, "done": ["1-1"], "visited": ["1-1"] },
  "quiz": { "best": { "1-1": 85 } }, "activity": { "2026-12-03": 14 },
  "prefs": { "theme": "dark", "showFa": true, "avatar": "arch" } }
```
- قوانین ادغام D-11: کلمات من و درس‌های تمام‌شده = اجتماع؛ آخرین درس = جدیدترین؛ کارت = کارت با مرور بیشتر (برابر ⇒ جعبه‌ی بالاتر)؛ روزها = اجتماع (بیشینه‌ی شمارش)؛ تنظیمات محلی فقط در اولین ادغام حساب.
- بهترین نمره‌ی آزمون ⇒ QuizResult با `source=import`.
- **امتیاز دوباره ساخته می‌شود** از داده‌ی ادغام‌شده: درس‌های تمام‌شده (+۱۰)، کارت‌های جعبه‌ی ≥۳ (+۵)، آزمون‌های ≥۷۰ (+۱۰)، با همان once_keyها (پس تکرار نمی‌شود). **پیامد:** امتیاز دورهای قبلی که روی دستگاه ثبت شده بود قابل تأیید نیست و منتقل نمی‌شود (D-20)؛ پس امتیاز کاربر بعد از انتقال ممکن است کمتر از عدد روی دستگاهش باشد. Frontend این را در پیام تأیید انتقال می‌گوید.
- Item ناموجود یا کلید نامعتبر نادیده گرفته و در `skipped` شمرده می‌شود (کل درخواست رد نمی‌شود).
- همه در یک Transaction. همان `import_id` دوباره ⇒ همان `summary` قبلی بدون اثر.
- محدودیت حجم: حداکثر ۵۰۰۰ کارت و ۵۰۰۰ ذخیره (بیش از کل Itemها).
```json
{ "data": { "summary": { "saved": 40, "cards": 120, "lessons_done": 6, "quiz": 2, "days": 33, "skipped": 0, "score": 245 },
            "state": { "…": "همان شکل /me/state" } } }
```

### ۳.۹ ادمین

`/admin` (Filament، session جدا با ایمیل + رمز، فقط کاربران دارای `panel_role`: `admin` یا `native` — D-42). Resourceها: سطح، درس (شامل `free_steps`)، بخش، Item، موضوع، کاربر، Plan، اشتراک (اعطا = ساخت Subscription با `source=admin`). **API عمومی برای ادمین ساخته نمی‌شود.**

---

## ۴. Config و `.env` (بدون مقدار واقعی در کد)

| کلید | کاربرد |
|---|---|
| `APP_URL`، `FRONTEND_URL` | redirect بعد از Google و CORS |
| `SANCTUM_STATEFUL_DOMAINS`، `SESSION_DOMAIN` | کوکی SPA |
| `DB_*`، و `DB_DATABASE=shami_fars_testing` در `.env.testing` | |
| `GOOGLE_CLIENT_ID`، `GOOGLE_CLIENT_SECRET`، `GOOGLE_REDIRECT_URI` | Socialite |
| `SMS_DRIVER=log` (+ کلیدهای Provider در آینده) | OTP (D-19) |
| `config/learning.php` | امتیازها، فاصله‌های لایتنر، سقف روزانه (۵/۵)، قبولی آزمون (۷۰)، آستانه‌های مرحله، ۱۲۰ ثانیه‌ی OTP |

## ۵. تست‌های قراردادی که در Gate 3 نوشته می‌شوند (حداقل)

Feature test برای هر endpoint، روی `shami_fars_testing` و فقط با `RefreshDatabase` همان‌جا:
- دسترسی: مهمان/بدون اشتراک/با اشتراک × گام رایگان/پولی (۲۰۰، ۴۰۱، ۴۰۳).
- مالکیت: هیچ مسیری داده‌ی کاربر دیگر را نمی‌دهد/تغییر نمی‌دهد.
- OTP: انقضا، ۵ تلاش، Rate limit، کد هش‌شده.
- Idempotency: ارزیابی، پایان دور، آزمون و import دوبار ⇒ یک اثر.
- Leitner: جدول know/review/hard با همان نتایج `store.js`.
- سقف دور: ششمین دور امتیاز ندارد؛ مرز روز تهران.
- آزمون: نمره‌ی سرور، رد پاسخ‌های کم/تکراری/خارج از درس، +۱۰ فقط اولین قبولی.
- Import: ادغام طبق D-11، Item ناموجود، تکرار import_id.
- Import محتوا: اجرای دوباره ⇒ بدون duplicate، بدون بازنویسی.

## ۶. پیشنهادهای فنی این Gate (برای ثبت در DECISIONS بعد از تأیید)

| کد | پیشنهاد |
|---|---|
| G2-01 | idهای عددی DB بیرون نمی‌روند؛ API با `public_id` و کلید `l-h` کار می‌کند |
| G2-02 | `at` اقدام آفلاین فقط تا ۷ روز گذشته پذیرفته می‌شود |
| G2-03 | شکل یکسان خطا با `code` ماشینی و پیام فارسی |
| G2-04 | قفل روی محتوای درس‌نامه و ثبت نتیجه‌ها اعمال می‌شود؛ Itemها و ساخت سؤال در Client می‌مانند |
| G2-05 | HTML گرامر هنگام ذخیره در پنل با whitelist پاک‌سازی می‌شود |
| G2-06 | Rate limit OTP: ۱/۱۲۰ث و ۵/ساعت برای هر شماره، ۲۰/ساعت برای هر IP (قابل تنظیم) |
| G2-07 | `device_name` در verify ⇒ توکن؛ بدون آن ⇒ Session |
| G2-08 | `/me/state` فعالیت ۹۰ روز اخیر را می‌دهد |
| G2-09 | نمره‌ی آزمون را سرور از روی پاسخ‌ها حساب می‌کند؛ تعداد سؤال اجباری `min(20, n)` |
| G2-10 | ScoreEvent ستون `day` دارد تا سقف روزانه با یک Query ساده بررسی شود |
| G2-11 | ادغام import اعتبار امتیاز دورهای محلی را منتقل نمی‌کند (نتیجه‌ی مستقیم D-11 + D-20) |

## ۷. تغییرات قرارداد هنگام پیاده‌سازی (Gate 3)

| کد | تغییر | دلیل |
|---|---|---|
| G3-01 | `grammar_tag VARCHAR` ⇒ `grammar_cat TINYINT` | در داده‌ی واقعی `g` عدد است (اندیس `GRAMMAR_CATS`)، نه متن |
| G3-02 | فیلد `version` از بدنه‌ی `catalog` و `items` حذف شد؛ نسخه فقط هدر `ETag` (middleware استاندارد `cache.headers` لاراول) | یک منبع برای نسخه؛ کد کمتر |
| G3-03 | `User::hasActiveSubscription()` تا مرحله‌ی ۷ (جدول اشتراک) همیشه `false` است — **رفع شد** با جدول `subscriptions` (D-46) | قفل گام‌ها طبق D-32 فعال می‌ماند |
| G3-04 | موضوع‌ها از `src/lib/data.js` به `src/data/topics.json` (با `slug` ثابت `t1`…`t10`) منتقل شدند؛ Frontend همان را import می‌کند | منبع واحد برای Frontend و Import |
| G3-05 | عنوان سطح‌ها (مبتدی/متوسط/پیشرفته) هنگام اولین Import از ثابت داخل `ContentImporter` می‌آید (در `src/data` نیست) | بعداً در پنل قابل ویرایش |
| G3-06 | `/me` در مرحله‌ی ۲ فقط `user` و `subscription` را می‌دهد؛ `stats` و `needs_local_import` با جدول‌هایشان (مراحل ۳–۵) اضافه می‌شوند. `PATCH /me` هم مرحله‌ی ۳ (همراه ادغام تنظیمات) | ساخت مرحله‌به‌مرحله (§۱۶) |
| G3-07 | `purpose: link` و `POST /me/phone` همراه Google (مرحله‌ی ۸) ساخته می‌شوند؛ الان فقط `login` | بدون حساب Google، اتصال شماره معنی ندارد |
| G3-08 | درایور `log` پیامک در production خطا می‌دهد (کد ورود هرگز در لاگ production نمی‌رود) | ایمنی D-19 |
| G3-09 | تأیید کد: علاوه بر ۵ تلاش هر کد، ۱۰ درخواست در دقیقه برای هر IP | کند کردن حدس خودکار |
| G3-11 | پروفایل (D-36…D-41) به `PATCH /me` و `/me/photo` اضافه شد؛ API از `first_name`/`last_name` استفاده می‌کند، نه `name` | درخواست کاربر وسط مرحله‌ی ۳ |
| G3-12 | `needs_local_import` از `/me` حذف شد: فقط خود دستگاه می‌داند داده‌ی محلی دارد یا نه؛ Frontend با `sf:imported` (به ازای شماره) و `sf:device` (همان `import_id`) تصمیم می‌گیرد | سرور نمی‌تواند وضعیت یک دستگاه را بداند |
| G3-13 | `quiz_results.correct/total` برای ردیف‌های `source=import` NULL است (دستگاه فقط درصد را نگه می‌داشت) | داده‌ی واقعی |
| G3-14 | `stats` در `/me` عدد `lessons_done` را هم دارد | نمایش پروفایل |
| G3-15 | `sf:owner` = شماره‌ی صاحب داده‌ی cache‌شده روی دستگاه. اگر حساب دیگری وارد شود، انتقال یک‌باره به او پیشنهاد نمی‌شود (داده‌ی حساب قبلی به حساب جدید نمی‌رود) | ایمنی داده روی دستگاه مشترک |
| G3-16 | `stats.saved` (تعداد کلمات من) به `/me` اضافه شد | نمایش پروفایل |
| G3-17 | خروج از حساب وقتی تغییرهای ارسال‌نشده در `sf:outbox` هست انجام نمی‌شود (پیام «اتصال را بررسی کن»)؛ بعد از خروج فقط cache‌ِ داده‌ی هم‌گام‌شده (کلمات من) پاک می‌شود، نه داده‌ای که هنوز به حساب منتقل نشده | §۱۶ «خروج ⇒ cache پاک» بدون از دست رفتن داده |
| G3-18 | اقدام در انتظار ورود (D-10) در `sessionStorage` (`sf:intent`) است؛ ترک صفحه‌ی ورود بدون ورود آن را لغو می‌کند تا بعداً بی‌خبر اجرا نشود | رفتار قابل پیش‌بینی |
| G3-19 | ستون `srs_reviews.points` اضافه شد تا ارزیابیِ دوباره‌ارسال‌شده دقیقاً همان پاسخ اول (`learned`، `points`) را بدهد | idempotency واقعی (§۱۴) |
| G3-20 | بدنه‌ی `/me/reviews` برای `deck=level` فیلد `round.level` دارد (جدول `study_rounds.level_number` آن را لازم داشت ولی بدنه نداشت) | کامل کردن قرارداد |
| G3-21 | Frontend: کارت فوراً با همان قانون لایتنر جابه‌جا می‌شود و ارزیابی در `sf:outbox` می‌رود؛ پاسخ سرور با `/me/state` جایگزین می‌شود، ولی فقط وقتی صف خالی است. ارزیابی که سرور رد کند (مثلاً بیش از ۷ روز) از صف حذف می‌شود | سرور مرجع نهایی، صفحه بی‌انتظار |
| G3-22 | خروج از حساب، کارت‌ها و امتیاز cache‌شده را هم (مثل کلمات من) پاک می‌کند؛ داده‌ی منتقل‌نشده‌ی مهمان نه | §۱۶ |
| G3-23 | مهمان فلش‌کارت درس رایگان را بازی می‌کند ولی هیچ چیز ذخیره یا فرستاده نمی‌شود؛ پایان دور دعوت به ورود (D-33). دسته‌های مرور، کلمات من و سطح برای مهمان صفحه‌ی ورود است (D-10). امتیاز، مرحله و Streak در پروفایل مهمان نمایش داده نمی‌شود | D-10، D-33 |
| G3-24 | ~~موقت تا مرحله‌ی ۶: پایان درس و آزمون فقط محلی‌اند~~ — با مرحله‌ی ۶ بسته شد (G3-27) | ساخت مرحله‌به‌مرحله |
| G3-25 | «اخیراً دیده شده» روی حساب: جدول `recent_items` (حداکثر ۲۰ برای هر کاربر)، `PUT /me/recent/{item}` و کلید `recent` در `/me/state` (§۳.۴a) | درخواست کاربر (هم‌گام روی همه‌ی دستگاه‌ها) |
| G3-26 | ستون `quiz_results.wrong_items` (JSON) اضافه شد تا آزمونِ دوباره‌ارسال‌شده (همان `client_event_id`) دقیقاً همان پاسخ اول را بدهد، از جمله `wrong`؛ در تکرار `points` صفر است | idempotency واقعی (§۱۴)، مثل G3-19 |
| G3-27 | مرحله‌ی ۶: باز کردن درس، پایان و برداشتن «تمام‌شده» و آزمون برای کاربر واردشده از `sf:outbox` به سرور می‌رود (کلید صف: `open:{l-h}` فقط آخرین بخش را می‌فرستد). امتیاز پایان درس و آزمون را سرور می‌دهد و صفحه همان عدد را نشان می‌دهد (آفلاین: ۰ تا ارسال). `/me/state` پیشرفت و بهترین نمره‌ها را هم جایگزین می‌کند، فقط وقتی صف خالی است. اولین زمان پایان درس با تکرار عوض نمی‌شود. نرمال‌سازی پاسخ در سرور (`AppSupportTextNorm`) دقیقاً همان `norm()` Frontend است | سرور مرجع نهایی (§۱۶) |
| G3-28 | خروج از حساب، پیشرفت درس و بهترین نمره‌های آزمون cache‌شده را هم پاک می‌کند (مثل G3-22)؛ داده‌ی منتقل‌نشده‌ی مهمان نه | §۱۶ |
| G3-29 | `POST /me/exercises` (§۳.۷، پایان دور ترجمه‌ی معکوس/افعال/املا) هنوز ساخته نشده: بدون جدول، تکرارِ آفلاینِ آن روز فعال را دوباره می‌شمارد. فعلاً این تمرین‌ها فقط روز فعال محلی را ثبت می‌کنند | نیاز به تصمیم: جدول رویداد یا حذف از قرارداد |
| G3-10 | Frontend همه‌ی درخواست‌ها را با `credentials: include` می‌فرستد؛ POSTها اول `/sanctum/csrf-cookie` و بعد هدر `X-XSRF-TOKEN`. بدون `VITE_API_URL` ورود همان نسخه‌ی نمایشی می‌ماند | Sanctum SPA (G1-03) |
