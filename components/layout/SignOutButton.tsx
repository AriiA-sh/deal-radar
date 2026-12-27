"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogoutIcon } from "@/components/Icons";

export default function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <button
      className={`mt-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-gray-400 transition-all hover:bg-red-50 hover:text-red-500 ${className ?? ""}`}
      onClick={async () => {
        await createClient().auth.signOut();
        router.replace("/login");
        router.refresh();
      }}
    >
      <LogoutIcon className="h-4 w-4" />
      Sign out
    </button>
  );
}
