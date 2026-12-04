"use client";

import { useState } from "react";
import { CreditCard, Key, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { SaaSUser } from "@/lib/types";

export default function SettingsPage() {
  const { user, updatePlan } = useAuth();
  const [autoRemediate, setAutoRemediate] = useState(false);
  const [dryRun, setDryRun] = useState(true);
  const [riskThreshold, setRiskThreshold] = useState<"low" | "medium" | "high">("medium");
  const [confidence, setConfidence] = useState(85);
  const [saved, setSaved] = useState(false);

  const currentPlan = user?.plan || "pro";

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Safety Policies & Billing
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure autonomous remediation guardrails, tenant API keys, and
          subscription tier.
        </p>
      </div>

      {/* Safety Gates */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">
            Autonomous Safety Gates
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Auto-Remediate</p>
              <p className="text-xs text-slate-400">
                Execute low/medium risk fixes without waiting
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoRemediate}
              onChange={(e) => setAutoRemediate(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Dry Run Mode</p>
              <p className="text-xs text-slate-400">
                Validate plans in sandbox without mutating pods
              </p>
            </div>
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Max Auto-Approved Risk Level
            </label>
            <select
              value={riskThreshold}
              onChange={(e) =>
                setRiskThreshold(e.target.value as "low" | "medium" | "high")
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              <option value="low">Low (pod restart only)</option>
              <option value="medium">Medium (scaling & patches)</option>
              <option value="high">High (rollbacks & config)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1.5">
              Minimum RCA Confidence ({confidence}%)
            </label>
            <input
              type="range"
              min={50}
              max={99}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="w-full accent-cyan-500 mt-2"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="text-xs text-emerald-400">
              Safety policy saved for organization.
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition"
          >
            Save Policy
          </button>
        </div>
      </form>

      {/* Plan & Billing */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-cyan-400" />
          <h2 className="text-base font-semibold text-white">
            Subscription Plan
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["starter", "pro", "enterprise"] as SaaSUser["plan"][]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => updatePlan(p)}
              className={`rounded-xl border p-4 text-left transition ${
                currentPlan === p
                  ? "border-cyan-500 bg-cyan-500/10"
                  : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
              }`}
            >
              <p className="font-semibold capitalize text-white">{p}</p>
              <p className="mt-1 text-xs text-slate-400">
                {p === "starter"
                  ? "$0/mo • 1 cluster"
                  : p === "pro"
                  ? "$79/mo • 10 clusters"
                  : "$399/mo • Unlimited"}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* API Key */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Key className="h-5 w-5 text-amber-400" />
          <h2 className="text-base font-semibold text-white">
            Tenant Ingestion Key
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          Used by `sre-agent-daemon` pods to authenticate outbound gRPC/WebSocket
          tunnels.
        </p>
        <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 font-mono text-xs text-cyan-300">
          ags_live_7f91c2b8e4a0d319
        </div>
      </div>
    </div>
  );
}
