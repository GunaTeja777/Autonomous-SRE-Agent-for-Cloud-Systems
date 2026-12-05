import json
import os
import secrets
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any

from dotenv import load_dotenv

from app.auth.security import hash_password, verify_password

load_dotenv()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class SaaSStore:
    """Multi-tenant store for users, organizations, clusters, and safety policies.

    Uses PostgreSQL when DATABASE_URL is set (Neon / Supabase / Render Postgres),
    and falls back to local SQLite (SAAS_DB_PATH) when DATABASE_URL is unset.
    """

    def __init__(self, db_path: str | None = None, database_url: str | None = None):
        self.database_url = (database_url or os.getenv("DATABASE_URL", "")).strip()
        self._is_pg = self.database_url.startswith(("postgres://", "postgresql://"))
        self.db_path = db_path or os.getenv("SAAS_DB_PATH", "./data/saas.db")

        if not self._is_pg:
            os.makedirs(os.path.dirname(self.db_path) or ".", exist_ok=True)

        self._init_schema()

    def _q(self, sql: str) -> str:
        return sql.replace("?", "%s") if self._is_pg else sql

    @contextmanager
    def _conn(self):
        if self._is_pg:
            import psycopg
            from psycopg.rows import dict_row

            conn = psycopg.connect(self.database_url, row_factory=dict_row)
            try:
                yield conn
                conn.commit()
            except Exception:
                conn.rollback()
                raise
            finally:
                conn.close()
        else:
            conn = sqlite3.connect(self.db_path)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys = ON;")
            try:
                yield conn
                conn.commit()
            finally:
                conn.close()

    def _init_schema(self) -> None:
        ddl_statements = [
            """
            CREATE TABLE IF NOT EXISTS organizations (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                plan TEXT NOT NULL DEFAULT 'pro',
                ingestion_key TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'admin',
                created_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS clusters (
                id TEXT PRIMARY KEY,
                org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                provider TEXT NOT NULL,
                namespace TEXT NOT NULL DEFAULT 'default',
                status TEXT NOT NULL DEFAULT 'pending',
                nodes INTEGER NOT NULL DEFAULT 0,
                pods INTEGER NOT NULL DEFAULT 0,
                agent_token TEXT NOT NULL,
                last_heartbeat TEXT NOT NULL,
                agent_version TEXT NOT NULL DEFAULT 'v1.4.0',
                created_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS safety_policies (
                org_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
                auto_remediate INTEGER NOT NULL DEFAULT 0,
                dry_run INTEGER NOT NULL DEFAULT 1,
                risk_threshold TEXT NOT NULL DEFAULT 'medium',
                confidence_threshold INTEGER NOT NULL DEFAULT 85,
                updated_at TEXT NOT NULL
            )
            """,
            """
            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
                namespace TEXT NOT NULL DEFAULT 'default',
                pod TEXT NOT NULL,
                status TEXT NOT NULL,
                severity TEXT NOT NULL,
                detected_at TEXT NOT NULL,
                payload_json TEXT NOT NULL
            )
            """,
        ]

        with self._conn() as conn:
            for stmt in ddl_statements:
                conn.execute(stmt)

            existing = conn.execute(
                self._q("SELECT id FROM users WHERE email = ?"), ("sre@aegissre.io",)
            ).fetchone()
            if not existing:
                now = _now_iso()
                org_id = "org-default01"
                conn.execute(
                    self._q(
                        "INSERT INTO organizations (id, name, plan, ingestion_key, created_at) "
                        "VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING"
                    ),
                    (org_id, "Acme Cloud Systems", "pro", f"ags_live_{secrets.token_hex(12)}", now),
                )
                conn.execute(
                    self._q(
                        "INSERT INTO users (id, org_id, name, email, password_hash, role, created_at) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING"
                    ),
                    ("usr-default01", org_id, "SRE Admin", "sre@aegissre.io", hash_password("aegis123"), "admin", now),
                )
                conn.execute(
                    self._q(
                        "INSERT INTO safety_policies (org_id, auto_remediate, dry_run, risk_threshold, confidence_threshold, updated_at) "
                        "VALUES (?, 0, 1, 'medium', 85, ?) ON CONFLICT DO NOTHING"
                    ),
                    (org_id, now),
                )

    def create_account(
        self,
        name: str,
        email: str,
        password: str,
        org_name: str,
        plan: str = "pro",
    ) -> dict[str, Any]:
        normalized_email = email.strip().lower()
        now = _now_iso()
        org_id = f"org-{uuid.uuid4().hex[:8]}"
        user_id = f"usr-{uuid.uuid4().hex[:8]}"
        ingestion_key = f"ags_live_{secrets.token_hex(12)}"
        pw_hash = hash_password(password)

        with self._conn() as conn:
            existing = conn.execute(
                self._q("SELECT id FROM users WHERE email = ?"), (normalized_email,)
            ).fetchone()
            if existing:
                raise ValueError("An account with this email already exists.")

            conn.execute(
                self._q(
                    "INSERT INTO organizations (id, name, plan, ingestion_key, created_at) VALUES (?, ?, ?, ?, ?)"
                ),
                (org_id, org_name.strip(), plan, ingestion_key, now),
            )
            conn.execute(
                self._q(
                    "INSERT INTO users (id, org_id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
                ),
                (user_id, org_id, name.strip(), normalized_email, pw_hash, "admin", now),
            )
            conn.execute(
                self._q(
                    "INSERT INTO safety_policies (org_id, auto_remediate, dry_run, risk_threshold, confidence_threshold, updated_at) VALUES (?, 0, 1, 'medium', 85, ?)"
                ),
                (org_id, now),
            )
            conn.execute(
                self._q(
                    """
                    INSERT INTO clusters (id, org_id, name, provider, namespace, status, nodes, pods, agent_token, last_heartbeat, agent_version, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """
                ),
                (
                    f"cls-{uuid.uuid4().hex[:8]}",
                    org_id,
                    "desktop-control-plane",
                    "Docker Desktop",
                    "default",
                    "connected",
                    1,
                    5,
                    f"ags_cls_{secrets.token_hex(8)}",
                    "just now",
                    "v1.4.0",
                    now,
                ),
            )

        return self.get_user_by_id(user_id)  # type: ignore[return-value]

    def authenticate_user(self, email: str, password: str) -> dict[str, Any] | None:
        normalized_email = email.strip().lower()
        with self._conn() as conn:
            row = conn.execute(
                self._q(
                    """
                    SELECT u.id, u.org_id, u.name, u.email, u.password_hash, u.role,
                           o.name AS org_name, o.plan, o.ingestion_key
                    FROM users u
                    JOIN organizations o ON o.id = u.org_id
                    WHERE u.email = ?
                    """
                ),
                (normalized_email,),
            ).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            return None
        return self._row_to_user(row)

    def get_user_by_id(self, user_id: str) -> dict[str, Any] | None:
        with self._conn() as conn:
            row = conn.execute(
                self._q(
                    """
                    SELECT u.id, u.org_id, u.name, u.email, u.role,
                           o.name AS org_name, o.plan, o.ingestion_key
                    FROM users u
                    JOIN organizations o ON o.id = u.org_id
                    WHERE u.id = ?
                    """
                ),
                (user_id,),
            ).fetchone()
        return self._row_to_user(row) if row else None

    @staticmethod
    def _row_to_user(row: Any) -> dict[str, Any]:
        return {
            "id": row["id"],
            "orgId": row["org_id"],
            "name": row["name"],
            "email": row["email"],
            "role": row["role"],
            "orgName": row["org_name"],
            "plan": row["plan"],
            "ingestionKey": row["ingestion_key"],
        }

    def update_org_plan(self, org_id: str, plan: str) -> str:
        with self._conn() as conn:
            conn.execute(
                self._q("UPDATE organizations SET plan = ? WHERE id = ?"),
                (plan, org_id),
            )
        return plan

    def list_clusters(self, org_id: str) -> list[dict[str, Any]]:
        with self._conn() as conn:
            rows = conn.execute(
                self._q("SELECT * FROM clusters WHERE org_id = ? ORDER BY created_at DESC"),
                (org_id,),
            ).fetchall()
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "provider": r["provider"],
                "namespace": r["namespace"],
                "status": r["status"],
                "nodes": r["nodes"],
                "pods": r["pods"],
                "agentToken": r["agent_token"],
                "lastHeartbeat": r["last_heartbeat"],
                "agentVersion": r["agent_version"],
            }
            for r in rows
        ]

    def create_cluster(
        self, org_id: str, name: str, provider: str, namespace: str
    ) -> dict[str, Any]:
        cluster_id = f"cls-{uuid.uuid4().hex[:8]}"
        agent_token = f"ags_cls_{secrets.token_hex(8)}"
        now = _now_iso()
        with self._conn() as conn:
            conn.execute(
                self._q(
                    """
                    INSERT INTO clusters (id, org_id, name, provider, namespace, status, nodes, pods, agent_token, last_heartbeat, agent_version, created_at)
                    VALUES (?, ?, ?, ?, ?, 'pending', 0, 0, ?, 'awaiting daemon', 'v1.4.0', ?)
                    """
                ),
                (cluster_id, org_id, name.strip(), provider, namespace.strip() or "default", agent_token, now),
            )
        return {
            "id": cluster_id,
            "name": name.strip(),
            "provider": provider,
            "namespace": namespace.strip() or "default",
            "status": "pending",
            "nodes": 0,
            "pods": 0,
            "agentToken": agent_token,
            "lastHeartbeat": "awaiting daemon",
            "agentVersion": "v1.4.0",
        }

    def delete_cluster(self, org_id: str, cluster_id: str) -> bool:
        with self._conn() as conn:
            cur = conn.execute(
                self._q("DELETE FROM clusters WHERE id = ? AND org_id = ?"),
                (cluster_id, org_id),
            )
            return cur.rowcount > 0

    def get_policy(self, org_id: str) -> dict[str, Any]:
        with self._conn() as conn:
            row = conn.execute(
                self._q("SELECT * FROM safety_policies WHERE org_id = ?"), (org_id,)
            ).fetchone()
        if not row:
            return {
                "auto_remediate": False,
                "dry_run": True,
                "risk_threshold": "medium",
                "confidence_threshold": 85,
            }
        return {
            "auto_remediate": bool(row["auto_remediate"]),
            "dry_run": bool(row["dry_run"]),
            "risk_threshold": row["risk_threshold"],
            "confidence_threshold": row["confidence_threshold"],
        }

    def update_policy(
        self,
        org_id: str,
        auto_remediate: bool,
        dry_run: bool,
        risk_threshold: str,
        confidence_threshold: int,
    ) -> dict[str, Any]:
        now = _now_iso()
        with self._conn() as conn:
            conn.execute(
                self._q(
                    """
                    INSERT INTO safety_policies (org_id, auto_remediate, dry_run, risk_threshold, confidence_threshold, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT(org_id) DO UPDATE SET
                        auto_remediate = excluded.auto_remediate,
                        dry_run = excluded.dry_run,
                        risk_threshold = excluded.risk_threshold,
                        confidence_threshold = excluded.confidence_threshold,
                        updated_at = excluded.updated_at
                    """
                ),
                (
                    org_id,
                    int(auto_remediate),
                    int(dry_run),
                    risk_threshold,
                    confidence_threshold,
                    now,
                ),
            )
        return self.get_policy(org_id)


    def list_incidents(self, org_id: str) -> list[dict[str, Any]]:
        with self._conn() as conn:
            rows = conn.execute(
                self._q("SELECT payload_json FROM incidents WHERE org_id = ? ORDER BY detected_at DESC"),
                (org_id,),
            ).fetchall()
        return [json.loads(r["payload_json"]) for r in rows]

    def get_incident(self, org_id: str, incident_id: str) -> dict[str, Any] | None:
        with self._conn() as conn:
            row = conn.execute(
                self._q("SELECT payload_json FROM incidents WHERE id = ? AND org_id = ?"),
                (incident_id, org_id),
            ).fetchone()
        return json.loads(row["payload_json"]) if row else None

    def save_incident(self, org_id: str, incident: dict[str, Any]) -> dict[str, Any]:
        inc_id = incident["incident_id"]
        with self._conn() as conn:
            conn.execute(
                self._q(
                    """
                    INSERT INTO incidents (id, org_id, namespace, pod, status, severity, detected_at, payload_json)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        status = excluded.status,
                        severity = excluded.severity,
                        payload_json = excluded.payload_json
                    """
                ),
                (
                    inc_id,
                    org_id,
                    incident.get("namespace", "default"),
                    incident.get("pod", "unknown"),
                    incident.get("status", "investigating"),
                    incident.get("severity", "medium"),
                    incident.get("detected_at", _now_iso()),
                    json.dumps(incident),
                ),
            )
        return incident

    def approve_incident(self, org_id: str, incident_id: str) -> dict[str, Any] | None:
        inc = self.get_incident(org_id, incident_id)
        if not inc or inc.get("status") != "needs_human":
            return None
        inc["status"] = "resolved"
        inc["resolved_at"] = _now_iso()
        if isinstance(inc.get("risk_assessment"), dict):
            inc["risk_assessment"]["approved"] = True
            inc["risk_assessment"]["recommendation"] = "proceed"
        return self.save_incident(org_id, inc)
