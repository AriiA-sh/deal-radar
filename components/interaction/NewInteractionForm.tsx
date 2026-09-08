"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { OBJECTION_LABELS } from "@/lib/format";

export default function NewInteractionForm({
  customerId,
  properties,
}: {
  customerId: string;
  properties: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customerId,
          property_id: fd.get("property_id") || null,
          type: fd.get("type"),
          outcome: fd.get("outcome"),
          objection: fd.get("objection"),
          notes: String(fd.get("notes") || ""),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "خطا");
      const score = data.deal?.score;
      setMessage(
        `ثبت شد. امتیاز جدید: ${score?.toLocaleString("fa-IR") ?? "—"} — قدم بعدی: ${data.deal?.next_action ?? ""}`
      );
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card animate-scale-in space-y-3.5 border-indigo-100"
    >
      <h3 className="font-bold text-gray-800">تعامل جدید</h3>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div>
          <label className="label">نوع</label>
          <select name="type" className="input">
            <option value="call">تماس</option>
            <option value="visit">بازدید</option>
            <option value="meeting">جلسه</option>
            <option value="message">پیام</option>
          </select>
        </div>
        <div>
          <label className="label">نتیجه</label>
          <select name="outcome" className="input">
            <option value="positive">مثبت</option>
            <option value="neutral">بی‌طرف</option>
            <option value="negative">منفی</option>
          </select>
        </div>
        <div>
          <label className="label">اعتراض اصلی</label>
          <select name="objection" className="input" defaultValue="none">
            {Object.entries(OBJECTION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">فایل مرتبط</label>
          <select name="property_id" className="input" defaultValue="">
            <option value="">— بدون فایل —</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">توضیح کوتاه (برای تحلیل هوشمند، حداقل چند کلمه)</label>
        <textarea
          name="notes"
          className="input min-h-20"
          placeholder="مثلاً: بازدید انجام شد؛ از قیمت راضی بود ولی روی پیش‌پرداخت چانه می‌زند..."
        />
      </div>

      {message && (
        <p className="login-success flex items-start gap-1.5 leading-5">
          <span>✓</span>
          <span>{message}</span>
        </p>
      )}
      {error && <p className="login-error">{error}</p>}

      <button type="submit" className="btn-primary w-full" disabled={loading}>
        {loading ? "در حال ثبت و تحلیل..." : "ثبت تعامل"}
      </button>
    </form>
  );
}