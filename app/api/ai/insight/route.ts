import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { computeDealScore } from "@/lib/scoring/deal-score";
import { rankProperties } from "@/lib/scoring/match-score";
import { daysSince, STAGE_LABELS, TYPE_LABELS, OUTCOME_LABELS, OBJECTION_LABELS } from "@/lib/format";
import { isAiEnabled, createGeminiProvider } from "@/lib/ai/gemini";
import type { DealInsightContext } from "@/lib/ai/gemini";
import type { AiSignals, Customer, Interaction, Property } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customer_id");
    if (!customerId)
      return NextResponse.json({ error: "customer_id required" }, { status: 400 });

    const [customerRes, interactionsRes, propertiesRes] = await Promise.all([
      supabase.from("customers").select("*").eq("id", customerId).single(),
      supabase
        .from("interactions")
        .select("type,outcome,objection,notes,ai_signals,created_at")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase.from("properties").select("*").in("status", ["available", "reserved"]),
    ]);

    if (customerRes.error || !customerRes.data)
      return NextResponse.json({ error: "customer not found" }, { status: 404 });
    const customer = customerRes.data as unknown as Customer;
    const interactions = (interactionsRes.data ?? []) as unknown as Interaction[];
    const properties = (propertiesRes.data ?? []) as unknown as Property[];

    const matches = rankProperties(customer, properties).slice(0, 5);
    const deal = computeDealScore({ customer, interactions, matches });

    if (!isAiEnabled())
      return NextResponse.json({ enabled: false, insight: null });

    const sortedFactors = [...deal.factors].sort((a, b) => b.value * b.weight - a.value * a.weight);
    const strongest = sortedFactors[0];
    const weakest = sortedFactors[sortedFactors.length - 1];

    const bestMatch = matches[0];
    const ctx: DealInsightContext = {
      customerName: customer.name,
      stage: customer.deal_stage,
      stageLabel: STAGE_LABELS[customer.deal_stage] ?? customer.deal_stage,
      score: deal.score,
      nextAction: deal.next_action,
      strongestFactor: strongest ? `${strongest.label} — ${strongest.detail}` : "",
      weakestFactor: weakest ? `${weakest.label} — ${weakest.detail}` : "",
      bestMatch: bestMatch
        ? `Match ${bestMatch.score}% (based on: ${bestMatch.reasons
            .slice(0, 2)
            .map((r) => r.detail)
            .filter(Boolean)
            .join(", ")})`
        : "No suitable listing available right now",
      lastInteractionLabel: customer.last_interaction_at
        ? `${daysSince(customer.last_interaction_at)} days ago`
        : "No interactions logged",
      interactions: interactions.slice(0, 5).map((i) => {
        const ai = i.ai_signals as AiSignals | null;
        return {
          typeLabel: TYPE_LABELS[i.type] ?? i.type,
          outcomeLabel: OUTCOME_LABELS[i.outcome] ?? i.outcome,
          objectionLabel: OBJECTION_LABELS[i.objection] ?? i.objection,
          notes: i.notes ? i.notes.slice(0, 180) : undefined,
          buyingSignal: ai?.buying_signal,
        };
      }),
    };

    const provider = createGeminiProvider();
    const insight = await provider.explainDeal(ctx);
    if (!insight)
      return NextResponse.json(
        { enabled: true, insight: null, error: provider.lastError || `AI call failed (${provider.model})` },
        { status: 502 }
      );

    return NextResponse.json({ enabled: true, insight, generatedAt: new Date().toISOString() });
  } catch (e) {
    const message = e instanceof Error ? e.message : "error";
    const status = message === "UNAUTHORIZED" ? 401 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}