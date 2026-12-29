"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoadSampleDataButton({
  className = "btn-primary btn-glow text-xs",
}: {
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadSample() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/sample-data", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not load sample data");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={loadSample} disabled={loading}>
        {loading ? "Loading samples..." : "Load sample data"}
      </button>
      {error && <p className="w-full text-xs text-rose-600">{error}</p>}
    </>
  );
}
