import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

// بارگذاری env از .env.local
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
  console.error("خطا: NEXT_PUBLIC_SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY در .env.local لازم است.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false } });

const emailArg = process.argv[2];
const { data: users, error: usersErr } = await supabase.auth.admin.listUsers();
if (usersErr) {
  console.error("خطا در گرفتن کاربران:", usersErr.message);
  process.exit(1);
}
const user = emailArg ? users.users.find((u) => u.email === emailArg) : users.users[0];
if (!user) {
  console.error("هیچ کاربری پیدا نشد؛ اول ثبت‌نام کن بعد این اسکریپت را اجرا کن.");
  process.exit(1);
}
console.log("ثبت داده نمونه برای:", user.email);

const day = 86_400_000;
const ago = (d) => new Date(Date.now() - d * day).toISOString();

const properties = [
  { title: "آپارتمان ۸۵ متری سعادت‌آباد سرو", area: "سعادت‌آباد", neighborhood: "سرو", price: 4_800_000_000, area_m2: 85, bedrooms: 2, floor: 3, parking: true, age_years: 6, features: ["آسانسور", "بالکن"], status: "available" },
  { title: "آپارتمان ۱۱۰ متری پونک", area: "پونک", neighborhood: "چشمه", price: 5_200_000_000, area_m2: 110, bedrooms: 3, floor: 5, parking: true, age_years: 2, features: ["آسانسور", "انباری"], status: "available" },
  { title: "زیرزمین ۷۵ متری شهران", area: "شهران", neighborhood: "", price: 3_200_000_000, area_m2: 75, bedrooms: 2, floor: -1, parking: false, age_years: 15, features: [], status: "available" },
  { title: "آپارتمان ۹۵ متری ستارخان", area: "ستارخان", neighborhood: "", price: 4_300_000_000, area_m2: 95, bedrooms: 2, floor: 2, parking: true, age_years: 10, features: ["آسانسور"], status: "available" },
].map((p) => ({ ...p, owner_user_id: user.id }));

const { data: propsInserted, error: propErr } = await supabase.from("properties").insert(properties).select();
if (propErr) { console.error("خطا در فایل‌ها:", propErr.message); process.exit(1); }
console.log(`${propsInserted.length} فایل ثبت شد`);

const customers = [
  { name: "آقای محمدی", phone: "09121234567", intent: "buy", budget_min: 4_000_000_000, budget_max: 5_000_000_000, areas: ["سعادت‌آباد"], property_type: "apartment", min_area_m2: 80, bedrooms: 2, parking_required: true, must_haves: ["آسانسور"], deal_stage: "visited", score: 65, last_interaction_at: ago(2) },
  { name: "خانم کریمی", phone: "09351239876", intent: "buy", budget_min: 3_500_000_000, budget_max: 4_500_000_000, areas: ["ستارخان", "شهران"], property_type: "apartment", min_area_m2: 70, bedrooms: 2, parking_required: false, must_haves: [], deal_stage: "negotiation", score: 58, last_interaction_at: ago(9) },
  { name: "آقای رضایی", phone: "09199876543", intent: "rent", budget_min: 150_000_000, budget_max: 250_000_000, areas: ["پونک"], property_type: "apartment", min_area_m2: null, bedrooms: null, parking_required: false, must_haves: [], deal_stage: "new_lead", score: 19, last_interaction_at: ago(20) },
].map((c) => ({ ...c, owner_user_id: user.id }));

const { data: custsInserted, error: custErr } = await supabase.from("customers").insert(customers).select();
if (custErr) { console.error("خطا در مشتری‌ها:", custErr.message); process.exit(1); }
console.log(`${custsInserted.length} مشتری ثبت شد`);

const interactions = [
  { user_id: user.id, customer_id: custsInserted[0].id, property_id: propsInserted[0].id, type: "visit", outcome: "positive", objection: "price", notes: "بازدید انجام شد؛ از فایل راضی بود ولی گفت روی قیمت نهایی باید چانه بزنیم، دنبال تخفیف است.", created_at: ago(2), ai_signals: null },
  { user_id: user.id, customer_id: custsInserted[0].id, property_id: null, type: "call", outcome: "positive", objection: "none", notes: "تماس اولیه؛ نیازسنجی کامل شد.", created_at: ago(6), ai_signals: null },
  { user_id: user.id, customer_id: custsInserted[1].id, property_id: propsInserted[3].id, type: "call", outcome: "neutral", objection: "location", notes: "فایل ستارخان را دید اما می‌گوید منطقه کمی دور است؛ منتظر گزینه بهتر.", created_at: ago(9), ai_signals: null },
  { user_id: user.id, customer_id: custsInserted[2].id, property_id: null, type: "message", outcome: "negative", objection: "none", notes: "پیام داد ولی جواب پیگیری‌ها را نمی‌دهد.", created_at: ago(20), ai_signals: null },
];

const { data: intsInserted, error: intErr } = await supabase.from("interactions").insert(interactions).select();
if (intErr) { console.error("خطا در تعامل‌ها:", intErr.message); process.exit(1); }
console.log(`${intsInserted.length} تعامل ثبت شد`);

console.log("\n✅ داده نمونه آماده است. اپ را اجرا کن: npm run dev");
