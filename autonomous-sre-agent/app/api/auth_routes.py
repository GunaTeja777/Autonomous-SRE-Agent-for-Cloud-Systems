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
