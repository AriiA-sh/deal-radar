import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { createClient } from "@/lib/supabase/server";
import { rankProperties } from "@/lib/scoring/match-score";
import { ArrowBackIcon } from "@/components/Icons";
import ReasonList from "@/components/ui/ReasonList";
import {
  formatPrice,
  formatDate,
  OUTCOME_LABELS,
  STATUS_LABELS,
} from "@/lib/format";
import type { Customer, Interaction, Property } from "@/types";

export const dynamic = "force-dynamic";

const statusColors: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-600",
  reserved: "bg-amber-50 text-amber-600",
  sold: "bg-gray-100 text-gray-400",
  rented: "bg-gray-100 text-gray-400",
  inactive: "bg-gray-100 text-gray-300",
};

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [propertyRes, customersRes, interactionsRes] = await Promise.all([
    supabase.from("properties").select("*").eq("id", id).single(),
    supabase.from("customers").select("*"),
    supabase
      .from("interactions")
      .select("*")
      .eq("property_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (propertyRes.error || !propertyRes.data) notFound();
  const property = propertyRes.data as unknown as Property;
  const customers = (customersRes.data ?? []) as unknown as Customer[];
  const feedbacks = (interactionsRes.data ?? []) as unknown as Interaction[];

  const activeCustomers = customers.filter(
    (c) => c.deal_stage !== "won" && c.deal_stage !== "lost"
  );
  const matches = activeCustomers
    .map((c) => ({ customer: c, match: rankProperties(c, [property])[0] }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 8);
  const features = [
    ...property.features,
    ...(property.parking &&
    !property.features.some((f) => f.trim().toLowerCase() === "parking")
      ? ["Parking"]
      : []),
  ];

  return (
    <AppShell active="/properties">
      <Link
        href="/properties"
        className="mb-4 inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-indigo-500 transition-colors hover:text-indigo-700 animate-fade-up sm:mb-5"
      >
        <ArrowBackIcon className="h-3.5 w-3.5" />
        Back to listings
      </Link>

      <div className="mb-5 flex flex-col gap-2 animate-fade-up d1 sm:mb-6 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-extrabold leading-tight text-gray-800 sm:text-2xl">
            {property.title}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 sm:mt-1.5 sm:text-sm">
            {[property.area, property.neighborhood].filter(Boolean).join(" / ") || "No area"}
            <span className="text-gray-300">|</span>
            <span className={`badge ${statusColors[property.status] ?? "bg-gray-100 text-gray-500"}`}>
              {STATUS_LABELS[property.status]}
            </span>
          </p>
        </div>
        <p className="text-lg font-extrabold text-indigo-700 sm:whitespace-nowrap">
          {formatPrice(property.price)}
        </p>
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <div className="card min-w-0 animate-fade-up d2">
          <h3 className="mb-3 font-bold text-gray-800 sm:mb-4">Details</h3>
          <div className="grid grid-cols-2 gap-2.5 text-sm text-gray-600">
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Area</p>
              <p className="break-words font-medium">{property.area_m2.toLocaleString("en-US")} m²</p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Bedrooms</p>
              <p className="font-medium">{property.bedrooms.toLocaleString("en-US")}</p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Floor</p>
              <p className="font-medium">{property.floor?.toLocaleString("en-US") ?? "—"}</p>
            </div>
            <div className="min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Building age</p>
              <p className="font-medium">{property.age_years.toLocaleString("en-US")} years</p>
            </div>
            <div className="col-span-2 min-w-0 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">Features</p>
              {features.length > 0 ? (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {features.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg border border-gray-200/80 bg-white px-2.5 py-1 text-xs font-medium text-gray-600"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-0.5 font-medium">—</p>
              )}
            </div>
            <p className="col-span-2 text-[11px] text-gray-400">
              Added: {formatDate(property.created_at)}
            </p>
          </div>
        </div>

        <div className="card min-w-0 animate-fade-up d3">
          <h3 className="mb-3 font-bold text-gray-800 sm:mb-4">Matching customers</h3>
          {matches.length === 0 ? (
            <p className="text-xs text-gray-400">No customers yet.</p>
          ) : (
            <div className="space-y-2">
              {matches.map(({ customer, match }) => (
                <Link
                  key={customer.id}
                  href={`/customers/${customer.id}`}
                  className="group block rounded-xl border border-gray-100 p-3 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 break-words text-sm font-bold text-gray-700 group-hover:text-indigo-700">
                      {customer.name}
                    </p>
                    <span
                      className={`badge shrink-0 text-[11px] font-bold ${
                        match.score >= 70
                          ? "bg-emerald-50 text-emerald-600"
                          : match.score >= 45
                            ? "bg-amber-50 text-amber-600"
                            : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {match.score.toLocaleString("en-US")}%
                    </span>
                  </div>
                  <ReasonList
                    items={match.reasons
                      .filter((r) => r.detail)
                      .slice(0, 3)
                      .map((r) => r.detail)}
                  />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card min-w-0 lg:col-span-2 animate-fade-up d4">
          <h3 className="mb-3 font-bold text-gray-800 sm:mb-4">Logged feedback</h3>
          {feedbacks.length === 0 ? (
            <p className="text-xs text-gray-400">
              No feedback from viewings of this listing yet.
            </p>
          ) : (
            <div className="space-y-2">
              {feedbacks.map((f, i) => (
                <div
                  key={f.id}
                  className="animate-fade-up rounded-xl border border-gray-100 p-3.5 transition-all hover:border-indigo-100"
                  style={{ animationDelay: `${400 + i * 50}ms` }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`badge ${
                        f.outcome === "positive"
                          ? "bg-emerald-50 text-emerald-600"
                          : f.outcome === "negative"
                            ? "bg-rose-50 text-rose-600"
                            : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {OUTCOME_LABELS[f.outcome]}
                    </span>
                    <span className="ms-auto text-[11px] font-medium text-gray-400">
                      {formatDate(f.created_at)}
                    </span>
                  </div>
                  {f.notes && (
                    <p className="mt-2 break-words text-sm leading-6 text-gray-500">
                      {f.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}