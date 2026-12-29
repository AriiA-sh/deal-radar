export function formatToman(value: number): string {
  if (!value) return "—";
  return `${value.toLocaleString("en-US")} Toman`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("en-US");
}

/**
 * Polish scoring detail strings for display: proper m²/≥ glyphs and
 * non-breaking spaces so units stay attached to their numbers on narrow cards.
 */
export function humanizeDetail(text: string): string {
  return text
    .replace(/(\d[\d,]*)\s*m2\b/g, "$1\u00a0m²")
    .replace(/>=\s*(\d+)/g, "≥\u00a0$1")
    .replace(/\u00a0m²\s+\(/g, "\u00a0m²\u00a0(");
}

export function clipText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  const end = lastSpace > Math.floor(maxLength * 0.6) ? lastSpace : maxLength;
  return `${cut.slice(0, end).trimEnd()}…`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function daysAgoLabel(iso: string | null | undefined): string {
  if (!iso) return "No interactions";
  const days = daysSince(iso);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${formatNumber(days)} days ago`;
}

export function daysSince(
  iso: string | null | undefined,
  now: Date = new Date()
): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}

export const STAGE_LABELS: Record<string, string> = {
  new_lead: "New lead",
  needs_assessment: "Needs assessment",
  file_proposed: "Listing proposed",
  visited: "Visited",
  negotiation: "Negotiation",
  waiting: "Waiting",
  won: "Won",
  lost: "Lost",
};

export const OUTCOME_LABELS: Record<string, string> = {
  positive: "Positive",
  neutral: "Neutral",
  negative: "Negative",
};

export const TYPE_LABELS: Record<string, string> = {
  call: "Call",
  visit: "Visit",
  meeting: "Meeting",
  message: "Message",
};

export const OBJECTION_LABELS: Record<string, string> = {
  price: "Price",
  location: "Location",
  condition: "Condition",
  legal: "Legal",
  other: "Other",
  none: "None",
};

export const STATUS_LABELS: Record<string, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  rented: "Rented",
  inactive: "Inactive",
};

export const INTENT_LABELS: Record<string, string> = {
  buy: "Buy",
  rent: "Rent",
};