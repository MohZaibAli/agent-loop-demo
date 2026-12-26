import json

import pytest

from outreach.compiler import MockCompiler, FlowError
from outreach.flow import normalize, reachable, to_prompt, validate
from outreach.security import RateLimiter, normalize_phone, origin_allowed, sanitize
from outreach.simulator import PERSONAS, run_suite, simulate
from outreach.store import Store

BRAND = {"company": "Six Flow Nursing", "agent_name": "Sarah"}


async def test_mock_compiler_builds_valid_flow():
    g = await MockCompiler().compile("Call nursing leads about ICU contracts and ask about pricing", BRAND)
    assert validate(g) == []
    assert g["start"] == "greet" and "Sarah" in g["nodes"]["greet"]["text"]
    assert "ask_budget" in g["nodes"]  # pricing keyword adds a budget question
    assert any(n["type"] == "escalate" and n["mode"] == "second_call" for n in g["nodes"].values())


async def test_mock_compiler_edits_are_validated():
    c = MockCompiler()
    g = await c.compile("Call leads about jobs", BRAND)
    g2 = await c.edit(g, 'add a question "Which shift do you prefer?" after ask_need', BRAND)
    assert validate(g2) == []
    new = [k for k in g2["nodes"] if k.startswith("ask_which")]
    assert new and g2["nodes"]["ask_need"]["next"] == new[0]
    g3 = await c.edit(g2, "remove the time check", BRAND)
    assert "ask_moment" not in g3["nodes"] and validate(g3) == []
    g4 = await c.edit(g3, "transfer to a human instead", BRAND)
    assert all(n["mode"] == "human" for n in g4["nodes"].values() if n["type"] == "escalate")
    g5 = await c.edit(g4, "change greet text to: Hello from the test", BRAND)
    assert g5["nodes"]["greet"]["text"] == "Hello from the test"


def test_validate_catches_dead_ends_and_missing_nodes():
    g = normalize({"name": "x", "start": "a", "nodes": [
        {"id": "a", "type": "ask", "text": "hi?", "var": "v", "next": "b"},
        {"id": "b", "type": "branch", "var": "v", "cases": [{"value": "yes", "next": "zzz"}]},
        {"id": "orphan", "type": "end", "text": "bye"},
    ]})
    issues = validate(g)
    assert any("missing node 'zzz'" in i for i in issues)
    assert any("no default" in i for i in issues)
    assert any("orphan: unreachable" in i for i in issues)
    assert "orphan" not in reachable(g)


def test_normalize_accepts_llm_list_form_and_lowercases_cases():
    g = normalize({"name": "n", "start": "s", "nodes": [
        {"id": "s", "type": "ask", "text": "ok?", "var": "ok", "next": "b", "default": "", "mode": "", "cases": []},
        {"id": "b", "type": "branch", "text": "", "var": "ok", "next": "", "default": "e", "mode": "", "cases": [{"value": "Yes", "next": "e"}]},
        {"id": "e", "type": "end", "text": "bye", "var": "", "next": "", "default": "", "mode": "", "cases": []},
    ]})
    assert g["nodes"]["b"]["cases"][0]["value"] == "yes" and validate(g) == []


async def test_simulator_personas_and_suite():
    g = await MockCompiler().compile("Call leads", BRAND)
    eager = simulate(g, "eager")
    assert eager["outcome"] == "booked" and eager["passed"] and eager["visited"][-1] == "end_booked"
    busy = simulate(g, "busy")
    assert busy["outcome"] == "booked" and "book_later" in busy["visited"]
    unclear = simulate(g, "unclear")
    assert unclear["outcome"] == "escalated"
    suite = run_suite(g)
    assert suite["passed"] and set(suite["results"]) == set(PERSONAS)
    assert suite["unvisited"] == []


def test_simulator_reports_dead_end():
    g = normalize({"name": "x", "start": "a", "nodes": [{"id": "a", "type": "say", "text": "hi", "next": "b"}, {"id": "b", "type": "say", "text": "x"}]})
    r = simulate(g, "eager")
    assert r["outcome"] == "dead_end" and not r["passed"] and r["issues"][0].startswith("dead_end")


async def test_to_prompt_mentions_every_reachable_node():
    g = await MockCompiler().compile("Call leads", BRAND)
    p = to_prompt(g, BRAND)
    assert p.startswith("You are Sarah calling on behalf of Six Flow Nursing")
    for nid in g["nodes"]:
        assert f"[{nid}]" in p


def test_store_round_trip(tmp_path):
    s = Store(str(tmp_path / "o.sqlite3"))
    t = s.create_tenant("Acme", origins=["acme.com"], brand={"agent_name": "Max"})
    assert t["public_key"].startswith("pk_") and t["secret_key"].startswith("sk_")
    assert s.check_secret(t["id"], t["secret_key"]) and not s.check_secret(t["id"], "nope")
    assert s.tenant_by_public_key(t["public_key"])["id"] == t["id"]
    f1 = s.save_flow(t["id"], "desc", {"name": "a", "start": "x", "nodes": {}}, "mock")
    f2 = s.save_flow(t["id"], "desc2", {"name": "b", "start": "x", "nodes": {}}, "mock")
    assert (f1["version"], f2["version"]) == (1, 2) and s.flow(t["id"])["version"] == 2 and s.flow(t["id"], 1)["graph"]["name"] == "a"
    lead = s.create_lead(t["id"], name="Jo", phone="+15550100001", message="hi")
    assert lead["status"] == "received"
    s.update_lead(lead["id"], status="done", outcome={"result": "booked"})
    assert s.lead(lead["id"])["outcome"]["result"] == "booked"
    assert s.leads(t["id"])[0]["id"] == lead["id"]
    assert s.recent_leads_from(t["id"], "+15550100001", "2000-01-01T00:00:00Z") == 1
    s.update_tenant(t["id"], brand={"offer": "x"})
    assert s.tenant(t["id"])["brand"] == {"company": "Acme", "agent_name": "Max", "offer": "x"}


