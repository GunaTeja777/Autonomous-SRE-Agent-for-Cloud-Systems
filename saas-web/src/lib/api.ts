import type {
  ClusterStatus,
  ConnectedCluster,
  DashboardSummary,
  Incident,
  SaaSUser,
  SafetyPolicy,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";

const DEMO_INCIDENTS: Incident[] = [
  {
    incident_id: "inc-8f2a9c10",
    namespace: "production",
    pod: "payment-api-5c6d9bf84c-xyz89",
    status: "needs_human",
    severity: "critical",
    detected_at: new Date(Date.now() - 8 * 60_000).toISOString(),
    anomaly_report: {
      anomaly: true,
      signals: ["memory_usage > 94%", "oom_killed_events", "pod_restarts >= 4"],
      metrics: { cpu_percent: 42.1, memory_percent: 96.0, error_rate: 0.12 },
    },
    rca_result: {
      root_cause_category: "memory_leak",
      root_cause_description:
        "Unbounded heap buffer allocation in payment-api webhook handler causing OOMKilled restarts.",
      confidence: 0.95,
      agreement_level: "full",
      reasoning:
        "MetricAgent (85%), LogAgent (95% OOMKilled), and KubernetesAgent (95% CrashLoopBackOff) reached consensus. Gemini 2.5 Flash correlated the pattern with Runbook #RB-002 (Memory Leak Mitigation).",
      agent_findings: [
        {
          agent_type: "metric_agent",
          root_cause_category: "memory_leak",
          root_cause_description: "Memory utilization climbed from 45% to 96% over 6m.",
          confidence: 0.85,
        },
        {
          agent_type: "log_agent",
          root_cause_category: "memory_leak",
          root_cause_description: "Detected OOMKilled cgroup termination signals in Loki.",
          confidence: 0.95,
        },
        {
          agent_type: "kubernetes_agent",
          root_cause_category: "crashloop",
          root_cause_description: "Container restarted 4 times; Readiness probe failing.",
          confidence: 0.95,
        },
        {
          agent_type: "trace_agent",
          root_cause_category: "latency_spike",
          root_cause_description: "p99 latency elevated to 1,850ms on /webhooks/stripe.",
          confidence: 0.78,
        },
      ],
    },
    remediation_plan: {
      plan_id: "plan-scale-5",
      estimated_recovery_time_seconds: 30,
      steps: [
        {
          step: 1,
          action: "scale_deployment",
          target: "payment-api",
          description: "Scale payment-api deployment from 2 to 5 replicas to distribute load",
          params: { replicas: 5, previous_replicas: 2 },
          rollback_action: "scale_deployment",
        },
      ],
    },
    risk_assessment: {
      approved: false,
      risk_level: "medium",
      risk_factors: ["Action 'scale_deployment' modifies pod count."],
      concerns: ["Auto-remediate is disabled. Awaiting SRE manual confirmation."],
      recommendation: "human_review",
    },
    error_message: "Awaiting SRE manual confirmation.",
  },
  {
    incident_id: "inc-4b19e721",
    namespace: "production",
    pod: "checkout-worker-79d8c6b4f-k2m9p",
    status: "resolved",
    severity: "high",
    detected_at: new Date(Date.now() - 47 * 60_000).toISOString(),
    resolved_at: new Date(Date.now() - 45 * 60_000).toISOString(),
    rca_result: {
      root_cause_category: "resource_exhaustion",
      root_cause_description: "CPU throttling during batch settlement spike.",
      confidence: 0.91,
      agreement_level: "full",
      reasoning:
        "Prometheus CPU rate exceeded 92% threshold; scaled deployment and verified p99 latency returned below 180ms.",
    },
    remediation_summary: "Scaled checkout-worker deployment to 4 replicas; verified pod readiness.",
  },
  {
    incident_id: "inc-19c3d044",
    namespace: "staging",
    pod: "auth-gateway-64b9f7d5b8-q8v2n",
    status: "resolved",
    severity: "medium",
    detected_at: new Date(Date.now() - 135 * 60_000).toISOString(),
    resolved_at: new Date(Date.now() - 132 * 60_000).toISOString(),
    rca_result: {
      root_cause_category: "crashloop",
      root_cause_description: "Transient Redis connection timeout on cold start.",
      confidence: 0.88,
      agreement_level: "partial",
      reasoning:
        "Restarted pod and verified downstream Redis handshake succeeded.",
    },
    remediation_summary: "Executed restart_pod on auth-gateway-64b9f7d5b8-q8v2n.",
  },
];

const DEMO_CLUSTER_STATUS: ClusterStatus = {
  k8s_connected: false,
  cluster_name: "desktop-control-plane (demo)",
  pod_count: 5,
  namespace: "default",
  gemini_configured: true,
  gemini_model: "gemini-2.5-flash",
  pods: [
    { name: "payment-api-5c6d9bf84c-xyz89", phase: "Running", ready: false, restarts: 4, node: "node-1" },
    { name: "checkout-worker-79d8c6b4f-k2m9p", phase: "Running", ready: true, restarts: 0, node: "node-1" },
    { name: "auth-gateway-64b9f7d5b8-q8v2n", phase: "Running", ready: true, restarts: 1, node: "node-2" },
    { name: "prometheus-server-0", phase: "Running", ready: true, restarts: 0, node: "node-2" },
    { name: "loki-ingester-0", phase: "Running", ready: true, restarts: 0, node: "node-3" },
  ],
};

export const INITIAL_CLUSTERS: ConnectedCluster[] = [
  {
    id: "cls-prod-us-east",
    name: "prod-eks-us-east-1",
    provider: "AWS EKS",
    namespace: "production",
    status: "connected",
    nodes: 12,
    pods: 84,
    lastHeartbeat: "8s ago",
    agentVersion: "v1.4.0",
  },
  {
    id: "cls-staging-eu",
    name: "staging-gke-europe-west1",
    provider: "GCP GKE",
    namespace: "staging",
    status: "connected",
    nodes: 4,
    pods: 29,
    lastHeartbeat: "14s ago",
    agentVersion: "v1.4.0",
  },
  {
    id: "cls-local-dev",
    name: "desktop-control-plane",
    provider: "Docker Desktop",
    namespace: "default",
    status: "connected",
    nodes: 1,
    pods: 5,
    lastHeartbeat: "just now",
    agentVersion: "v1.4.0",
  },
];

async function fetchJson<T>(path: string, init?: RequestInit): Promise<{ data: T; live: boolean }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  const token = getAuthToken();
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as T;
    return { data, live: true };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getIncidents(): Promise<{ data: Incident[]; live: boolean }> {
  const path = getAuthToken() ? "/org/incidents" : "/incidents";
  try {
    return await fetchJson<Incident[]>(path);
  } catch {
    return { data: DEMO_INCIDENTS, live: false };
  }
}

export async function getDashboardSummary(): Promise<{ data: DashboardSummary; live: boolean }> {
  const path = getAuthToken() ? "/org/dashboard" : "/dashboard";
  try {
    return await fetchJson<DashboardSummary>(path);
  } catch {
    const total = DEMO_INCIDENTS.length;
    const resolved = DEMO_INCIDENTS.filter((i) => i.status === "resolved").length;
    const needs_human = DEMO_INCIDENTS.filter((i) => i.status === "needs_human").length;
    return {
      live: false,
      data: {
        metrics: {
          total,
          resolved,
          failed: 0,
          investigating: 0,
          needs_human,
          resolution_rate: total > 0 ? resolved / total : 0,
        },
        root_cause_distribution: {
          memory_leak: 1,
          resource_exhaustion: 1,
          crashloop: 1,
        },
      },
    };
  }
}

export async function getClusterStatus(): Promise<{ data: ClusterStatus; live: boolean }> {
  try {
    return await fetchJson<ClusterStatus>("/cluster/status");
  } catch {
    return { data: DEMO_CLUSTER_STATUS, live: false };
  }
}

export async function triggerScan(namespace = "default"): Promise<{ ok: boolean; message: string; live: boolean }> {
  try {
    const { data } = await fetchJson<{ message: string; triggered_count: number }>("/trigger", {
      method: "POST",
      body: JSON.stringify({ namespace }),
    });
    return { ok: true, message: data.message, live: true };
  } catch {
    return {
      ok: true,
      message: `Simulated scan completed for namespace "${namespace}" (backend offline — demo mode).`,
      live: false,
    };
  }
}

export async function approveIncident(incidentId: string): Promise<{ ok: boolean; message: string; live: boolean }> {
  const path = getAuthToken()
    ? `/org/incidents/${incidentId}/approve`
    : `/incidents/${incidentId}/approve`;
  try {
    const { data } = await fetchJson<{ message: string }>(path, {
      method: "POST",
    });
    return { ok: true, message: data.message, live: true };
  } catch {
    return {
      ok: true,
      message: `Approved remediation for ${incidentId} in demo mode.`,
      live: false,
    };
  }
}

export async function injectChaos(scenario: "memory_leak" | "cpu_spike" | "crashloop"): Promise<{ ok: boolean; message: string; live: boolean }> {
  const path = getAuthToken()
    ? `/org/chaos/inject?scenario=${scenario}`
    : `/chaos/inject?scenario=${scenario}`;
  try {
    const { data } = await fetchJson<{ message?: string }>(path, {
      method: "POST",
    });
    return { ok: true, message: data.message || `Injected ${scenario}`, live: true };
  } catch {
    return {
      ok: true,
      message: `Chaos scenario "${scenario}" simulated in demo mode.`,
      live: false,
    };
  }
}

export async function getIncidentReport(incidentId: string): Promise<{ markdown: string; live: boolean }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  const token = getAuthToken();
  const path = token
    ? `/org/incidents/${incidentId}/report`
    : `/incidents/${incidentId}/report`;
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { markdown: await res.text(), live: true };
  } catch {
    const inc = DEMO_INCIDENTS.find((i) => i.incident_id === incidentId) || DEMO_INCIDENTS[0];
    return {
      live: false,
      markdown: `# Postmortem Report: ${inc.incident_id}\n\n- **Pod:** \`${inc.pod}\`\n- **Namespace:** \`${inc.namespace}\`\n- **Severity:** ${inc.severity.toUpperCase()}\n- **Status:** ${inc.status}\n- **Detected At:** ${inc.detected_at}\n\n## Root Cause Analysis\n**Category:** \`${inc.rca_result?.root_cause_category || "unknown"}\` (${Math.round((inc.rca_result?.confidence || 0.9) * 100)}% confidence)\n\n${inc.rca_result?.root_cause_description || ""}\n\n## Reasoning\n${inc.rca_result?.reasoning || "Multi-agent consensus + Gemini 2.5 Flash."}\n`,
    };
  } finally {
    clearTimeout(timeout);
  }
}


