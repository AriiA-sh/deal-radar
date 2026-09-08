import { createClient } from "@/lib/supabase/server";
import { computeDealScore } from "@/lib/scoring/deal-score";
import { rankProperties } from "@/lib/scoring/match-score";
import type {
  Customer,
  Interaction,
  MatchScoreResult,
  Property,
} from "@/types";

export interface ScoreComputation {
  customer: Customer;
  interactions: Interaction[];
  deal: ReturnType<typeof computeDealScore>;
  matches: MatchScoreResult[];
}

export async function loadUserData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("UNAUTHORIZED");

  const [customersRes, propertiesRes, interactionsRes] = await Promise.all([
    supabase.from("customers").select("*").order("created_at", { ascending: false }),
    supabase.from("properties").select("*").order("created_at", { ascending: false }),
    supabase
      .from("interactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  return {
    supabase,
    userId: user.id,
    customers: (customersRes.data ?? []) as unknown as Customer[],
    properties: (propertiesRes.data ?? []) as unknown as Property[],
    interactions: (interactionsRes.data ?? []) as unknown as Interaction[],
  };
}

export function activeCustomers(customers: Customer[]): Customer[] {
  return customers.filter((c) => c.deal_stage !== "won" && c.deal_stage !== "lost");
}

export function availableProperties(properties: Property[]): Property[] {
  return properties.filter(
    (p) => p.status === "available" || p.status === "reserved"
  );
}

export function computeScoresFromData(
  customers: Customer[],
  properties: Property[],
  interactions: Interaction[]
): ScoreComputation[] {
  const actives = activeCustomers(customers);
  const props = availableProperties(properties);

  const byCustomer = new Map<string, Interaction[]>();
  for (const i of interactions) {
    const list = byCustomer.get(i.customer_id) ?? [];
    list.push(i);
    byCustomer.set(i.customer_id, list);
  }

  return actives.map((customer) => {
    const custInteractions = byCustomer.get(customer.id) ?? [];
    const matches = rankProperties(customer, props).slice(0, 5);
    const deal = computeDealScore({
      customer,
      interactions: custInteractions,
      matches,
    });
    return { customer, interactions: custInteractions, deal, matches };
  });
}

export async function computeAllScores(): Promise<ScoreComputation[]> {
  const { customers, properties, interactions } = await loadUserData();
  return computeScoresFromData(customers, properties, interactions);
}
