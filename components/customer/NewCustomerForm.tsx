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
      <button className="btn-primary btn-glow" onClick={() => setOpen(true)}>
        <PlusIcon className="h-4 w-4" />
        New customer
      </button>
    );

  return (
    <div className="card w-full max-w-2xl animate-scale-in border-indigo-100">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-bold text-gray-800">New customer</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-sm text-gray-300 transition-colors hover:text-gray-500"
        >
          ✕
        </button>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Name *</label>
          <input name="name" className="input" required />
        </div>
        <div>
          <label className="label">Phone</label>
          <input name="phone" className="input" dir="ltr" />
        </div>
        <div>
          <label className="label">Deal type</label>
          <select name="intent" className="input">
            <option value="buy">Buy</option>
            <option value="rent">Rent</option>
          </select>
        </div>
        <div>
          <label className="label">Areas (comma-separated)</label>
          <input name="areas" className="input" placeholder="North London, Kensington" />
        </div>
        <div>
          <label className="label">Min budget (Toman)</label>
          <input name="budget_min" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">Max budget (Toman)</label>
          <input name="budget_max" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">Min area (m²)</label>
          <input name="min_area_m2" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">Bedrooms</label>
          <input name="bedrooms" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div className="col-span-2">
          <label className="label">Must-haves (comma-separated)</label>
          <input name="must_haves" className="input" placeholder="Elevator, balcony" />
        </div>
        <label className="col-span-2 flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" name="parking_required" className="h-4 w-4 rounded accent-indigo-600" />
          Parking required
        </label>

        {error && <p className="col-span-2 login-error">{error}</p>}
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "..." : "Save customer"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}