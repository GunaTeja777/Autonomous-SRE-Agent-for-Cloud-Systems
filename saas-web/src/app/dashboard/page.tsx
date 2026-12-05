"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import {
  getClusterStatus,
  getDashboardSummary,
  getIncidents,
  injectChaos,
  triggerScan,
} from "@/lib/api";
import type { ClusterStatus, DashboardSummary, Incident } from "@/lib/types";

export default function DashboardOverviewPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [cluster, setCluster] = useState<ClusterStatus | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [isLive, setIsLive] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    const [sumRes, clsRes, incRes] = await Promise.all([
      getDashboardSummary(),
      getClusterStatus(),
      getIncidents(),
    ]);
    setSummary(sumRes.data);
    setCluster(clsRes.data);
    setIncidents(incRes.data);
    setIsLive(sumRes.live || clsRes.live || incRes.live);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleScan = async () => {
    setBusyAction("scan");
    const res = await triggerScan(cluster?.namespace || "default");
    setToast(res.message);
    await refreshAll();
    setBusyAction(null);
  };

  const handleChaos = async (scenario: "memory_leak" | "cpu_spike" | "crashloop") => {
    setBusyAction(scenario);
    const res = await injectChaos(scenario);
    setToast(res.message);
    await refreshAll();
    setBusyAction(null);
  };

  const m = summary?.metrics;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
              Control Plane
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-[11px] ${
                isLive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-zinc-700 bg-zinc-900 text-zinc-400"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isLive ? "bg-emerald-400" : "bg-orange-400"
                }`}
              />
              {isLive ? "live-backend" : "demo-mode"}
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Cluster telemetry, anomaly scans, and active remediation state.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111113] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700 hover:text-white transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleScan}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white disabled:opacity-50 transition"
          >
            <Play className="h-3.5 w-3.5" />
            {busyAction === "scan" ? "Scanning..." : "Run Scan"}
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-md border border-zinc-700 bg-zinc-900 px-4 py-2.5 font-mono text-xs text-zinc-200">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-zinc-500 hover:text-zinc-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hairline KPI Strip */}
      <div className="grid border border-zinc-800 rounded-lg overflow-hidden sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800 bg-[#111113]">
        <div className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Total Incidents
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-zinc-50 tabular-nums">
            {m?.total ?? "—"}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Resolution Rate
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-400 tabular-nums">
            {m ? `${Math.round(m.resolution_rate * 100)}%` : "—"}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Needs Approval
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-orange-400 tabular-nums">
            {m?.needs_human ?? "—"}
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Monitored Pods
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-zinc-50 tabular-nums">
            {cluster?.pod_count ?? "—"}
          </p>
        </div>
      </div>

      {/* Chaos Lab + Incidents */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 rounded-lg border border-zinc-800 bg-[#111113] p-5 space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              Fault Injection
            </p>
            <h2 className="mt-1 text-sm font-semibold text-zinc-100">
              Chaos Lab (payment-api)
            </h2>
          </div>
          <div className="space-y-2">
            {(
              [
                ["memory_leak", "Trigger Memory Leak (OOM)"],
                ["cpu_spike", "Trigger CPU Spike (95%+)"],
                ["crashloop", "Trigger CrashLoopBackOff"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleChaos(key)}
                className="w-full flex items-center justify-between rounded-md border border-zinc-800 bg-[#09090B] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-orange-500/50 hover:text-zinc-100 transition"
              >
                <span>{label}</span>
                <span className="font-mono text-[10px] text-orange-400">
                  EXEC
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
          <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-zinc-100">
              Recent Incidents
            </h2>
            <Link
              href="/dashboard/incidents"
              className="font-mono text-xs text-zinc-400 hover:text-zinc-100"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-zinc-800/80">
            {incidents.slice(0, 4).map((inc) => (
              <Link
                key={inc.incident_id}
                href={`/dashboard/incidents?id=${inc.incident_id}`}
                className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-zinc-900/50 transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 font-mono text-xs">
                    <span className="text-zinc-400">{inc.incident_id}</span>
                    <span className="text-zinc-100 font-medium truncate">
                      {inc.pod}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500 truncate">
                    {inc.rca_result?.root_cause_description || "Analyzing..."}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    inc.status === "resolved"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : inc.status === "needs_human"
                      ? "border-orange-500/30 bg-orange-500/10 text-orange-300"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {inc.status}
                </span>
              </Link>
            ))}
            {incidents.length === 0 && (
              <div className="px-5 py-8 text-center text-xs text-zinc-500">
                No incidents recorded for this organization yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pods Table */}
      <div className="rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
        <div className="border-b border-zinc-800 px-5 py-3.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-100">
            Cluster Workloads
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            ns/{cluster?.namespace || "default"}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/40 font-mono text-[11px] uppercase text-zinc-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Pod</th>
                <th className="px-5 py-2.5 font-medium">Phase</th>
                <th className="px-5 py-2.5 font-medium">Status</th>
                <th className="px-5 py-2.5 font-medium">Restarts</th>
                <th className="px-5 py-2.5 font-medium">Node</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {(cluster?.pods || []).map((pod) => (
                <tr key={pod.name} className="text-zinc-300">
                  <td className="px-5 py-3 font-mono text-zinc-100">{pod.name}</td>
                  <td className="px-5 py-3">{pod.phase}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`font-mono text-[11px] ${
                        pod.ready ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {pod.ready ? "READY" : "UNREADY"}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono tabular-nums">
                    {pod.restarts}
                  </td>
                  <td className="px-5 py-3 font-mono text-zinc-500">{pod.node}</td>
                </tr>
              ))}
              {(cluster?.pods || []).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-zinc-500">
                    No workloads reported. Connect a Kubernetes cluster in Clusters to monitor pods.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
