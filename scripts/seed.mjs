import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// Load env from .env.local
function loadEnv() {
  try {
    const content = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
    for (const line of content.split("\n")) {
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

const emailArg = process.argv[2];
const { data: users, error: usersErr } = await supabase.auth.admin.listUsers();
if (usersErr) {
  console.error("Error fetching users:", usersErr.message);
  process.exit(1);
}
const user = emailArg ? users.users.find((u) => u.email === emailArg) : users.users[0];
if (!user) {
  console.error("No user found; sign up first and then run this script.");
  process.exit(1);
}
console.log("Seeding sample data for:", user.email);

const day = 86_400_000;
const ago = (d) => new Date(Date.now() - d * day).toISOString();

const properties = [
  { title: "2-bed apartment, North London", area: "North London", neighborhood: "Clissold", price: 4_800_000_000, area_m2: 85, bedrooms: 2, floor: 3, parking: true, age_years: 6, features: ["Elevator", "Balcony"], status: "available" },
  { title: "3-bed apartment, Kensington", area: "Kensington", neighborhood: "Holland Park", price: 5_200_000_000, area_m2: 110, bedrooms: 3, floor: 5, parking: true, age_years: 2, features: ["Elevator", "Storage"], status: "available" },
  { title: "2-bed basement flat, Camden", area: "Camden", neighborhood: "", price: 3_200_000_000, area_m2: 75, bedrooms: 2, floor: -1, parking: false, age_years: 15, features: [], status: "available" },
  { title: "2-bed apartment, Stratford", area: "Stratford", neighborhood: "", price: 4_300_000_000, area_m2: 95, bedrooms: 2, floor: 2, parking: true, age_years: 10, features: ["Elevator"], status: "available" },
].map((p) => ({ ...p, owner_user_id: user.id }));

const { data: propsInserted, error: propErr } = await supabase.from("properties").insert(properties).select();
if (propErr) { console.error("Error inserting listings:", propErr.message); process.exit(1); }
console.log(`${propsInserted.length} listings inserted`);

const customers = [
  { name: "Michael Anderson", phone: "+44 7700 900111", intent: "buy", budget_min: 4_000_000_000, budget_max: 5_000_000_000, areas: ["North London"], property_type: "apartment", min_area_m2: 80, bedrooms: 2, parking_required: true, must_haves: ["Elevator"], deal_stage: "visited", score: 65, last_interaction_at: ago(2) },
  { name: "Emily Carter", phone: "+44 7700 900222", intent: "buy", budget_min: 3_500_000_000, budget_max: 4_500_000_000, areas: ["Stratford", "Camden"], property_type: "apartment", min_area_m2: 70, bedrooms: 2, parking_required: false, must_haves: [], deal_stage: "negotiation", score: 58, last_interaction_at: ago(9) },
  { name: "David Miller", phone: "+44 7700 900333", intent: "rent", budget_min: 150_000_000, budget_max: 250_000_000, areas: ["Camden"], property_type: "apartment", min_area_m2: null, bedrooms: null, parking_required: false, must_haves: [], deal_stage: "new_lead", score: 19, last_interaction_at: ago(20) },
].map((c) => ({ ...c, owner_user_id: user.id }));

const { data: custsInserted, error: custErr } = await supabase.from("customers").insert(customers).select();
if (custErr) { console.error("Error inserting customers:", custErr.message); process.exit(1); }
console.log(`${custsInserted.length} customers inserted`);

const interactions = [
  { user_id: user.id, customer_id: custsInserted[0].id, property_id: propsInserted[0].id, type: "visit", outcome: "positive", objection: "price", notes: "Viewing completed; happy with the flat but said we'll need to negotiate the final price — he's after a discount.", created_at: ago(2), ai_signals: null },
  { user_id: user.id, customer_id: custsInserted[0].id, property_id: null, type: "call", outcome: "positive", objection: "none", notes: "Initial call; needs assessment completed.", created_at: ago(6), ai_signals: null },
  { user_id: user.id, customer_id: custsInserted[1].id, property_id: propsInserted[3].id, type: "call", outcome: "neutral", objection: "location", notes: "Saw the Stratford listing but says the area is a bit far; waiting for a better option.", created_at: ago(9), ai_signals: null },
  { user_id: user.id, customer_id: custsInserted[2].id, property_id: null, type: "message", outcome: "negative", objection: "none", notes: "Texted back but isn't responding to follow-ups.", created_at: ago(20), ai_signals: null },
];

const { data: intsInserted, error: intErr } = await supabase.from("interactions").insert(interactions).select();
if (intErr) { console.error("Error inserting interactions:", intErr.message); process.exit(1); }
console.log(`${intsInserted.length} interactions inserted`);

console.log("\n✅ Sample data is ready. Run the app: npm run dev");
