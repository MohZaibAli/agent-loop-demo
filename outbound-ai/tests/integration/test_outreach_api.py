import asyncio
import hashlib
import hmac
import json

import httpx
import pytest

from api.main import app
from outreach.store import Store

DEMO = {"X-Tenant-Secret": "sk_demo_sixflow"}


@pytest.fixture
async def client(tmp_path, monkeypatch):
    from agent.budget import Budget
    from api import outreach_routes
    from outreach import receptionist as outreach_routes_mod
    app.state.store = Store(str(tmp_path / "o.sqlite3"))
    app.state.store.create_tenant("Six Flow Nursing", tenant_id="tn_demo", secret="sk_demo_sixflow",
                                  brand={"company": "Six Flow Nursing", "agent_name": "Sarah"})
    app.state.budget = Budget(path=str(tmp_path / "spend.json"))
    outreach_routes.limiter.__init__()
    monkeypatch.setattr(outreach_routes, "run_receptionist", _fast_receptionist(outreach_routes.run_receptionist))
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://t") as c:
        yield c


def _fast_receptionist(orig):
    async def inner(store, lead_id, providers, events, budget, *, run_id, wait_s=None):
        return await orig(store, lead_id, providers, events, budget, run_id=run_id, wait_s=0.01)
    return inner


async def _key(client):
    return (await client.get("/v1/demo-key")).json()["public_key"]


async def _wait_lead(client, lead_id, statuses=("done", "escalated", "failed")):
    for _ in range(300):
        l = (await client.get(f"/v1/leads/{lead_id}")).json()
        if l["status"] in statuses:
            return l
        await asyncio.sleep(0.02)
    raise AssertionError("lead never finished: " + json.dumps(l))


async def test_widget_lead_runs_receptionist_and_reports_status(client):
    key = await _key(client)
    r = await client.post("/v1/leads", json={"key": key, "name": "Jane Doe", "phone": "+1 (555) 010-0001", "message": "ICU days"},
                          headers={"Origin": "https://sixflow.example"})
    assert r.status_code == 200, r.text
    assert r.headers["access-control-allow-origin"] == "https://sixflow.example"
    body = r.json()
    assert body["status"] == "received" and body["agent_name"] == "Sarah" and body["run_id"].startswith("run_")
    lead = await _wait_lead(client, body["id"])
    assert lead["status"] in {"done", "escalated"} and set(lead) == {"id", "status", "created_at", "updated_at", "outcome", "run_id"}
    full = (await client.get("/v1/tenants/tn_demo/leads", headers=DEMO)).json()["leads"][0]
    assert full["phone"] == "+15550100001" and full["call_id"].startswith("call_mock_") and full["sms_sid"].startswith("SMmock")
    assert (await client.get("/budget")).json()["spent"] == 0.0


async def test_public_lead_rejections(client):
    key = await _key(client)
    assert (await client.post("/v1/leads", json={"key": "pk_nope", "phone": "+15550100002"})).status_code == 401
    assert (await client.post("/v1/leads", json={"key": key, "phone": "12"})).status_code == 422
    hp = await client.post("/v1/leads", json={"key": key, "phone": "+15550100002", "website": "http://spam"})
    assert hp.json()["id"] == "ld_ignored" and (await client.get("/v1/tenants/tn_demo/leads", headers=DEMO)).json()["leads"] == []
    await client.patch("/v1/tenants/tn_demo", json={"origins": ["sixflow.example"]}, headers=DEMO)
    assert (await client.post("/v1/leads", json={"key": key, "phone": "+15550100002"}, headers={"Origin": "https://evil.example"})).status_code == 403
    assert (await client.post("/v1/leads", json={"key": key, "phone": "+15550100002"}, headers={"Origin": "https://www.sixflow.example"})).status_code == 200
    assert (await client.options("/v1/leads", headers={"Origin": "https://x"})).headers["access-control-allow-methods"].startswith("POST")


async def test_public_lead_rate_limits(client):
    key = await _key(client)
    for i in range(2):
        assert (await client.post("/v1/leads", json={"key": key, "phone": "+15550100003"})).status_code == 200
    assert (await client.post("/v1/leads", json={"key": key, "phone": "+15550100003"})).status_code == 429  # same number
    for i in range(3):
        await client.post("/v1/leads", json={"key": key, "phone": f"+1555010001{i}"})
    assert (await client.post("/v1/leads", json={"key": key, "phone": "+15550100099"})).status_code == 429  # per-ip cap of 5


async def test_tenant_auth_and_snippet(client):
    assert (await client.get("/v1/tenants/tn_demo")).status_code == 401
    assert (await client.get("/v1/tenants/tn_demo", headers={"X-Tenant-Secret": "wrong"})).status_code == 401
    t = (await client.get("/v1/tenants/tn_demo", headers=DEMO)).json()
    assert t["snippet"].startswith('<script src="http://t/static/outreach.js" data-key="pk_') and "secret" not in json.dumps(t)
    n = await client.post("/v1/tenants", json={"name": "Acme Dental", "origins": ["acme.example"], "agent_name": "Max"})
    assert n.status_code == 200 and n.json()["secret_key"].startswith("sk_")
    assert (await client.get(f"/v1/tenants/{n.json()['id']}", headers={"X-Tenant-Secret": n.json()["secret_key"]})).status_code == 200


