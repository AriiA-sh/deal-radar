import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import TodayCardItem from "@/components/dashboard/TodayCardItem";
import LoadSampleDataButton from "@/components/dashboard/LoadSampleDataButton";
import { computeAllScores } from "@/lib/scoring/service";
import { buildTodayFeed } from "@/lib/today/build-feed";

export const dynamic = "force-dynamic";

function getJalaliGreeting(): { greeting: string; date: string } {
  const now = new Date();
  const hour = now.getHours();
  let greeting = "Good morning";
  if (hour >= 12 && hour < 17) greeting = "Good afternoon";
  else if (hour >= 17 && hour < 21) greeting = "Good evening";
  else if (hour >= 21) greeting = "Good night";
  const date = now.toLocaleDateString("en-US", {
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
    error = e instanceof Error ? e.message : "Error";
  }

  const { greeting, date } = getJalaliGreeting();

  return (
    <AppShell active="/dashboard">
      <div className="mb-6 animate-fade-up sm:mb-8">
        <p className="mb-1 text-xs text-indigo-500 sm:text-sm">{date}</p>
        <h1 className="text-2xl font-extrabold leading-tight text-gray-800 sm:text-3xl">
          {greeting}
        </h1>
        <p className="mt-1.5 text-xs leading-5 text-gray-400 sm:text-[13px]">
          The deals most worth following up on right now
        </p>
      </div>

      {error && (
        <div className="card animate-scale-in break-words border-red-200 bg-red-50/80 text-sm text-red-600">
          Failed to load data: {error}
        </div>
      )}

      {!error && feed.length === 0 && (
        <div className="card animate-scale-in border-dashed border-indigo-200 bg-indigo-50/40 text-center">
          <div className="mb-3 text-4xl animate-float">🎯</div>
          <p className="mb-1 text-sm font-bold text-gray-700">
            Nothing to show yet
          </p>
          <p className="mb-4 text-xs text-gray-400">
            Load a sample workspace or add a few customers and listings.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <LoadSampleDataButton />
            <Link href="/customers" className="btn-ghost text-xs">
              Add customer
            </Link>
            <Link href="/properties" className="btn-ghost text-xs">
              Add listing
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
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