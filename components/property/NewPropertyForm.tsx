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
      <button
        type="button"
        className="btn-primary btn-glow w-full sm:w-auto"
        onClick={() => setOpen(true)}
      >
        <PlusIcon className="h-4 w-4" />
        New listing
      </button>
    );

  return (
    <div className="card w-full max-w-2xl animate-scale-in border-indigo-100 p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-bold text-gray-800">New listing</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close new listing form"
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-base text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
        >
          ✕
        </button>
      </div>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0 sm:col-span-2">
          <label className="label">Title *</label>
          <input name="title" className="input" required placeholder="3-bed apartment, North London" />
        </div>
        <div className="min-w-0">
          <label className="label">Area</label>
          <input name="area" className="input" placeholder="North London" />
        </div>
        <div className="min-w-0">
          <label className="label">Neighborhood</label>
          <input name="neighborhood" className="input" placeholder="Clissold" />
        </div>
        <div className="min-w-0">
          <label className="label">Price / deposit (Toman)</label>
          <input name="price" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:contents">
          <div className="min-w-0">
            <label className="label">Area (m²)</label>
            <input name="area_m2" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
          <div className="min-w-0">
            <label className="label">Bedrooms</label>
            <input name="bedrooms" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:contents">
          <div className="min-w-0">
            <label className="label">Floor</label>
            <input name="floor" type="number" inputMode="numeric" className="input" dir="ltr" />
          </div>
          <div className="min-w-0">
            <label className="label">Building age (years)</label>
            <input name="age_years" type="number" inputMode="numeric" className="input" dir="ltr" min={0} />
          </div>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <label className="label">Features (comma-separated)</label>
          <input name="features" className="input" placeholder="Elevator, balcony, storage" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-gray-600 sm:col-span-2">
          <input type="checkbox" name="parking" className="h-4 w-4 rounded accent-indigo-600" />
          Parking available
        </label>

        {error && <p className="login-error sm:col-span-2">{error}</p>}
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className="btn-primary flex-1 sm:flex-none" disabled={loading}>
            {loading ? "..." : "Save listing"}
          </button>
          <button type="button" className="btn-ghost flex-1 sm:flex-none" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
