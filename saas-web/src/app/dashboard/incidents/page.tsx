"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  FileText,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { approveIncident, getIncidentReport, getIncidents } from "@/lib/api";
import type { Incident } from "@/lib/types";

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [reportMd, setReportMd] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await getIncidents();
    setIncidents(res.data);
    setSelected((prev) => {
      if (prev) {
        return res.data.find((i) => i.incident_id === prev.incident_id) || res.data[0] || null;
      }
      return res.data[0] || null;
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = incidents.filter((inc) =>
    filter === "all" ? true : inc.status === filter
  );

  const handleApprove = async (id: string) => {
    const res = await approveIncident(id);
    setStatusMsg(res.message);
    setIncidents((prev) =>
      prev.map((i) =>
        i.incident_id === id ? { ...i, status: "resolved" } : i
      )
    );
    if (selected?.incident_id === id) {
      setSelected({ ...selected, status: "resolved" });
    }
  };

  const handleViewReport = async (id: string) => {
    const res = await getIncidentReport(id);
    setReportMd(res.markdown);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Incidents & Multi-Agent RCA
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Inspect specialist agent consensus, Gemini reasoning, and approve
            gated remediations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "needs_human", "resolved", "failed"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                filter === f
                  ? "bg-cyan-500 text-slate-950"
                  : "border border-slate-800 bg-slate-900 text-slate-400 hover:text-white"
              }`}
            >
              {f.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Incident List */}
        <div className="lg:col-span-5 space-y-3">
          {filtered.map((inc) => {
            const active = selected?.incident_id === inc.incident_id;
            return (
              <button
                key={inc.incident_id}
                type="button"
                onClick={() => setSelected(inc)}
                className={`w-full text-left rounded-2xl border p-4 transition ${
                  active
                    ? "border-cyan-500/60 bg-slate-900"
                    : "border-slate-800 bg-slate-900/40 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-cyan-300">
                    {inc.incident_id}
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
                <p className="mt-2 font-medium text-sm text-white truncate">
                  {inc.pod}
                </p>
                <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                  {inc.rca_result?.root_cause_description || "Analyzing..."}
                </p>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center text-xs text-slate-500">
              No incidents match this filter.
            </div>
          )}
        </div>

        {/* Detail Inspector */}
        <div className="lg:col-span-7">
          {selected ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-cyan-300">
                      {selected.incident_id}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                      {selected.namespace}
                    </span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-white">
                    {selected.pod}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleViewReport(selected.incident_id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Postmortem
                  </button>
                  {selected.status === "needs_human" && (
                    <button
                      type="button"
                      onClick={() => handleApprove(selected.incident_id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 transition"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Remediation
                    </button>
                  )}
                </div>
              </div>

              {/* Gemini RCA */}
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-300">
                    <Sparkles className="h-4 w-4" />
                    Gemini 2.5 Flash RCA
                  </span>
                  <span className="font-mono text-xs text-purple-200">
                    {Math.round((selected.rca_result?.confidence || 0) * 100)}%
                    confidence
                  </span>
                </div>
                <p className="text-sm font-medium text-white">
                  Category:{" "}
                  <span className="font-mono text-cyan-300">
                    {selected.rca_result?.root_cause_category || "unknown"}
                  </span>
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selected.rca_result?.reasoning ||
                    selected.rca_result?.root_cause_description}
                </p>
              </div>

              {/* Specialist Agent Consensus */}
              {selected.rca_result?.agent_findings && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                    Specialist Agent Consensus Matrix
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selected.rca_result.agent_findings.map((f) => (
                      <div
                        key={f.agent_type}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-cyan-300">
                            {f.agent_type}
                          </span>
                          <span className="font-mono text-xs text-slate-400">
                            {Math.round(f.confidence * 100)}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-300">
                          {f.root_cause_description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Remediation Plan & Risk Gate */}
              {selected.remediation_plan?.steps && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                    Remediation Plan & Risk Gate
                  </h3>
                  <div className="space-y-2">
                    {selected.remediation_plan.steps.map((s) => (
                      <div
                        key={s.step}
                        className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-emerald-300">
                            #{s.step} {s.action}
                          </span>
                          <span className="ml-2 text-slate-400">
                            → {s.target}
                          </span>
                          {s.description && (
                            <p className="mt-1 text-slate-300">{s.description}</p>
                          )}
                        </div>
                        {s.rollback_action && (
                          <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                            rollback: {s.rollback_action}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.risk_assessment && !selected.risk_assessment.approved && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Risk Level: {selected.risk_assessment.risk_level.toUpperCase()}
                    </p>
                    <p className="mt-0.5 text-amber-300/90">
                      {(selected.risk_assessment.concerns || []).join(" ")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center text-sm text-slate-500">
              Select an incident to inspect its multi-agent trace.
            </div>
          )}
        </div>
      </div>

      {/* Postmortem Modal */}
      {reportMd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-semibold text-white">
                Generated Postmortem Report
              </h3>
              <button
                type="button"
                onClick={() => setReportMd(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <pre className="mt-4 max-h-[60vh] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-slate-200 whitespace-pre-wrap">
              {reportMd}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
