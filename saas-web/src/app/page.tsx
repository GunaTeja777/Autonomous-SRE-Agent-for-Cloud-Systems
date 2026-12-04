"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  Check,
  Cpu,
  Database,
  GitBranch,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

const AGENTS = [
  {
    name: "Metric Agent",
    weight: "30%",
    desc: "Evaluates Prometheus CPU, memory, error rate & p99 latency with Isolation Forest.",
    color: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
  },
  {
    name: "Log Agent",
    weight: "30%",
    desc: "Scans Grafana Loki streams for OOMKilled, CrashLoopBackOff & stack traces.",
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  },
  {
    name: "Kubernetes Agent",
    weight: "30%",
    desc: "Inspects pod phases, restart counts, readiness probes & cluster events.",
    color: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  },
  {
    name: "Trace Agent",
    weight: "10%",
    desc: "Correlates Jaeger distributed spans, slow dependencies & upstream timeouts.",
    color: "text-purple-400 border-purple-500/30 bg-purple-500/10",
  },
];

const FEATURES = [
  {
    icon: Bot,
    title: "Multi-Agent Consensus",
    desc: "Four specialist agents diagnose telemetry in parallel and vote on root cause before any action is proposed.",
  },
  {
    icon: Sparkles,
    title: "Gemini 2.5 Flash Reasoning",
    desc: "Deep contextual RCA that reconciles specialist signals with historical incidents and markdown runbooks.",
  },
  {
    icon: ShieldCheck,
    title: "Blast-Radius Risk Gating",
    desc: "Programmatic Risk Agent + Sandbox Validator enforce confidence thresholds and human-in-the-loop approvals.",
  },
  {
    icon: RotateCcw,
    title: "LIFO Rollback Guarantee",
    desc: "Every remediation step is recorded with its reverse action and automatically rolled back if verification fails.",
  },
  {
    icon: Database,
    title: "Vector Incident Memory",
    desc: "Postmortems and operational runbooks are indexed into tenant-isolated vector memory for instant recall.",
  },
  {
    icon: Lock,
    title: "Zero-Inbound Cluster Daemon",
    desc: "Deploy a lightweight outbound daemon in any EKS, GKE, AKS, or local cluster—never upload raw kubeconfigs.",
  },
];

const PLANS = [
  {
    id: "starter",
    name: "Starter",
    monthly: 0,
    annual: 0,
    tagline: "For indie builders & local Kubernetes clusters",
    features: [
      "1 connected Kubernetes cluster",
      "Up to 15 monitored pods",
      "Multi-agent RCA & Gemini Flash",
      "Dry-run & manual approval mode",
      "7-day incident retention",
    ],
    cta: "Start Free",
    highlight: false,
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 99,
    annual: 79,
    tagline: "For production teams automating MTTR",
    features: [
      "Up to 10 Kubernetes clusters",
      "Unlimited monitored pods & namespaces",
      "Auto-remediation with LIFO rollback",
      "Custom Runbook RAG + Vector Memory",
      "Slack / PagerDuty approval webhooks",
      "90-day postmortem archive",
    ],
    cta: "Start 14-Day Pro Trial",
    highlight: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    monthly: 499,
    annual: 399,
    tagline: "Dedicated isolation, SSO & compliance",
    features: [
      "Unlimited clusters & multi-region",
      "Dedicated PostgreSQL & Qdrant tenant",
      "SAML SSO, SCIM & custom RBAC",
      "SOC2 audit logs & custom SLAs",
      "Bring-your-own Gemini / Vertex key",
    ],
    cta: "Contact Sales",
    highlight: false,
  },
];

