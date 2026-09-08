import { describe, it, expect } from "vitest";
import { computeMatchScore, rankProperties } from "@/lib/scoring/match-score";
import { computeDealScore } from "@/lib/scoring/deal-score";
import { hasNegotiationSignal, STAGE_RULES } from "@/lib/scoring/next-action";
import type {
  Customer,
  Interaction,
  Property,
  DealStage,
} from "@/types";

function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: "c1",
    owner_user_id: "u1",
    name: "مشتری تست",
    phone: null,
    intent: "buy",
    budget_min: 4_000_000_000,
    budget_max: 5_000_000_000,
    areas: ["سعادت‌آباد"],
    property_type: "apartment",
    min_area_m2: 80,
    bedrooms: 2,
    parking_required: true,
    must_haves: [],
    deal_stage: "visited",
    score: 0,
    last_interaction_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

function makeProperty(overrides: Partial<Property> = {}): Property {
  return {
    id: "p1",
    owner_user_id: "u1",
    title: "آپارتمان تست",
    area: "سعادت‌آباد",
    neighborhood: "سرو",
    price: 4_500_000_000,
    area_m2: 90,
    bedrooms: 2,
    floor: 3,
    parking: true,
    age_years: 5,
    features: ["آسانسور"],
    status: "available",
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

function makeInteraction(
  overrides: Partial<Interaction> = {}
): Pick<Interaction, "type" | "outcome" | "objection" | "notes" | "created_at"> {
  return {
    type: "call",
    outcome: "positive",
    objection: "none",
    notes: "",
    created_at: new Date(Date.now() - 86_400_000).toISOString(),
    ...overrides,
  };
}

describe("Match Score", () => {
  it("فایل کاملاً منطبق امتیاز بالا می‌گیرد", () => {
    const c = makeCustomer();
    const p = makeProperty({ features: [] });
    const result = computeMatchScore(c, p);
    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.reasons.length).toBe(6);
  });

  it("فایل خارج از بودجه جریمه می‌شود", () => {
    const c = makeCustomer();
    const good = computeMatchScore(c, makeProperty()).score;
    const bad = computeMatchScore(c, makeProperty({ price: 12_000_000_000 })).score;
    expect(bad).toBeLessThan(good);
  });

  it("پارکینگ الزامیِ نبودِ پارکینگ را جریمه می‌کند", () => {
    const c = makeCustomer();
    const withParking = computeMatchScore(c, makeProperty({ features: [] })).score;
    const noParking = computeMatchScore(c, makeProperty({ parking: false, features: [] }))
      .score;
    expect(noParking).toBeLessThan(withParking);
  });

  it("rankProperties مرتب‌سازی نزولی انجام می‌دهد", () => {
    const c = makeCustomer();
    const list = [
      makeProperty({ id: "bad", price: 20_000_000_000 }),
      makeProperty({ id: "good" }),
      makeProperty({ id: "mid", price: 5_500_000_000 }),
    ];
    const ranked = rankProperties(c, list);
    expect(ranked[0].property_id).toBe("good");
    expect(ranked[2].property_id).toBe("bad");
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
  });

  it("فایل با قیمت خیلی بالاتر از بودجه نباید امتیاز خوب بگیرد", () => {
    const c = makeCustomer(); // بودجه ۴ تا ۵ میلیارد
    const overBudget = computeMatchScore(c, makeProperty({ price: 12_000_000_000 }));
    const budgetReason = overBudget.reasons.find((r) => r.key === "budget")!;
    expect(budgetReason.value).toBe(0.15);
    expect(budgetReason.detail).toBe("خارج از بودجه");
    const inBudget = computeMatchScore(c, makeProperty()).score;
    expect(inBudget - overBudget.score).toBeGreaterThanOrEqual(25);
  });

  it("فایل کمی پایین‌تر از حداقل بودجه همچنان امتیاز منطقی دارد", () => {
    const c = makeCustomer(); // min=4B, max=5B
    const slightlyLow = computeMatchScore(c, makeProperty({ price: 3_700_000_000 }));
    const budgetReason = slightlyLow.reasons.find((r) => r.key === "budget")!;
    expect(budgetReason.value).toBe(0.5);
  });
});

describe("Deal Score", () => {
  const now = new Date();

  it("مشتری بدون هیچ تعاملی امتیاز پایین دارد", () => {
    const c = makeCustomer({ last_interaction_at: null, deal_stage: "new_lead" });
    const r = computeDealScore({
      customer: c,
      interactions: [],
      matches: [],
      now,
    });
    expect(r.score).toBeLessThanOrEqual(30);
  });

  it("تعامل اخیر + بازدید + تطابق خوب امتیاز بالا می‌دهد", () => {
    const c = makeCustomer();
    const interactions = [
      makeInteraction({ type: "visit", outcome: "positive", created_at: new Date().toISOString() }),
      makeInteraction({ type: "call", created_at: new Date(Date.now() - 3 * 86_400_000).toISOString() }),
    ];
    const matches = [
      { customer_id: c.id, property_id: "p1", score: 90, reasons: [] },
    ];
    const r = computeDealScore({ customer: c, interactions, matches, now });
    expect(r.score).toBeGreaterThan(55);
  });

  it("پیگیری عقب‌افتاده سلامت پیگیری را پایین می‌آورد", () => {
    const c = makeCustomer({
      last_interaction_at: new Date(now.getTime() - 40 * 86_400_000).toISOString(),
    });
    const stale = [makeInteraction({ created_at: new Date(now.getTime() - 40 * 86_400_000).toISOString() })];
    const fresh = [makeInteraction()];
    const staleScore = computeDealScore({ customer: c, interactions: stale, now }).score;
    const freshScore = computeDealScore({ customer: c, interactions: fresh, now }).score;
    expect(freshScore).toBeGreaterThan(staleScore);
  });

  it("سیگنال مذاکره از روی یادداشت شناسایی می‌شود", () => {
    const c = makeCustomer();
    const interactions = [
      makeInteraction({
        type: "visit",
        outcome: "neutral",
        objection: "price",
        notes: "گفت اگر تخفیف بدهند معامله می‌کنیم",
        created_at: new Date().toISOString(),
      }),
    ];
    const r = computeDealScore({ customer: c, interactions, now });
    const negotiationFactor = r.factors.find((f) => f.key === "negotiation")!;
    expect(negotiationFactor.value).toBeGreaterThan(0);
  });

  it("یک اعتراض قیمتی دو بار شمرده نمی‌شود", () => {
    const c = makeCustomer({ deal_stage: "visited" });
    const interactions = [
      makeInteraction({
        type: "visit",
        outcome: "neutral",
        objection: "price",
        notes: "",
        created_at: new Date().toISOString(),
      }),
    ];
    const r = computeDealScore({ customer: c, interactions, now });
    const f = r.factors.find((factor) => factor.key === "negotiation")!;
    expect(f.value).toBeCloseTo(0.34);
  });

  it("امتیاز با now ثابت قابل بازتولید است", () => {
    const fixed = new Date("2026-01-01T12:00:00Z");
    const c = makeCustomer({
      last_interaction_at: new Date(fixed.getTime() - 3 * 86_400_000).toISOString(),
    });
    const interactions = [
      makeInteraction({
        created_at: new Date(fixed.getTime() - 3 * 86_400_000).toISOString(),
      }),
    ];
    const first = computeDealScore({ customer: c, interactions, now: fixed });
    const second = computeDealScore({ customer: c, interactions, now: fixed });
    expect(second).toEqual(first);
    const recency = first.factors.find((f) => f.key === "recency")!;
    expect(recency.value).toBeCloseTo(0.8);
  });

  it("همه فاکتورها با وزن‌های سند مطابقند", () => {
    const r = computeDealScore({
      customer: makeCustomer(),
      interactions: [makeInteraction()],
      now,
    });
    const weights = r.factors.map((f) => f.weight);
    expect(weights).toEqual([20, 20, 15, 15, 15, 15]);
    expect(r.factors.length).toBe(6);
  });
});

describe("Next Action rules", () => {
  it("کلیدواژه‌های مذاکره را تشخیص می‌دهد", () => {
    expect(hasNegotiationSignal("روی قیمت نهایی چانه زد", "none", "visited")).toBe(true);
    expect(hasNegotiationSignal("فقط بازدید کرد و رفت", "none", "visited")).toBe(false);
    expect(hasNegotiationSignal("", "price", "visited")).toBe(true);
  });

  it("هر مرحله cadence و اقدام بعدی دارد", () => {
    const stages: DealStage[] = [
      "new_lead",
      "needs_assessment",
      "file_proposed",
      "visited",
      "negotiation",
      "waiting",
      "won",
      "lost",
    ];
    for (const s of stages) {
      expect(STAGE_RULES[s].cadenceDays).toBeGreaterThan(0);
      expect(STAGE_RULES[s].nextAction.length).toBeGreaterThan(3);
    }
  });
});
