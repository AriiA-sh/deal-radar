import Link from "next/link";
import type { TodayCard } from "@/types";
import { humanizeDetail } from "@/lib/format";
import { FlameIcon, AlertIcon, HomeIcon, ClockIcon, ChatIcon } from "@/components/Icons";

const KIND_CONFIG: Record<
  TodayCard["kind"],
  {
    label: string;
    Icon: typeof FlameIcon;
    color: string;
    solid: string;
    ring: string;
    accent: string;
  }
> = {
  near_closing: {
    label: "Closing soon",
    Icon: FlameIcon,
    color: "from-red-400 to-rose-400",
    solid: "bg-red-400",
    ring: "ring-red-200",
    accent: "text-red-600",
  },
  burning: {
    label: "Going cold",
    Icon: AlertIcon,
    color: "from-amber-400 to-orange-400",
    solid: "bg-amber-400",
    ring: "ring-amber-200",
    accent: "text-amber-600",
  },
  hot_property: {
    label: "Hot listing",
    Icon: HomeIcon,
    color: "from-emerald-400 to-teal-400",
    solid: "bg-emerald-400",
    ring: "ring-emerald-200",
    accent: "text-emerald-600",
  },
  overdue_followup: {
    label: "Follow-up overdue",
    Icon: ClockIcon,
    color: "from-orange-400 to-amber-400",
    solid: "bg-orange-400",
    ring: "ring-orange-200",
    accent: "text-orange-600",
  },
  open_objection: {
    label: "Open objection",
    Icon: ChatIcon,
    color: "from-purple-400 to-violet-400",
    solid: "bg-purple-400",
    ring: "ring-purple-200",
    accent: "text-purple-600",
  },
};

export default function TodayCardItem({
  card,
  index = 0,
}: {
  card: TodayCard;
  index?: number;
}) {
  const cfg = KIND_CONFIG[card.kind];
  const href = card.customer_id
    ? `/customers/${card.customer_id}`
    : `/properties/${card.property_id}`;
  const isPulse =
    card.kind === "burning" || card.kind === "overdue_followup";

  return (
    <Link
      href={href}
      className={`card-hover animate-fade-up block ${isPulse ? "ring-2 ring-amber-200/60" : ""}`}
      style={{ animationDelay: `${60 + index * 65}ms` }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className={`${cfg.solid} flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${cfg.color} text-white shadow-md ${isPulse ? "animate-pulse-ring" : ""}`}
          >
            <cfg.Icon className="h-4.5 w-4.5" />
          </div>
          <span className={`badge bg-gray-100 ${cfg.accent}`}>
            {cfg.label}
          </span>
        </div>
        <span
          className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold leading-none text-gray-500"
          dir="ltr"
        >
          {card.intensity.toLocaleString("en-US")}%
        </span>
      </div>

      <p className="mb-2 break-words text-sm font-bold leading-6 text-gray-800">
        {card.title}
      </p>

      {card.reasons.length > 0 && (
        <ul className="mb-3 space-y-1 text-[11px] leading-5 text-gray-400">
          {card.reasons.slice(0, 3).map((r, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span className="mt-1 h-1 w-1 flex-shrink-0 rounded-full bg-gray-300" />
              <span>{humanizeDetail(r)}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex items-start gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-[11px] font-medium leading-5 text-indigo-600">
        <SparkleIcon className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
        <span className="min-w-0 break-words">Next step: {card.next_action}</span>
      </div>
    </Link>
  );
}

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    </svg>
  );
}