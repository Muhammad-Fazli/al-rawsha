# Telegram Content Intelligence — Technical Architecture (✅ تأیید شد 2026-12-04)

## تصمیم‌های تأییدشده (T-xx) و تغییرات ناشی از پاسخ‌ها

| # | تصمیم |
|---|---|
| T-01 | کل سند معماری تأیید شد. |
| T-02 | ۵–۶ منبع (کانال/گروه). مالکیت/نوع هرکدام در Phase 1 در `tg_sources` ثبت می‌شود. |
| T-03 | کاربر می‌تواند حساب تلگرام اختصاصی بسازد ⇒ MTProto وارد V1 می‌شود، **مشروط به Go در Spike**. Export-JSON همچنان مسیر اول و بدون ریسک است. |
| T-04 | Production فعلاً لوکال (XAMPP) است و بعداً **هاست اشتراکی**. |
| T-05 | تاریخچه ≈ ۳ سال ⇒ Backfill تدریجی (Batch API، سقف Budget) و Rate محافظه‌کارانه. |

### وضعیت Phaseها

| Phase | وضعیت |
|---|---|
| 1 — Telegram Connection | **بخش Export انجام شد** (۱۱ تست، کل Suite ۷۸ تست سبز): جدول `tg_sources`، `TgSource`، `SourceReader`، `ExportJsonReader`، دستورهای `tg:source-add` و `tg:inspect-export` (Dry-run، بدون نوشتن در DB). **Spike MTProto: بررسی سازگاری انجام شد؛ ورود واقعی منتظر شماست** (پایین). |
| 2–7 | شروع نشده |

**Spike MTProto — یافته‌ها تا اینجا:** `danog/madelineproto` 8.23.1 (فعال و به‌روز) نیاز دارد PHP ≥ 8.2 با ۶۴ بیت و اکستنشن‌های json، xml، dom، filter، hash، zlib، fileinfo؛ همه در PHP 8.3 این پروژه موجودند. هنوز **نصب نشده** (پکیج جدید، طبق قاعده‌ی پروژه فقط پس از Go). Go/No-Go نهایی با ورود واقعی و خواندن ~۱۰۰ پیام از یک منبع آزمایشی است، که نیاز به `api_id/api_hash` و حساب اختصاصی (کار خود کاربر) دارد.

**محدودیت شناخته‌شده‌ی Export Reader:** فایل کامل را یک‌جا در حافظه می‌خواند؛ برای ۳ سال متن (بدون مدیا) مشکلی نیست، ولی اگر فایلی بسیار بزرگ شد در Phase 2 Reader جریانی اضافه می‌شود.

**اثر T-04 (مهم): Pipeline روی ماشین محلی اجرا می‌شود، نه روی هاست اشتراکی.**
هاست اشتراکی Worker دائمی، Session MTProto پایدار و IP ثابت ندارد و ورود حساب تلگرام از IP دیتاسنتر ریسک محدودشدن دارد. بنابراین:
- Collector، صف، AI و Inbox بازبینی: **روی لوکال** (همان Laravel/Filament، `queue:work --stop-when-empty` یا دستی/Task Scheduler).
- Production فقط **محتوای تأییدشده** را می‌گیرد، با همان مسیر `content:import` موجود (Export از KB ⇒ Import) یا همگام‌سازی کنترل‌شده؛ هیچ داده‌ی خام تلگرام، Session یا کلید AI روی هاست نمی‌رود.
- اگر بعداً Pipeline روی هاست یا VPS برود: فقط `cron * * * * * schedule:run` و Worker با `--stop-when-empty` (MTProto روی هاست اشتراکی توصیه نمی‌شود).

---

> وضعیت: **فقط معماری و Feasibility**. هیچ کدی نوشته نشده. بعد از تأیید معماری و پاسخ به سؤال‌های Blocking (انتهای سند)، Phaseها یکی‌یکی و با اجازه‌ی صریح شروع می‌شوند.
> این سند به `DECISIONS.md` اضافه نشده؛ بعد از تأیید، تصمیم‌ها با شماره‌ی `T-xx` ثبت می‌شوند. مرحله‌ی ۶ Backend الروشه (پیشرفت درس/آزمون) دست‌نخورده می‌ماند.

---

## A. Understanding

سیستم یک **خط لوله‌ی خوراک محتوا** است، نه یک محصول کاربرنهایی:

