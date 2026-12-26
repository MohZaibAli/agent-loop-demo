"""Lead -> SMS -> short wait -> AI call (flow as script) -> status. Escalation schedules a second call."""
from __future__ import annotations

import asyncio
import os
from typing import Any

from agent.budget import Budget
from agent.events import EventLog
from agent.providers import Providers
from outreach.flow import to_prompt
from outreach.simulator import simulate
from outreach.store import Store

CALLBACK_WAIT_MOCK = float(os.environ.get("OUTREACH_WAIT_MOCK", "2"))
CALLBACK_WAIT_REAL = float(os.environ.get("OUTREACH_WAIT_SECONDS", "15"))
RING_MOCK = float(os.environ.get("OUTREACH_RING_MOCK", "3"))  # how long the simulated call "rings" before the outcome


async def run_receptionist(store: Store, lead_id: str, providers: Providers, events: EventLog, budget: Budget, *,
                           run_id: str, wait_s: float | None = None) -> dict[str, Any]:
    lead = store.lead(lead_id)
    tenant = store.tenant(lead["tenant_id"])
    flow = store.flow(tenant["id"])
    brand = tenant["brand"]
    mode = "MOCK" if providers.mock else "LIVE"
    delay = (CALLBACK_WAIT_MOCK if providers.mock else CALLBACK_WAIT_REAL) if wait_s is None else wait_s
    variables = {
        "first_name": lead["name"].split()[0] if lead["name"] else "there",
        "job_title": "website lead", "current_job_description": lead["message"][:300] or "contacted us via the website",
        "new_job_opportunity": brand.get("offer", f"what you asked {brand.get('company')} about"),
        "company": brand.get("company", ""), "agent_name": brand.get("agent_name", "Sarah"),
        "call_script": to_prompt(flow["graph"], brand) if flow else "",
    }
    cost = reserved = 0.0
    try:
        if not providers.mock:
            ok, reason = budget.reserve(budget.estimate_lead())
            if not ok:
                raise RuntimeError(reason)
            reserved = budget.estimate_lead()
        events.emit("step_start", "FETCH_LEAD", run_id=run_id, mode=mode, lead_id=lead_id, tenant=tenant["name"])
        events.emit("step_payload", "FETCH_LEAD", lead={k: lead[k] for k in ("id", "name", "phone", "email", "message", "page")},
                    flow_version=flow["version"] if flow else None)
        events.emit("step_complete", "FETCH_LEAD")

        events.emit("step_start", "SEND_SMS", provider=providers.sms.name, to=lead["phone"])
        sms = await providers.sms.send_sms(lead["phone"], variables)
        c = 0.0 if sms.mock else sms.price_usd
        cost += c
        store.update_lead(lead_id, status="sms_sent", sms_sid=sms.sid)
        events.emit("step_payload", "SEND_SMS", sms=sms.to_dict())
        events.emit("step_complete", "SEND_SMS", sid=sms.sid, status=sms.status, cost_usd=c)

        events.emit("step_start", "WAIT", seconds=delay)
        elapsed = 0.0
        while elapsed < delay:
            step = min(1.0, delay - elapsed)
            await asyncio.sleep(step)
            elapsed += step
            events.emit("step_payload", "WAIT", elapsed_s=round(elapsed, 1), total_s=delay)
        events.emit("step_complete", "WAIT", waited_s=delay)

        events.emit("step_start", "RETELL_CALL", provider=providers.calls.name, to=lead["phone"])
        store.update_lead(lead_id, status="calling")
        call = await providers.calls.create_call(lead["phone"], variables)
        c = 0.0 if call.mock else budget.call_cost()
        cost += c
        events.emit("step_payload", "RETELL_CALL", request=call.request, response=call.response)
        events.emit("step_complete", "RETELL_CALL", call_id=call.call_id, call_status=call.call_status, cost_usd=c)
        if call.mock and RING_MOCK > 0:
            # A real call stays "calling" until Retell's webhook reports it. Give the simulated one a ring too.
            events.emit("step_start", "RINGING", seconds=RING_MOCK)
            await asyncio.sleep(RING_MOCK)
            events.emit("step_complete", "RINGING", rang_s=RING_MOCK)

        # Outcome. Mock: simulate the flow with the "eager" persona so the demo shows a full conversation.
        # Live: the Retell webhook (/v1/webhooks/retell) fills this in when the call is analysed.
        events.emit("step_start", "OUTCOME", source="simulated" if call.mock else "retell_webhook")
        if call.mock and flow:
            sim = simulate(flow["graph"], "eager")
            outcome = {"result": sim["outcome"], "turns": sim["turns"], "variables": sim["variables"], "simulated": True}
            status = "escalated" if sim["outcome"] == "escalated" else "done"
        elif call.mock:
            outcome, status = {"result": "ended", "simulated": True, "note": "no flow compiled yet; default script used"}, "done"
        else:
            outcome, status = {"result": "pending", "simulated": False}, "calling"
        store.update_lead(lead_id, status=status, call_id=call.call_id, outcome=outcome)
        events.emit("step_payload", "OUTCOME", outcome=outcome)
        events.emit("step_complete", "OUTCOME", status=status)

        if status == "escalated":
            child = schedule_second_call(store, lead_id, reason=outcome.get("result", "escalated"))
            events.emit("step_start", "SECOND_CALL", child_lead_id=child["id"])
            events.emit("step_complete", "SECOND_CALL", child_lead_id=child["id"], status=child["status"])
        result = {"status": "completed", "lead_status": status, "cost_usd": round(cost, 6), "call_id": call.call_id}
    except Exception as exc:  # noqa: BLE001
        store.update_lead(lead_id, status="failed", outcome={"error": str(exc)})
        events.emit("step_error", None, error=f"{type(exc).__name__}: {exc}")
        result = {"status": "failed", "lead_status": "failed", "cost_usd": round(cost, 6), "error": str(exc)}
    if reserved:
        budget.settle(reserved, cost)
    events.emit("run_finished", run_id=run_id, mode=mode, **result)
    return result


def schedule_second_call(store: Store, lead_id: str, reason: str) -> dict[str, Any]:
    """Create a follow-up lead so a specialist call is placed. The follow-up is queued, not auto-dialed."""
    lead = store.lead(lead_id)
    return store.create_lead(lead["tenant_id"], name=lead["name"], phone=lead["phone"], email=lead["email"],
                             message=f"Second call requested: {reason}. Original: {lead['message']}"[:500],
                             origin=lead["origin"], page=lead["page"], status="queued_second_call", parent_id=lead_id)
