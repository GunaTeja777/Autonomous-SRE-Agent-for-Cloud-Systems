import { getAuthToken } from "./token";
import type {
  ClusterStatus,
  ConnectedCluster,
  DashboardSummary,
  Incident,
  SaaSUser,
  SafetyPolicy,
} from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "/api";

const EMPTY_SUMMARY: DashboardSummary = {
  metrics: {
    total: 0,
    resolved: 0,
    failed: 0,
    investigating: 0,
    needs_human: 0,
    resolution_rate: 0,
  },
  root_cause_distribution: {},
};

const EMPTY_CLUSTER_STATUS: ClusterStatus = {
  k8s_connected: false,
  cluster_name: "none",
  pod_count: 0,
  namespace: "default",
  gemini_configured: false,
  gemini_model: "gemini-2.5-flash",
  pods: [],
};

async function fetchJson<T>(
  path: string,
  init?: RequestInit
): Promise<{ data: T; live: boolean }> {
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
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.detail || `HTTP ${res.status}`);
    }
    return { data: body as T, live: true };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getIncidents(): Promise<{ data: Incident[]; live: boolean }> {
  const path = getAuthToken() ? "/org/incidents" : "/incidents";
  try {
    return await fetchJson<Incident[]>(path);
  } catch {
    return { data: [], live: false };
  }
}

export async function getDashboardSummary(): Promise<{
  data: DashboardSummary;
  live: boolean;
}> {
  const path = getAuthToken() ? "/org/dashboard" : "/dashboard";
  try {
    return await fetchJson<DashboardSummary>(path);
  } catch {
    return { data: EMPTY_SUMMARY, live: false };
  }
}

export async function getClusterStatus(): Promise<{
  data: ClusterStatus;
  live: boolean;
}> {
  const path = getAuthToken() ? "/org/cluster/status" : "/cluster/status";
  try {
    return await fetchJson<ClusterStatus>(path);
  } catch {
    return { data: EMPTY_CLUSTER_STATUS, live: false };
  }
}

export async function triggerScan(
  namespace = "default"
): Promise<{ ok: boolean; message: string; live: boolean }> {
  const token = getAuthToken();
  if (token) {
    try {
      const { data } = await fetchJson<{ message: string }>("/org/scan", {
        method: "POST",
      });
      return { ok: true, message: data.message, live: true };
    } catch (err) {
      return {
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : "Unable to run scan. Check backend connection.",
        live: false,
      };
    }
  }

  try {
    const { data } = await fetchJson<{ message: string }>("/trigger", {
      method: "POST",
      body: JSON.stringify({ namespace }),
    });
    return { ok: true, message: data.message, live: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : "Backend offline — sign in and connect a cluster first.",
      live: false,
    };
  }
}

export async function approveIncident(
  incidentId: string
): Promise<{ ok: boolean; message: string; live: boolean }> {
  const path = getAuthToken()
    ? `/org/incidents/${incidentId}/approve`
    : `/incidents/${incidentId}/approve`;
  try {
    const { data } = await fetchJson<{ message: string }>(path, {
      method: "POST",
    });
    return { ok: true, message: data.message, live: true };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Failed to approve incident.",
      live: false,
    };
  }
}

export async function injectChaos(
  scenario: "memory_leak" | "cpu_spike" | "crashloop"
): Promise<{ ok: boolean; message: string; live: boolean }> {
  const path = getAuthToken()
    ? `/org/chaos/inject?scenario=${scenario}`
    : `/chaos/inject?scenario=${scenario}`;
  try {
    const { data } = await fetchJson<{ message?: string }>(path, {
      method: "POST",
    });
    return {
      ok: true,
      message: data.message || `Injected ${scenario}`,
      live: true,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Failed to inject chaos scenario.",
      live: false,
    };
  }
}

export async function getIncidentReport(
  incidentId: string
): Promise<{ markdown: string; live: boolean }> {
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
    return {
      live: false,
      markdown: `# Report Unavailable\n\nCould not load postmortem for \`${incidentId}\` from the backend.`,
    };
  } finally {
    clearTimeout(timeout);
  }
}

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

export async function updateOrgPlan(
  plan: SaaSUser["plan"]
): Promise<{ plan: SaaSUser["plan"] }> {
  return authFetch("/auth/plan", {
    method: "PUT",
    body: JSON.stringify({ plan }),
  });
}

export async function listOrgClusters(): Promise<ConnectedCluster[]> {
  try {
    const res = await authFetch<{ clusters: ConnectedCluster[] }>(
      "/org/clusters"
    );
    return res.clusters;
  } catch {
    return [];
  }
}

export async function createOrgCluster(payload: {
  name: string;
  provider: ConnectedCluster["provider"];
  namespace: string;
}): Promise<ConnectedCluster> {
  const res = await authFetch<{ cluster: ConnectedCluster }>(
    "/org/clusters",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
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

export async function updateOrgPolicy(
  policy: SafetyPolicy
): Promise<SafetyPolicy> {
  const res = await authFetch<{ policy: SafetyPolicy }>("/org/policy", {
    method: "PUT",
    body: JSON.stringify(policy),
  });
  return res.policy;
}
