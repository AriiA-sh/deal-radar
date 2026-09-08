import type { DealStage } from "@/types";

export interface StageCadence {
  cadenceDays: number;
  nextAction: string;
}

export const STAGE_RULES: Record<DealStage, StageCadence> = {
  new_lead: { cadenceDays: 3, nextAction: "تماس اولیه برای نیازسنجی" },
  needs_assessment: { cadenceDays: 3, nextAction: "پیشنهاد فایل مناسب و ارسال جزئیات" },
  file_proposed: { cadenceDays: 4, nextAction: "هماهنگی بازدید حضوری" },
  visited: { cadenceDays: 5, nextAction: "گرفتن بازخورد بازدید و رفع اعتراض" },
  negotiation: { cadenceDays: 3, nextAction: "پیگیری مذاکره قیمت تا بستن معامله" },
  waiting: { cadenceDays: 5, nextAction: "پیگیری پاسخ مشتری/مالک" },
  won: { cadenceDays: 30, nextAction: "ثبت نتیجه و پیگیری پس از فروش" },
  lost: { cadenceDays: 60, nextAction: "بایگانی؛ بررسی دلیل از دست رفتن" },
};

const NEGOTIATION_KEYWORDS = [
  "تخفیف",
  "قرارداد",
  "پیش پرداخت",
  "پیش‌پرداخت",
  "قسط",
  "مذاکره",
  "چانه",
  "قیمت نهایی",
  "معاوضه",
];

export function hasNegotiationSignal(
  notes: string,
  objection: string,
  stage: DealStage
): boolean {
  if (stage === "negotiation") return true;
  if (objection === "price") return true;
  const n = notes.replace(/\u200c/g, " ");
  return NEGOTIATION_KEYWORDS.some((k) => n.includes(k));
}
