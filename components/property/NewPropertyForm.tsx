"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon } from "@/components/Icons";

export default function NewPropertyForm() {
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
      title: String(fd.get("title") || "").trim(),
      area: String(fd.get("area") || "").trim(),
      neighborhood: String(fd.get("neighborhood") || "").trim(),
      price: Number(fd.get("price") || 0),
      area_m2: Number(fd.get("area_m2") || 0),
      bedrooms: Number(fd.get("bedrooms") || 0),
      floor: fd.get("floor") ? Number(fd.get("floor")) : null,
      parking: fd.get("parking") === "on",
      age_years: Number(fd.get("age_years") || 0),
      features: String(fd.get("features") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch("/api/properties", {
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
        New listing
      </button>
    );

  return (
    <div className="card w-full max-w-2xl animate-scale-in border-indigo-100">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-bold text-gray-800">New listing</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-sm text-gray-300 transition-colors hover:text-gray-500"
        >
          ✕
        </button>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="label">Title *</label>
          <input name="title" className="input" required placeholder="3-bed apartment, North London" />
        </div>
        <div>
          <label className="label">Area</label>
          <input name="area" className="input" placeholder="North London" />
        </div>
        <div>
          <label className="label">Neighborhood</label>
          <input name="neighborhood" className="input" placeholder="Clissold" />
        </div>
        <div>
          <label className="label">Price / deposit (Toman)</label>
          <input name="price" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">Area (m²)</label>
          <input name="area_m2" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">Bedrooms</label>
          <input name="bedrooms" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">Floor</label>
          <input name="floor" type="number" className="input" dir="ltr" />
        </div>
        <div>
          <label className="label">Building age (years)</label>
          <input name="age_years" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div className="col-span-2">
          <label className="label">Features (comma-separated)</label>
          <input name="features" className="input" placeholder="Elevator, balcony, storage" />
        </div>
        <label className="col-span-2 flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" name="parking" className="h-4 w-4 rounded accent-indigo-600" />
          Parking available
        </label>

        {error && <p className="col-span-2 login-error">{error}</p>}
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "..." : "Save listing"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}