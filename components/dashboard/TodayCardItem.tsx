import type { ComponentType } from "react";
import Link from "next/link";
import type { TodayCard } from "@/types";
import { humanizeDetail } from "@/lib/format";
import {
  ArrowRightIcon,
  ChatIcon,
  ClockIcon,
  FlameIcon,
  HomeIcon,
  SnowflakeIcon,
} from "@/components/Icons";

type IconComponent = ComponentType<{ className?: string }>;

interface KindStyle {
  label: string;
  Icon: IconComponent;
  tileBg: string;
  tileBorder: string;
  tileInk: string;
  badgeBg: string;
  badgeBorder: string;
  badgeInk: string;
  edge?: string;
}

/*
 * Colours are inline hex values on purpose: they stay readable even on
 * browsers that do not understand the oklch() palette Tailwind v4 emits.
 */
const KIND_STYLES: Record<TodayCard["kind"], KindStyle> = {
  near_closing: {
    label: "Closing soon",
    Icon: FlameIcon,
    tileBg: "#FBEDE8",
    tileBorder: "#F0D2C6",
    tileInk: "#A8432B",
    badgeBg: "#FCF5F1",
    badgeBorder: "#EFD6CB",
    badgeInk: "#8E3A25",
  },
  burning: {
    label: "Going cold",
    Icon: SnowflakeIcon,
    tileBg: "#FAF2E1",
    tileBorder: "#EDD9B4",
    tileInk: "#946211",
    badgeBg: "#FCF7EC",
    badgeBorder: "#EDDAB8",
    badgeInk: "#7C520E",
    edge: "#EBD6AE",
  },
  hot_property: {
    label: "Hot listing",
    Icon: HomeIcon,
    tileBg: "#EAF3EE",
    tileBorder: "#C8E0D2",
    tileInk: "#1F6A46",
    badgeBg: "#F2F8F4",
    badgeBorder: "#C9E1D3",
    badgeInk: "#1B5A3B",
  },
  overdue_followup: {
    label: "Follow-up overdue",
    Icon: ClockIcon,
    tileBg: "#FBEFE4",
    tileBorder: "#F0D3BA",
    tileInk: "#A4531A",
    badgeBg: "#FDF5ED",
    badgeBorder: "#EFD6C0",
    badgeInk: "#8B4615",
    edge: "#ECD3BC",
  },
  open_objection: {
    label: "Open objection",
    Icon: ChatIcon,
    tileBg: "#F2EFFA",
    tileBorder: "#DCD5EF",
    tileInk: "#5A3FA3",
    badgeBg: "#F8F6FC",
    badgeBorder: "#DDD6EF",
    badgeInk: "#4F378F",
  },
};

export default function TodayCardItem({
  card,
  index = 0,
}: {
  card: TodayCard;
  index?: number;
}) {
  const style = KIND_STYLES[card.kind];
  const href = card.customer_id
    ? `/customers/${card.customer_id}`
    : `/properties/${card.property_id}`;
  const isPulse =
    card.kind === "burning" || card.kind === "overdue_followup";

  return (
    <Link
      href={href}
      className={`card-hover animate-fade-up block ${isPulse ? "ring-2 ring-amber-200/60" : ""}`}
      style={{
        animationDelay: `${60 + index * 65}ms`,
        ...(style.edge ? { borderColor: style.edge } : {}),
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px]"
            style={{
              backgroundColor: style.tileBg,
              border: `1px solid ${style.tileBorder}`,
              color: style.tileInk,
              boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.65)",
            }}
          >
            <style.Icon className="h-[19px] w-[19px]" />
          </div>
          <span
            className="inline-flex items-center rounded-full px-2.5 py-[3px] text-[11px] font-semibold leading-none"
            style={{
              backgroundColor: style.badgeBg,
              border: `1px solid ${style.badgeBorder}`,
              color: style.badgeInk,
            }}
          >
            {style.label}
          </span>
        </div>
        <span
          className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none tabular-nums"
          style={{ backgroundColor: "#F2F4F7", color: "#475467" }}
          dir="ltr"
        >
          {card.intensity.toLocaleString("en-US")}%
        </span>
      </div>

      <p
        className="mb-2 break-words text-sm font-bold leading-6"
        style={{ color: "#1F2937" }}
      >
        {card.title}
      </p>

      {card.reasons.length > 0 && (
        <ul
          className="mb-3 space-y-1 text-[11px] leading-5"
          style={{ color: "#6B7280" }}
        >
          {card.reasons.slice(0, 3).map((r, i) => (
            <li key={i} className="flex items-start gap-1.5">
              <span
                className="mt-2 h-1 w-1 flex-shrink-0 rounded-full"
                style={{ backgroundColor: "#D1D5DB" }}
              />
              <span>{humanizeDetail(r)}</span>
            </li>
          ))}
        </ul>
      )}

      <div
        className="flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] font-medium leading-5"
        style={{ backgroundColor: "#EEF2FF", color: "#4338CA" }}
      >
        <ArrowRightIcon className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" />
        <span className="min-w-0 break-words">
          <span className="font-semibold">Next step:</span> {card.next_action}
        </span>
      </div>
    </Link>
  );
}