export default function LandingPage() {
  const [annual, setAnnual] = useState(true);
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 font-mono text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20">
              SRE
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">
                AegisSRE
              </span>
              <span className="ml-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                SaaS
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm text-slate-300">
            <a href="#architecture" className="hover:text-white transition">
              Architecture
            </a>
            <a href="#features" className="hover:text-white transition">
              Features
            </a>
            <a href="#pricing" className="hover:text-white transition">
              Pricing
            </a>
            <Link href="/dashboard" className="hover:text-white transition">
              Live Console
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition"
              >
                Open Console
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition shadow-lg shadow-cyan-500/20"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-800/60 pt-20 pb-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-500/15 via-slate-950 to-slate-950" />
        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by Multi-Agent Consensus + Google Gemini 2.5 Flash
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.1]">
              Self-Healing Kubernetes,{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
                Verified by AI Agents
              </span>
            </h1>
            <p className="mt-6 text-lg text-slate-400 leading-relaxed">
              Detect production anomalies in seconds, triangulate root cause across
              metrics, logs, traces, and K8s events, and execute safety-gated
              remediations with automatic LIFO rollback.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition shadow-xl shadow-cyan-500/25"
              >
                Connect Your First Cluster
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-sm font-semibold text-slate-200 hover:border-slate-500 hover:bg-slate-800 transition"
              >
                <Activity className="h-4 w-4 text-emerald-400" />
                Explore Live Console
              </Link>
            </div>
          </div>

          {/* Interactive Terminal / Pipeline Preview */}
          <div className="mt-16 mx-auto max-w-5xl rounded-2xl border border-slate-800 bg-slate-900/70 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                <span className="h-3 w-3 rounded-full bg-amber-500/80" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/80" />
                <span className="ml-3 font-mono text-xs text-slate-400">
                  aegis-control-plane — incident inc-8f2a9c10
                </span>
              </div>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] text-emerald-400">
                MTTR: 28s
              </span>
            </div>
            <div className="grid gap-6 p-6 md:grid-cols-2 font-mono text-xs">
              <div className="space-y-2.5 text-slate-300">
                <p className="text-slate-500"># 1. Connect cluster via outbound daemon</p>
                <p className="text-cyan-300">
                  $ helm install aegis-daemon aegis/sre-agent \
                </p>
                <p className="pl-4 text-slate-300">
                  --set tenantToken=ags_live_9f82c1e0 \
                </p>
                <p className="pl-4 text-slate-300">
                  --set safety.autoRemediate=false
                </p>
                <div className="pt-3 border-t border-slate-800 space-y-1.5">
                  <p className="text-amber-300">
                    [ANOMALY] payment-api memory=96% OOMKilled (restarts=4)
                  </p>
                  <p className="text-emerald-300">
                    [CONSENSUS] memory_leak (confidence=0.95, agreement=full)
                  </p>
                  <p className="text-purple-300">
                    [GEMINI-2.5] Matched Runbook RB-002 → scale_deployment(5)
                  </p>
                  <p className="text-cyan-300">
                    [RISK-GATE] medium risk → awaiting human approval
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Diagnostic Consensus</span>
                  <span className="text-emerald-400 font-semibold">95% Match</span>
                </div>
                <div className="space-y-2">
                  {[
                    ["MetricAgent", "85%", "w-[85%] bg-cyan-400"],
                    ["LogAgent", "95%", "w-[95%] bg-emerald-400"],
                    ["KubernetesAgent", "95%", "w-[95%] bg-amber-400"],
                    ["TraceAgent", "78%", "w-[78%] bg-purple-400"],
                  ].map(([label, pct, bar]) => (
                    <div key={label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300">{label}</span>
                        <span className="text-slate-400">{pct}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800">
                        <div className={`h-1.5 rounded-full ${bar}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Section */}
      <section id="architecture" className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold text-white">
              Four Specialist Agents. One Verified Decision.
            </h2>
            <p className="mt-3 text-slate-400">
              Every anomaly triggers concurrent telemetry analysis before Gemini
              synthesizes a sandbox-validated remediation plan.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {AGENTS.map((a) => (
              <div
                key={a.name}
                className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${a.color}`}
                    >
                      Weight {a.weight}
                    </span>
                    <Cpu className="h-4 w-4 text-slate-500" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {a.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    {a.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 border-b border-slate-800/60">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-white">
              Built for Production Safety & Speed
            </h2>
            <p className="mt-3 text-slate-400">
              Enterprise-grade guardrails ensure autonomous actions never become
              autonomous outages.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 hover:border-slate-700 transition"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-white">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-white">
              Simple, Cluster-Based Pricing
            </h2>
            <p className="mt-3 text-slate-400">
              Start free on your local or staging cluster. Upgrade when you are
              ready for autonomous production remediation.
            </p>
            <div className="mt-6 inline-flex items-center rounded-xl border border-slate-800 bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  !annual ? "bg-slate-800 text-white" : "text-slate-400"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
                  annual ? "bg-cyan-500 text-slate-950" : "text-slate-400"
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-3">
            {PLANS.map((plan) => {
              const price = annual ? plan.annual : plan.monthly;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl border p-8 flex flex-col justify-between ${
                    plan.highlight
                      ? "border-cyan-500/60 bg-slate-900/90 shadow-2xl shadow-cyan-500/10"
                      : "border-slate-800 bg-slate-900/40"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-bold text-white">
                        {plan.name}
                      </h3>
                      {plan.highlight && (
                        <span className="rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-slate-400">{plan.tagline}</p>
                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">
                        ${price}
                      </span>
                      <span className="text-sm text-slate-400">/month</span>
                    </div>
                    <ul className="mt-6 space-y-3 text-sm text-slate-300">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/signup?plan=${plan.id}`}
                    className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      plan.highlight
                        ? "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
                        : "border border-slate-700 bg-slate-800/70 text-white hover:bg-slate-800"
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-800/80 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span>AegisSRE — Autonomous SRE Agent for Cloud Systems</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="hover:text-slate-300">
              Console
            </Link>
            <Link href="/login" className="hover:text-slate-300">
              Sign In
            </Link>
            <span className="inline-flex items-center gap-1">
              <GitBranch className="h-3.5 w-3.5" />
              v1.0.0 SaaS
            </span>
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              Gemini 2.5 Flash
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
