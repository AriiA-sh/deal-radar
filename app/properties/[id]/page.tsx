import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { createClient } from "@/lib/supabase/server";
import { rankProperties } from "@/lib/scoring/match-score";
import { ArrowBackIcon } from "@/components/Icons";
import {
  formatToman,
  formatDate,
  OUTCOME_LABELS,
  STATUS_LABELS,
} from "@/lib/format";
import type { Customer, Interaction, Property } from "@/types";

export const dynamic = "force-dynamic";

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

  return (
    <AppShell active="/properties">
      <Link
        href="/properties"
        className="mb-5 inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-500 transition-colors hover:text-indigo-700 animate-fade-up"
      >
        <ArrowBackIcon className="h-3.5 w-3.5 rotate-180" />
        بازگشت به فایل‌ها
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-6 animate-fade-up d1">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800">{property.title}</h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-gray-500">
            {[property.area, property.neighborhood].filter(Boolean).join(" / ") || "بدون منطقه"}
            <span className="text-gray-300">|</span>
            <span className="badge bg-emerald-50 text-emerald-600">
              {STATUS_LABELS[property.status]}
            </span>
          </p>
        </div>
        <p className="whitespace-nowrap text-lg font-extrabold text-indigo-700">
          {formatToman(property.price)}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card animate-fade-up d2">
          <h3 className="mb-4 font-bold text-gray-800">مشخصات</h3>
          <div className="grid grid-cols-2 gap-2.5 text-sm text-gray-600">
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">متراژ</p>
              <p className="font-medium">{property.area_m2.toLocaleString("fa-IR")} متر</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">اتاق</p>
              <p className="font-medium">{property.bedrooms.toLocaleString("fa-IR")}</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">طبقه</p>
              <p className="font-medium">{property.floor?.toLocaleString("fa-IR") ?? "—"}</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">سن بنا</p>
              <p className="font-medium">{property.age_years.toLocaleString("fa-IR")} سال</p>
            </div>
            <div className="col-span-2 rounded-xl bg-gray-50 px-3 py-2.5">
              <p className="text-[10px] text-gray-400">ویژگی‌ها</p>
              <p className="mt-0.5 font-medium">
                {property.features.length ? property.features.join("، ") : "—"}
                {property.parking && <span className="ms-2">• پارکینگ</span>}
              </p>
            </div>
            <p className="col-span-2 text-[11px] text-gray-300">
              ثبت: {formatDate(property.created_at)}
            </p>
          </div>
        </div>

        <div className="card animate-fade-up d3">
          <h3 className="mb-4 font-bold text-gray-800">مشتری‌های مناسب</h3>
          {matches.length === 0 ? (
            <p className="text-xs text-gray-400">هنوز مشتری ثبت نشده است.</p>
          ) : (
            <div className="space-y-2">
              {matches.map(({ customer, match }) => (
                <Link
                  key={customer.id}
                  href={`/customers/${customer.id}`}
                  className="group block rounded-xl border border-gray-100 p-3 transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-gray-700 group-hover:text-indigo-700">
                      {customer.name}
                    </p>
                    <span
                      className={`badge text-[11px] font-bold ${
                        match.score >= 70
                          ? "bg-emerald-50 text-emerald-600"
                          : match.score >= 45
                            ? "bg-amber-50 text-amber-600"
                            : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {match.score.toLocaleString("fa-IR")}٪
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-4 text-gray-400">
                    {match.reasons
                      .filter((r) => r.detail)
                      .slice(0, 3)
                      .map((r) => r.detail)
                      .join(" | ")}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card lg:col-span-2 animate-fade-up d4">
          <h3 className="mb-4 font-bold text-gray-800">بازخوردهای ثبت‌شده</h3>
          {feedbacks.length === 0 ? (
            <p className="text-xs text-gray-400">
              هنوز بازخوردی از بازدیدهای این فایل ثبت نشده است.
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
                    <span className="ms-auto text-gray-300">
                      {formatDate(f.created_at)}
                    </span>
                  </div>
                  {f.notes && <p className="mt-2 text-sm text-gray-500">{f.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}