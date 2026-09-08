import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { customerSchema } from "@/lib/validation/schemas";
import { computeDealScore } from "@/lib/scoring/deal-score";
import { rankProperties } from "@/lib/scoring/match-score";
import type { Customer, Property } from "@/types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .order("score", { ascending: false });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ customers: data });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = customerSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: "validation", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );

  const { data, error } = await supabase
    .from("customers")
    .insert({ ...parsed.data, owner_user_id: user.id })
    .select()
    .single();

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  const customer = data as unknown as Customer;

  const { data: propsData } = await supabase
    .from("properties")
    .select("*")
    .in("status", ["available", "reserved"]);
  const properties = (propsData ?? []) as unknown as Property[];
  const matches = rankProperties(customer, properties).slice(0, 5);
  const deal = computeDealScore({
    customer,
    interactions: [],
    matches,
  });

  if (properties.length > 0 && deal.score !== customer.score) {
    await supabase
      .from("customers")
      .update({ score: deal.score })
      .eq("id", customer.id);
    customer.score = deal.score;
  }

  return NextResponse.json({ customer }, { status: 201 });
}
