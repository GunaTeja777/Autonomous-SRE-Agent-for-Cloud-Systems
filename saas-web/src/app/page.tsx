"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Terminal,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const AGENTS = [
  {
    code: "01",
    name: "Metric Agent",
    weight: "0.30",
    source: "Prometheus",
    desc: "Evaluates CPU throttling, working-set memory, HTTP 5xx rates, and p99 latency via threshold + Isolation Forest.",
  },
  {
    code: "02",
    name: "Log Agent",
    weight: "0.30",
    source: "Grafana Loki",
    desc: "Streams pod logs for OOMKilled cgroup terminations, CrashLoopBackOff traces, and panics.",
  },
  {
    code: "03",
    name: "Kubernetes Agent",
    weight: "0.30",
    source: "K8s API",
    desc: "Inspects pod phases, container restart deltas, readiness probes, and scheduling events.",
  },
  {
    code: "04",
    name: "Trace Agent",
    weight: "0.10",
    source: "Jaeger",
    desc: "Pinpoints upstream dependency timeouts and distributed span bottlenecks across services.",
  },
];

const CAPABILITIES = [
  {
    tag: "CONSENSUS",
    title: "Weighted Multi-Agent Voting",
    desc: "Four independent diagnostic agents evaluate telemetry concurrently before a Consensus Agent reconciles dissenting views.",
  },
  {
    tag: "REASONING",
    title: "Gemini 2.5 Flash + Runbook RAG",
    desc: "Correlates live cluster telemetry against your Markdown runbooks and past postmortems indexed in vector memory.",
  },
  {
    tag: "SAFETY GATE",
    title: "Blast-Radius Risk Policy",
    desc: "Every plan passes through RiskAgent and SandboxValidator. High-impact mutations pause in needs_human until approved.",
  },
  {
    tag: "RECOVERY",
    title: "Deterministic LIFO Rollback",
    desc: "Executed steps are pushed onto a rollback stack. If post-remediation verification fails, actions unwind in reverse order.",
  },
  {
    tag: "SECURITY",
    title: "Outbound-Only Cluster Daemon",
    desc: "No inbound firewall ports or uploaded kubeconfigs. A single Helm chart opens an outbound tunnel from your cluster.",
  },
  {
    tag: "POSTMORTEM",
    title: "Automated Incident Reports",
    desc: "Generates structured Markdown postmortems on resolution and indexes root causes for future incident recall.",
  },
];

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    monthly: 0,
    annual: 0,
    desc: "Single-cluster monitoring & dry-run diagnostics.",
    features: [
      "1 Kubernetes cluster",
      "Up to 15 monitored pods",
      "Multi-agent RCA + Gemini Flash",
      "Dry-run & manual approval gate",
      "7-day incident history",
    ],
    cta: "Start Free",
    featured: false,
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 99,
    annual: 79,
    desc: "Autonomous remediation for production teams.",
    features: [
      "Up to 10 Kubernetes clusters",
      "Unlimited pods & namespaces",
      "Auto-remediation + LIFO rollback",
      "Runbook RAG & vector memory",
      "Slack / PagerDuty approval hooks",
      "90-day postmortem archive",
    ],
    cta: "Start 14-Day Trial",
    featured: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthly: 499,
    annual: 399,
    desc: "Dedicated isolation, SAML SSO & custom SLAs.",
    features: [
      "Unlimited clusters & regions",
      "Dedicated Postgres RLS & Qdrant",
      "SAML SSO, SCIM & custom RBAC",
      "SOC2 audit trail export",
      "Bring-your-own Gemini / Vertex key",
    ],
    cta: "Contact Sales",
    featured: false,
  },
];

