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
      if (!res.ok) throw new Error(data.error ?? "Error");
      const score = data.deal?.score;
      setMessage(
        `Logged. New score: ${score?.toLocaleString("en-US") ?? "—"} — Next step: ${data.deal?.next_action ?? ""}`
      );
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card min-w-0 animate-scale-in space-y-3.5 border-indigo-100"
    >
      <h3 className="font-bold text-gray-800">New interaction</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="grid grid-cols-2 gap-3 sm:contents">
          <div className="min-w-0">
            <label className="label">Type</label>
            <select name="type" className="input">
              <option value="call">Call</option>
              <option value="visit">Visit</option>
              <option value="meeting">Meeting</option>
              <option value="message">Message</option>
            </select>
          </div>
          <div className="min-w-0">
            <label className="label">Outcome</label>
            <select name="outcome" className="input">
              <option value="positive">Positive</option>
              <option value="neutral">Neutral</option>
              <option value="negative">Negative</option>
            </select>
          </div>
        </div>
        <div className="min-w-0">
          <label className="label">Main objection</label>
          <select name="objection" className="input" defaultValue="none">
            {Object.entries(OBJECTION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-0">
          <label className="label">Related listing</label>
          <select name="property_id" className="input" defaultValue="">
            <option value="">— No listing —</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="min-w-0">
        <label className="label">Short notes (for smart analysis)</label>
        <textarea
          name="notes"
          className="input min-h-20"
          placeholder="e.g. Visit completed; likes the price but will want to negotiate on the deposit..."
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
        {loading ? "Logging and analyzing..." : "Log interaction"}
      </button>
    </form>
  );
}