import { getAuthToken } from "./token";

async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return body as T;
}

export async function authSignup(payload: {
  name: string;
  email: string;
  password: string;
  org_name: string;
  plan: SaaSUser["plan"];
}): Promise<{ access_token: string; user: SaaSUser }> {
  return authFetch("/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function authLogin(payload: {
  email: string;
  password: string;
}): Promise<{ access_token: string; user: SaaSUser }> {
  return authFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function authMe(): Promise<{ user: SaaSUser }> {
  return authFetch("/auth/me");
}

export async function updateOrgPlan(plan: SaaSUser["plan"]): Promise<{ plan: SaaSUser["plan"] }> {
  return authFetch("/auth/plan", {
    method: "PUT",
    body: JSON.stringify({ plan }),
  });
}

export async function listOrgClusters(): Promise<ConnectedCluster[]> {
  try {
    const res = await authFetch<{ clusters: ConnectedCluster[] }>("/org/clusters");
    return res.clusters;
  } catch {
    return INITIAL_CLUSTERS;
  }
}

export async function createOrgCluster(payload: {
  name: string;
  provider: ConnectedCluster["provider"];
  namespace: string;
}): Promise<ConnectedCluster> {
  const res = await authFetch<{ cluster: ConnectedCluster }>("/org/clusters", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.cluster;
}

export async function getOrgPolicy(): Promise<SafetyPolicy | null> {
  try {
    const res = await authFetch<{ policy: SafetyPolicy }>("/org/policy");
    return res.policy;
  } catch {
    return null;
  }
}

export async function updateOrgPolicy(policy: SafetyPolicy): Promise<SafetyPolicy> {
  const res = await authFetch<{ policy: SafetyPolicy }>("/org/policy", {
    method: "PUT",
    body: JSON.stringify(policy),
  });
  return res.policy;
}
