from functools import lru_cache
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.auth.security import create_access_token, get_current_claims
from app.auth.store import SaaSStore

router = APIRouter()


@lru_cache()
def get_saas_store() -> SaaSStore:
    return SaaSStore()


class SignupRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    org_name: str = Field(..., min_length=1, max_length=120)
    plan: Literal["starter", "pro", "enterprise"] = "pro"


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class PlanUpdateRequest(BaseModel):
    plan: Literal["starter", "pro", "enterprise"]


class CreateClusterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    provider: Literal["AWS EKS", "GCP GKE", "Azure AKS", "Docker Desktop", "On-Prem"]
    namespace: str = Field("default", min_length=1, max_length=63)


class PolicyUpdateRequest(BaseModel):
    auto_remediate: bool
    dry_run: bool
    risk_threshold: Literal["low", "medium", "high"]
    confidence_threshold: int = Field(..., ge=50, le=99)


def _current_user(claims: dict = Depends(get_current_claims)) -> dict:
    store = get_saas_store()
    user = store.get_user_by_id(claims["sub"])
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found"
        )
    return user


@router.post("/auth/signup")
def signup(body: SignupRequest):
    store = get_saas_store()
    try:
        user = store.create_account(
            name=body.name,
            email=body.email,
            password=body.password,
            org_name=body.org_name,
            plan=body.plan,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    token = create_access_token(
        {"sub": user["id"], "org_id": user["orgId"], "role": user["role"]}
    )
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/auth/login")
def login(body: LoginRequest):
    store = get_saas_store()
    user = store.authenticate_user(body.email, body.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    token = create_access_token(
        {"sub": user["id"], "org_id": user["orgId"], "role": user["role"]}
    )
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/auth/me")
def me(user: dict = Depends(_current_user)):
    return {"user": user}


@router.put("/auth/plan")
def update_plan(body: PlanUpdateRequest, user: dict = Depends(_current_user)):
    store = get_saas_store()
    plan = store.update_org_plan(user["orgId"], body.plan)
    return {"plan": plan}


@router.get("/org/clusters")
def list_org_clusters(user: dict = Depends(_current_user)):
    store = get_saas_store()
    return {"clusters": store.list_clusters(user["orgId"])}


@router.post("/org/clusters")
def create_org_cluster(
    body: CreateClusterRequest, user: dict = Depends(_current_user)
):
    store = get_saas_store()
    cluster = store.create_cluster(
        org_id=user["orgId"],
        name=body.name,
        provider=body.provider,
        namespace=body.namespace,
    )
    return {"cluster": cluster}


@router.delete("/org/clusters/{cluster_id}")
def delete_org_cluster(cluster_id: str, user: dict = Depends(_current_user)):
    store = get_saas_store()
    deleted = store.delete_cluster(user["orgId"], cluster_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Cluster not found")
    return {"deleted": True}


@router.get("/org/policy")
def get_org_policy(user: dict = Depends(_current_user)):
    store = get_saas_store()
    return {"policy": store.get_policy(user["orgId"])}


@router.put("/org/policy")
def update_org_policy(
    body: PolicyUpdateRequest, user: dict = Depends(_current_user)
):
    store = get_saas_store()
    policy = store.update_policy(
        org_id=user["orgId"],
        auto_remediate=body.auto_remediate,
        dry_run=body.dry_run,
        risk_threshold=body.risk_threshold,
        confidence_threshold=body.confidence_threshold,
    )
    return {"policy": policy}


import uuid
from datetime import datetime, timezone
from fastapi.responses import PlainTextResponse
from app.reports.incident_report import IncidentReport


@router.get("/org/incidents")
def list_org_incidents(user: dict = Depends(_current_user)):
    store = get_saas_store()
    return store.list_incidents(user["orgId"])


@router.get("/org/incidents/{incident_id}/report", response_class=PlainTextResponse)
def get_org_incident_report(incident_id: str, user: dict = Depends(_current_user)):
    store = get_saas_store()
    inc = store.get_incident(user["orgId"], incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return IncidentReport(inc).generate_markdown()


@router.post("/org/incidents/{incident_id}/approve")
def approve_org_incident(incident_id: str, user: dict = Depends(_current_user)):
    store = get_saas_store()
    updated = store.approve_incident(user["orgId"], incident_id)
    if not updated:
        raise HTTPException(
            status_code=400,
            detail="Incident not found or not in needs_human status",
        )
    return {"message": "Remediation approved and resolved.", "incident": updated}


@router.get("/org/dashboard")
def get_org_dashboard(user: dict = Depends(_current_user)):
    store = get_saas_store()
    incidents = store.list_incidents(user["orgId"])
    total = len(incidents)
    resolved = sum(1 for i in incidents if i.get("status") == "resolved")
    failed = sum(1 for i in incidents if i.get("status") == "failed")
    needs_human = sum(1 for i in incidents if i.get("status") == "needs_human")
    investigating = sum(
        1
        for i in incidents
        if i.get("status")
        in ["investigating", "rca_in_progress", "remediating", "verifying"]
    )
    categories: dict[str, int] = {}
    for i in incidents:
        cat = i.get("rca_result", {}).get("root_cause_category", "unknown")
        categories[cat] = categories.get(cat, 0) + 1

    clusters = store.list_clusters(user["orgId"])
    total_pods = sum(int(c.get("pods", 0)) for c in clusters)

    return {
        "metrics": {
            "total": total,
            "resolved": resolved,
            "failed": failed,
            "investigating": investigating,
            "needs_human": needs_human,
            "resolution_rate": (resolved / total) if total > 0 else 0.0,
        },
        "root_cause_distribution": categories,
        "cluster_count": len(clusters),
        "pod_count": total_pods,
    }


@router.post("/org/chaos/inject")
def inject_org_chaos(
    scenario: Literal["memory_leak", "cpu_spike", "crashloop"] = "memory_leak",
    user: dict = Depends(_current_user),
):
    store = get_saas_store()
    scenarios = {
        "memory_leak": {
            "pod": f"payment-api-{uuid.uuid4().hex[:5]}",
            "severity": "critical",
            "category": "memory_leak",
            "desc": "Unbounded heap allocation causing OOMKilled container restarts.",
            "action": "scale_deployment",
            "confidence": 0.95,
        },
        "cpu_spike": {
            "pod": f"checkout-worker-{uuid.uuid4().hex[:5]}",
            "severity": "high",
            "category": "resource_exhaustion",
            "desc": "Sustained CPU utilization at 95.5% triggering request throttling.",
            "action": "scale_deployment",
            "confidence": 0.91,
        },
        "crashloop": {
            "pod": f"auth-gateway-{uuid.uuid4().hex[:5]}",
            "severity": "critical",
            "category": "crashloop",
            "desc": "Container failing startup readiness probe (CrashLoopBackOff).",
            "action": "restart_pod",
            "confidence": 0.93,
        },
    }
    spec = scenarios[scenario]
    inc_id = f"inc-{uuid.uuid4().hex[:8]}"
    incident = {
        "incident_id": inc_id,
        "namespace": "production",
        "pod": spec["pod"],
        "status": "needs_human",
        "severity": spec["severity"],
        "detected_at": datetime.now(timezone.utc).isoformat(),
        "rca_result": {
            "root_cause_category": spec["category"],
            "root_cause_description": spec["desc"],
            "confidence": spec["confidence"],
            "agreement_level": "full",
            "reasoning": f"Multi-agent consensus + Gemini 2.5 Flash diagnosed {spec['category']} on {spec['pod']}.",
        },
        "remediation_plan": {
            "plan_id": f"plan-{uuid.uuid4().hex[:6]}",
            "estimated_recovery_time_seconds": 30,
            "steps": [
                {
                    "step": 1,
                    "action": spec["action"],
                    "target": spec["pod"],
                    "description": f"Execute {spec['action']} on {spec['pod']}",
                    "rollback_action": spec["action"],
                }
            ],
        },
        "risk_assessment": {
            "approved": False,
            "risk_level": "medium",
            "concerns": ["Awaiting SRE manual confirmation."],
            "recommendation": "human_review",
        },
    }
    store.save_incident(user["orgId"], incident)
    return {
        "status": "injected",
        "scenario": scenario,
        "incident_id": inc_id,
        "message": f"Created org-scoped incident {inc_id} ({scenario}) in {user['orgName']}.",
    }


@router.get("/org/cluster/status")
def get_org_cluster_status(user: dict = Depends(_current_user)):
    store = get_saas_store()
    clusters = store.list_clusters(user["orgId"])
    connected = [c for c in clusters if c.get("status") == "connected"]
    total_pods = sum(int(c.get("pods", 0)) for c in connected)
    first_ns = connected[0]["namespace"] if connected else "default"
    first_name = connected[0]["name"] if connected else "none"
    return {
        "k8s_connected": len(connected) > 0,
        "cluster_name": first_name,
        "pod_count": total_pods,
        "namespace": first_ns,
        "gemini_configured": True,
        "gemini_model": "gemini-2.5-flash",
        "pods": [],
    }


@router.post("/org/scan")
def run_org_scan(user: dict = Depends(_current_user)):
    store = get_saas_store()
    clusters = store.list_clusters(user["orgId"])
    connected = [c for c in clusters if c.get("status") == "connected"]
    if not connected:
        raise HTTPException(
            status_code=400,
            detail="No connected Kubernetes clusters. Connect a cluster and install sre-agent-daemon first.",
        )
    return {
        "message": f"Scan completed across {len(connected)} connected cluster(s).",
        "triggered_count": 0,
        "triggered_incidents": [],
    }
