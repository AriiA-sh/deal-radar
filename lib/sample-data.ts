import type { SupabaseClient } from "@supabase/supabase-js";
import sampleData from "./sample-data.json";
import { computeScoresFromData } from "@/lib/scoring/service";
import type { Customer, Interaction, Property } from "@/types";

const DAY_MS = 86_400_000;

export interface SampleSeedResult {
  properties: number;
  customers: number;
  interactions: number;
}

/**
 * Inserts the demo workspace for a user and stores the initial deal scores.
 * Returns counts so API routes can report what was created.
 */
export async function seedSampleData(
  supabase: SupabaseClient,
  userId: string,
  now = new Date()
): Promise<SampleSeedResult> {
  const ago = (days: number) =>
    new Date(now.getTime() - days * DAY_MS).toISOString();

  const latestInteractionDays = new Map<string, number>();
  for (const interaction of sampleData.interactions) {
    const current = latestInteractionDays.get(interaction.customer);
    if (current === undefined || interaction.daysAgo < current) {
      latestInteractionDays.set(interaction.customer, interaction.daysAgo);
    }
  }

  const propertyRows = sampleData.properties.map(({ key: _key, ...property }) => ({
    ...property,
    owner_user_id: userId,
  }));

  const customerRows = sampleData.customers.map(({ key, ...customer }) => {
    const days = latestInteractionDays.get(key);
    return {
      ...customer,
      owner_user_id: userId,
      last_interaction_at: days === undefined ? null : ago(days),
    };
  });

  const { data: insertedProperties, error: propertiesError } = await supabase
    .from("properties")
    .insert(propertyRows)
    .select("*");
  if (propertiesError) throw new Error(propertiesError.message);

  const { data: insertedCustomers, error: customersError } = await supabase
    .from("customers")
    .insert(customerRows)
    .select("*");
  if (customersError) {
    // Do not leave a half-seeded workspace behind.
    await supabase.from("properties").delete().eq("owner_user_id", userId);
    throw new Error(customersError.message);
  }

  const propertyKeyToId = new Map<string, string>();
  for (const property of sampleData.properties) {
    const row = (insertedProperties ?? []).find(
      (item) => item.title === property.title
    );
    if (row) propertyKeyToId.set(property.key, row.id);
  }

  const customerKeyToRow = new Map<string, { id: string; score?: number }>();
  for (const customer of sampleData.customers) {
    const row = (insertedCustomers ?? []).find(
      (item) => item.name === customer.name
    );
    if (row) customerKeyToRow.set(customer.key, row);
  }

  const interactionRows = sampleData.interactions.map((interaction) => ({
    user_id: userId,
    customer_id: customerKeyToRow.get(interaction.customer)?.id,
    property_id: interaction.property
      ? propertyKeyToId.get(interaction.property) ?? null
      : null,
    type: interaction.type,
    outcome: interaction.outcome,
    objection: interaction.objection,
    notes: interaction.notes,
    ai_signals: null,
    created_at: ago(interaction.daysAgo),
  }));

  const { data: insertedInteractions, error: interactionsError } = await supabase
    .from("interactions")
    .insert(interactionRows)
    .select("*");
  if (interactionsError) {
    await supabase.from("customers").delete().eq("owner_user_id", userId);
    await supabase.from("properties").delete().eq("owner_user_id", userId);
    throw new Error(interactionsError.message);
  }

  const customers = (insertedCustomers ?? []) as unknown as Customer[];
  const properties = (insertedProperties ?? []) as unknown as Property[];
  const interactions = (insertedInteractions ?? []) as unknown as Interaction[];

  const computations = computeScoresFromData(customers, properties, interactions);
  await Promise.all(
    computations.map((computation) =>
      supabase
        .from("customers")
        .update({ score: computation.deal.score })
        .eq("id", computation.customer.id)
    )
  );

  return {
    properties: properties.length,
    customers: customers.length,
    interactions: interactions.length,
  };
}
