"""Outreach: public lead intake (widget), tenant workbench endpoints, Retell webhook."""
from __future__ import annotations

import asyncio
import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Header, HTTPException, Request, Response
from pydantic import BaseModel, Field

from agent.providers import resolve_providers
from agent.registry import Registry
from outreach.compiler import make_compiler
from outreach.flow import FlowError, normalize, validate
from outreach.receptionist import run_receptionist
from outreach.security import RateLimiter, normalize_phone, origin_allowed, sanitize
from outreach.simulator import PERSONAS, run_suite, simulate
from outreach.store import Store

router = APIRouter(prefix="/v1")
limiter = RateLimiter()

DEMO_TENANT_ID = "tn_demo"
DEMO_SECRET = os.environ.get("OUTREACH_DEMO_SECRET", "sk_demo_sixflow")


def setup(app) -> None:
    app.state.store = Store()
    app.state.compiler = make_compiler()
    store: Store = app.state.store
    if store.tenant(DEMO_TENANT_ID) is None:
        store.create_tenant("Six Flow Nursing", tenant_id=DEMO_TENANT_ID, secret=DEMO_SECRET,
                            brand={"company": "Six Flow Nursing", "agent_name": "Sarah",
                                   "offer": "the nursing opportunity you asked about"})
    app.include_router(router)


# ---------- helpers
def _store(r: Request) -> Store:
    return r.app.state.store


def _tenant_or_401(r: Request, tenant_id: str, secret: str | None) -> dict[str, Any]:
    t = _store(r).tenant(tenant_id)
    if t is None or not _store(r).check_secret(tenant_id, secret):
        raise HTTPException(401, "invalid tenant or secret")
    return t


def _public_lead(lead: dict[str, Any]) -> dict[str, Any]:
    return {"id": lead["id"], "status": lead["status"], "created_at": lead["created_at"], "updated_at": lead["updated_at"],
            "outcome": lead["outcome"].get("result"), "run_id": lead["run_id"]}


def _cors(resp: Response, origin: str | None) -> None:
    resp.headers["Access-Control-Allow-Origin"] = origin or "*"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    resp.headers["Access-Control-Allow-Methods"] = "POST, GET, OPTIONS"
    resp.headers["Vary"] = "Origin"


def _start_run(request: Request, lead_id: str, demo_key: str | None) -> str:
    providers = resolve_providers(demo_key)
    registry: Registry = request.app.state.registry
    run = registry.create("MOCK" if providers.mock else "LIVE")
    store = _store(request)
    store.update_lead(lead_id, run_id=run.id)

    async def execute() -> None:
        async with registry.semaphore:
            res = await run_receptionist(store, lead_id, providers, run.events, request.app.state.budget, run_id=run.id)
            from agent.workflow import RunResult
            run.result = RunResult(status=res["status"], leads_total=1, leads_pending=1,
                                   leads_processed=1 if res["status"] == "completed" else 0, cost_usd=res["cost_usd"],
                                   error=res.get("error"))

    run.task = asyncio.create_task(execute())
    return run.id


# ---------- public: widget
class LeadIn(BaseModel):
    key: str = Field(min_length=6, max_length=64)
    name: str = Field(default="", max_length=80)
    phone: str = Field(min_length=7, max_length=32)
    email: str = Field(default="", max_length=120)
    message: str = Field(default="", max_length=1000)
    page: str = Field(default="", max_length=300)
    website: str = Field(default="", max_length=200)  # honeypot: humans never fill this


@router.options("/leads")
async def leads_preflight(response: Response, origin: str | None = Header(default=None)):
    _cors(response, origin)
    return {}


@router.post("/leads")
async def public_lead(body: LeadIn, request: Request, response: Response, origin: str | None = Header(default=None),
                      x_demo_key: str | None = Header(default=None)):
    _cors(response, origin)
    store = _store(request)
    tenant = store.tenant_by_public_key(body.key)
    if tenant is None:
        raise HTTPException(401, "unknown public key")
    if body.website:  # bot filled the honeypot: pretend success, do nothing
        return {"id": "ld_ignored", "status": "received"}
    if not origin_allowed(origin, tenant["origins"]):
        raise HTTPException(403, "origin not allowed for this tenant")
    ip = (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "?")).split(",")[0].strip()
    ok, why = limiter.allow(tenant["id"], ip)
    if not ok:
        raise HTTPException(429, why)
    phone = normalize_phone(body.phone)
    if phone is None:
        raise HTTPException(422, "phone number looks invalid")
    since = (datetime.now(timezone.utc) - timedelta(minutes=10)).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    if store.recent_leads_from(tenant["id"], phone, since) >= 2:
        raise HTTPException(429, "we already called this number recently")
    lead = store.create_lead(tenant["id"], name=sanitize(body.name, 80), phone=phone, email=sanitize(body.email, 120),
                             message=sanitize(body.message, 1000), origin=origin or "", page=sanitize(body.page, 300))
    run_id = _start_run(request, lead["id"], x_demo_key)
    lead = store.lead(lead["id"])
    return {**_public_lead(lead), "run_id": run_id, "agent_name": tenant["brand"].get("agent_name", "Sarah")}


