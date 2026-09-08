import type {
  Customer,
  DealScoreResult,
  DealStage,
  Interaction,
  MatchScoreResult,
  ScoreFactor,
} from "@/types";
import { daysSince } from "@/lib/format";
import { hasNegotiationSignal, STAGE_RULES } from "@/lib/scoring/next-action";

interface DealScoreInput {
  customer: Customer;
  interactions: Pick<
    Interaction,
    "type" | "outcome" | "objection" | "notes" | "created_at"
  >[];
  matches?: MatchScoreResult[];
  now?: Date;
}

function recencyValue(lastInteractionAt: string | null, now: Date): [number, string] {
  if (!lastInteractionAt) return [0, "هیچ تعاملی ثبت نشده"];
  const days = daysSince(lastInteractionAt, now);
  if (days <= 2) return [1, `تعامل ${days} روز پیش`];
  if (days <= 7) return [0.8, `تعامل ${days} روز پیش`];
  if (days <= 14) return [0.6, `تعامل ${days} روز پیش`];
  if (days <= 30) return [0.3, `تعامل ${days} روز پیش؛ در حال سرد شدن`];
  return [0.05, `آخرین تعامل ${days} روز پیش`];
}

function visitValue(
  interactions: DealScoreInput["interactions"]
): [number, string] {
  const visits = interactions.filter((i) => i.type === "visit");
  if (visits.length > 0)
    return [
      visits.some((v) => v.outcome !== "negative") ? 1 : 0.5,
      `${visits.length} بازدید انجام شده`,
    ];
  if (interactions.length > 0) return [0.4, "فقط تماس/پیام؛ هنوز بازدید نشده"];
  return [0, "بدون بازدید"];
}

function budgetFitValue(matches: MatchScoreResult[] | undefined): [number, string] {
  if (!matches || matches.length === 0) return [0.3, "فایل مناسبی برای مقایسه بودجه ثبت نشده"];
  const best = matches[0];
  const budgetReason = best.reasons.find((r) => r.key === "budget");
  return [budgetReason?.value ?? 0.3, budgetReason?.detail ?? ""];
}

function propertyFitValue(matches: MatchScoreResult[] | undefined): [number, string] {
  if (!matches || matches.length === 0) return [0.3, "فایلی برای تطبیق وجود ندارد"];
  const best = matches[0];
  return [best.score / 100, `بهترین تطابق فایل: ${best.score}٪`];
}

function negotiationValue(
  input: DealScoreInput
): [number, string] {
  let hits = 0;
  for (const i of input.interactions) {
    if (hasNegotiationSignal(i.notes ?? "", i.objection, input.customer.deal_stage))
      hits++;
  }
  if (input.customer.deal_stage === "negotiation") hits += 2;
  const value = Math.min(1, hits * 0.34);
  if (value === 0) return [0, "نشانه مذاکره دیده نشد"];
  return [value, value >= 1 ? "سیگنال قوی مذاکره/چانه‌زنی" : "نشانه‌های اولیه مذاکره"];
}

function followUpHealthValue(input: DealScoreInput, now: Date): [number, string] {
  const rule = STAGE_RULES[input.customer.deal_stage];
  if (!input.customer.last_interaction_at && !input.interactions.length)
    return [0.3, "هنوز پیگیری اول انجام نشده"];
  const last = input.interactions[0]?.created_at ?? input.customer.last_interaction_at;
  if (!last) return [0.3, "تاریخ پیگیری مشخص نیست"];
  const days = daysSince(last, now);
  const cadence = rule.cadenceDays;
  if (days <= cadence) return [1, `پیگیری به‌روز (${days} از ${cadence} روز)`];
  const overdueRatio = (days - cadence) / cadence;
  const v = Math.max(0, 1 - overdueRatio);
  return [v, v > 0 ? `${days} روز بدون پیگیری` : `${days} روز بدون پیگیری؛ عقب‌افتاده`];
}

export function computeDealScore(input: DealScoreInput): DealScoreResult {
  const now = input.now ?? new Date();
  const sortedInteractions = [...input.interactions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  const withSorted = { ...input, interactions: sortedInteractions };

  const specs: { key: string; label: string; weight: number; calc: () => [number, string] }[] =
    [
      {
        key: "recency",
        label: "تازگی تعامل",
        weight: 20,
        calc: () => recencyValue(input.customer.last_interaction_at, now),
      },
      {
        key: "visit",
        label: "بازدید انجام‌شده",
        weight: 20,
        calc: () => visitValue(sortedInteractions),
      },
      {
        key: "budget_fit",
        label: "تناسب بودجه",
        weight: 15,
        calc: () => budgetFitValue(withSorted.matches),
      },
      {
        key: "property_fit",
        label: "تطابق بهترین فایل",
        weight: 15,
        calc: () => propertyFitValue(withSorted.matches),
      },
      {
        key: "negotiation",
        label: "سیگنال مذاکره",
        weight: 15,
        calc: () => negotiationValue(withSorted),
      },
      {
        key: "followup_health",
        label: "سلامت پیگیری",
        weight: 15,
        calc: () => followUpHealthValue(withSorted, now),
      },
    ];

  const factors: ScoreFactor[] = [];
  let total = 0;
  for (const s of specs) {
    const [value, detail] = s.calc();
    total += s.weight * value;
    factors.push({ key: s.key, label: s.label, weight: s.weight, value, detail });
  }

  const stageHint = suggestStage(input.customer.deal_stage, sortedInteractions);
  const nextAction = buildNextAction(stageHint, factors);

  return {
    customer_id: input.customer.id,
    score: Math.round(total),
    factors,
    next_action: nextAction,
    stage_hint: stageHint,
  };
}

function suggestStage(current: DealStage, interactions: { type: string }[]): DealStage {
  if (current === "won" || current === "lost") return current;
  const hasVisit = interactions.some((i) => i.type === "visit");
  if (!hasVisit && current === "new_lead") return "new_lead";
  if (hasVisit && (current === "new_lead" || current === "needs_assessment"))
    return "visited";
  return current;
}

function buildNextAction(stage: DealStage, factors: ScoreFactor[]): string {
  const base = STAGE_RULES[stage].nextAction;
  const followUp = factors.find((f) => f.key === "followup_health");
  if (followUp && followUp.value < 0.4) return "پیگیری فوری؛ ارتباط بیش از حد طول کشیده";
  return base;
}
