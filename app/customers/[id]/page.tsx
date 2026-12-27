import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import NewInteractionForm from "@/components/interaction/NewInteractionForm";
import CustomerInsight from "@/components/ai/CustomerInsight";
import ScoreRing from "@/components/ui/ScoreRing";
import { createClient } from "@/lib/supabase/server";
import { computeDealScore } from "@/lib/scoring/deal-score";
import { rankProperties } from "@/lib/scoring/match-score";
import { ArrowBackIcon } from "@/components/Icons";
import {
  formatToman,
  formatDate,
  daysAgoLabel,
  STAGE_LABELS,
  OUTCOME_LABELS,
  TYPE_LABELS,
  OBJECTION_LABELS,
} from "@/lib/format";
import type { Customer, Interaction, Property, AiSignals } from "@/types";

export const dynamic = "force-dynamic";

function factorBarColor(v: number): string {
  if (v >= 0.7)
    return "from-emerald-400 to-green-400";
  if (v >= 0.4)
    return "from-amber-400 to-orange-400";
  return "from-rose-400 to-red-300";
}

const outcomeColors: Record<string, string> = {
  positive: "bg-emerald-50 text-emerald-600",
  neutral: "bg-gray-100 text-gray-500",
  negative: "bg-rose-50 text-rose-600",
};

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [customerRes, interactionsRes, propertiesRes] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).single(),
    supabase
      .from("interactions")
      .select("*")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("properties")
      .select("*")
      .in("status", ["available", "reserved"])
      .order("created_at", { ascending: false }),
  ]);

  if (customerRes.error || !customerRes.data) notFound();
  const customer = customerRes.data as unknown as Customer;
  const interactions = (interactionsRes.data ?? []) as unknown as Interaction[];
  const properties = (propertiesRes.data ?? []) as unknown as Property[];

  const matches = rankProperties(customer, properties).slice(0, 5);
  const deal = computeDealScore({ customer, interactions, matches });

  return (
    <AppShell active="/customers">
      <Link
        href="/customers"
        className="mb-5 inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-500 transition-colors hover:text-indigo-700 animate-fade-up"
      >
        <ArrowBackIcon className="h-3.5 w-3.5 rotate-180" />
        Back to customers
      </Link>

      <div className="mb-6 flex flex-wrap items-start gap-6 animate-fade-up d1">
        <div className="flex-1">
          <h1 className="text-2xl font-extrabold text-gray-800">
            {customer.name}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-gray-500">
            <span className="badge bg-indigo-50 text-indigo-600">
              {STAGE_LABELS[customer.deal_stage]}
            </span>
            <span className="text-gray-300">|</span>
            <span>{daysAgoLabel(customer.last_interaction_at)}</span>
            {customer.phone && (
              <span dir="ltr" className="ms-1 text-xs text-gray-400">
                {customer.phone}
              </span>
            )}
          </p>
        </div>

        <div className="card flex items-center justify-center animate-scale-in d2">
          <ScoreRing score={deal.score} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* AI insight: story behind the deal */}
        <div className="lg:col-span-2">
          <CustomerInsight customerId={customer.id} score={deal.score} />
        </div>

        {/* Score factors */}
        <div className="card animate-fade-up d2">
          <h3 className="mb-4 font-bold text-gray-800">Why this score?</h3>
          <div className="space-y-3.5">
            {deal.factors.map((f, i) => (
              <div key={f.key}>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-medium text-gray-600">
                    {f.label}
                    <span className="ms-1 text-gray-300">
                      ({f.weight.toLocaleString("en-US")}%)
                    </span>
                  </span>
                  <span className="text-gray-400">{f.detail}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`anim-bar h-full rounded-full bg-gradient-to-l ${factorBarColor(f.value)}`}
                    style={{
                      width: `${Math.round(f.value * 100)}%`,
                      animationDelay: `${350 + i * 75}ms`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-xl bg-indigo-50/80 px-3 py-2.5 text-xs font-medium text-indigo-600">
            <span className="text-sm">✨</span>
            Recommended next step: {deal.next_action}
          </div>
        </div>

        {/* Suggested listings */}
        <div className="card animate-fade-up d3">
          <h3 className="mb-4 font-bold text-gray-800">Suggested listings</h3>
          {matches.length === 0 ? (
            <p className="text-xs text-gray-400">
              No matching listings; add a listing first.
            </p>
          ) : (
            <div className="space-y-2">
              {matches.map((m) => {
                const prop = properties.find((p) => p.id === m.property_id);
                return (
                  <Link
                    key={m.property_id}
                    href={`/properties/${m.property_id}`}
                    className="group block rounded-xl border border-gray-100 p-3 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-gray-700 group-hover:text-indigo-700">
                        {prop?.title}
                      </p>
                      <span
                        className={`badge text-[11px] font-bold ${
                          m.score >= 70
                            ? "bg-emerald-50 text-emerald-600"
                            : m.score >= 45
                              ? "bg-amber-50 text-amber-600"
                              : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {m.score.toLocaleString("en-US")}%
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-4 text-gray-400">
                      {m.reasons
                        .filter((r) => r.detail)
                        .slice(0, 3)
                        .map((r) => `${r.label}: ${r.detail}`)
                        .join(" | ")}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Interaction form */}
        <div className="lg:col-span-2 animate-fade-up d4">
          <NewInteractionForm
            customerId={customer.id}
            properties={properties.map((p) => ({ id: p.id, title: p.title }))}
          />
        </div>

        {/* History */}
        <div className="card lg:col-span-2 animate-fade-up d5">
          <h3 className="mb-4 font-bold text-gray-800">Interaction history</h3>
          {interactions.length === 0 ? (
            <p className="text-xs text-gray-400">No interactions yet.</p>
          ) : (
            <div className="space-y-2.5">
              {interactions.map((i, idx) => {
                const ai = i.ai_signals as AiSignals | null;
                return (
                  <div
                    key={i.id}
                    className="animate-fade-up rounded-xl border border-gray-100 p-3.5 transition-all hover:border-indigo-100"
                    style={{ animationDelay: `${400 + idx * 50}ms` }}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className={`badge ${outcomeColors[i.outcome]}`}>
                        {OUTCOME_LABELS[i.outcome]}
                      </span>
                      <span className="badge bg-gray-100 text-gray-500">
                        {TYPE_LABELS[i.type]}
                      </span>
                      {i.objection !== "none" && (
                        <span className="badge bg-purple-50 text-purple-600">
                          Objection: {OBJECTION_LABELS[i.objection]}
                        </span>
                      )}
                      <span className="ms-auto text-gray-300">
                        {formatDate(i.created_at)}
                      </span>
                    </div>
                    {i.notes && (
                      <p className="mt-2 text-sm leading-6 text-gray-500">{i.notes}</p>
                    )}
                    {ai && ai.confidence > 0 && (
                      <div className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-[11px] text-sky-700">
                        🤖 AI insight: buying signal {(ai.buying_signal * 100).toLocaleString("en-US")}%
                        {ai.next_action && ` — ${ai.next_action}`}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Customer needs */}
        <div className="card lg:col-span-2 animate-fade-up d6">
          <h3 className="mb-3 font-bold text-gray-800">Customer needs</h3>
          <div className="grid grid-cols-2 gap-2.5 text-sm text-gray-600 md:grid-cols-4">
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Budget</p>
              <p className="font-medium">{formatToman(customer.budget_min)} to {formatToman(customer.budget_max)}</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Areas</p>
              <p className="font-medium">{customer.areas.length ? customer.areas.join(", ") : "—"}</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Min area</p>
              <p className="font-medium">{customer.min_area_m2?.toLocaleString("en-US") ?? "—"} m²</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Bedrooms</p>
              <p className="font-medium">{customer.bedrooms?.toLocaleString("en-US") ?? "—"}</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Parking</p>
              <p className="font-medium">{customer.parking_required ? "Required" : "Not important"}</p>
            </div>
            <div className="col-span-2 rounded-xl bg-gray-50 px-3 py-2.5 md:col-span-2">
              <p className="text-[10px] text-gray-400">Must-haves</p>
              <p className="font-medium">{customer.must_haves.length ? customer.must_haves.join(", ") : "—"}</p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}