@router.get("/leads/{lead_id}")
async def public_lead_status(lead_id: str, request: Request, response: Response, origin: str | None = Header(default=None)):
    _cors(response, origin)
    lead = _store(request).lead(lead_id)
    if lead is None:
        raise HTTPException(404, "lead not found")
    return _public_lead(lead)


@router.get("/demo-key")
async def demo_key(request: Request):
    """Public key of the seeded demo tenant, so the demo site and workbench can start without setup."""
    t = _store(request).tenant(DEMO_TENANT_ID)
    return {"tenant_id": DEMO_TENANT_ID, "public_key": t["public_key"], "company": t["name"]}


# ---------- tenants
class TenantIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    origins: list[str] = Field(default_factory=list, max_length=20)
    agent_name: str = Field(default="Sarah", max_length=40)
    offer: str = Field(default="", max_length=200)


@router.post("/tenants")
async def create_tenant(body: TenantIn, request: Request, x_admin_key: str | None = Header(default=None)):
    admin = os.environ.get("ADMIN_KEY", "")
    if admin and not (x_admin_key and hmac.compare_digest(hashlib.sha256(admin.encode()).digest(), hashlib.sha256(x_admin_key.encode()).digest())):
        raise HTTPException(401, "admin key required")
    t = _store(request).create_tenant(sanitize(body.name, 80), origins=[sanitize(o, 100) for o in body.origins],
                                      brand={"company": sanitize(body.name, 80), "agent_name": sanitize(body.agent_name, 40) or "Sarah",
                                             "offer": sanitize(body.offer, 200)})
    return t


@router.get("/tenants/{tenant_id}")
async def get_tenant(tenant_id: str, request: Request, x_tenant_secret: str | None = Header(default=None)):
    t = _tenant_or_401(request, tenant_id, x_tenant_secret)
    host = os.environ.get("PUBLIC_BASE_URL") or str(request.base_url).rstrip("/")
    t["snippet"] = f'<script src="{host}/static/outreach.js" data-key="{t["public_key"]}" data-host="{host}" async></script>'
    t["flow"] = _store(request).flow(tenant_id)
    return t


class TenantPatch(BaseModel):
    origins: list[str] | None = None
    agent_name: str | None = Field(default=None, max_length=40)
    offer: str | None = Field(default=None, max_length=200)


@router.patch("/tenants/{tenant_id}")
async def patch_tenant(tenant_id: str, body: TenantPatch, request: Request, x_tenant_secret: str | None = Header(default=None)):
    _tenant_or_401(request, tenant_id, x_tenant_secret)
    brand = {k: sanitize(v, 200) for k, v in (("agent_name", body.agent_name), ("offer", body.offer)) if v is not None}
    return _store(request).update_tenant(tenant_id, origins=body.origins, brand=brand or None)


@router.get("/tenants/{tenant_id}/leads")
async def tenant_leads(tenant_id: str, request: Request, x_tenant_secret: str | None = Header(default=None)):
    _tenant_or_401(request, tenant_id, x_tenant_secret)
    return {"leads": _store(request).leads(tenant_id)}


# ---------- flows (natural language in, graph out)
class CompileIn(BaseModel):
    description: str = Field(min_length=10, max_length=4000)


class EditIn(BaseModel):
    instruction: str = Field(min_length=3, max_length=2000)


class TestIn(BaseModel):
    persona: str | None = None
    answers: dict[str, str] | None = None


def _flow_out(request: Request, f: dict[str, Any]) -> dict[str, Any]:
    return {**f, "issues": validate(f["graph"]), "compiler": f["compiler"]}


@router.get("/tenants/{tenant_id}/flow")
async def get_flow(tenant_id: str, request: Request, x_tenant_secret: str | None = Header(default=None)):
    _tenant_or_401(request, tenant_id, x_tenant_secret)
    f = _store(request).flow(tenant_id)
    return {"flow": _flow_out(request, f) if f else None, "versions": _store(request).flow_versions(tenant_id),
            "compiler": request.app.state.compiler.name, "personas": {k: v["label"] for k, v in PERSONAS.items()}}


@router.get("/tenants/{tenant_id}/flow/version/{version}")
async def get_flow_version(tenant_id: str, version: int, request: Request, x_tenant_secret: str | None = Header(default=None)):
    _tenant_or_401(request, tenant_id, x_tenant_secret)
    f = _store(request).flow(tenant_id, version)
    if f is None:
        raise HTTPException(404, "no such version")
    return _flow_out(request, f)


