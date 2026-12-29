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
import BudgetRange from "@/components/ui/BudgetRange";
import ReasonList from "@/components/ui/ReasonList";
import {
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
  if (v >= 0.7) return "bg-emerald-400 from-emerald-400 to-green-400";
  if (v >= 0.4) return "bg-amber-400 from-amber-400 to-orange-400";
  return "bg-rose-400 from-rose-400 to-red-300";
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
        className="mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg pr-2 text-xs font-medium text-indigo-500 transition-colors hover:text-indigo-700 animate-fade-up sm:mb-5"
      >
        <ArrowBackIcon className="h-3.5 w-3.5" />
        Back to customers
      </Link>

      <div className="mb-5 flex items-start gap-3 animate-fade-up d1 sm:mb-6 sm:gap-6">
        <div className="min-w-0 flex-1 pt-0.5 sm:pt-0">
          <h1 className="break-words text-xl font-extrabold leading-tight text-gray-800 sm:text-2xl">
            {customer.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-gray-500 sm:text-sm">
            <span className="badge bg-indigo-50 text-indigo-600">
              {STAGE_LABELS[customer.deal_stage]}
            </span>
            <span className="text-gray-300">|</span>
            <span>{daysAgoLabel(customer.last_interaction_at)}</span>
            {customer.phone && (
              <span dir="ltr" className="w-full text-[11px] text-gray-400 sm:ms-1 sm:w-auto sm:text-xs">
                {customer.phone}
              </span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center justify-center rounded-2xl border border-gray-200/70 bg-white p-2.5 shadow-[var(--shadow-soft)] animate-scale-in d2 sm:p-4">
          <ScoreRing score={deal.score} />
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        {/* AI insight: story behind the deal */}
        <div className="min-w-0 lg:col-span-2">
          <CustomerInsight customerId={customer.id} score={deal.score} />
        </div>

        {/* Score factors */}
        <div className="card min-w-0 animate-fade-up d2">
          <h3 className="mb-3 font-bold text-gray-800 sm:mb-4">Why this score?</h3>
          <div className="space-y-3.5">
            {deal.factors.map((f, i) => (
              <div key={f.key}>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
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
          <div className="mt-5 flex items-start gap-2 rounded-xl bg-indigo-50/80 px-3 py-2.5 text-xs font-medium leading-5 text-indigo-600">
            <span className="mt-0.5 text-sm">✨</span>
            <span className="min-w-0 break-words">
              Recommended next step: {deal.next_action}
            </span>
          </div>
        </div>

        {/* Suggested listings */}
        <div className="card min-w-0 animate-fade-up d3">
          <h3 className="mb-3 font-bold text-gray-800 sm:mb-4">Suggested listings</h3>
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
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 break-words text-[13px] font-bold text-gray-700 group-hover:text-indigo-700 sm:text-sm">
                        {prop?.title}
                      </p>
                      <span
                        className={`badge shrink-0 text-[11px] font-bold ${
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
                    <ReasonList
                      items={m.reasons
                        .filter((r) => r.detail)
                        .slice(0, 3)
                        .map((r) => `${r.label}: ${r.detail}`)}
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Interaction form */}
        <div className="min-w-0 lg:col-span-2 animate-fade-up d4">
          <NewInteractionForm
            customerId={customer.id}
            properties={properties.map((p) => ({ id: p.id, title: p.title }))}
          />
        </div>

        {/* History */}
        <div className="card min-w-0 lg:col-span-2 animate-fade-up d5">
          <h3 className="mb-3 font-bold text-gray-800 sm:mb-4">Interaction history</h3>
          {interactions.length === 0 ? (
            <p className="text-xs text-gray-400">No interactions yet.</p>
          ) : (
            <div className="space-y-2.5">
              {interactions.map((i, idx) => {
                const ai = i.ai_signals as AiSignals | null;
                return (
                  <div
                    key={i.id}
                    className="animate-fade-up rounded-xl border border-gray-100 p-3 transition-all hover:border-indigo-100 sm:p-3.5"
                    style={{ animationDelay: `${400 + idx * 50}ms` }}
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px]">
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
                      <span className="w-full text-[10px] font-medium text-gray-400 sm:ms-auto sm:w-auto sm:text-[11px]">
                        {formatDate(i.created_at)}
                      </span>
                    </div>
                    {i.notes && (
                      <p className="mt-2 break-words text-[13px] leading-6 text-gray-500 sm:text-sm">
                        {i.notes}
                      </p>
                    )}
                    {ai && ai.confidence > 0 && (
                      <div className="mt-2 break-words rounded-lg bg-sky-50 px-3 py-2 text-[11px] leading-5 text-sky-700">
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
        <div className="card min-w-0 lg:col-span-2 animate-fade-up d6">
          <h3 className="mb-3 font-bold text-gray-800">Customer needs</h3>
          <div className="grid grid-cols-2 gap-2.5 text-gray-600 md:grid-cols-4">
            <div className="col-span-2 min-w-0 rounded-xl bg-gray-50 px-3 py-2.5 md:col-span-1">
              <p className="text-[10px] text-gray-400">Budget</p>
              <p className="break-words text-[13px] font-medium leading-5 sm:text-sm">
                <BudgetRange min={customer.budget_min} max={customer.budget_max} />
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Areas</p>
              <p className="break-words text-[13px] font-medium leading-5 sm:text-sm">
                {customer.areas.length ? customer.areas.join(", ") : "—"}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Min area</p>
              <p className="break-words text-[13px] font-medium leading-5 sm:text-sm">
                {customer.min_area_m2?.toLocaleString("en-US") ?? "—"} m²
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Bedrooms</p>
              <p className="break-words text-[13px] font-medium leading-5 sm:text-sm">
                {customer.bedrooms?.toLocaleString("en-US") ?? "—"}
              </p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Parking</p>
              <p className="break-words text-[13px] font-medium leading-5 sm:text-sm">
                {customer.parking_required ? "Required" : "Not important"}
              </p>
            </div>
            <div className="col-span-2 min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Must-haves</p>
              <p className="break-words text-[13px] font-medium leading-5 sm:text-sm">
                {customer.must_haves.length ? customer.must_haves.join(", ") : "—"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
