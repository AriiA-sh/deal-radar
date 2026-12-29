import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import NewPropertyForm from "@/components/property/NewPropertyForm";
import { createClient } from "@/lib/supabase/server";
import { formatToman, STATUS_LABELS } from "@/lib/format";
import type { Property } from "@/types";

export const dynamic = "force-dynamic";

const statusColors: Record<string, string> = {
  available: "bg-emerald-50 text-emerald-600",
  reserved: "bg-amber-50 text-amber-600",
  sold: "bg-gray-100 text-gray-400",
  rented: "bg-gray-100 text-gray-400",
  inactive: "bg-gray-100 text-gray-300",
};

export default async function PropertiesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: false });
  const properties = (data ?? []) as unknown as Property[];

  return (
    <AppShell active="/properties">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 animate-fade-up sm:mb-6">
        <div>
          <h1 className="text-2xl font-extrabold leading-tight text-gray-800 sm:text-3xl">
            Listings
          </h1>
          <p className="mt-1 text-xs text-gray-400 sm:text-[13px]">
            {properties.length.toLocaleString("en-US")} listings
          </p>
        </div>
        <NewPropertyForm />
      </div>

      {error && (
        <div className="card animate-scale-in break-words border-red-200 bg-red-50/80 text-sm text-red-600">
          {(error as Error).message}
        </div>
      )}

      {!error && properties.length === 0 && (
        <div className="card animate-scale-in border-dashed border-indigo-200 bg-indigo-50/40 text-center">
          <p className="text-sm font-bold text-gray-700">No listings yet.</p>
          <p className="mt-1 text-xs text-gray-400">Click “New listing” to add one.</p>
        </div>
      )}

      <div className="space-y-2.5">
        {properties.map((p, i) => (
          <Link
            key={p.id}
            href={`/properties/${p.id}`}
            className="card-hover flex flex-col gap-2 p-4 animate-fade-up sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
            style={{ animationDelay: `${80 + i * 50}ms` }}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2 sm:justify-start">
                <p className="min-w-0 break-words font-bold text-gray-800">
                  {p.title}
                </p>
                <span className={`badge shrink-0 ${statusColors[p.status]} text-[10px]`}>
                  {STATUS_LABELS[p.status]}
                </span>
              </div>
              <p className="mt-1.5 break-words text-[11px] leading-5 text-gray-400">
                {[p.area, p.neighborhood].filter(Boolean).join(" / ") || "No area"}
                <span className="mx-1 text-gray-200">—</span>
                {p.area_m2.toLocaleString("en-US")} m²
                {p.bedrooms > 0 && (
                  <span className="text-gray-400">
                    <span className="mx-1 text-gray-200">—</span>
                    {p.bedrooms.toLocaleString("en-US")} bed
                  </span>
                )}
                {p.parking && (
                  <span className="text-gray-400">
                    <span className="mx-1 text-gray-200">—</span>
                    Parking
                  </span>
                )}
              </p>
            </div>

            <div className="sm:text-end">
              <p className="whitespace-nowrap text-sm font-extrabold text-indigo-700 sm:text-base">
                {formatToman(p.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