@router.post("/tenants/{tenant_id}/flow/compile")
async def compile_flow(tenant_id: str, body: CompileIn, request: Request, x_tenant_secret: str | None = Header(default=None)):
    t = _tenant_or_401(request, tenant_id, x_tenant_secret)
    comp = request.app.state.compiler
    try:
        graph = await comp.compile(sanitize(body.description, 4000), t["brand"])
    except FlowError as e:
        raise HTTPException(422, f"could not build a valid flow: {e}")
    return _flow_out(request, _store(request).save_flow(tenant_id, body.description, graph, comp.name))


@router.post("/tenants/{tenant_id}/flow/edit")
async def edit_flow(tenant_id: str, body: EditIn, request: Request, x_tenant_secret: str | None = Header(default=None)):
    t = _tenant_or_401(request, tenant_id, x_tenant_secret)
    cur = _store(request).flow(tenant_id)
    if cur is None:
        raise HTTPException(409, "compile a flow first")
    comp = request.app.state.compiler
    try:
        graph = await comp.edit(cur["graph"], sanitize(body.instruction, 2000), t["brand"])
    except FlowError as e:
        raise HTTPException(422, f"edit would break the flow: {e}")
    src = f"{cur['source']}\n\n[edit v{cur['version'] + 1}] {body.instruction}"
    return _flow_out(request, _store(request).save_flow(tenant_id, src, graph, comp.name))


class GraphIn(BaseModel):
    graph: dict[str, Any]


@router.put("/tenants/{tenant_id}/flow")
async def put_flow(tenant_id: str, body: GraphIn, request: Request, x_tenant_secret: str | None = Header(default=None)):
    """Direct graph save (for restoring a version). Validated like everything else."""
    _tenant_or_401(request, tenant_id, x_tenant_secret)
    try:
        graph = normalize(body.graph)
    except FlowError as e:
        raise HTTPException(422, str(e))
    problems = validate(graph)
    if problems:
        raise HTTPException(422, "; ".join(problems))
    return _flow_out(request, _store(request).save_flow(tenant_id, "[manual save]", graph, "manual"))


@router.post("/tenants/{tenant_id}/flow/test")
async def test_flow(tenant_id: str, body: TestIn, request: Request, x_tenant_secret: str | None = Header(default=None)):
    _tenant_or_401(request, tenant_id, x_tenant_secret)
    f = _store(request).flow(tenant_id)
    if f is None:
        raise HTTPException(409, "compile a flow first")
    if body.answers:
        result = {"single": simulate(f["graph"], {"label": "custom", "answers": body.answers})}
        result["passed"] = result["single"]["passed"]
    elif body.persona:
        if body.persona not in PERSONAS:
            raise HTTPException(422, "unknown persona")
        result = {"single": simulate(f["graph"], body.persona)}
        result["passed"] = result["single"]["passed"]
    else:
        result = run_suite(f["graph"])
    saved = _store(request).save_test(tenant_id, f["version"], result)
    return {**saved, "flow_version": f["version"]}


# ---------- Retell webhook: real call outcomes land here
@router.post("/webhooks/retell")
async def retell_webhook(request: Request):
    """Retell posts call_started / call_ended / call_analyzed. We verify the shared secret and record the outcome."""
    secret = os.environ.get("RETELL_WEBHOOK_SECRET", "")
    body = await request.body()
    if secret:
        sig = request.headers.get("x-retell-signature", "")
        expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            raise HTTPException(401, "bad signature")
    import json
    payload = json.loads(body or b"{}")
    call = payload.get("call") or {}
    call_id = call.get("call_id", "")
    store = _store(request)
    row = store._conn.execute("SELECT id FROM leads WHERE call_id=?", (call_id,)).fetchone()
    if row is None:
        return {"ok": True, "matched": False}
    lead_id = row["id"]
    event = payload.get("event")
    if event == "call_analyzed":
        analysis = call.get("call_analysis") or {}
        custom = analysis.get("custom_analysis_data") or {}
        escalate = bool(custom.get("escalate")) or "second call" in (analysis.get("call_summary") or "").lower()
        outcome = {"result": "escalated" if escalate else ("booked" if custom.get("booked") else "ended"),
                   "summary": analysis.get("call_summary", ""), "sentiment": analysis.get("user_sentiment", ""),
                   "successful": analysis.get("call_successful"), "simulated": False}
        store.update_lead(lead_id, status="escalated" if escalate else "done", outcome=outcome)
        if escalate:
            from outreach.receptionist import schedule_second_call
            schedule_second_call(store, lead_id, reason=outcome["summary"][:120] or "specialist requested")
    elif event == "call_ended":
        store.update_lead(lead_id, status="call_ended")
    return {"ok": True, "matched": True, "event": event}
