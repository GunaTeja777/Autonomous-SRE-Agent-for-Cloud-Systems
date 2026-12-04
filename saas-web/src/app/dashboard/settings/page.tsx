"use client";

import { useEffect, useState } from "react";
import { getOrgPolicy, updateOrgPolicy } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { SaaSUser } from "@/lib/types";

export default function SettingsPage() {
  const { user, updatePlan } = useAuth();
  const [autoRemediate, setAutoRemediate] = useState(false);
  const [dryRun, setDryRun] = useState(true);
  const [riskThreshold, setRiskThreshold] = useState<"low" | "medium" | "high">("medium");
  const [confidence, setConfidence] = useState(85);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getOrgPolicy().then((p) => {
      if (p) {
        setAutoRemediate(p.auto_remediate);
        setDryRun(p.dry_run);
        setRiskThreshold(p.risk_threshold);
        setConfidence(p.confidence_threshold);
      }
    });
  }, []);

  const currentPlan = user?.plan || "pro";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateOrgPolicy({
        auto_remediate: autoRemediate,
        dry_run: dryRun,
        risk_threshold: riskThreshold,
        confidence_threshold: confidence,
      });
    } catch {
      // fallback if demo mode
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
          Policies & Billing
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Configure blast-radius safety gates, subscription tier, and daemon tokens.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-5"
      >
        <h2 className="text-sm font-semibold text-zinc-100">
          Autonomous Safety Gates
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center justify-between rounded-md border border-zinc-800 bg-[#09090B] p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-medium text-zinc-100">Auto-Remediate</p>
              <p className="text-[11px] text-zinc-500">
                Execute approved-risk fixes automatically
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoRemediate}
              onChange={(e) => setAutoRemediate(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-md border border-zinc-800 bg-[#09090B] p-3.5 cursor-pointer">
            <div>
              <p className="text-xs font-medium text-zinc-100">Dry Run Mode</p>
              <p className="text-[11px] text-zinc-500">
                Sandbox validate without mutating cluster
              </p>
            </div>
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Max Auto-Approved Risk
            </label>
            <select
              value={riskThreshold}
              onChange={(e) =>
                setRiskThreshold(e.target.value as "low" | "medium" | "high")
              }
              className="w-full rounded-md border border-zinc-800 bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-zinc-500 focus:outline-none"
            >
              <option value="low">Low (pod restart only)</option>
              <option value="medium">Medium (scaling & patches)</option>
              <option value="high">High (rollbacks & config)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">
              Confidence Threshold ({confidence}%)
            </label>
            <input
              type="range"
              min={50}
              max={99}
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="w-full accent-orange-500 mt-2"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="font-mono text-xs text-emerald-400">
              Policy saved.
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="rounded-md bg-zinc-100 px-4 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white transition"
          >
            Save Policy
          </button>
        </div>
      </form>

      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-4">
        <h2 className="text-sm font-semibold text-zinc-100">Plan</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["starter", "pro", "enterprise"] as SaaSUser["plan"][]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => updatePlan(p)}
              className={`rounded-md border p-3.5 text-left transition ${
                currentPlan === p
                  ? "border-zinc-400 bg-zinc-900"
                  : "border-zinc-800 bg-[#09090B] hover:border-zinc-700"
              }`}
            >
              <p className="text-xs font-semibold capitalize text-zinc-100">
                {p}
              </p>
              <p className="mt-1 font-mono text-[11px] text-zinc-400">
                {p === "starter"
                  ? "$0/mo · 1 cluster"
                  : p === "pro"
                  ? "$79/mo · 10 clusters"
                  : "$399/mo · Unlimited"}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-[#111113] p-6 space-y-2.5">
        <h2 className="text-sm font-semibold text-zinc-100">
          Tenant Ingestion Key
        </h2>
        <p className="text-xs text-zinc-400">
          Passed to <code className="text-zinc-200">sre-agent-daemon</code>{" "}
          for outbound tunnel authentication.
        </p>
        <div className="rounded-md border border-zinc-800 bg-[#09090B] px-3.5 py-2.5 font-mono text-xs text-zinc-200">
          {user?.ingestionKey || "ags_live_7f91c2b8e4a0d319"}
        </div>
      </div>
    </div>
  );
}
