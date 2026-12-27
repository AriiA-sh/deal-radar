import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { interactionSchema } from "@/lib/validation/schemas";
import { computeDealScore } from "@/lib/scoring/deal-score";
import { rankProperties } from "@/lib/scoring/match-score";
import { isAiEnabled, createGeminiProvider } from "@/lib/ai/gemini";
import type { AiSignals, Customer, Property } from "@/types";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = interactionSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json({ error: "validation", details: parsed.error.flatten().fieldErrors }, { status: 400 });

  const input = parsed.data;

  const [customerRes] = await Promise.all([
    supabase.from("customers").select("*").eq("id", input.customer_id).single(),
  ]);
  if (customerRes.error || !customerRes.data)
    return NextResponse.json({ error: "customer not found" }, { status: 404 });
  const customer = customerRes.data as unknown as Customer;

  let aiSignals: AiSignals | null = null;
  if (isAiEnabled() && input.notes.length >= 10) {
    const provider = createGeminiProvider();
    const context = `Customer: ${customer.name}, stage: ${customer.deal_stage}`;
    aiSignals = await provider.extractSignals(input.notes, context);
  }

  const { data: interaction, error } = await supabase
    .from("interactions")
    .insert({
      user_id: user.id,
      customer_id: input.customer_id,
      property_id: input.property_id ?? null,
      type: input.type,
      outcome: input.outcome,
      objection: input.objection,
      notes: input.notes,
      ai_signals: aiSignals,
    })
    .select()
    .single();

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  // Update stage based on interaction type
  let nextStage = customer.deal_stage;
  if (input.type === "visit") {
    if (["new_lead", "needs_assessment", "file_proposed"].includes(customer.deal_stage))
      nextStage = "visited";
  } else if (customer.deal_stage === "new_lead") {
    nextStage = "needs_assessment";
  }
  if (aiSignals && aiSignals.objection === "price" && nextStage === "visited")
    nextStage = "negotiation";

  // Recompute Deal Score
  const [propsRes, interactionsRes] = await Promise.all([
    supabase.from("properties").select("*").in("status", ["available", "reserved"]),
    supabase
      .from("interactions")
      .select("type,outcome,objection,notes,created_at")
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const properties = (propsRes.data ?? []) as unknown as Property[];
  const matches = rankProperties(customer, properties).slice(0, 5);
  const interactionsForScore = (interactionsRes.data ?? []) as never[];

  const deal = computeDealScore({
    customer: { ...customer, deal_stage: nextStage },
    interactions: interactionsForScore,
    matches,
  });

  await Promise.all([
    supabase
      .from("customers")
      .update({
        score: deal.score,
        deal_stage: nextStage,
        last_interaction_at: new Date().toISOString(),
      })
      .eq("id", customer.id),
    supabase.from("score_snapshots").insert({
      customer_id: customer.id,
      score: deal.score,
      factors_json: {
        factors: deal.factors,
        stage_hint: deal.stage_hint,
        next_action: deal.next_action,
      },
    }),
    ...matches.slice(0, 5).map((m) =>
      supabase.from("match_scores").upsert(
        {
          customer_id: m.customer_id,
          property_id: m.property_id,
          score: m.score,
          reasons_json: m.reasons,
        },
        { onConflict: "customer_id,property_id" }
      )
    ),
  ]);

  return NextResponse.json({ interaction, deal }, { status: 201 });
}