```
منابع مجاز تلگرام → Collector → RawMessage → فیلتر ارزان → AI → ContentItem(pending)
   → Inbox انسانی (Filament) → Approved Knowledge Base → (Promote) → Item/Lesson وب‌اپ
```

اصل‌های غیرقابل‌مذاکره: Human-in-the-loop (AI هرگز چیزی را خودکار `approved` نمی‌کند)، Raw غیرقابل‌تغییر و قابل‌پردازش‌مجدد، حداقل‌گرایی داده، و کمترین پیچیدگی.

نکته‌ی کلیدی که پرامپت صریح نگفته ولی در Telegram حیاتی است: **یک «درس» اغلب چند پیام است** (کلمه در یک پیام، ترجمه در پیام بعدی یا Reply، یک مکالمه در ۱۰ پیام پشت‌سرهم). پس واحد پردازش AI «پیام» نیست، **«Unit» (گروهی از پیام‌های مرتبط)** است (بخش G).

---

## B. Feasibility

### B1. دو API متفاوت

| | Bot API | Client API (MTProto، حساب کاربر) |
|---|---|---|
| هویت | Bot Token (BotFather) | حساب واقعی تلگرام + `api_id/api_hash` از my.telegram.org |
| خواندن **تاریخچه** | ❌ ندارد؛ فقط پیام‌های **از لحظه‌ی افزودن به بعد** (به‌صورت Update) | ✅ تاریخچه‌ی کامل چتی که حساب در آن **عضو** است |
| کانال | ربات فقط وقتی `channel_post` می‌گیرد که **ادمین کانال** باشد؛ ادمین‌کردن فقط با مالک/ادمین کانال ممکن است | هر کانال عمومی با Join، یا خصوصی با لینک دعوت معتبر |
| گروه | ربات باید توسط یک عضو اضافه شود؛ با **Privacy Mode روشن** فقط Command/Reply به خودش را می‌بیند؛ برای دیدن همه‌ی پیام‌ها باید Privacy خاموش یا ادمین باشد | عضو معمولی، همه‌ی پیام‌ها را می‌بیند |
| پیام ربات‌های دیگر | هرگز دیده نمی‌شود | دیده می‌شود |
| دانلود فایل | سقف ۲۰MB | بزرگ‌تر |
| ریسک | بسیار کم، رسمی | **ریسک محدودشدن حساب** در صورت رفتار خودکار تهاجمی؛ Session = دسترسی کامل به حساب |

### B2. نتیجه‌ی Feasibility (صریح)

- ❌ **«ربات هر کانال یا گروهی را بخواند» امکان‌پذیر نیست.** Bot API نمی‌تواند خودش Join شود، تاریخچه نمی‌خواند، و در کانال‌های دیگران ادمین نمی‌شود.
- ❌ **خواندن چت‌هایی که حساب عضو آن نیست** یا چت‌های خصوصی بدون دعوت: ممکن نیست و راه‌حل «دور زدنی» هم ارائه نمی‌شود.
- ⚠️ **کانال/گروه با Protected Content (`noforwards`)** از طرف مالک: از نظر فنی با MTProto متن دیده می‌شود، ولی نشانه‌ی عدم تمایل مالک به بازتوزیع است. سیستم این پرچم را ذخیره می‌کند و منبع را پیش‌فرض **غیرفعال/نیازمند تأیید دستی** می‌گذارد.
- ✅ **امکان‌پذیر و قانونی** برای منابع مجاز، با یکی از سه مسیر (Adapter):

| Adapter | کی | مزیت | عیب |
|---|---|---|---|
| **1. Telegram Desktop Export (JSON) Import** | هر چتی که خودتان در Desktop می‌بینید | صفر ریسک حساب، صفر وابستگی، **سریع‌ترین راه اعتبارسنجی Pipeline و AI** و Backfill | دستی، نه دوره‌ای |
| **2. MTProto با حساب اختصاصی** | منابع دیگران که عضو آن‌ها هستید | Sync دوره‌ای کامل، تاریخچه | ریسک ban، مدیریت Session، FloodWait |
| **3. Bot API** | فقط منابعی که **خودتان مالک/ادمین** هستید | رسمی و امن | بدون تاریخچه، فقط منابع خودتان |

