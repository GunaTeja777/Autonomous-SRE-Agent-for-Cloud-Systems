"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  LogOut,
  Server,
  Settings,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: Activity },
  { href: "/dashboard/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/dashboard/clusters", label: "Clusters", icon: Server },
  { href: "/dashboard/settings", label: "Policies & Billing", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const orgName = user?.orgName || "Acme Cloud (Demo)";
  const plan = (user?.plan || "pro").toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#09090B] text-zinc-100">
      <aside className="hidden md:flex w-60 flex-col border-r border-zinc-800 bg-[#0C0C0E]">
        <div className="flex h-14 items-center justify-between border-b border-zinc-800 px-4">
          <Link
            href="/"
            className="flex items-center gap-2 font-mono text-sm font-semibold text-zinc-100"
          >
            <span className="inline-block h-2.5 w-2.5 rounded-xs bg-orange-500" />
            <span>aegis/sre</span>
          </Link>
          <span className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-300">
            {plan}
          </span>
        </div>

        <div className="px-4 py-3 border-b border-zinc-800/80">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
            Workspace
          </p>
          <p className="mt-0.5 truncate text-xs font-medium text-zinc-200">
            {orgName}
          </p>
        </div>

        <nav className="flex-1 space-y-0.5 p-2.5">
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
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-zinc-800/90 text-zinc-50"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800 p-3 space-y-2">
          <div className="flex items-center gap-2 rounded-md border border-zinc-800 bg-[#111113] px-2.5 py-1.5 font-mono text-[11px] text-zinc-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>Risk Gate Active</span>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/");
              }}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 transition"
            >
              <span className="truncate">{user.email}</span>
              <LogOut className="h-3.5 w-3.5 shrink-0" />
            </button>
          ) : (
            <Link
              href="/login"
              className="block w-full rounded-md border border-zinc-800 py-1.5 text-center text-xs font-medium text-zinc-300 hover:bg-zinc-900"
            >
              Sign in
            </Link>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between border-b border-zinc-800 bg-[#0C0C0E] px-4 py-3">
          <Link href="/" className="font-mono text-sm font-semibold text-zinc-100">
            aegis/sre
          </Link>
          <div className="flex items-center gap-4 text-xs text-zinc-400">
            <Link href="/dashboard">Overview</Link>
            <Link href="/dashboard/incidents">Incidents</Link>
            <Link href="/dashboard/clusters">Clusters</Link>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
