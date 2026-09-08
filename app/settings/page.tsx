import AppShell from "@/components/layout/AppShell";
import { getUser } from "@/lib/supabase/server";
import { isAiEnabled } from "@/lib/ai/gemini";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getUser();
  const aiOn = isAiEnabled();

  return (
    <AppShell active="/settings">
      <div className="mb-6 animate-fade-up">
        <h1 className="text-2xl font-extrabold text-gray-800">تنظیمات</h1>
        <p className="mt-1 text-[13px] text-gray-400">
          تنظیمات حساب و وضعیت سرویس‌ها
        </p>
      </div>

      <div className="max-w-xl space-y-4">
        <div className="card animate-fade-up d1">
          <div className="mb-1 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-bold text-white shadow-md shadow-indigo-500/25">
              {(user?.email?.[0] ?? "؟").toLocaleUpperCase()}
            </div>
            <h3 className="font-bold text-gray-800">پروفایل</h3>
          </div>
          <p className="mt-3 text-sm text-gray-600" dir="ltr">
            {user?.email ?? "—"}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            نام و شماره تماس در نسخه بعد قابل ویرایش می‌شود.
          </p>
        </div>

        <div className="card animate-fade-up d2">
          <h3 className="mb-2 font-bold text-gray-800">واحد پول</h3>
          <p className="text-sm text-gray-600">تومان</p>
          <p className="mt-1 text-xs text-gray-400">
            همه قیمت‌ها و بودجه‌ها به تومان ثبت و نمایش داده می‌شوند.
          </p>
        </div>

        <div className="card animate-fade-up d3">
          <div className="mb-2 flex items-center gap-2">
            <h3 className="font-bold text-gray-800">تحلیل هوشمند</h3>
            <span
              className={`badge ${
                aiOn ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"
              }`}
            >
              {aiOn ? "فعال" : "غیرفعال"}
            </span>
          </div>

          {aiOn ? (
            <p className="mt-2 text-xs leading-6 text-gray-500">
              برای هر پرونده گوشه‌ای با عنوان «اصل داستان این معامله» باز می‌شود؛
              در چند جمله می‌گوید مشتری کجای مسیر است، چرا این امتیاز را دارد،
              خطر یا فرصت اصلی کجاست و قدم بعدی چیست.
            </p>
          ) : (
            <p className="mt-2 text-xs leading-6 text-gray-500">
              این بخش در نسخه‌ای که در اختیار توست هنوز فعال نشده است.
              برای فعال‌سازی با تیم پشتیبانی هماهنگ کن؛ بقیه امور اپ بدون آن کامل کار می‌کند.
            </p>
          )}
        </div>

        <div className="card animate-fade-up d4 border-amber-200/70 bg-amber-50/70 text-xs leading-6 text-amber-800">
          این محصول «کمک‌یار تصمیم‌گیری» است و تضمینی برای بسته‌شدن معامله یا ارزش‌گذاری
          کارشناسی ملک ارائه نمی‌دهد.
        </div>
      </div>
    </AppShell>
  );
}