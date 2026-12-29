"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon } from "@/components/Icons";

export default function NewCustomerForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") || "").trim(),
      phone: String(fd.get("phone") || "").trim() || null,
      intent: fd.get("intent"),
      budget_min: Number(fd.get("budget_min") || 0),
      budget_max: Number(fd.get("budget_max") || 0),
      areas: String(fd.get("areas") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      property_type: "apartment",
      min_area_m2: Number(fd.get("min_area_m2") || 0) || null,
      bedrooms: Number(fd.get("bedrooms") || 0) || null,
      parking_required: fd.get("parking_required") === "on",
      must_haves: String(fd.get("must_haves") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error === "validation" ? "Please check the fields" : data.error);
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  if (!open)
    return (
      <button
        type="button"
        className="btn-primary btn-glow w-full sm:w-auto"
        onClick={() => setOpen(true)}
      >
        <PlusIcon className="h-4 w-4" />
        New customer
      </button>
    );

  return (
    <div className="card w-full max-w-2xl animate-scale-in border-indigo-100 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-bold text-gray-800">New customer</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close new customer form"
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-base text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
        >
          ✕
        </button>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label className="label">Name *</label>
          <input name="name" className="input" autoComplete="name" required />
        </div>
        <div className="min-w-0">
          <label className="label">Phone</label>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" className="input" dir="ltr" />
        </div>
        <div className="min-w-0">
          <label className="label">Deal type</label>
          <select name="intent" className="input">
            <option value="buy">Buy</option>
            <option value="rent">Rent</option>
          </select>
        </div>
        <div className="min-w-0">
          <label className="label">Areas (comma-separated)</label>
          <input name="areas" className="input" placeholder="North London, Kensington" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:contents">
          <div className="min-w-0">
            <label className="label">Min budget (Toman)</label>
            <input name="budget_min" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
          <div className="min-w-0">
            <label className="label">Max budget (Toman)</label>
            <input name="budget_max" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:contents">
          <div className="min-w-0">
            <label className="label">Min area (m²)</label>
            <input name="min_area_m2" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
          <div className="min-w-0">
            <label className="label">Bedrooms</label>
            <input name="bedrooms" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <label className="label">Must-haves (comma-separated)</label>
          <input name="must_haves" className="input" placeholder="Elevator, balcony" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-gray-600 sm:col-span-2">
          <input type="checkbox" name="parking_required" className="h-4 w-4 rounded accent-indigo-600" />
          Parking required
        </label>

        {error && <p className="login-error sm:col-span-2">{error}</p>}
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="btn-primary flex-1 sm:flex-none" disabled={loading}>
            {loading ? "..." : "Save customer"}
          </button>
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
