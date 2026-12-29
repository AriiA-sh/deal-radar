import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Load env from .env.local
function loadEnv() {
  try {
    const content = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
    for (const line of content.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_0-9]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  } catch {}
}
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env.local.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false } });

const DEMO_EMAIL = process.env.DEMO_EMAIL || "demo@dealradar.app";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || "DemoRadar2026!";
const sampleData = JSON.parse(
  readFileSync(new URL("../lib/sample-data.json", import.meta.url), "utf8")
);

const args = process.argv.slice(2);
const emailFlag = args.indexOf("--email");
const targetEmail = emailFlag >= 0 ? args[emailFlag + 1] : DEMO_EMAIL;
const resetFlag = args.includes("--reset");

if (!targetEmail) {
  console.error("Usage: node scripts/seed-demo.mjs [--email user@example.com] [--reset]");
  process.exit(1);
}

async function listAllUsers() {
  const all = [];
  let page = 1;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(error.message);
    all.push(...data.users);
    if (data.users.length < 1000) break;
    page++;
  }
  return all;
}

const existingUsers = await listAllUsers();
let user = existingUsers.find((u) => u.email?.toLowerCase() === targetEmail.toLowerCase());

if (targetEmail.toLowerCase() === DEMO_EMAIL.toLowerCase()) {
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { name: "Alex Morgan" },
    });
    if (error) {
      console.error("Could not create demo user:", error.message);
      process.exit(1);
    }
    user = data.user;
    console.log("Created demo account:", DEMO_EMAIL);
  } else {
    const { data, error } = await supabase.auth.admin.updateUserById(user.id, {
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { name: "Alex Morgan" },
    });
    if (error) {
      console.error("Could not update demo user:", error.message);
      process.exit(1);
    }
    user = data.user;
    console.log("Updated demo account password:", DEMO_EMAIL);
  }
}

if (!user) {
  console.error(`No account found for ${targetEmail}. Create it first or omit --email to seed the demo account.`);
  process.exit(1);
}

const [customersCount, propertiesCount] = await Promise.all([
  supabase.from("customers").select("id", { count: "exact", head: true }).eq("owner_user_id", user.id),
  supabase.from("properties").select("id", { count: "exact", head: true }).eq("owner_user_id", user.id),
]);

const hasData = (customersCount.count ?? 0) > 0 || (propertiesCount.count ?? 0) > 0;
if (hasData && !resetFlag && targetEmail.toLowerCase() !== DEMO_EMAIL.toLowerCase()) {
  console.error(
    `${targetEmail} already has data (${customersCount.count} customers, ${propertiesCount.count} listings). Re-run with --reset to replace it.`
  );
  process.exit(1);
}

if (hasData) {
  await supabase.from("customers").delete().eq("owner_user_id", user.id);
  await supabase.from("properties").delete().eq("owner_user_id", user.id);
  console.log("Cleared previous sample data for", targetEmail);
}

const day = 86_400_000;
const now = Date.now();
const ago = (days) => new Date(now - days * day).toISOString();

const latestInteractionDays = new Map();
for (const interaction of sampleData.interactions) {
  const current = latestInteractionDays.get(interaction.customer);
  if (current === undefined || interaction.daysAgo < current) {
    latestInteractionDays.set(interaction.customer, interaction.daysAgo);
  }
}

const propertyRows = sampleData.properties.map(({ key, ...property }) => ({
  ...property,
  owner_user_id: user.id,
}));
const { data: insertedProperties, error: propErr } = await supabase
  .from("properties")
  .insert(propertyRows)
  .select("*");
if (propErr) {
  console.error("Error inserting listings:", propErr.message);
  process.exit(1);
}

const customerRows = sampleData.customers.map(({ key, ...customer }) => {
  const days = latestInteractionDays.get(key);
  return {
    ...customer,
    owner_user_id: user.id,
    last_interaction_at: days === undefined ? null : ago(days),
  };
});
const { data: insertedCustomers, error: custErr } = await supabase
  .from("customers")
  .insert(customerRows)
  .select("*");
if (custErr) {
  console.error("Error inserting customers:", custErr.message);
  process.exit(1);
}

const propertyIdByKey = new Map();
for (const property of sampleData.properties) {
  const row = insertedProperties.find((item) => item.title === property.title);
  if (row) propertyIdByKey.set(property.key, row.id);
}
const customerIdByKey = new Map();
for (const customer of sampleData.customers) {
  const row = insertedCustomers.find((item) => item.name === customer.name);
  if (row) customerIdByKey.set(customer.key, row.id);
}

const interactionRows = sampleData.interactions.map((interaction) => ({
  user_id: user.id,
  customer_id: customerIdByKey.get(interaction.customer),
  property_id: interaction.property ? propertyIdByKey.get(interaction.property) ?? null : null,
  type: interaction.type,
  outcome: interaction.outcome,
  objection: interaction.objection,
  notes: interaction.notes,
  ai_signals: null,
  created_at: ago(interaction.daysAgo),
}));
const { error: intErr } = await supabase.from("interactions").insert(interactionRows);
if (intErr) {
  console.error("Error inserting interactions:", intErr.message);
  process.exit(1);
}

console.log(
  `Sample workspace ready for ${targetEmail}: ${insertedProperties.length} listings, ${insertedCustomers.length} customers, ${interactionRows.length} interactions.`
);
if (targetEmail.toLowerCase() === DEMO_EMAIL.toLowerCase()) {
  console.log(`Demo login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}
