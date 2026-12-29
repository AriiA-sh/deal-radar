import AppShell from "@/components/layout/AppShell";
import { getUser } from "@/lib/supabase/server";
import { isAiEnabled } from "@/lib/ai/gemini";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getUser();
  const aiOn = isAiEnabled();

  return (
    <AppShell active="/settings">
      <div className="mb-5 animate-fade-up sm:mb-6">
        <h1 className="text-2xl font-extrabold leading-tight text-gray-800 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-xs text-gray-400 sm:text-[13px]">
          Account settings and service status
        </p>
      </div>

      <div className="max-w-xl space-y-3 sm:space-y-4">
        <div className="card min-w-0 animate-fade-up d1">
          <div className="mb-1 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-bold text-white shadow-md shadow-indigo-500/25">
              {(user?.email?.[0] ?? "?").toLocaleUpperCase()}
            </div>
            <h3 className="font-bold text-gray-800">Profile</h3>
          </div>
          <p className="mt-3 break-all text-sm leading-6 text-gray-600" dir="ltr">
            {user?.email ?? "—"}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Name and phone number will be editable in the next version.
          </p>
        </div>

        <div className="card min-w-0 animate-fade-up d2">
          <h3 className="mb-2 font-bold text-gray-800">Currency</h3>
          <p className="text-sm text-gray-600">USD ($)</p>
          <p className="mt-1 text-xs text-gray-400">
            All prices and budgets are stored and displayed in US dollars.
          </p>
        </div>

        <div className="card min-w-0 animate-fade-up d3">
          <div className="mb-2 flex items-center gap-2">
            <h3 className="font-bold text-gray-800">AI Insight</h3>
            <span
              className={`badge ${
                aiOn ? "bg-emerald-50 text-emerald-600" : "bg-gray-100 text-gray-400"
              }`}
            >
              {aiOn ? "Enabled" : "Disabled"}
            </span>
          </div>

          {aiOn ? (
            <p className="mt-2 text-xs leading-6 text-gray-500">
              For every deal, a panel titled “The story behind this deal” opens up. In a few
              sentences it explains where the customer stands, why they have this score,
              what the main risk or opportunity is, and what the next step should be.
            </p>
          ) : (
            <p className="mt-2 text-xs leading-6 text-gray-500">
              This feature isn&apos;t enabled in the version you&apos;re using.
              Coordinate with the support team to activate it; the rest of the app works fully without it.
            </p>
          )}
        </div>

        <div className="card animate-fade-up d4 border-amber-200/70 bg-amber-50/70 text-xs leading-6 text-amber-800">
          This product is a decision-support tool and does not guarantee closing a deal
          or provide professional property appraisals.
        </div>
      </div>
    </AppShell>
  );
}