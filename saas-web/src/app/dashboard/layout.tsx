"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  LogOut,
  Server,
  Settings,
  Shield,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: Activity },
  { href: "/dashboard/incidents", label: "Incidents & RCA", icon: AlertTriangle },
  { href: "/dashboard/clusters", label: "Clusters", icon: Server },
  { href: "/dashboard/settings", label: "Safety & Billing", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const orgName = user?.orgName || "Acme Cloud Systems (Demo)";
  const plan = (user?.plan || "pro").toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-slate-800/80 bg-slate-900/40">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 font-mono text-xs font-bold text-slate-950">
              SRE
            </div>
            <span className="font-bold text-white tracking-tight">AegisSRE</span>
          </Link>
          <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
            {plan}
          </span>
        </div>

        <div className="px-4 py-3 border-b border-slate-800/60">
          <p className="text-[11px] uppercase tracking-wider text-slate-500">
            Organization
          </p>
          <p className="mt-0.5 truncate text-sm font-medium text-slate-200">
            {orgName}
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-800/80 p-4 space-y-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-400">
            <Shield className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>Blast-Radius Gate Active</span>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/");
              }}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-white transition"
            >
              <span className="truncate">{user.email}</span>
              <LogOut className="h-3.5 w-3.5 shrink-0" />
            </button>
          ) : (
            <Link
              href="/login"
              className="block w-full rounded-lg border border-slate-700 py-2 text-center text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Sign in for Workspace
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile header */}
        <header className="md:hidden flex items-center justify-between border-b border-slate-800 bg-slate-900/60 px-4 py-3">
          <Link href="/" className="font-bold text-white">
            AegisSRE
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/dashboard" className="text-slate-300">
              Overview
            </Link>
            <Link href="/dashboard/incidents" className="text-slate-300">
              Incidents
            </Link>
            <Link href="/dashboard/clusters" className="text-slate-300">
              Clusters
            </Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
