"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SparkleIcon } from "@/components/Icons";

interface InsightResponse {
  enabled: boolean;
  insight: string | null;
  error?: string;
}

export default function CustomerInsight({
  customerId,
  score,
}: {
  customerId: string;
  score: number;
}) {
  const [state, setState] = useState<{ kind: "loading" | "done" | "disabled" | "error"; text?: string }>({ kind: "loading" });
  const mountedRef = useRef(false);

  const load = useCallback(async () => {
    setState({ kind: "loading" });
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(`/api/ai/insight?customer_id=${encodeURIComponent(customerId)}`, {
        signal: controller.signal,
      });
      const data = (await res.json()) as InsightResponse;
      if (!mountedRef.current) return;
      if (!data.enabled) setState({ kind: "disabled" });
      else if (data.insight) setState({ kind: "done", text: data.insight });
      else setState({ kind: "error", text: data.error ?? "No response" });
    } catch (err) {
      if (!mountedRef.current) return;
      const timedOut = err instanceof DOMException && err.name === "AbortError";
      setState({
        kind: "error",
        text: timedOut ? "Request timed out" : "Couldn't reach the service",
      });
    } finally {
      window.clearTimeout(timeout);
    }
  }, [customerId]);

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  return (
    <div className="card relative min-w-0 overflow-hidden animate-fade-up d1">
      <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-l from-indigo-500 via-violet-500 to-fuchsia-400" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 shadow-md shadow-indigo-500/25">
          <SparkleIcon className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-bold leading-6 text-gray-800">
            The story behind this deal
          </h3>
          <p className="text-[10px] leading-4 text-gray-400">Insight generated from score & interactions</p>
        </div>
        {state.kind === "done" && (
          <button
            type="button"
            onClick={load}
            className="min-h-10 shrink-0 rounded-xl border border-gray-200 px-3 py-1.5 text-[11px] text-gray-500 transition-all hover:border-indigo-200 hover:text-indigo-600"
            title="Refresh insight"
          >
            ↻ Refresh
          </button>
        )}
      </div>

      {state.kind === "loading" && (
        <div className="space-y-2">
          <div className="h-3 w-full rounded-full bg-gradient-to-l from-gray-100 to-gray-200 opacity-70 animate-pulse" />
          <div className="h-3 w-11/12 rounded-full bg-gradient-to-l from-gray-100 to-gray-200 opacity-70 animate-pulse" />
          <div className="h-3 w-4/6 rounded-full bg-gradient-to-l from-gray-100 to-gray-200 opacity-70 animate-pulse" />
        </div>
      )}

      {state.kind === "disabled" && (
        <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-3.5">
          <p className="text-xs leading-6 text-gray-500">
            This feature isn&apos;t enabled for your account yet; reach out to the support team to activate it.
            You can check its status on the{' '}
            <Link href="/settings" className="font-bold text-indigo-600 underline decoration-indigo-200 underline-offset-2">
              Settings
            </Link>{' '}
            page.
          </p>
        </div>
      )}

      {state.kind === "error" && (
        <div className="flex flex-col items-stretch gap-3 rounded-xl bg-rose-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="break-words text-xs leading-5 text-rose-600">
            Insight unavailable: {state.text}
          </p>
          <button type="button" onClick={load} className="btn-ghost shrink-0 text-[11px]">
            Try again
          </button>
        </div>
      )}

      {state.kind === "done" && state.text && (
        <>
          <p className="break-words text-sm leading-7 text-gray-600">{state.text}</p>
          <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-4 text-gray-300">
            <SparkleIcon className="mt-0.5 h-3 w-3 shrink-0" />
            <span>Current score: {score.toLocaleString("en-US")} — generated with AI</span>
          </p>
        </>
      )}
    </div>
  );
}