@pytest.mark.parametrize("raw,expected", [
    ("+1 (555) 010-0099", "+15550100099"), ("5550100099", "+15550100099"), ("+44 20 7946 0958", "+442079460958"),
    ("123", None), ("not a phone", None), ("+" + "9" * 16, None),
])
def test_normalize_phone(raw, expected):
    assert normalize_phone(raw) == expected


def test_origin_allowed():
    assert origin_allowed(None, [])
    assert origin_allowed("https://www.acme.com", ["acme.com"])
    assert not origin_allowed("https://evil.com", ["acme.com"])
    assert not origin_allowed(None, ["acme.com"])


def test_rate_limiter():
    rl = RateLimiter(per_key=2, per_tenant=3, window_s=60)
    assert rl.allow("t", "1.1.1.1")[0] and rl.allow("t", "1.1.1.1")[0]
    assert not rl.allow("t", "1.1.1.1")[0]
    assert rl.allow("t", "2.2.2.2")[0]
    assert not rl.allow("t", "3.3.3.3")[0]  # tenant cap


def test_sanitize_strips_control_chars_and_limits():
    assert sanitize("a\x00b\x07c  ", 10) == "abc" and sanitize("x" * 50, 5) == "xxxxx"


async def test_claude_compiler_parses_structured_output_with_fake_client():
    from outreach.compiler import ClaudeCompiler

    g = await MockCompiler().compile("Call leads", BRAND)
    payload = {"name": g["name"], "start": g["start"], "nodes": [{"id": k, "type": v["type"], "text": v.get("text", ""), "var": v.get("var", ""),
                                                                   "next": v.get("next", ""), "default": v.get("default", ""), "mode": v.get("mode", ""),
                                                                   "cases": v.get("cases", [])} for k, v in g["nodes"].items()]}

    class Block:
        type = "text"
        text = json.dumps(payload)

    class Resp:
        stop_reason = "end_turn"
        content = [Block()]

    class Msgs:
        def __init__(self):
            self.calls = []

        async def create(self, **kw):
            self.calls.append(kw)
            return Resp()

    class Client:
        messages = Msgs()

    c = ClaudeCompiler(client=Client())
    out = await c.compile("Call leads about jobs", BRAND)
    assert validate(out) == [] and out["start"] == "greet"
    kw = Client.messages.calls[0]
    assert kw["model"] == "claude-opus-5-5" and kw["output_config"]["format"]["type"] == "json_schema"

    class Refused(Resp):
        stop_reason = "refusal"

    class RefusingMsgs:
        async def create(self, **kw):
            return Refused()

    class RefusingClient:
        messages = RefusingMsgs()

    with pytest.raises(FlowError):
        await ClaudeCompiler(client=RefusingClient()).compile("x" * 20, BRAND)


class _Counting:
    """A live-shaped provider that sends nothing and counts how often it was asked to."""
    def __init__(self, inner):
        self.inner, self.name, self.asked = inner, inner.name, 0

    async def send_sms(self, *a):
        self.asked += 1
        r = await self.inner.send_sms(*a)
        r.mock, r.price_usd = False, 0.0079
        return r

    async def create_call(self, *a):
        self.asked += 1
        r = await self.inner.create_call(*a)
        r.mock = False
        return r


async def _live_lead(tmp_path, ceiling):
    from agent.budget import Budget
    from agent.events import EventLog
    from agent.providers import Providers
    from agent.retell import MockRetellClient
    from agent.twilio_client import MockTwilioClient
    from outreach.receptionist import run_receptionist
    s = Store(str(tmp_path / "o.sqlite3"))
    lead = s.create_lead(s.create_tenant("Acme")["id"], name="Jo", phone="+15550100001", message="hi")
    p = Providers(name="live", sms=_Counting(MockTwilioClient()), calls=_Counting(MockRetellClient()))
    budget = Budget(path=str(tmp_path / "spend.json"), ceiling=ceiling)
    res = await run_receptionist(s, lead["id"], p, EventLog(), budget, run_id="r", wait_s=0)
    return res, p, budget


async def test_the_spend_ceiling_stops_a_live_lead_before_anything_is_sent(tmp_path):
    res, p, budget = await _live_lead(tmp_path, ceiling=0.01)
    assert res["status"] == "failed" and "exceeds remaining" in res["error"]
    assert (p.sms.asked, p.calls.asked) == (0, 0)
    assert budget.spent() == 0.0


async def test_a_live_lead_costs_what_it_cost(tmp_path):
    res, p, budget = await _live_lead(tmp_path, ceiling=5)
    assert res["status"] == "completed", res
    assert (p.sms.asked, p.calls.asked) == (1, 1)
    assert budget.spent() == pytest.approx(res["cost_usd"]) and res["cost_usd"] == pytest.approx(0.4279)
