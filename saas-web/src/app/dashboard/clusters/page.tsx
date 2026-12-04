"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Plus } from "lucide-react";
import { createOrgCluster, INITIAL_CLUSTERS, listOrgClusters } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ConnectedCluster } from "@/lib/types";

export default function ClustersPage() {
  const { user } = useAuth();
  const [clusters, setClusters] = useState<ConnectedCluster[]>(INITIAL_CLUSTERS);
  const [showWizard, setShowWizard] = useState(false);
  const [newName, setNewName] = useState("prod-eks-us-west-2");
  const [newProvider, setNewProvider] =
    useState<ConnectedCluster["provider"]>("AWS EKS");
  const [newNamespace, setNewNamespace] = useState("default");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    listOrgClusters().then(setClusters);
  }, []);

  const token = user?.ingestionKey || "ags_live_7f91c2b8e4a0d319";
  const helmCommand = `helm repo add aegis https://charts.aegissre.io\nhelm install aegis-daemon aegis/sre-agent \\\n  --namespace aegis-system --create-namespace \\\n  --set clusterName=${newName} \\\n  --set watchNamespace=${newNamespace} \\\n  --set tenantToken=${token}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(helmCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      const created = await createOrgCluster({
        name: newName.trim(),
        provider: newProvider,
        namespace: newNamespace.trim() || "default",
      });
      setClusters((prev) => [created, ...prev]);
    } catch {
      setClusters((prev) => [
        {
          id: "cls-" + Math.random().toString(36).slice(2, 8),
          name: newName.trim(),
          provider: newProvider,
          namespace: newNamespace.trim() || "default",
          status: "pending",
          nodes: 0,
          pods: 0,
          lastHeartbeat: "awaiting daemon",
          agentVersion: "v1.4.0",
        },
        ...prev,
      ]);
    }
    setShowWizard(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
            Connected Clusters
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Outbound-only cluster daemons connected via gRPC tunnel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowWizard((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-white transition"
        >
          <Plus className="h-3.5 w-3.5" />
          Connect Cluster
        </button>
      </div>

      {showWizard && (
        <form
          onSubmit={handleRegister}
          className="rounded-lg border border-zinc-700 bg-[#111113] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-zinc-100">
            Register New Cluster
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Name</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Provider</label>
              <select
                value={newProvider}
                onChange={(e) =>
                  setNewProvider(e.target.value as ConnectedCluster["provider"])
                }
                className="w-full rounded-md border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              >
                <option value="AWS EKS">AWS EKS</option>
                <option value="GCP GKE">GCP GKE</option>
                <option value="Azure AKS">Azure AKS</option>
                <option value="Docker Desktop">Docker Desktop</option>
                <option value="On-Prem">On-Prem</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Namespace</label>
              <input
                type="text"
                value={newNamespace}
                onChange={(e) => setNewNamespace(e.target.value)}
                className="w-full rounded-md border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="relative rounded-md border border-zinc-800 bg-[#09090B] p-4">
            <button
              type="button"
              onClick={handleCopy}
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-300 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
            <pre className="font-mono text-xs text-zinc-300 whitespace-pre-wrap pr-20">
              {helmCommand}
            </pre>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowWizard(false)}
              className="rounded-md border border-zinc-800 px-3.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white"
            >
              Register
            </button>
          </div>
        </form>
      )}

      <div className="rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-800 bg-zinc-900/40 font-mono text-[11px] uppercase text-zinc-500">
            <tr>
              <th className="px-5 py-2.5 font-medium">Cluster</th>
              <th className="px-5 py-2.5 font-medium">Provider</th>
              <th className="px-5 py-2.5 font-medium">Namespace</th>
              <th className="px-5 py-2.5 font-medium">Nodes / Pods</th>
              <th className="px-5 py-2.5 font-medium">Status</th>
              <th className="px-5 py-2.5 font-medium">Heartbeat</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {clusters.map((c) => (
              <tr key={c.id} className="text-zinc-300">
                <td className="px-5 py-3.5 font-mono font-medium text-zinc-100">
                  {c.name}
                </td>
                <td className="px-5 py-3.5">{c.provider}</td>
                <td className="px-5 py-3.5 font-mono text-zinc-400">
                  {c.namespace}
                </td>
                <td className="px-5 py-3.5 font-mono tabular-nums">
                  {c.nodes}n / {c.pods}p
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`font-mono text-[11px] uppercase ${
                      c.status === "connected"
                        ? "text-emerald-400"
                        : "text-orange-400"
                    }`}
                  >
                    {c.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 font-mono text-zinc-500">
                  {c.lastHeartbeat}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
