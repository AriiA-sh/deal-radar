# دیل رادار 🎯

دستیار هوشمند بستن معامله برای مشاوران املاک — نسخه MVP

به مشاور می‌گوید امروز روی کدام مشتری و کدام فایل کار کند، چرا و قدم بعدی چیست.

## معماری

| لایه | انتخاب |
|---|---|
| Frontend + Backend | Next.js 15 (App Router) + TypeScript |
| Database / Auth | Supabase (Postgres + Row Level Security) |
| AI | Gemini API (فقط برای تفسیر notes؛ قابل تعویض) |
| Style | Tailwind CSS v4، فارسی RTL |

## راه‌اندازی سریع

### ۱. نصب پکیج‌ها
```bash
npm install
```

### ۲. تنظیم متغیرهای محیطی
فایل `.env.local` بساز (بر اساس `.env.example`):
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
GEMINI_API_KEY=AIza...
GEMINI_MODEL=gemini-2.0-flash
```
این مقادیر را از: Supabase Dashboard → Project Settings → API و Google AI Studio → API Keys بگیر.
کلیدها را در ریپو commit نکن.

### ۳. ساخت جدول‌های دیتابیس
در Supabase Dashboard → SQL Editor، محتوای `supabase/migrations/0001_init.sql` را اجرا کن.

### ۴. اجرا
```bash
npm run dev
```
سپس `http://localhost:3000` — اول ثبت‌نام کن.

### ۵. داده نمونه (اختیاری)
```bash
node scripts/seed.mjs
```

## تست‌ها
```bash
npm test          # تست واحد scoring
npm run typecheck # بررسی تایپ
npm run build     # بیلد production
```

## منطق امتیازدهی (نسخه اول)

Deal Score — وزن‌ها طبق سند:
- تازگی تعامل ۲۰٪ | بازدید انجام‌شده ۲۰٪ | تناسب بودجه ۱۵٪ | تطابق بهترین فایل ۱۵٪ | سیگنال مذاکره ۱۵٪ | سلامت پیگیری ۱۵٪

همه محاسبات deterministic و قابل توضیح هستند؛ LLM فقط یادداشت‌ها را تفسیر می‌کند
(sentiment، objection، buying_signal، next_action). اگر کلید AI تنظیم نشده باشد،
سیستم بدون آن هم کامل کار می‌کند.

## صفحات

- `/dashboard` — صفحه «امروز»: کارت‌های 🔥 نزدیک به بستن، ⚠️ در حال سوختن، 🏠 فایل مناسب، 💬 اعتراض باز، ⏰ پیگیری عقب‌افتاده
- `/customers` — لیست + فیلتر + فرم ثبت مشتری
- `/customers/[id]` — امتیاز با دلیل، فایل‌های پیشنهادی، فرم تعامل، تاریخچه
- `/properties` — لیست + فرم ثبت فایل
- `/properties/[id]` — مشخصات، مشتری‌های مناسب، بازخوردها
- `/settings` — وضعیت AI و پروفایل

## API ها

```
GET/POST   /api/customers
GET/PATCH/DELETE /api/customers/:id
GET/POST   /api/properties
GET/PATCH/DELETE /api/properties/:id
POST       /api/interactions        ← score + stage + AI extraction خودکار انجام می‌دهد
GET        /api/score/customer/:id
GET        /api/match/customer/:id
GET        /api/today
```

## امنیت

- RLS روی همه جدول‌ها: هر کاربر فقط داده خودش را می‌بیند
- کلید Gemini فقط server-side استفاده می‌شود (هرگز در bundle کلاینت نیست)
- محصول «کمک‌یار تصمیم‌گیری» است، نه تضمین معامله یا کارشناسی قیمت
"# deal-radar" 
"# deal-radar" 
