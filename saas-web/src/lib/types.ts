export type IncidentStatus =
  | "detecting"
  | "investigating"
  | "rca_in_progress"
  | "remediating"
  | "verifying"
  | "resolved"
  | "failed"
  | "needs_human";

export type IncidentSeverity = "critical" | "high" | "medium" | "low";

export interface AgentFinding {
  agent_type: string;
  root_cause_category: string;
  root_cause_description: string;
  confidence: number;
  evidence?: string[];
}

export interface RemediationStep {
  step: number;
  action: string;
  target: string;
  description?: string;
  params?: Record<string, unknown>;
  rollback_action?: string;
}

export interface Incident {
  incident_id: string;
  namespace: string;
  pod: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  detected_at: string;
  resolved_at?: string | null;
  anomaly_report?: {
    anomaly: boolean;
    signals?: string[];
    metrics?: Record<string, number>;
  };
  rca_result?: {
    root_cause_category: string;
    root_cause_description: string;
    confidence: number;
    reasoning?: string;
    agreement_level?: string;
    agent_findings?: AgentFinding[];
  };
  remediation_plan?: {
    plan_id?: string;
    steps?: RemediationStep[];
    estimated_recovery_time_seconds?: number;
  };
  risk_assessment?: {
    approved: boolean;
    risk_level: string;
    risk_factors?: string[];
    concerns?: string[];
    recommendation?: string;
  };
  remediation_summary?: string;
  error_message?: string;
}

export interface DashboardSummary {
  metrics: {
    total: number;
    resolved: number;
    failed: number;
    investigating: number;
    needs_human: number;
    resolution_rate: number;
  };
  root_cause_distribution: Record<string, number>;
}

export interface ClusterPod {
  name: string;
  phase: string;
  ready: boolean;
  restarts: number;
  node: string;
}

export interface ClusterStatus {
  k8s_connected: boolean;
  cluster_name: string;
  pod_count: number;
  namespace: string;
  gemini_configured: boolean;
  gemini_model: string;
  pods: ClusterPod[];
}

export interface ConnectedCluster {
  id: string;
  name: string;
  provider: "AWS EKS" | "GCP GKE" | "Azure AKS" | "Docker Desktop" | "On-Prem";
  namespace: string;
  status: "connected" | "pending" | "degraded";
  nodes: number;
  pods: number;
  agentToken?: string;
  lastHeartbeat: string;
  agentVersion: string;
}

export interface SafetyPolicy {
  auto_remediate: boolean;
  dry_run: boolean;
  risk_threshold: "low" | "medium" | "high";
  confidence_threshold: number;
}

export interface SaaSUser {
  id: string;
  orgId?: string;
  name: string;
  email: string;
  orgName: string;
  plan: "starter" | "pro" | "enterprise";
  role: "admin" | "sre_engineer" | "viewer";
  ingestionKey?: string;
}
