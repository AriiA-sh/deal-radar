"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogoutIcon } from "@/components/Icons";

export default function SignOutButton({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={`flex items-center justify-center gap-2 rounded-xl text-xs text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 ${
        compact ? "min-h-11 px-3 py-2 text-xs" : "w-full px-3 py-2"
      } ${className}`}
      onClick={async () => {
        await createClient().auth.signOut();
        router.replace("/login");
        router.refresh();
      }}
    >
      <LogoutIcon className="h-4 w-4 flex-shrink-0" />
      Sign out
    </button>
  );
}
