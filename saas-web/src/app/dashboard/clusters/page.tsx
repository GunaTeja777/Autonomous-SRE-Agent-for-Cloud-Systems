"use client";

import { useState } from "react";
import { Check, Copy, Plus, Server, Terminal } from "lucide-react";
import { INITIAL_CLUSTERS } from "@/lib/api";
import type { ConnectedCluster } from "@/lib/types";

export default function ClustersPage() {
  const [clusters, setClusters] = useState<ConnectedCluster[]>(INITIAL_CLUSTERS);
  const [showWizard, setShowWizard] = useState(false);
  const [newName, setNewName] = useState("prod-eks-us-west-2");
  const [newProvider, setNewProvider] =
    useState<ConnectedCluster["provider"]>("AWS EKS");
  const [newNamespace, setNewNamespace] = useState("default");
  const [copied, setCopied] = useState(false);

  const token = "ags_live_7f91c2b8e4a0d319";
  const helmCommand = `helm repo add aegis https://charts.aegissre.io\nhelm install aegis-daemon aegis/sre-agent \\\n  --namespace aegis-system --create-namespace \\\n  --set clusterName=${newName} \\\n  --set watchNamespace=${newNamespace} \\\n  --set tenantToken=${token}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(helmCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setClusters((prev) => [
      {
        id: "cls-" + Math.random().toString(36).slice(2, 8),
        name: newName.trim(),
        provider: newProvider,
        namespace: newNamespace.trim() || "default",
        status: "pending",
        nodes: 0,
        pods: 0,
        lastHeartbeat: "awaiting daemon...",
        agentVersion: "v1.4.0",
      },
      ...prev,
    ]);
    setShowWizard(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Connected Clusters</h1>
          <p className="mt-1 text-sm text-slate-400">
            Connect Kubernetes clusters securely using the outbound{" "}
            <code className="text-cyan-300">sre-agent-daemon</code>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowWizard((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition"
        >
          <Plus className="h-4 w-4" />
          Connect Cluster
        </button>
      </div>

      {showWizard && (
        <form
          onSubmit={handleRegister}
          className="rounded-2xl border border-cyan-500/40 bg-slate-900/80 p-6 space-y-5"
        >
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">
              Cluster Onboarding Wizard
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Cluster Name
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Cloud Provider
              </label>
              <select
                value={newProvider}
                onChange={(e) =>
                  setNewProvider(e.target.value as ConnectedCluster["provider"])
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="AWS EKS">AWS EKS</option>
                <option value="GCP GKE">GCP GKE</option>
                <option value="Azure AKS">Azure AKS</option>
                <option value="Docker Desktop">Docker Desktop</option>
                <option value="On-Prem">On-Prem</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Target Namespace
              </label>
              <input
                type="text"
                value={newNamespace}
                onChange={(e) => setNewNamespace(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="relative rounded-xl border border-slate-800 bg-slate-950 p-4">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy Helm
                </>
              )}
            </button>
            <pre className="font-mono text-xs text-cyan-300 whitespace-pre-wrap pr-24">
              {helmCommand}
            </pre>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowWizard(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Register Cluster
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clusters.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                  <Server className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-white">{c.name}</h3>
                  <p className="text-xs text-slate-400">{c.provider}</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  c.status === "connected"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-amber-500/15 text-amber-300"
                }`}
              >
                {c.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-center">
              <div>
                <p className="text-[10px] uppercase text-slate-500">Nodes</p>
                <p className="font-mono text-sm font-semibold text-white">
                  {c.nodes}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-slate-500">Pods</p>
                <p className="font-mono text-sm font-semibold text-white">
                  {c.pods}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase text-slate-500">NS</p>
                <p className="font-mono text-xs font-semibold text-cyan-300 truncate">
                  {c.namespace}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Daemon {c.agentVersion}</span>
              <span>Heartbeat: {c.lastHeartbeat}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
