# الروشه — PWA آموزش لهجه لبنانی

Mobile-first، RTL، آفلاین، با Vite + Tailwind CSS v4 (NPM، بدون CDN) + Preact.

## اجرا

```powershell
$env:Path = "$env:LOCALAPPDATA\nodejs;$env:Path"   # Node در PATH سیستم نیست
npm install
npm run dev        # توسعه: http://localhost:5173
npm run build      # خروجی در dist/
npm run preview    # تست خروجی نهایی (همراه Service Worker)
```

- `npm run data` — داده‌ها را دوباره از `lebanese-course.html` استخراج می‌کند (فایل قدیمی منبع اصلی محتواست).
- `node scripts/make-icons.mjs` — آیکون‌های PWA را می‌سازد.
- خروجی `dist/` با `base: './'` ساخته می‌شود و از هر زیرپوشه‌ای (مثلاً XAMPP) کار می‌کند.

## ساختار

```
src/
  styles/app.css      Design tokens (@theme) + dark mode + حداقل CSS دستی
  components/         ui (Button, Chip, Badge, ProgressBar…), AppShell (BottomNav/Rail/TopBar),
                      VocabularyCard, LessonCard, Flashcard, SearchBar, SpeakButton, States
  pages/              Home, Learn, Lesson, Words, Topic, Verbs, Saved, Search,
                      Practice, Session, Grammar, Reading, Profile
  lib/                store (localStorage)، router (hash)، data loaders، theme، speech، text
  data/               meta.json (کوچک) + items.json و lessons/*.json (lazy-load)
public/fonts/         IRANYekanX (لوکال)
```

## قوانین طراحی (خلاصه)

- همه‌ی توکن‌ها در `@theme`؛ Dark mode فقط همان توکن‌ها را بازتعریف می‌کند (`data-theme` روی `<html>`).
- بدون `@apply`، بدون hex داخل کلاس، بدون inline style (جز عرض/ارتفاع داده‌محور).
- هر نوع کامپوننت یک مجموعه کلاس ثابت دارد (`src/components/ui.jsx`).
- ترتیب کلاس‌ها: Layout → Box → Typography → Visual → Interactive → Responsive.
- انیمیشن‌ها ۱۵۰–۳۰۰ms و کاربردی؛ `prefers-reduced-motion` رعایت شده.

## نکته‌ها

- **مجوز فونت:** IRANYekanX تجاری است؛ برای انتشار عمومی، کد لایسنس را در `public/fonts/IRANYekanX/FontLicense.txt` وارد کنید.
- **تلفظ:** فعلاً از موتور گفتار مرورگر (Web Speech API) استفاده می‌شود؛ اگر صدای عربی روی دستگاه نباشد دکمه غیرفعال نشان داده می‌شود. فایل صوتی واقعی هنوز در پروژه نیست.
- **پیشرفت کاربر** (درس آخر، ذخیره‌ها، جعبه لایتنر، تنظیمات) فقط در localStorage همان دستگاه ذخیره می‌شود.