async def test_admin_key_gates_tenant_creation(client, monkeypatch):
    monkeypatch.setenv("ADMIN_KEY", "adm")
    assert (await client.post("/v1/tenants", json={"name": "X Corp"})).status_code == 401
    assert (await client.post("/v1/tenants", json={"name": "X Corp"}, headers={"X-Admin-Key": "adm"})).status_code == 200


async def test_flow_compile_edit_test_restore(client):
    assert (await client.get("/v1/tenants/tn_demo/flow", headers=DEMO)).json()["flow"] is None
    assert (await client.post("/v1/tenants/tn_demo/flow/edit", json={"instruction": "x y z"}, headers=DEMO)).status_code == 409
    f = (await client.post("/v1/tenants/tn_demo/flow/compile", json={"description": "Call back nursing leads and ask about pricing"}, headers=DEMO)).json()
    assert f["version"] == 1 and f["issues"] == [] and "ask_budget" in f["graph"]["nodes"]
    e = (await client.post("/v1/tenants/tn_demo/flow/edit", json={"instruction": "remove the time check"}, headers=DEMO)).json()
    assert e["version"] == 2 and "ask_moment" not in e["graph"]["nodes"] and e["issues"] == []
    t = (await client.post("/v1/tenants/tn_demo/flow/test", json={}, headers=DEMO)).json()
    assert t["result"]["passed"] and t["flow_version"] == 2 and len(t["result"]["results"]) == 4
    one = (await client.post("/v1/tenants/tn_demo/flow/test", json={"persona": "busy"}, headers=DEMO)).json()
    assert one["result"]["single"]["outcome"] in {"booked", "ended", "escalated"}
    custom = (await client.post("/v1/tenants/tn_demo/flow/test", json={"answers": {"wants_booking": "no"}}, headers=DEMO)).json()
    assert custom["result"]["single"]["visited"][-1] == "end_soft"
    v1 = (await client.get("/v1/tenants/tn_demo/flow/version/1", headers=DEMO)).json()
    r = (await client.put("/v1/tenants/tn_demo/flow", json={"graph": v1["graph"]}, headers=DEMO)).json()
    assert r["version"] == 3 and "ask_moment" in r["graph"]["nodes"]
    bad = await client.put("/v1/tenants/tn_demo/flow", json={"graph": {"start": "a", "nodes": {"a": {"type": "say", "text": "x"}}}}, headers=DEMO)
    assert bad.status_code == 422 and "dead end" in bad.json()["detail"]
    assert len((await client.get("/v1/tenants/tn_demo/flow", headers=DEMO)).json()["versions"]) == 3


async def test_receptionist_uses_flow_and_escalates_to_second_call(client, monkeypatch):
    await client.post("/v1/tenants/tn_demo/flow/compile", json={"description": "Call leads"}, headers=DEMO)
    key = await _key(client)
    # Force the mock outcome to escalate by making the eager persona answer unexpectedly.
    from outreach import simulator
    monkeypatch.setitem(simulator.PERSONAS["eager"], "answers", {"has_time": "yes", "wants_booking": "what does it cost"})
    body = (await client.post("/v1/leads", json={"key": key, "name": "Ann", "phone": "+15550100077"})).json()
    lead = await _wait_lead(client, body["id"])
    assert lead["status"] == "escalated"
    leads = (await client.get("/v1/tenants/tn_demo/leads", headers=DEMO)).json()["leads"]
    child = next(l for l in leads if l["parent_id"] == body["id"])
    assert child["status"] == "queued_second_call" and child["phone"] == "+15550100077"
    run = (await client.get(f"/runs/{body['run_id']}")).json()
    assert run["status"] == "completed"


async def test_retell_webhook_verifies_signature_and_records_outcome(client, monkeypatch):
    key = await _key(client)
    body = (await client.post("/v1/leads", json={"key": key, "phone": "+15550100088"})).json()
    await _wait_lead(client, body["id"])
    call_id = (await client.get("/v1/tenants/tn_demo/leads", headers=DEMO)).json()["leads"][0]["call_id"]
    monkeypatch.setenv("RETELL_WEBHOOK_SECRET", "whsec")
    payload = json.dumps({"event": "call_analyzed", "call": {"call_id": call_id, "call_analysis": {
        "call_summary": "Caller asked about visa sponsorship; needs a second call with a specialist.", "user_sentiment": "Positive", "call_successful": True}}}).encode()
    assert (await client.post("/v1/webhooks/retell", content=payload, headers={"content-type": "application/json", "x-retell-signature": "bad"})).status_code == 401
    sig = hmac.new(b"whsec", payload, hashlib.sha256).hexdigest()
    r = await client.post("/v1/webhooks/retell", content=payload, headers={"content-type": "application/json", "x-retell-signature": sig})
    assert r.json() == {"ok": True, "matched": True, "event": "call_analyzed"}
    leads = (await client.get("/v1/tenants/tn_demo/leads", headers=DEMO)).json()["leads"]
    parent = next(l for l in leads if l["id"] == body["id"])
    assert parent["status"] == "escalated" and parent["outcome"]["simulated"] is False
    assert any(l["parent_id"] == body["id"] for l in leads)
    unknown = json.dumps({"event": "call_ended", "call": {"call_id": "nope"}}).encode()
    sig = hmac.new(b"whsec", unknown, hashlib.sha256).hexdigest()
    assert (await client.post("/v1/webhooks/retell", content=unknown, headers={"content-type": "application/json", "x-retell-signature": sig})).json()["matched"] is False


async def test_pages_served(client):
    for p in ("/outreach", "/demo-site", "/static/outreach.js", "/static/workbench.js"):
        assert (await client.get(p)).status_code == 200
