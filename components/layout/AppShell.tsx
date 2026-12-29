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
    <div className="flex min-h-dvh">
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

        <SignOutButton className="mt-2" />
      </aside>

      {/* Mobile top bar */}
      <header className="mobile-top-bar fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-3 border-b border-gray-200/70 bg-white/90 px-4 py-2 backdrop-blur-xl md:hidden">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 shadow-md shadow-indigo-500/20">
            <RadarIcon className="h-4 w-4 text-white" />
          </span>
          <span className="truncate text-[15px] font-bold text-gray-800">
            Deal Radar
          </span>
        </Link>
        <SignOutButton compact className="shrink-0" />
      </header>

      {/* Mobile bottom nav */}
      <nav className="mobile-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/70 bg-white/90 backdrop-blur-xl md:hidden">
        <div className="mobile-nav-inner">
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
        </div>
      </nav>

      <main className="app-main">{children}</main>
    </div>
  );
}
