"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, FileText, X } from "lucide-react";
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
      prev.map((i) => (i.incident_id === id ? { ...i, status: "resolved" } : i))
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
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">
            Incidents & RCA
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Multi-agent consensus traces, Gemini reasoning, and remediation approvals.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "needs_human", "resolved", "failed"].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-md px-2.5 py-1 font-mono text-[11px] uppercase transition ${
                filter === f
                  ? "bg-zinc-100 text-zinc-950 font-semibold"
                  : "border border-zinc-800 bg-[#111113] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 font-mono text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-lg border border-zinc-800 bg-[#111113] divide-y divide-zinc-800 overflow-hidden self-start">
          {filtered.map((inc) => {
            const active = selected?.incident_id === inc.incident_id;
            return (
              <button
                key={inc.incident_id}
                type="button"
                onClick={() => setSelected(inc)}
                className={`w-full text-left p-4 transition ${
                  active ? "bg-zinc-900" : "hover:bg-zinc-900/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-zinc-400">{inc.incident_id}</span>
                  <span
                    className={`uppercase text-[10px] ${
                      inc.status === "resolved"
                        ? "text-emerald-400"
                        : inc.status === "needs_human"
                        ? "text-orange-400"
                        : "text-rose-400"
                    }`}
                  >
                    {inc.status}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-medium text-zinc-100 truncate">
                  {inc.pod}
                </p>
                <p className="mt-1 text-xs text-zinc-500 line-clamp-2">
                  {inc.rca_result?.root_cause_description || "Analyzing..."}
                </p>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-8 text-center text-xs text-zinc-500">
              No incidents match this filter.
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] divide-y divide-zinc-800">
              <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs text-zinc-400">
                    <span>{selected.incident_id}</span>
                    <span>·</span>
                    <span>ns/{selected.namespace}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-zinc-50">
                    {selected.pod}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleViewReport(selected.incident_id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Postmortem
                  </button>
                  {selected.status === "needs_human" && (
                    <button
                      type="button"
                      onClick={() => handleApprove(selected.incident_id)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-orange-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Fix
                    </button>
                  )}
                </div>
              </div>

              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px] text-zinc-500">
                  <span>GEMINI 2.5 FLASH RCA</span>
                  <span className="text-emerald-400 tabular-nums">
                    {Math.round((selected.rca_result?.confidence || 0) * 100)}% CONF
                  </span>
                </div>
                <p className="font-mono text-xs text-orange-300">
                  category={selected.rca_result?.root_cause_category || "unknown"}
                </p>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {selected.rca_result?.reasoning ||
                    selected.rca_result?.root_cause_description}
                </p>
              </div>

              {selected.rca_result?.agent_findings && (
                <div className="p-5 space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Specialist Consensus
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selected.rca_result.agent_findings.map((f) => (
                      <div
                        key={f.agent_type}
                        className="rounded-md border border-zinc-800 bg-[#09090B] p-3"
                      >
                        <div className="flex items-center justify-between font-mono text-xs">
                          <span className="text-zinc-200">{f.agent_type}</span>
                          <span className="text-zinc-400 tabular-nums">
                            {Math.round(f.confidence * 100)}%
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-zinc-400">
                          {f.root_cause_description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.remediation_plan?.steps && (
                <div className="p-5 space-y-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                    Execution Plan
                  </p>
                  {selected.remediation_plan.steps.map((s) => (
                    <div
                      key={s.step}
                      className="rounded-md border border-zinc-800 bg-[#09090B] p-3 font-mono text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-emerald-400">
                          #{s.step} {s.action}({s.target})
                        </span>
                        {s.rollback_action && (
                          <span className="text-[10px] text-zinc-500">
                            rollback: {s.rollback_action}
                          </span>
                        )}
                      </div>
                      {s.description && (
                        <p className="font-sans text-zinc-400">{s.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-800 bg-[#111113] p-12 text-center text-xs text-zinc-500">
              Select an incident to inspect its trace.
            </div>
          )}
        </div>
      </div>

      {reportMd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-zinc-700 bg-[#111113] p-5">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-semibold text-zinc-100">
                Postmortem Report
              </h3>
              <button
                type="button"
                onClick={() => setReportMd(null)}
                className="text-zinc-500 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="mt-4 max-h-[60vh] overflow-auto rounded-md border border-zinc-800 bg-[#09090B] p-4 font-mono text-xs text-zinc-300 whitespace-pre-wrap">
              {reportMd}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
