import os
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.api.auth_routes import get_saas_store, router as auth_router
from app.auth.store import SaaSStore


def _make_client(tmp_path) -> TestClient:
    db_file = str(tmp_path / "test_saas.db")
    get_saas_store.cache_clear()
    os.environ["DATABASE_URL"] = ""
    os.environ["SAAS_DB_PATH"] = db_file
    app = FastAPI()
    app.include_router(auth_router, prefix="/api")
    return TestClient(app)


def test_signup_login_me_and_org_isolation(tmp_path):
    client = _make_client(tmp_path)

    # 1. Signup Org A
    resp = client.post(
        "/api/auth/signup",
        json={
            "name": "Alice",
            "email": "alice@acme.io",
            "password": "secret-password",
            "org_name": "Acme Cloud",
            "plan": "pro",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    token_a = data["access_token"]
    assert data["user"]["email"] == "alice@acme.io"
    assert data["user"]["orgName"] == "Acme Cloud"
    assert data["user"]["ingestionKey"].startswith("ags_live_")

    # 2. Duplicate email rejected
    dup = client.post(
        "/api/auth/signup",
        json={
            "name": "Alice 2",
            "email": "alice@acme.io",
            "password": "secret-password",
            "org_name": "Other Org",
        },
    )
    assert dup.status_code == 409

    # 3. Login with wrong password fails, right password succeeds
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "alice@acme.io", "password": "wrong"},
    )
    assert bad_login.status_code == 401

    good_login = client.post(
        "/api/auth/login",
        json={"email": "alice@acme.io", "password": "secret-password"},
    )
    assert good_login.status_code == 200

    # 4. /auth/me with Bearer token
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token_a}"})
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "alice@acme.io"

    # 5. Clusters & Policy scoped to Org A
    cls_resp = client.post(
        "/api/org/clusters",
        headers={"Authorization": f"Bearer {token_a}"},
        json={"name": "prod-eks", "provider": "AWS EKS", "namespace": "prod"},
    )
    assert cls_resp.status_code == 200
    assert cls_resp.json()["cluster"]["name"] == "prod-eks"

    pol_resp = client.put(
        "/api/org/policy",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "auto_remediate": True,
            "dry_run": False,
            "risk_threshold": "high",
            "confidence_threshold": 90,
        },
    )
    assert pol_resp.status_code == 200
    assert pol_resp.json()["policy"]["auto_remediate"] is True
    assert pol_resp.json()["policy"]["confidence_threshold"] == 90


    # 6. Org-scoped incidents isolation (Org A injects chaos, Org B sees 0 incidents)
    chaos_a = client.post(
        "/api/org/chaos/inject?scenario=memory_leak",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert chaos_a.status_code == 200
    inc_id = chaos_a.json()["incident_id"]

    org_a_list = client.get(
        "/api/org/incidents", headers={"Authorization": f"Bearer {token_a}"}
    )
    assert len(org_a_list.json()) == 1
    assert org_a_list.json()[0]["incident_id"] == inc_id

    # Signup Org B
    resp_b = client.post(
        "/api/auth/signup",
        json={
            "name": "Bob",
            "email": "bob@other.io",
            "password": "secret-password",
            "org_name": "Other Corp",
        },
    )
    token_b = resp_b.json()["access_token"]

    org_b_list = client.get(
        "/api/org/incidents", headers={"Authorization": f"Bearer {token_b}"}
    )
    assert org_b_list.json() == []
