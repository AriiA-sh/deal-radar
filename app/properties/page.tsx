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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 animate-fade-up">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800">فایل‌ها</h1>
          <p className="mt-1 text-[13px] text-gray-400">
            {properties.length.toLocaleString("fa-IR")} فایل ثبت‌شده
          </p>
        </div>
        <NewPropertyForm />
      </div>

      {error && (
        <div className="card animate-scale-in border-red-200 bg-red-50/80 text-sm text-red-600">
          {(error as Error).message}
        </div>
      )}

      {!error && properties.length === 0 && (
        <div className="card animate-scale-in border-dashed border-indigo-200 bg-indigo-50/40 text-center">
          <p className="text-sm font-bold text-gray-700">هنوز فایلی ثبت نشده است.</p>
          <p className="mt-1 text-xs text-gray-400">روی «فایل جدید» کلیک کن.</p>
        </div>
      )}

      <div className="space-y-2">
        {properties.map((p, i) => (
          <Link
            key={p.id}
            href={`/properties/${p.id}`}
            className="card-hover flex items-center justify-between gap-4 animate-fade-up"
            style={{ animationDelay: `${80 + i * 50}ms` }}
          >
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-bold text-gray-800">
                {p.title}
                <span className={`badge ${statusColors[p.status]} text-[10px]`}>
                  {STATUS_LABELS[p.status]}
                </span>
              </p>
              <p className="mt-1.5 text-[11px] text-gray-400">
                {[p.area, p.neighborhood].filter(Boolean).join(" / ") || "بدون منطقه"}
                <span className="mx-1 text-gray-200">—</span>
                {p.area_m2.toLocaleString("fa-IR")} متر
                {p.bedrooms > 0 && (
                  <span className="text-gray-300">
                    <span className="mx-1 text-gray-200">—</span>
                    {p.bedrooms.toLocaleString("fa-IR")} خواب
                  </span>
                )}
                {p.parking && (
                  <span className="text-gray-300">
                    <span className="mx-1 text-gray-200">—</span>
                    پارکینگ
                  </span>
                )}
              </p>
            </div>

            <div className="text-left">
              <p className="whitespace-nowrap text-sm font-extrabold text-indigo-700">
                {formatToman(p.price)}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}