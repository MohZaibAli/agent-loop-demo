"""SQLite persistence for tenants, flows, leads and test runs. Stdlib only."""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import threading
import uuid
from pathlib import Path
from typing import Any

from agent.sheets import now_iso

SCHEMA = """
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, public_key TEXT UNIQUE NOT NULL, secret_hash TEXT NOT NULL,
  origins TEXT NOT NULL DEFAULT '[]', brand TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS flows (
  tenant_id TEXT NOT NULL, version INTEGER NOT NULL, source TEXT NOT NULL, graph TEXT NOT NULL,
  compiler TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (tenant_id, version));
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '', origin TEXT NOT NULL DEFAULT '', page TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL, run_id TEXT NOT NULL DEFAULT '', call_id TEXT NOT NULL DEFAULT '', sms_sid TEXT NOT NULL DEFAULT '',
  parent_id TEXT NOT NULL DEFAULT '', outcome TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS leads_tenant ON leads (tenant_id, created_at DESC);
CREATE TABLE IF NOT EXISTS test_runs (
  id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, flow_version INTEGER NOT NULL, result TEXT NOT NULL, created_at TEXT NOT NULL);
"""


def _hash(secret: str) -> str:
    return hashlib.sha256(secret.encode()).hexdigest()


class Store:
    def __init__(self, path: str | None = None) -> None:
        self.path = path or os.environ.get("OUTREACH_DB", "./data/outreach.sqlite3")
        if self.path != ":memory:":
            Path(self.path).parent.mkdir(parents=True, exist_ok=True)
        self._conn = sqlite3.connect(self.path, check_same_thread=False, isolation_level=None)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA journal_mode=WAL")
        self._lock = threading.Lock()
        with self._lock:
            self._conn.executescript(SCHEMA)

    # ---- tenants
    def create_tenant(self, name: str, origins: list[str] | None = None, brand: dict[str, str] | None = None,
                      tenant_id: str | None = None, secret: str | None = None) -> dict[str, Any]:
        tid = tenant_id or f"tn_{uuid.uuid4().hex[:10]}"
        public_key = f"pk_{secrets.token_urlsafe(18)}"
        secret = secret or f"sk_{secrets.token_urlsafe(24)}"
        brand = {"company": name, "agent_name": "Sarah", **(brand or {})}
        with self._lock:
            self._conn.execute("INSERT INTO tenants VALUES (?,?,?,?,?,?,?)",
                               (tid, name, public_key, _hash(secret), json.dumps(origins or []), json.dumps(brand), now_iso()))
        t = self.tenant(tid)
        t["secret_key"] = secret  # shown once
        return t

    def _row_tenant(self, r: sqlite3.Row | None) -> dict[str, Any] | None:
        if r is None:
            return None
        return {"id": r["id"], "name": r["name"], "public_key": r["public_key"], "origins": json.loads(r["origins"]),
                "brand": json.loads(r["brand"]), "created_at": r["created_at"]}

    def tenant(self, tenant_id: str) -> dict[str, Any] | None:
        return self._row_tenant(self._conn.execute("SELECT * FROM tenants WHERE id=?", (tenant_id,)).fetchone())

    def tenant_by_public_key(self, key: str) -> dict[str, Any] | None:
        return self._row_tenant(self._conn.execute("SELECT * FROM tenants WHERE public_key=?", (key,)).fetchone())

    def check_secret(self, tenant_id: str, secret: str | None) -> bool:
        r = self._conn.execute("SELECT secret_hash FROM tenants WHERE id=?", (tenant_id,)).fetchone()
        return bool(r and secret and hmac.compare_digest(r["secret_hash"], _hash(secret)))

    def update_tenant(self, tenant_id: str, *, origins: list[str] | None = None, brand: dict[str, str] | None = None) -> dict[str, Any]:
        t = self.tenant(tenant_id)
        if t is None:
            raise KeyError(tenant_id)
        if origins is not None:
            t["origins"] = origins
        if brand is not None:
            t["brand"] = {**t["brand"], **brand}
        with self._lock:
            self._conn.execute("UPDATE tenants SET origins=?, brand=? WHERE id=?", (json.dumps(t["origins"]), json.dumps(t["brand"]), tenant_id))
        return t

    # ---- flows
    def save_flow(self, tenant_id: str, source: str, graph: dict[str, Any], compiler: str) -> dict[str, Any]:
        with self._lock:
            v = (self._conn.execute("SELECT COALESCE(MAX(version),0) FROM flows WHERE tenant_id=?", (tenant_id,)).fetchone()[0] or 0) + 1
            self._conn.execute("INSERT INTO flows VALUES (?,?,?,?,?,?)", (tenant_id, v, source, json.dumps(graph), compiler, now_iso()))
        return self.flow(tenant_id, v)

    def flow(self, tenant_id: str, version: int | None = None) -> dict[str, Any] | None:
        q = "SELECT * FROM flows WHERE tenant_id=? " + ("AND version=? " if version else "") + "ORDER BY version DESC LIMIT 1"
        r = self._conn.execute(q, (tenant_id, version) if version else (tenant_id,)).fetchone()
        if r is None:
            return None
        return {"tenant_id": r["tenant_id"], "version": r["version"], "source": r["source"], "graph": json.loads(r["graph"]),
                "compiler": r["compiler"], "created_at": r["created_at"]}

    def flow_versions(self, tenant_id: str) -> list[dict[str, Any]]:
        rows = self._conn.execute("SELECT version, source, compiler, created_at FROM flows WHERE tenant_id=? ORDER BY version DESC", (tenant_id,)).fetchall()
        return [dict(r) for r in rows]

    # ---- leads
    def create_lead(self, tenant_id: str, **f: Any) -> dict[str, Any]:
        lid = f"ld_{uuid.uuid4().hex[:12]}"
        ts = now_iso()
        with self._lock:
            self._conn.execute(
                "INSERT INTO leads (id,tenant_id,name,phone,email,message,origin,page,status,parent_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
                (lid, tenant_id, f.get("name", ""), f["phone"], f.get("email", ""), f.get("message", ""), f.get("origin", ""),
                 f.get("page", ""), f.get("status", "received"), f.get("parent_id", ""), ts, ts))
        return self.lead(lid)

    def lead(self, lead_id: str) -> dict[str, Any] | None:
        r = self._conn.execute("SELECT * FROM leads WHERE id=?", (lead_id,)).fetchone()
        if r is None:
            return None
        d = dict(r)
        d["outcome"] = json.loads(d["outcome"] or "{}")
        return d

    def update_lead(self, lead_id: str, **f: Any) -> dict[str, Any]:
        if "outcome" in f:
            f["outcome"] = json.dumps(f["outcome"])
        f["updated_at"] = now_iso()
        cols = ", ".join(f"{k}=?" for k in f)
        with self._lock:
            self._conn.execute(f"UPDATE leads SET {cols} WHERE id=?", (*f.values(), lead_id))
        return self.lead(lead_id)

    def leads(self, tenant_id: str, limit: int = 50) -> list[dict[str, Any]]:
        rows = self._conn.execute("SELECT * FROM leads WHERE tenant_id=? ORDER BY created_at DESC LIMIT ?", (tenant_id, limit)).fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["outcome"] = json.loads(d["outcome"] or "{}")
            out.append(d)
        return out

    def recent_leads_from(self, tenant_id: str, phone: str, since_iso: str) -> int:
        return self._conn.execute("SELECT COUNT(*) FROM leads WHERE tenant_id=? AND phone=? AND created_at>=?", (tenant_id, phone, since_iso)).fetchone()[0]

    # ---- tests
    def save_test(self, tenant_id: str, version: int, result: dict[str, Any]) -> dict[str, Any]:
        tid = f"ts_{uuid.uuid4().hex[:10]}"
        with self._lock:
            self._conn.execute("INSERT INTO test_runs VALUES (?,?,?,?,?)", (tid, tenant_id, version, json.dumps(result), now_iso()))
        return {"id": tid, "tenant_id": tenant_id, "flow_version": version, "result": result}

    def tests(self, tenant_id: str, limit: int = 10) -> list[dict[str, Any]]:
        rows = self._conn.execute("SELECT * FROM test_runs WHERE tenant_id=? ORDER BY created_at DESC LIMIT ?", (tenant_id, limit)).fetchall()
        return [{"id": r["id"], "flow_version": r["flow_version"], "result": json.loads(r["result"]), "created_at": r["created_at"]} for r in rows]
