import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import NewCustomerForm from "@/components/customer/NewCustomerForm";
import { loadUserData } from "@/lib/scoring/service";
import { formatToman, daysAgoLabel, STAGE_LABELS, INTENT_LABELS } from "@/lib/format";

export const dynamic = "force-dynamic";

function scoreColor(score: number): string {
  if (score >= 65) return "from-rose-50 to-red-50 text-red-600";
  if (score >= 40) return "from-amber-50 to-orange-50 text-amber-600";
  return "from-gray-50 to-gray-50 text-gray-500";
}

function scoreBarColor(score: number): string {
  if (score >= 65) return "bg-gradient-to-l from-rose-400 to-red-400";
  if (score >= 40) return "bg-gradient-to-l from-amber-400 to-orange-400";
  return "bg-gray-300";
}

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ stage?: string; q?: string }>;
}) {
  const { stage, q } = await searchParams;
  let customers: Awaited<ReturnType<typeof loadUserData>>["customers"] = [];
  let error: string | null = null;

  try {
    const data = await loadUserData();
    customers = data.customers;
    if (stage) customers = customers.filter((c) => c.deal_stage === stage);
    if (q)
      customers = customers.filter(
        (c) => c.name.includes(q) || (c.phone ?? "").includes(q)
      );
  } catch (e) {
    error = e instanceof Error ? e.message : "Error";
  }

  return (
    <AppShell active="/customers">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 animate-fade-up sm:mb-6">
        <div>
          <h1 className="text-2xl font-extrabold leading-tight text-gray-800 sm:text-3xl">
            Customers
          </h1>
          <p className="mt-1 text-xs text-gray-400 sm:text-[13px]">
            {customers.length.toLocaleString("en-US")} customers
          </p>
        </div>
        <NewCustomerForm />
      </div>

      <form className="mb-5 grid grid-cols-1 gap-2 animate-fade-up d1 sm:flex sm:flex-wrap">
        <input
          name="q"
          defaultValue={q}
          className="input w-full sm:max-w-xs"
          placeholder="Search by name or phone..."
        />
        <select name="stage" defaultValue={stage ?? ""} className="input w-full sm:max-w-44">
          <option value="">All stages</option>
          {Object.entries(STAGE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-ghost w-full sm:w-auto">
          Filter
        </button>
      </form>

      {error && (
        <div className="card animate-scale-in break-words border-red-200 bg-red-50/80 text-sm text-red-600">{error}</div>
      )}

      {!error && customers.length === 0 && (
        <div className="card animate-scale-in border-dashed border-indigo-200 bg-indigo-50/40 text-center">
          <p className="text-sm font-bold text-gray-700">No customers yet.</p>
          <p className="mt-1 text-xs text-gray-400">Click “New customer” to add one.</p>
        </div>
      )}

      <div className="space-y-2.5">
        {customers.map((c, i) => (
          <Link
            key={c.id}
            href={`/customers/${c.id}`}
            className="card-hover flex items-center justify-between gap-3 p-4 animate-fade-up sm:gap-4 sm:p-5"
            style={{ animationDelay: `${80 + i * 50}ms` }}
          >
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-1.5 break-words font-bold text-gray-800">
                {c.name}
                <span className="badge bg-gray-100 text-[10px] text-gray-500">
                  {INTENT_LABELS[c.intent]}
                </span>
                <span className="badge bg-indigo-50 text-[10px] text-indigo-600">
                  {STAGE_LABELS[c.deal_stage]}
                </span>
              </p>
              <p className="mt-1.5 break-words text-[11px] leading-5 text-gray-400">
                Budget: {formatToman(c.budget_min)} to {formatToman(c.budget_max)}
                {c.areas.length > 0 && (
                  <span className="text-gray-400">
                    {" "}— {c.areas.join(", ")}
                  </span>
                )}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span
                className={`bg-gradient-to-l ${scoreColor(c.score)} rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm`}
              >
                {c.score.toLocaleString("en-US")}
              </span>
              <div className="h-1 w-12 overflow-hidden rounded-full bg-gray-100 sm:w-14">
                <div
                  className={`anim-bar h-full rounded-full ${scoreBarColor(c.score)}`}
                  style={{ width: `${c.score}%`, animationDelay: `${200 + i * 60}ms` }}
                />
              </div>
              <span className="text-[10px] text-gray-300">{daysAgoLabel(c.last_interaction_at)}</span>
            </div>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
