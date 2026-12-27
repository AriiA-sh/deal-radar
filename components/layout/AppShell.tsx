"use client";

import Link from "next/link";
import SignOutButton from "@/components/layout/SignOutButton";
import {
  RadarIcon,
  TodayIcon,
  CustomersIcon,
  PropertiesIcon,
  SettingsIcon,
} from "@/components/Icons";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today", Icon: TodayIcon },
  { href: "/customers", label: "Customers", Icon: CustomersIcon },
  { href: "/properties", label: "Listings", Icon: PropertiesIcon },
  { href: "/settings", label: "Settings", Icon: SettingsIcon },
] as const;

export default function AppShell({
  children,
  active,
}: {
  children: React.ReactNode;
  active: string;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-mark">
            <RadarIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800">Deal Radar</p>
            <p className="mt-0.5 text-[10px] leading-3 text-gray-400">
              What should I work on today?
            </p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const isActive = active === href;
            return (
              <Link
                key={href}
                href={href}
                className={`sidebar-link ${isActive ? "sidebar-link-active" : ""}`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
                {isActive && <span className="sidebar-active-dot" />}
              </Link>
            );
          })}
        </nav>

        <SignOutButton />
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-gray-200/70 bg-white/80 px-4 py-2.5 backdrop-blur-xl md:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 shadow-md shadow-indigo-500/20">
            <RadarIcon className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold text-gray-800">Deal Radar</span>
        </div>
        <SignOutButton className="text-[11px]" />
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-gray-200/70 bg-white/80 backdrop-blur-xl md:hidden">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const isActive = active === href;
          return (
            <Link
              key={href}
              href={href}
              className={`mobile-nav-item ${isActive ? "mobile-nav-item-active" : ""}`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <main className="flex-1 px-4 py-5 pb-20 md:px-8 md:py-7 md:pb-7">{children}</main>
    </div>
  );
}