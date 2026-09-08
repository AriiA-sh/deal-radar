import type { TodayCard } from "@/types";
import { daysSince } from "@/lib/format";
import { OBJECTION_LABELS } from "@/lib/format";
import type { ScoreComputation } from "@/lib/scoring/service";

const NEAR_CLOSING_MIN = 65;

export function buildTodayFeed(computations: ScoreComputation[]): TodayCard[] {
  const cards: TodayCard[] = [];

  for (const c of computations) {
    const { customer, deal } = c;
    const followUp = deal.factors.find((f) => f.key === "followup_health");

    // 🔥 معامله‌های نزدیک به بستن
    if (
      deal.score >= NEAR_CLOSING_MIN &&
      ["negotiation", "visited", "waiting"].includes(customer.deal_stage)
    ) {
      cards.push({
        kind: "near_closing",
        title: `${customer.name} — معامله داغ`,
        customer_id: customer.id,
        intensity: deal.score,
        reasons: factorsTop(deal.factors),
        next_action: deal.next_action,
      });
    }

    // ⚠️ مشتری‌های در حال سوختن
    const daysIdle = daysSince(customer.last_interaction_at);
    if (
      followUp &&
      followUp.value <= 0.35 &&
      Number.isFinite(daysIdle) &&
      daysIdle > 7
    ) {
      cards.push({
        kind: "burning",
        title: `${customer.name} — در حال سوختن`,
        customer_id: customer.id,
        intensity: Math.round((1 - followUp.value) * 100),
        reasons: [
          `آخرین تعامل ${daysIdle} روز پیش`,
          ...factorsTop(deal.factors),
        ],
        next_action: "یک تماس کوتاه برای زنده نگه‌داشتن ارتباط",
      });
    }

    // 💬 اعتراض باز
    const objection = findOpenObjection(c);
    if (objection) cards.push(objection);
  }

  // 🏠 فایل‌هایی که مشتری مناسب دارند
  cards.push(...collectHotProperties(computations));

  // ⏰ پیگیری‌های عقب‌افتاده
  const burningIds = new Set(
    cards.filter((c) => c.kind === "burning").map((c) => c.customer_id)
  );
  for (const c of computations) {
    if (burningIds.has(c.customer.id)) continue;
    const d = daysSince(c.customer.last_interaction_at);
    if (Number.isFinite(d) && d >= 14 && c.customer.deal_stage !== "won") {
      cards.push({
        kind: "overdue_followup",
        title: `${c.customer.name} — پیگیری عقب‌افتاده`,
        customer_id: c.customer.id,
        intensity: d,
        reasons: [`${d} روز بدون هیچ تعاملی`],
        next_action: c.deal.next_action,
      });
    }
  }

  const order: Record<TodayCard["kind"], number> = {
    near_closing: 0,
    burning: 1,
    open_objection: 2,
    hot_property: 3,
    overdue_followup: 4,
  };

  return cards
    .sort((a, b) => order[a.kind] - order[b.kind] || b.intensity - a.intensity)
    .slice(0, 12);
}

function factorsTop(
  factors: { label: string; value: number; detail: string }[]
): string[] {
  return [...factors]
    .filter((f) => f.value >= 0.6 && f.detail)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3)
    .map((f) => f.detail);
}

function findOpenObjection(c: ScoreComputation): TodayCard | null {
  const sorted = [...c.interactions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  for (let idx = 0; idx < Math.min(sorted.length, 5); idx++) {
    const i = sorted[idx];
    if (i.objection === "none") continue;
    const resolved = sorted
      .slice(0, idx)
      .some((later) => later.outcome === "positive");
    if (!resolved) {
      return {
        kind: "open_objection",
        title: `${c.customer.name} — اعتراض باز (${OBJECTION_LABELS[i.objection]})`,
        customer_id: c.customer.id,
        intensity: 70 + idx * 2,
        reasons: [
          i.notes ? `یادداشت: ${i.notes.slice(0, 80)}` : `اعتراض: ${OBJECTION_LABELS[i.objection]}`,
        ],
        next_action:
          i.objection === "price"
            ? "گزینه جایگزین در بودجه یا مذاکره قیمت آماده کن"
            : "اعتراض را در تماس بعدی مستقیم حل کن",
      };
    }
  }
  return null;
}

function collectHotProperties(computations: ScoreComputation[]): TodayCard[] {
  const bestByProperty = new Map<
    string,
    { name: string; score: number; reasons: string[]; next_action: string }
  >();
  for (const c of computations) {
    for (const m of c.matches.slice(0, 3)) {
      if (m.score < 70) continue;
      const existing = bestByProperty.get(m.property_id);
      if (!existing || m.score > existing.score) {
        bestByProperty.set(m.property_id, {
          name: c.customer.name,
          score: m.score,
          reasons: m.reasons.filter((r) => r.value >= 1).map((r) => r.detail),
          next_action: `پیشنهاد این فایل به ${c.customer.name}`,
        });
      }
    }
  }
  return [...bestByProperty.entries()]
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 4)
    .map(([propertyId, info]) => ({
      kind: "hot_property" as const,
      title: `فایل مناسب دارد: ${info.name}`,
      property_id: propertyId,
      intensity: info.score,
      reasons: info.reasons.length ? info.reasons : ["تطابق کلی بالا"],
      next_action: info.next_action,
    }));
}
