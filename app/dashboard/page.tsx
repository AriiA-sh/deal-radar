import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import TodayCardItem from "@/components/dashboard/TodayCardItem";
import { computeAllScores } from "@/lib/scoring/service";
import { buildTodayFeed } from "@/lib/today/build-feed";

export const dynamic = "force-dynamic";

function getJalaliGreeting(): { greeting: string; date: string } {
  const now = new Date();
  const hour = now.getHours();
  let greeting = "صبح بخیر";
  if (hour >= 12 && hour < 17) greeting = "ظهر بخیر";
  else if (hour >= 17 && hour < 21) greeting = "عصر بخیر";
  else if (hour >= 21) greeting = "شب بخیر";
  const date = now.toLocaleDateString("fa-IR", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  return { greeting, date };
}

export default async function DashboardPage() {
  let feed: Awaited<ReturnType<typeof buildTodayFeed>> = [];
  let error: string | null = null;

  try {
    const computations = await computeAllScores();
    feed = buildTodayFeed(computations);
  } catch (e) {
    error = e instanceof Error ? e.message : "خطا";
  }

  const { greeting, date } = getJalaliGreeting();

  return (
    <AppShell active="/dashboard">
      <div className="mb-8 animate-fade-up">
        <p className="mb-1 text-sm text-indigo-500">{date}</p>
        <h1 className="text-2xl font-extrabold text-gray-800">{greeting}</h1>
        <p className="mt-1.5 text-[13px] text-gray-400">
          مهم‌ترین کارهایی که الان ارزش پیگیری دارند
        </p>
      </div>

      {error && (
        <div className="card animate-scale-in border-red-200 bg-red-50/80 text-sm text-red-600">
          خطا در بارگذاری داده: {error}
        </div>
      )}

      {!error && feed.length === 0 && (
        <div className="card animate-scale-in border-dashed border-indigo-200 bg-indigo-50/40 text-center">
          <div className="mb-3 text-4xl animate-float">🎯</div>
          <p className="mb-1 text-sm font-bold text-gray-700">
            فعلاً چیزی برای نمایش نیست
          </p>
          <p className="mb-4 text-xs text-gray-400">
            چند مشتری و فایل ثبت کن تا اولویت‌ها ساخته شوند.
          </p>
          <div className="flex justify-center gap-2">
            <Link href="/customers" className="btn-primary btn-glow text-xs">
              ثبت مشتری
            </Link>
            <Link href="/properties" className="btn-ghost text-xs">
              ثبت فایل
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {feed.map((card, i) => (
          <TodayCardItem
            key={`${card.kind}-${card.customer_id ?? card.property_id}-${i}`}
            card={card}
            index={i}
          />
        ))}
      </div>
    </AppShell>
  );
}