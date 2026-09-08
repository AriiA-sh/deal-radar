export function formatToman(value: number): string {
  if (!value) return "—";
  return `${value.toLocaleString("fa-IR")} تومان`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("fa-IR");
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function daysAgoLabel(iso: string | null | undefined): string {
  if (!iso) return "بدون تعامل";
  const days = daysSince(iso);
  if (days <= 0) return "امروز";
  if (days === 1) return "دیروز";
  return `${formatNumber(days)} روز پیش`;
}

export function daysSince(
  iso: string | null | undefined,
  now: Date = new Date()
): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
}

export const STAGE_LABELS: Record<string, string> = {
  new_lead: "لید جدید",
  needs_assessment: "نیازسنجی",
  file_proposed: "فایل پیشنهادشده",
  visited: "بازدید",
  negotiation: "مذاکره",
  waiting: "منتظر مشتری/مالک",
  won: "برنده",
  lost: "باخته",
};

export const OUTCOME_LABELS: Record<string, string> = {
  positive: "مثبت",
  neutral: "بی‌طرف",
  negative: "منفی",
};

export const TYPE_LABELS: Record<string, string> = {
  call: "تماس",
  visit: "بازدید",
  meeting: "جلسه",
  message: "پیام",
};

export const OBJECTION_LABELS: Record<string, string> = {
  price: "قیمت",
  location: "موقعیت",
  condition: "وضعیت ملک",
  legal: "حقوقی/سند",
  other: "سایر",
  none: "ندارد",
};

export const STATUS_LABELS: Record<string, string> = {
  available: "آزاد",
  reserved: "رزرو",
  sold: "فروخته‌شده",
  rented: "اجاره‌داده‌شده",
  inactive: "غیرفعال",
};

export const INTENT_LABELS: Record<string, string> = {
  buy: "خرید",
  rent: "رهن و اجاره",
};
