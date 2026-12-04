"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Play,
  RefreshCw,
  Server,
  ShieldAlert,
} from "lucide-react";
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
            <h1 className="text-2xl font-bold text-white">SRE Control Plane</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                isLive
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/40 bg-amber-500/10 text-amber-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isLive ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {isLive ? "Live FastAPI Backend" : "Demo Mode (Backend Offline)"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Real-time anomaly detection, multi-agent RCA, and remediation status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={refreshAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={handleScan}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition"
          >
            <Play className="h-3.5 w-3.5" />
            {busyAction === "scan" ? "Scanning..." : "Run Cluster Scan"}
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-200">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-cyan-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Incidents</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">{m?.total ?? "—"}</p>
          <p className="mt-1 text-xs text-slate-500">Tracked across namespaces</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Auto-Resolution Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            {m ? `${Math.round(m.resolution_rate * 100)}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {m?.resolved ?? 0} verified resolved
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Needs Human Approval</span>
            <ShieldAlert className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-300">
            {m?.needs_human ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">Gated by Risk Agent</p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Monitored Pods</span>
            <Server className="h-4 w-4 text-purple-400" />
          </div>
          <p className="mt-2 text-3xl font-bold text-white">
            {cluster?.pod_count ?? "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {cluster?.cluster_name || "default"}
          </p>
        </div>
      </div>

      {/* Chaos Lab + Recent Incidents */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chaos Lab */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-rose-400" />
            <h2 className="text-base font-semibold text-white">Chaos Lab</h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Inject controlled faults into the target workload (`payment-api`) to
            test multi-agent RCA and automated remediation.
          </p>
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleChaos("memory_leak")}
              className="w-full flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 transition"
            >
              <span>Inject Memory Leak (OOM)</span>
              <Cpu className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleChaos("cpu_spike")}
              className="w-full flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition"
            >
              <span>Inject CPU Spike (95%+)</span>
              <Activity className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => handleChaos("crashloop")}
              className="w-full flex items-center justify-between rounded-xl border border-purple-500/30 bg-purple-500/10 px-4 py-2.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/20 transition"
            >
              <span>Inject CrashLoopBackOff</span>
              <AlertTriangle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Recent Incidents */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">
              Active & Recent Incidents
            </h2>
            <Link
              href="/dashboard/incidents"
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              View all →
            </Link>
          </div>

          <div className="space-y-3">
            {incidents.slice(0, 4).map((inc) => (
              <Link
                key={inc.incident_id}
                href={`/dashboard/incidents?id=${inc.incident_id}`}
                className="block rounded-xl border border-slate-800 bg-slate-950/60 p-4 hover:border-slate-700 transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-cyan-300">
                      {inc.incident_id}
                    </span>
                    <span className="text-sm font-medium text-white">
                      {inc.pod}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      {inc.namespace}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        inc.status === "resolved"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : inc.status === "needs_human"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {inc.status}
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-400 line-clamp-1">
                  {inc.rca_result?.root_cause_description ||
                    "Investigating telemetry signals..."}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Cluster Pods Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-base font-semibold text-white mb-4">
          Kubernetes Workload Health ({cluster?.namespace || "default"})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400">
              <tr>
                <th className="pb-3 font-medium">Pod</th>
                <th className="pb-3 font-medium">Phase</th>
                <th className="pb-3 font-medium">Ready</th>
                <th className="pb-3 font-medium">Restarts</th>
                <th className="pb-3 font-medium">Node</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(cluster?.pods || []).map((pod) => (
                <tr key={pod.name} className="text-slate-300">
                  <td className="py-3 font-mono text-white">{pod.name}</td>
                  <td className="py-3">{pod.phase}</td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        pod.ready
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {pod.ready ? "Ready" : "Unready"}
                    </span>
                  </td>
                  <td className="py-3 font-mono">{pod.restarts}</td>
                  <td className="py-3 text-slate-400">{pod.node}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
