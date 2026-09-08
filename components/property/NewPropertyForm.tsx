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
        .split("،")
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
        throw new Error(data.error === "validation" ? "فیلدها را بررسی کن" : data.error);
      }
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا");
    } finally {
      setLoading(false);
    }
  }

  if (!open)
    return (
      <button className="btn-primary btn-glow" onClick={() => setOpen(true)}>
        <PlusIcon className="h-4 w-4" />
        فایل جدید
      </button>
    );

  return (
    <div className="card w-full max-w-2xl animate-scale-in border-indigo-100">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-bold text-gray-800">فایل جدید</h3>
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
          <label className="label">عنوان *</label>
          <input name="title" className="input" required placeholder="آپارتمان ۸۵ متری سعادت‌آباد" />
        </div>
        <div>
          <label className="label">منطقه</label>
          <input name="area" className="input" placeholder="سعادت‌آباد" />
        </div>
        <div>
          <label className="label">محله</label>
          <input name="neighborhood" className="input" placeholder="سرو" />
        </div>
        <div>
          <label className="label">قیمت / رهن (تومان)</label>
          <input name="price" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">متراژ</label>
          <input name="area_m2" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">اتاق خواب</label>
          <input name="bedrooms" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div>
          <label className="label">طبقه</label>
          <input name="floor" type="number" className="input" dir="ltr" />
        </div>
        <div>
          <label className="label">سن بنا (سال)</label>
          <input name="age_years" type="number" className="input" dir="ltr" min={0} />
        </div>
        <div className="col-span-2">
          <label className="label">ویژگی‌ها (با «،» جدا کن)</label>
          <input name="features" className="input" placeholder="آسانسور، بالکن، انباری" />
        </div>
        <label className="col-span-2 flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" name="parking" className="h-4 w-4 rounded accent-indigo-600" />
          پارکینگ دارد
        </label>

        {error && <p className="col-span-2 login-error">{error}</p>}
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "..." : "ذخیره فایل"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
            انصراف
          </button>
        </div>
      </form>
    </div>
  );
}