- **محدودیت‌های نرخ:** تلگرام اعداد دقیق MTProto را منتشر نمی‌کند؛ خطا به‌صورت `FLOOD_WAIT_X` (X ثانیه صبر اجباری) برمی‌گردد. (در جست‌وجوی من عدد رسمی پیدا نشد؛ **حدس نمی‌زنم** و رفتار محافظه‌کارانه را طراحی می‌کنم: بخش I.) برای Bot API سقف رسمی ارسال ۳۰ پیام در ثانیه است که برای ما (فقط دریافت) مهم نیست. [منبع: Bots FAQ](https://core.telegram.org/bots/faq)، [Bot Features](https://core.telegram.org/bots/features)
- **دسترسی لازم:** (۱) `api_id/api_hash`، (۲) یک **حساب اختصاصی** (شماره‌ی جدا، نه حساب شخصی شما) با 2FA، (۳) عضویت آن حساب در هر منبع، (۴) برای هر منبع یادداشت «مبنای مجوز».

---

## C. Recommended Architecture — Modular Monolith (داخل `backend/` فعلی)

```
                 ┌──────────────────── Laravel 13 (backend/) ────────────────────┐
 Telegram ──►  SourceReader (interface)                                          │
  ├ ExportJsonReader      ──► raw_messages ──► Filter ──► AnalyzeUnit ──► kb_entries
  ├ MtProtoReader                │             (queue: database)   (Claude API)   │
  └ BotApiReader (فاز بعد)        │                                     │          │
                                                                        ▼          │
 Admin ─────────────────────────► Filament (همان پنل موجود): Inbox / Sources / KB  │
                                                                        │ Promote  │
                                                                        ▼          │
                                                          items / lesson_sections  │ ──► /api/v1 موجود
                 └───────────────────────── MariaDB ─────────────────────────────┘
```

**تصمیم‌ها و دلیل (طبق معیارهای پرامپت):**

| تصمیم | انتخاب | دلیل |
|---|---|---|
| Microservice؟ | ❌ خیر. Modular Monolith | فقط یک Worker؛ مقیاس پایین؛ پروژه از قبل Laravel + Filament + Queue دارد |
| Collector جدا؟ | **منطقاً جدا (Interface)، فیزیکاً همان پروژه** | تنها دلیل واقعی جداکردن، زبان/اکوسیستم MTProto است نه مقیاس. پشت `SourceReader` قابل‌تعویض است |
| کتابخانه‌ی MTProto | پیش‌فرض: **MadelineProto (PHP)** اجراشونده با `schedule` به‌صورت دستور کوتاه‌مدت (نه Daemon). جایگزین: Telethon (Python) به‌عنوان CLI که JSON برمی‌گرداند | یک زبان، بدون سرویس دائمی. **Phase 1 یک Spike با Go/No-Go است**؛ پایداری کتابخانه را قبل از تعهد بررسی می‌کنم، نه بعد |
| دیتابیس | همان MariaDB (+ FULLTEXT) | بدون Elasticsearch/چند DB |
| Queue | `database` (همین الان تنظیم است) | Redis فقط اگر Throughput واقعاً لازم شد (V2) |
| پنل | Filament (D-16، موجود) | بدون UI جدید |
| AI | Claude API (Haiku برای Triage، Sonnet برای استخراج) | ساختار JSON، کیفیت فارسی/عربی؛ **تأیید شما لازم است (سؤال ۷)** |

بدون Kubernetes، Event Bus، چند دیتابیس یا Webhook عمومی.

---

## D. Data Flow

1. **Collect:** `SourceReader` پیام‌های بعد از `last_message_id` (Cursor) را می‌خواند → upsert در `raw_messages` (یکتا روی `source_id + tg_message_id`).
2. **Assemble Units:** پیام‌ها بر اساس Reply-chain، `grouped_id`، و نزدیکی زمانی (≤ ۲ دقیقه، همان نویسنده — مقدار موقت، ذخیره نمی‌شود) به Unit تبدیل می‌شوند.
3. **Cheap Filter** (بدون AI): حذف خالی/استیکر/فقط لینک-ایموجی/خیلی کوتاه، نسبت حروف عربی/فارسی/لاتین، تشخیص تطابق دقیق با محتوای موجود (`items` فعلی ۳٬۲۴۳ واژه + KB) → `skipped` با `skip_reason`.
4. **Triage (AI ارزان، Batch):** آموزشی؟ نوع زبان؟ اطمینان؟
5. **Extract (AI قوی):** فقط Unitهای مرتبط → JSON ساخت‌یافته.
6. **Dedup/Merge:** کلید نرمال‌شده + شباهت فازی → یا Entry جدید، یا افزودن Source به Entry موجود.
7. **Review:** Entry در Inbox (`pending` یا `needs_review`).
8. **Approve → KB.** سپس **Promote** (اقدام جدا، دستی) به `items`/`lesson_sections` موجود.

---

## E. Database Design

نام‌گذاری با پیشوند `tg_` / `kb_` تا از جدول‌های درس/کاربر جدا بماند.

```text
tg_sources
  id, kind(channel|group|supergroup|export), access(export|mtproto|bot),
  tg_peer_id, username, title, is_protected_content, permission_basis(text, الزامی),
  is_active, sync_interval_min, cursor_message_id, last_synced_at,
  last_error, consecutive_failures, created_by, timestamps

raw_messages                         -- غیرقابل‌تغییر بعد از درج
  id, source_id FK, tg_message_id, UNIQUE(source_id, tg_message_id),
  kind(text|photo|voice|audio|video|document|poll|other),
  text, text_norm, text_hash(index),
  media_type, media_ref(null)        -- فقط مرجع؛ فایل پیش‌فرض دانلود نمی‌شود
  reply_to_tg_message_id, grouped_id, unit_key(index),
  msg_date, permalink, collected_at,
  filter_status(pending|skipped|relevant), skip_reason,
  process_status(collected|queued|processing|processed|failed), attempts
  -- بدون sender_id/نام/username (بخش J/Privacy)

ai_runs                              -- Audit و Reprocess
  id, unit_key, stage(triage|extract), model, prompt_version,
  input_tokens, output_tokens, cost_usd, status, error, output_json, created_at

kb_entries                           -- همان ContentItem پرامپت
  id, type(vocab|expression|sentence|idiom|dialogue),
  lebanese_text, dedup_key(index), persian_text, pronunciation,
  literal_translation, context_note, category_id FK, difficulty,
  language_variant(lebanese|msa|other_arabic|persian|english|mixed),
  ai_confidence, status, payload JSON,   -- POS، مثال، actual_meaning، turns[] دیالوگ
  ai_suggestion JSON,                    -- Snapshot ثابت پیشنهاد AI
  created_by(ai|user_id), updated_by, approved_by, approved_at,
  promoted_item_id(null), deleted_at, timestamps
  FULLTEXT(lebanese_text, persian_text)

kb_entry_sources                     -- چند منبع برای یک Entry
  entry_id, raw_message_id, source_id, seen_at, UNIQUE(entry_id, raw_message_id)

kb_categories                        -- Taxonomy قابل‌توسعه
  id, parent_id(null), slug, name_fa, sort, is_active
  -- حذف = غیرفعال‌سازی؛ جابه‌جایی Entry با تغییر category_id

kb_entry_revisions                   -- Audit: چه چیزی AI، چه چیزی انسان
  id, entry_id, actor(ai|user_id), changes JSON(قبل/بعد), created_at

kb_duplicate_candidates              -- فازی‌های مشکوک برای Merge دستی
  id, entry_id, other_entry_id, score, status(open|merged|dismissed)
```

**چرا با ساختار پیشنهادی پرامپت فرق دارد؟**
- `source_id/source_message_id` تکی در ContentItem با نیاز Duplicate (چند منبع) ناسازگار است ⇒ جدول Pivot `kb_entry_sources`.
- `ai_suggestion` (Snapshot) + `kb_entry_revisions` جدا تا «پیشنهاد AI» و «اصلاح انسان» هرگز قاطی نشوند؛ ستون‌های اصلی همیشه «حقیقت فعلی» (اولویت با انسان) هستند.
- `payload JSON` برای فیلدهای نوع‌-خاص (دیالوگ، idiom) تا ۵ جدول ساخته نشود.
- `ai_runs` برای Reprocess، کنترل هزینه و Debug.

**Content ≠ Lesson (پاسخ به §۲۴):** بله، جدا بمانند. KB «مواد خام تأییدشده» است؛ Lesson/Item موجود (`public_id` منجمد D-23، `free_steps` D-24) «محصول ویراسته». اقدام **Promote** یک Entry را به `items` (نگاشت: vocab→`word`، idiom→`idiom`، sentence/expression→`sentence`؛ نیاز به تأیید) یا dialogue را به `lesson_sections` تبدیل می‌کند و `promoted_item_id` را پر می‌کند. به این ترتیب **هیچ Endpoint عمومی جدیدی در MVP لازم نیست** — Web App همان `/api/v1/items` فعلی را می‌خواند.

### State Machine (`kb_entries.status`)

```
            (AI می‌سازد)
  ┌── confidence بالا ──► pending ──┬─ Approve ─► approved ─ Archive ─► archived
  │                                 ├─ Reject  ─► rejected ─ Reopen ─► pending
  └── confidence پایین /            │                        approved ◄─ Restore ─┘
      غیرلبنانی / مشکوک ► needs_review ┘ (همان خروجی‌ها)
```
- `processing` روی **Unit/RawMessage** است، نه روی Entry (Entry فقط پس از موفقیت AI ساخته می‌شود).
- ویرایش در `pending/needs_review/approved` مجاز (Revision ثبت می‌شود)؛ **Reprocess هرگز Entry تأییدشده را بازنویسی نمی‌کند**.
- `approved` فقط توسط انسان.

---

## F. Telegram Integration

- **Spike (Phase 1):** ورود با Session، خواندن ۱۰۰ پیام اخیر یک منبع آزمایشی، مشاهده‌ی رفتار FloodWait، Go/No-Go برای MadelineProto در PHP 8.3/Windows(dev)/Linux(prod).
- **MtProtoReader:** `getHistory(min_id=cursor, limit=100)`؛ فاصله‌ی ثابت بین درخواست‌ها (≥ ۱–۲ ثانیه)؛ هر منبع حداکثر یک Sync هم‌زمان (Lock)؛ Backfill تاریخی در دسته‌های کوچک و پراکنده، نه یک‌جا.
- **Session:** فایل/رشته‌ی Session **رمزنگاری‌شده و خارج از Git** (`storage/` با Permission محدود یا Laravel `encrypted` cast)؛ فقط با Env: `TG_API_ID`, `TG_API_HASH`.
- **ExportJsonReader:** آپلود `result.json` خروجی Telegram Desktop در Filament یا `php artisan tg:import-export {file}`؛ همان RawMessage.
- **BotApiReader (فاز بعد، فقط منابع خودتان):** Webhook با `secret_token`، یا `getUpdates` (بدون ترکیب هر دو).
- **ممنوع در طراحی:** Join خودکار انبوه، Scrape چت‌های خصوصی، فرار از `noforwards` برای منابعی که تأیید نشده‌اند، استفاده از حساب شخصی.

---

## G. AI Processing Pipeline

| مرحله | روش | هزینه |
|---|---|---|
| 0. فیلتر قطعی | نسبت اسکریپت، طول، تطابق با Itemهای موجود، Hash دقیق | صفر |
| 1. Triage | مدل ارزان، **Batch** چند Unit در یک درخواست؛ خروجی: `educational`, `variant`, `confidence` | کم |
| 2. Extract | مدل قوی‌تر فقط روی `educational`؛ JSON Schema ثابت (`type`, `lebanese_text`, `persian_text`, `pronunciation`, `literal`, `context`, `suggested_category` از **فهرست بسته‌ی Taxonomy**, `difficulty`, `confidence`, `turns[]`) | متوسط |
| 3. Dedup | `dedup_key` نرمال‌شده (حذف تشکیل، یکسان‌سازی ا/أ/إ، ی/ي، ک/ك، ه/ة، فاصله‌ها) + شباهت Trigram برای فازی | صفر |
| 4. Route | confidence و نوع زبان ⇒ `pending` یا `needs_review` | صفر |

**لبنانی‌بودن:** مدل به‌تنهایی تضمین‌کننده نیست؛ ترکیب می‌شود با **سیگنال قطعی** (واژگان شاخص مثل «هلق، شو، كتير، بدي، منيح، هيك، لهيك…» در یک Lexicon قابل‌ویرایش). قانون: `variant != lebanese` ⇒ **هرگز** pending عادی نمی‌شود، یا رد می‌شود یا `needs_review` با برچسب. اطمینان کم ⇒ `needs_review`.

**ایمنی Prompt:** متن تلگرام **داده‌ی نامطمئن** است (Prompt Injection ممکن است در پیام کانال باشد): داخل Delimiter، بدون Tool، خروجی فقط JSON با Schema، اعتبارسنجی سمت سرور، رد خروجی ناقص. معنی فارسی/تلفظ تولیدشده‌ی AI «تأییدنشده» است تا انسان تأیید کند.

**خطای AI:** Unit در `failed` می‌ماند، RawMessage دست‌نخورده، دستور `kb:reprocess` / دکمه‌ی Retry در پنل.

---

## H. Admin Panel (Filament)

1. **Inbox:** فهرست `pending/needs_review` با Approve / Edit / Reject و ویرایش همه‌ی فیلدها قبل از تأیید؛ نمایش پیام/Unit اصلی و لینک `permalink`؛ Bulk Approve فقط برای موارد انتخاب‌شده توسط انسان.
2. **Knowledge Base:** Search/Filter (بخش Search)، تاریخچه‌ی Revision، Archive، Promote.
3. **Sources:** افزودن، فعال/غیرفعال، Sync Now، آخرین Sync، خطاها، `permission_basis`.
4. **Categories:** CRUD، غیرفعال‌سازی، جابه‌جایی گروهی.
5. **Duplicates:** صف Merge.
6. **Processing:** Unitهای `failed`، Retry، هزینه‌ی روزانه‌ی AI، Budget.

**Search:** MariaDB `FULLTEXT` روی `lebanese_text/persian_text` (روی `dedup_key` نرمال‌شده برای عربی) + فیلترهای ساخت‌یافته (`category`, `difficulty`, `type`, `status`, `source`). سینتکس `موضوع: خرید` به همین فیلترها Parse می‌شود. Elasticsearch/Meilisearch فقط اگر KB از ~۱۰۰ هزار ردیف گذشت.

---

## I. Queue & Background Jobs

| Job | Trigger | Retry/Failure |
|---|---|---|
| `tg:dispatch-sync` | Scheduler هر دقیقه؛ فقط منابع «due» | — |
| `SyncSourceJob` | per-source، `ShouldBeUnique` | `FLOOD_WAIT_X` ⇒ `release(X+jitter)` بدون شمارش به‌عنوان خطا؛ سایر خطاها Backoff (1m, 5m, 30m, 2h)؛ بعد از N شکست ⇒ منبع `paused` + Alert |
| `FilterUnitsJob` | بعد از Sync | Idempotent |
| `TriageBatchJob` / `ExtractUnitJob` | Unitهای relevant | 429/5xx ⇒ Backoff؛ Schema نامعتبر ⇒ ۱ Retry سپس `failed` |
| `DedupJob` | بعد از Extract | — |

بازه‌ی Sync قابل‌انتخاب برای هر منبع (۱۰/۳۰/۶۰ دقیقه)، **حداقل ۱۰ دقیقه**، به‌علاوه Jitter. Alert: ایمیل/Log Channel برای شکست مداوم، Session باطل‌شده (`AUTH_KEY_UNREGISTERED`)، عبور از Budget. `failed_jobs` استاندارد Laravel. در پروداکشن: Supervisor برای `queue:work`.

---

## J. Security & Privacy

- **Secretها:** فقط Env (`TG_API_ID/HASH`, `ANTHROPIC_API_KEY`)؛ Session رمزنگاری‌شده؛ `.gitignore`؛ هرگز در Log.
- **حساب اختصاصی کلکتور** + 2FA؛ Session افشاشده = تسخیر حساب.
- **Admin:** Filament فقط `is_admin` (موجود)، Policy روی Resourceها؛ Webhook (فاز بعد) با `secret_token` و IP/HTTPS.
- **Logها:** متن پیام در Log سطح info نیست؛ فقط ID و شمارنده.
- **Privacy (حداقل‌گرایی):** `sender_id`، نام، username، عکس پروفایل، شماره **ذخیره نمی‌شود** (برای Unit از مقدار موقت در حافظه استفاده می‌شود). مدیا پیش‌فرض دانلود نمی‌شود. سیاست نگهداری: Raw پیام‌های `skipped` پس از N روز (پیش‌فرض ۹۰) حذف می‌شوند؛ Raw پیام‌هایی که منبع یک Entry هستند باقی می‌مانند.
- **حقوقی/Terms:** رعایت ToS و Rate تلگرام، بدون Spam؛ `permission_basis` الزامی برای هر منبع؛ منابع `noforwards` پیش‌فرض متوقف.
- **کپی‌رایت (صادقانه):** واژه + معنی معمولاً «واقعیت» است؛ **دیالوگ/متن/جمله‌ی کامل** دیگران ممکن است حمایت‌شده باشد. بنابراین Entry تأییدشده باید **توسط شما ویرایش/بازنویسی** شود و پیش‌فرض این است که Promote برای نوع `dialogue/sentence` از منابع بدون مجوز مسدود باشد (سؤال ۵).

---

## K. Cost Control

1. فیلتر قطعی قبل از هر AI (انتظار: بخش بزرگی از پیام‌ها حذف می‌شود؛ **درصد را بعد از Spike روی داده‌ی واقعی اندازه می‌گیرم، حدس نمی‌زنم**).
2. حذف تطابق دقیق با ۳٬۲۴۳ واژه‌ی موجود و Entryهای قبلی قبل از AI.
3. Triage با مدل ارزان و Batch؛ Extract فقط برای relevant.
4. **Prompt Caching** برای System Prompt/Schema/Taxonomy (ثابت).
5. Backfill تاریخی با **Batch API** (پردازش ناهم‌زمان با تخفیف).
6. جدول `ai_runs` + سقف روزانه/ماهانه (`AI_DAILY_BUDGET_USD`)؛ رسیدن به سقف ⇒ Jobها متوقف و Alert، بدون از دست رفتن داده.
7. Infrastructure: همان سرور Laravel؛ هیچ سرویس اضافه‌ای.

---

## L. MVP Scope

**V1 دارد:**
- Adapter ۱ (Export JSON) + Adapter ۲ (MTProto) — MTProto فقط اگر Spike موفق شد
- `raw_messages`, Unit Assembly, Filter, Triage, Extract, Dedup (دقیق + Trigram ساده)
- Inbox کامل (Approve/Edit/Reject)، Sources، Categories، Search پایه
- State Machine، Audit (`ai_suggestion` + Revision + approved_by/at)
- Retry/Backoff/Failed/Reprocess، Budget
- Promote دستی به `items` (واژه/اصطلاح/جمله)

**V1 ندارد:** Bot API Adapter، OCR/Vision تصاویر، رونویسی Voice، Embedding Dedup، چند نقش Reviewer، `/api/v1/kb*` عمومی، Redis، Dashboard آماری، Promote خودکار دیالوگ به درس.

---

## M. Future Roadmap

- **V2:** Bot Adapter برای منابع خودتان، OCR/Vision برای تصاویر متنی، Whisper/رونویسی صوت، Embedding برای Dedup معنایی، نقش‌های Reviewer + صف تقسیم‌شده، Promote دیالوگ به `lesson_sections`، اتصال Entry به `topics` فعلی.
- **V3:** Endpoint عمومی KB (در صورت نیاز واقعی)، پیشنهاد خودکار درس از Entryها، ارزیابی کیفیت AI (Precision بر اساس تاریخچه‌ی Reject/Edit)، Meilisearch، Redis.

---

## N. Risks

| ریسک | شدت | کاهش |
|---|---|---|
| محدود/Ban شدن حساب MTProto | بالا | حساب اختصاصی، نرخ محافظه‌کارانه، Export-JSON به‌عنوان مسیر بدون ریسک |
| تحمیل ریسک Session افشاشده | بالا | رمزنگاری، Env، دسترسی محدود |
| MadelineProto در محیط شما ناپایدار باشد | متوسط | Spike Go/No-Go + Adapter قابل‌تعویض (Telethon CLI) |
| AI لهجه‌ی لبنانی را با شامی/MSA اشتباه بگیرد یا معنی فارسی غلط بدهد | بالا | Lexicon قطعی + `needs_review` + هیچ Auto-approve + نمونه‌گیری کیفیت |
| Prompt Injection از پیام کانال | متوسط | Delimiter، بدون Tool، Schema |
| کپی‌رایت/مجوز منابع | بالا | `permission_basis`، بازنویسی انسانی، مسدودسازی Promote |
| یک «درس» پراکنده در چند پیام ⇒ استخراج ناقص | متوسط | Unit Assembly (پنجره‌ی Reply/زمان) |
| هزینه‌ی AI در Backfill | متوسط | فیلتر، Batch API، Budget |
| MariaDB 10.4 (محلی) FULLTEXT عربی/Trigram محدود | پایین | Dedup اصلی روی `dedup_key` نرمال‌شده؛ شباهت فازی در PHP/AI-free |

---

## Questions

### BLOCKING

**Q1 — مالکیت و نوع منابع**
- Question: چند منبع دارید؟ هرکدام کانال/گروه، عمومی/خصوصی، و آیا **خودتان مالک/ادمین** هستید یا فقط عضو؟
- Why it matters: تعیین می‌کند Bot API (فقط منابع خودتان) کافی است یا MTProto لازم است.
- Default assumption: اغلب منابع متعلق به دیگران‌اند ⇒ Export-JSON در V1 + MTProto پس از موفقیت Spike.

**Q2 — حساب تلگرام اختصاصی**
- Question: آیا یک شماره/حساب جدا (نه شخصی) برای Collector می‌توانید تهیه کنید و ریسک محدودشدن آن را بپذیرید؟
- Why it matters: بدون آن MTProto نباید ساخته شود.
- Default assumption: خیر قطعی نیست ⇒ V1 فقط Export-JSON، MTProto بعد از تصمیم شما.

**Q3 — محیط اجرای Production**
- Question: Production کجاست؟ VPS با Supervisor و دسترسی SSH، یا هاست اشتراکی/cPanel؟
- Why it matters: Queue Worker دائمی و اجرای MadelineProto روی هاست اشتراکی معمولاً ممکن نیست.
- Default assumption: VPS لینوکس با Supervisor و MariaDB.

**Q4 — حجم و عمق تاریخچه**
- Question: تعداد تقریبی پیام کل منابع و اینکه Backfill تا چه تاریخی لازم است؟
- Why it matters: هزینه‌ی AI، زمان Backfill و Rate-limit.
- Default assumption: زیر ۱۰۰ هزار پیام، Backfill آخرین ۱۲ ماه.

### OPTIONAL

**Q5 — مجوز بازاستفاده:** آیا مالکان منابع اجازه‌ی استفاده‌ی آموزشی داده‌اند؟ / Why: تعیین ذخیره و Promote دیالوگ/جمله‌ی کامل. / Default: فقط واژه و عبارت کوتاه بدون قید؛ دیالوگ/جمله فقط پس از بازنویسی شما و `permission_basis`.

**Q6 — Reviewer:** فقط شما بررسی می‌کنید یا چند نفر؟ / Why: نقش‌ها و Policy. / Default: فقط `is_admin` موجود.

**Q7 — ارائه‌دهنده‌ی AI و Budget:** Claude API (Anthropic) با سقف ماهانه‌ی مشخص؟ / Why: انتخاب مدل و Budget Cap. / Default: Claude، Haiku برای Triage و Sonnet برای Extract، سقف پیش‌فرض ۲۰ دلار در ماه.

**Q8 — سطح سختی:** `difficulty` همان ۳ سطح فعلی اپ باشد (نمایش A1/A2/B1 اختیاری)؟ / Default: ۳ سطح فعلی، نگاشت A1→۱، A2→۲، B1→۳.

**Q9 — نگاشت Promote:** `expression` → `idiom` یا `sentence`؟ / Default: `sentence` مگر معنی مجازی داشته باشد (`idiom`).

**Q10 — قالب تلفظ:** فارسی‌نویسی (مثل «بُکرا مِنشوف») یا لاتین؟ / Default: همان قالب فعلی پروژه (در Phase 4 با نمونه‌های `items` تطبیق می‌دهم).

---

## Phaseهای اجرا بعد از تأیید (هر Phase مستقل، قابل تست، با اجازه‌ی صریح شما)

1. **Telegram Connection:** Spike MTProto (Go/No-Go) + Export-JSON Reader + `tg_sources`
2. **Raw Storage:** `raw_messages`، Cursor، Unit Assembly، Filter قطعی
3. **Queue:** Jobها، Backoff، FloodWait، Failed، Alert
4. **AI:** Triage/Extract، `ai_runs`، Dedup، Budget
5. **Admin Review:** Inbox، Sources، Categories، Search
6. **Knowledge Base:** State Machine، Revision، Archive
7. **Web App Integration:** Promote به `items` / `lesson_sections`