export default function LandingPage() {
  const [annual, setAnnual] = useState(true);
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  const installCmd =
    "helm install aegis-daemon aegis/sre-agent -n aegis-system --create-namespace";

  const copyCmd = async () => {
    try {
      await navigator.clipboard.writeText(installCmd);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#09090B]/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 font-mono text-sm font-semibold tracking-tight text-zinc-100">
              <span className="inline-block h-2.5 w-2.5 rounded-xs bg-orange-500" />
              <span>aegis/sre</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-[13px] text-zinc-400">
              <a href="#pipeline" className="hover:text-zinc-100 transition-colors">
                Pipeline
              </a>
              <a href="#capabilities" className="hover:text-zinc-100 transition-colors">
                Capabilities
              </a>
              <a href="#pricing" className="hover:text-zinc-100 transition-colors">
                Pricing
              </a>
              <Link href="/dashboard" className="hover:text-zinc-100 transition-colors">
                Console
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white transition"
              >
                Open Console
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-white transition"
                >
                  Deploy Agent
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section (Asymmetric 12-Col) */}
      <section className="border-b border-zinc-800">
        <div className="mx-auto max-w-7xl px-6 py-16 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 rounded text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Multi-Agent RCA · Gemini 2.5 Flash · K8s
              </div>

              <h1 className="text-4xl font-bold tracking-[-0.035em] text-zinc-50 sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
                Autonomous incident response for Kubernetes.
              </h1>

              <p className="max-w-xl text-base text-zinc-400 leading-relaxed">
                AegisSRE continuously watches Prometheus, Loki, Jaeger, and
                Kubernetes events. When a workload degrades, four specialist
                agents triangulate root cause and execute sandbox-verified fixes
                with automatic LIFO rollback.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-md bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white transition"
                >
                  Start Free Workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800/80 transition"
                >
                  Live Control Plane
                  <ArrowUpRight className="h-4 w-4 text-zinc-400" />
                </Link>
              </div>

              {/* Copyable Helm Command */}
              <div className="pt-2">
                <div className="inline-flex max-w-full items-center gap-3 rounded-md border border-zinc-800 bg-[#111113] px-3.5 py-2 font-mono text-xs text-zinc-300">
                  <Terminal className="h-3.5 w-3.5 text-orange-400 shrink-0" />
                  <span className="truncate">{installCmd}</span>
                  <button
                    type="button"
                    onClick={copyCmd}
                    className="ml-2 shrink-0 text-zinc-500 hover:text-zinc-200 transition"
                    title="Copy command"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Crisp Incident Trace Panel */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-zinc-800 bg-[#111113] overflow-hidden">
                <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5 bg-zinc-900/60">
                  <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
                    <span className="text-zinc-500">INC</span>
                    <span className="text-zinc-100 font-medium">inc-8f2a9c10</span>
                    <span className="text-zinc-600">·</span>
                    <span className="text-zinc-400">payment-api</span>
                  </div>
                  <span className="rounded border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-orange-300">
                    needs_human
                  </span>
                </div>

                <div className="divide-y divide-zinc-800/80 font-mono text-xs">
                  <div className="px-4 py-3 space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-500">
                      <span>TRIGGER · ISOLATION FOREST</span>
                      <span className="tabular-nums">01:14:02 UTC</span>
                    </div>
                    <p className="text-zinc-200">
                      mem_working_set=96.0% · OOMKilled · restarts=4
                    </p>
                  </div>

                  <div className="px-4 py-3 space-y-2">
                    <div className="flex justify-between text-[11px] text-zinc-500">
                      <span>DIAGNOSTIC CONSENSUS</span>
                      <span className="text-emerald-400 tabular-nums">95% CONF</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">MetricAgent</span>
                        <span className="text-zinc-200 tabular-nums">0.85</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">LogAgent</span>
                        <span className="text-zinc-200 tabular-nums">0.95</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">K8sAgent</span>
                        <span className="text-zinc-200 tabular-nums">0.95</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">TraceAgent</span>
                        <span className="text-zinc-200 tabular-nums">0.78</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-3 space-y-1">
                    <div className="flex justify-between text-[11px] text-zinc-500">
                      <span>PROPOSED REMEDIATION</span>
                      <span className="text-zinc-400">RB-002</span>
                    </div>
                    <p className="text-zinc-200">
                      scale_deployment(payment-api, replicas=5)
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      rollback: scale_deployment(replicas=2)
                    </p>
                  </div>

                  <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/40">
                    <span className="text-[11px] text-zinc-400">
                      Risk Level: <span className="text-zinc-200">MEDIUM</span>
                    </span>
                    <Link
                      href="/dashboard/incidents"
                      className="text-[11px] font-semibold text-orange-400 hover:text-orange-300"
                    >
                      Inspect Trace →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Specialist Pipeline (1px Hairline Grid) */}
      <section id="pipeline" className="border-b border-zinc-800">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between mb-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                Diagnostic Network
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Four concurrent agents, weighted consensus.
              </h2>
            </div>
            <p className="text-sm text-zinc-400 max-w-md">
              Telemetry is gathered in parallel and scored before Gemini 2.5
              Flash synthesizes a remediation plan.
            </p>
          </div>

          <div className="grid border border-zinc-800 rounded-lg overflow-hidden md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-zinc-800 bg-[#111113]">
            {AGENTS.map((a) => (
              <div key={a.code} className="p-6 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center justify-between font-mono text-xs text-zinc-500">
                    <span>{a.code} / {a.source}</span>
                    <span className="text-zinc-300 tabular-nums">w={a.weight}</span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-zinc-100">
                    {a.name}
                  </h3>
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                    {a.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities (Hairline Grid) */}
      <section id="capabilities" className="border-b border-zinc-800">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <div className="mb-10">
            <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
              Control Plane
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
              Built with production guardrails first.
            </h2>
          </div>

          <div className="grid border border-zinc-800 rounded-lg overflow-hidden md:grid-cols-3 divide-y md:divide-y-0 divide-zinc-800 bg-[#111113]">
            {CAPABILITIES.map((c, idx) => (
              <div
                key={c.title}
                className={`p-6 border-zinc-800 ${
                  idx % 3 !== 2 ? "md:border-r" : ""
                } ${idx < 3 ? "md:border-b" : ""}`}
              >
                <span className="font-mono text-[10px] uppercase tracking-widest text-orange-400">
                  {c.tag}
                </span>
                <h3 className="mt-2.5 text-base font-semibold text-zinc-100">
                  {c.title}
                </h3>
                <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
                  {c.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                Pricing
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-zinc-50 sm:text-3xl">
                Predictable per-cluster tiers.
              </h2>
            </div>

            <div className="inline-flex items-center rounded-md border border-zinc-800 bg-[#111113] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`rounded px-3 py-1.5 font-medium transition ${
                  !annual ? "bg-zinc-800 text-zinc-100" : "text-zinc-500"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`rounded px-3 py-1.5 font-medium transition ${
                  annual ? "bg-zinc-100 text-zinc-950" : "text-zinc-500"
                }`}
              >
                Annual (-20%)
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const price = annual ? plan.annual : plan.monthly;
              return (
                <div
                  key={plan.id}
                  className={`rounded-lg border p-6 flex flex-col justify-between ${
                    plan.featured
                      ? "border-zinc-500 bg-[#141417]"
                      : "border-zinc-800 bg-[#111113]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-zinc-100">
                        {plan.name}
                      </h3>
                      {plan.featured && (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-orange-400">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-400">{plan.desc}</p>

                    <div className="mt-6 flex items-baseline gap-1 font-display">
                      <span className="text-4xl font-bold tracking-tight text-zinc-50 tabular-nums">
                        ${price}
                      </span>
                      <span className="text-xs text-zinc-500">/month</span>
                    </div>

                    <ul className="mt-6 space-y-2.5 border-t border-zinc-800 pt-5 text-xs text-zinc-300">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-center gap-2.5">
                          <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/signup?plan=${plan.id}`}
                    className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold transition ${
                      plan.featured
                        ? "bg-zinc-100 text-zinc-950 hover:bg-white"
                        : "border border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-zinc-800 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row font-mono text-xs text-zinc-500">
          <span>aegis/sre — Autonomous SRE Agent for Cloud Systems</span>
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="hover:text-zinc-300">
              Console
            </Link>
            <Link href="/login" className="hover:text-zinc-300">
              Log in
            </Link>
            <span>v1.0.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
