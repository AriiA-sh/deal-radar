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

function recencyLabel(days: number): string {
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

function recencyValue(lastInteractionAt: string | null, now: Date): [number, string] {
  if (!lastInteractionAt) return [0, "No interactions logged"];
  const days = daysSince(lastInteractionAt, now);
  if (days <= 2) return [1, `Interaction ${recencyLabel(days)}`];
  if (days <= 7) return [0.8, `Interaction ${recencyLabel(days)}`];
  if (days <= 14) return [0.6, `Interaction ${recencyLabel(days)}`];
  if (days <= 30) return [0.3, `Interaction ${recencyLabel(days)}; going cold`];
  return [0.05, `Last interaction ${days} days ago`];
}

function visitValue(
  interactions: DealScoreInput["interactions"]
): [number, string] {
  const visits = interactions.filter((i) => i.type === "visit");
  if (visits.length > 0)
    return [
      visits.some((v) => v.outcome !== "negative") ? 1 : 0.5,
      `${visits.length} visit${visits.length === 1 ? "" : "s"} completed`,
    ];
  if (interactions.length > 0) return [0.4, "Only calls/messages; no visit yet"];
  return [0, "No visits"];
}

function budgetFitValue(matches: MatchScoreResult[] | undefined): [number, string] {
  if (!matches || matches.length === 0) return [0.3, "No suitable listing logged to compare budgets"];
  const best = matches[0];
  const budgetReason = best.reasons.find((r) => r.key === "budget");
  return [budgetReason?.value ?? 0.3, budgetReason?.detail ?? ""];
}

function propertyFitValue(matches: MatchScoreResult[] | undefined): [number, string] {
  if (!matches || matches.length === 0) return [0.3, "No listing available to match"];
  const best = matches[0];
  return [best.score / 100, `Best listing match: ${best.score}%`];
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
  if (value === 0) return [0, "No negotiation signal detected"];
  return [value, value >= 1 ? "Strong negotiation/bargaining signal" : "Early signs of negotiation"];
}

function followUpHealthValue(input: DealScoreInput, now: Date): [number, string] {
  const rule = STAGE_RULES[input.customer.deal_stage];
  if (!input.customer.last_interaction_at && !input.interactions.length)
    return [0.3, "Initial follow-up not done yet"];
  const last = input.interactions[0]?.created_at ?? input.customer.last_interaction_at;
  if (!last) return [0.3, "Follow-up date is unclear"];
  const days = daysSince(last, now);
  const cadence = rule.cadenceDays;
  if (days <= cadence) return [1, `Follow-up on track (${days} of ${cadence} days)`];
  const overdueRatio = (days - cadence) / cadence;
  const v = Math.max(0, 1 - overdueRatio);
  return [v, v > 0 ? `${days} days without follow-up` : `${days} days without follow-up; overdue`];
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
        label: "Recent activity",
        weight: 20,
        calc: () => recencyValue(input.customer.last_interaction_at, now),
      },
      {
        key: "visit",
        label: "Visit completed",
        weight: 20,
        calc: () => visitValue(sortedInteractions),
      },
      {
        key: "budget_fit",
        label: "Budget fit",
        weight: 15,
        calc: () => budgetFitValue(withSorted.matches),
      },
      {
        key: "property_fit",
        label: "Best listing match",
        weight: 15,
        calc: () => propertyFitValue(withSorted.matches),
      },
      {
        key: "negotiation",
        label: "Negotiation signal",
        weight: 15,
        calc: () => negotiationValue(withSorted),
      },
      {
        key: "followup_health",
        label: "Follow-up health",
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
  if (followUp && followUp.value < 0.4) return "Follow up urgently; too much time has passed since last contact";
  return base;
}