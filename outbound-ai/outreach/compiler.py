"""Natural language -> call flow. `ClaudeCompiler` uses the Anthropic SDK with structured output;
`MockCompiler` is deterministic and runs everywhere (tests, CI, demo without a key)."""
from __future__ import annotations

import json
import os
import re
from typing import Any

from outreach.flow import FLOW_JSON_SCHEMA, FlowError, normalize, validate

SYSTEM = """You design call flows for an AI phone receptionist that calls back website leads seconds after they
submit a contact form. The receptionist's job is to turn a hot lead into a booked next step.

Produce a flow graph. Rules:
- Start with a warm, specific greeting that names the company and why you are calling (they just reached out).
- Ask one thing at a time. Short sentences a person would say out loud. No jargon.
- Every `ask` must be followed by a `branch` on its variable with a `default`.
- Give the caller a way to say no gracefully, and an `escalate` node (mode second_call) for anything the
  receptionist cannot settle on this call, phrased as "I'll have a specialist call you back".
- Finish with an `end` node that confirms what happens next.
- Keep it to 6-14 nodes. Node ids are short snake_case. Unused fields are empty strings or empty arrays.
- `cases[].value` are lowercase single words the caller's answer is classified into (yes, no, morning, later...).
When editing an existing flow, change only what the instruction asks and keep every other node intact."""

MODEL = os.environ.get("NLP_MODEL", "claude-opus-5-5")


def _normalize_and_check(raw: dict[str, Any]) -> dict[str, Any]:
    flow = normalize(raw)
    problems = validate(flow)
    if problems:
        raise FlowError("; ".join(problems))
    return flow


class ClaudeCompiler:
    name = "claude"

    def __init__(self, client=None):
        import anthropic

        self._client = client or anthropic.AsyncAnthropic()

    async def compile(self, description: str, brand: dict[str, str]) -> dict[str, Any]:
        prompt = (f"Company: {brand.get('company')}. Receptionist name: {brand.get('agent_name')}.\n"
                  f"What the business owner wants the call to do:\n{description}")
        return await self._ask(prompt)

    async def edit(self, flow: dict[str, Any], instruction: str, brand: dict[str, str]) -> dict[str, Any]:
        prompt = (f"Company: {brand.get('company')}. Receptionist name: {brand.get('agent_name')}.\n"
                  f"Current flow (JSON):\n{json.dumps(flow)}\n\nInstruction: {instruction}")
        return await self._ask(prompt)

    async def _ask(self, prompt: str) -> dict[str, Any]:
        resp = await self._client.messages.create(
            model=MODEL, max_tokens=16000, system=SYSTEM,
            messages=[{"role": "user", "content": prompt}],
            output_config={"format": {"type": "json_schema", "schema": FLOW_JSON_SCHEMA}},
        )
        if resp.stop_reason == "refusal":
            raise FlowError("the model declined to produce a flow for this description")
        text = next(b.text for b in resp.content if b.type == "text")
        return _normalize_and_check(json.loads(text))


class MockCompiler:
    """Builds a sensible receptionist flow from a few keywords. Deterministic, so tests and demos are stable."""

    name = "mock"

    async def compile(self, description: str, brand: dict[str, str]) -> dict[str, Any]:
        d = description.lower()
        company = brand.get("company", "our team")
        agent = brand.get("agent_name", "Sarah")
        offer = _extract_offer(description) or "what you asked about"
        nodes: dict[str, Any] = {
            "greet": {"type": "say", "text": f"Hi, this is {agent} from {company}. You just reached out on our website, so I'm calling right back. Is now a good moment?", "next": "ask_moment"},
            "ask_moment": {"type": "ask", "text": "Do you have two minutes?", "var": "has_time", "next": "branch_moment"},
            "branch_moment": {"type": "branch", "var": "has_time", "cases": [{"value": "yes", "next": "ask_need"}, {"value": "no", "next": "book_later"}], "default": "ask_need"},
            "ask_need": {"type": "ask", "text": f"Great. Tell me a little about {offer} so I can point you to the right person.", "var": "need", "next": "ask_book"},
            "ask_book": {"type": "ask", "text": "Would you like to book a time with a specialist this week?", "var": "wants_booking", "next": "branch_book"},
            "branch_book": {"type": "branch", "var": "wants_booking", "cases": [{"value": "yes", "next": "book"}, {"value": "no", "next": "end_soft"}], "default": "escalate"},
            "book": {"type": "book", "text": "I have tomorrow at 10am or Thursday at 2pm. Which works better?", "var": "slot", "next": "end_booked"},
            "book_later": {"type": "book", "text": "No problem. When is a better time for me to call you back?", "var": "callback_slot", "next": "end_callback"},
            "end_booked": {"type": "end", "text": "You're booked. You'll get a text confirmation in a moment. Thanks for reaching out, talk soon."},
            "end_callback": {"type": "end", "text": "Perfect, I'll call you then. Have a good one."},
            "end_soft": {"type": "end", "text": "Totally fine. I'll text you a link in case you change your mind. Thanks for your time."},
            "escalate": {"type": "escalate", "mode": "second_call", "text": "That's a question for one of our specialists. I'll have them call you back today."},
        }
        if "price" in d or "pricing" in d or "quote" in d:
            nodes["ask_need"]["next"] = "ask_budget"
            nodes["ask_budget"] = {"type": "ask", "text": "Do you have a budget range in mind, or would you rather hear our starting prices?", "var": "budget", "next": "ask_book"}
        if "human" in d or "transfer" in d:
            nodes["escalate"] = {"type": "escalate", "mode": "human", "text": "Let me get a team member on the line for you."}
        return _normalize_and_check({"name": _flow_name(description), "start": "greet", "nodes": nodes})

    async def edit(self, flow: dict[str, Any], instruction: str, brand: dict[str, str]) -> dict[str, Any]:
        """A handful of deterministic edits so the NL-edit loop is testable without a model."""
        f = json.loads(json.dumps(flow))
        ins = instruction.lower().strip()
        nodes = f["nodes"]
        m = re.search(r"(?:rename|call the flow|name it)\s+['\"]?([^'\"]+?)['\"]?$", ins)
        if m:
            f["name"] = m.group(1).strip().title()
        m = re.search(r"change (\w+)(?:'s)? text to[:\s]+['\"]?(.+?)['\"]?$", instruction, re.I)
        if m and m.group(1) in nodes:
            nodes[m.group(1)]["text"] = m.group(2).strip()
        if "remove the time check" in ins or "skip the time check" in ins or "don't ask if now is a good" in ins:
            for nid in ("ask_moment", "branch_moment", "book_later", "end_callback"):
                nodes.pop(nid, None)
            if "greet" in nodes:
                nodes["greet"]["text"] = nodes["greet"]["text"].replace(" Is now a good moment?", "")
                nodes["greet"]["next"] = "ask_need" if "ask_need" in nodes else f["start"]
        m = re.search(r"add (?:an? )?(?:question|ask)[:\s]+['\"]?(.+?)['\"]?\s+(?:after|before)\s+(\w+)", instruction, re.I)
        if m:
            text, anchor = m.group(1).strip(), m.group(2)
            if anchor in nodes:
                nid = "ask_" + re.sub(r"[^a-z0-9]+", "_", text.lower())[:18].strip("_")
                var = nid.replace("ask_", "")
                if "after" in ins:
                    nodes[nid] = {"type": "ask", "text": text, "var": var, "next": nodes[anchor].get("next", f["start"])}
                    nodes[anchor]["next"] = nid
                else:
                    nodes[nid] = {"type": "ask", "text": text, "var": var, "next": anchor}
                    for other in nodes.values():
                        if other.get("next") == anchor and other is not nodes[nid]:
                            other["next"] = nid
                    for other in nodes.values():
                        for c in other.get("cases", []):
                            if c["next"] == anchor:
                                c["next"] = nid
                        if other.get("default") == anchor:
                            other["default"] = nid
                    if f["start"] == anchor:
                        f["start"] = nid
        if "transfer to a human" in ins or "escalate to a human" in ins:
            for n in nodes.values():
                if n["type"] == "escalate":
                    n["mode"] = "human"
                    n["text"] = "Let me get a team member on the line for you."
        if "second call" in ins or "specialist call back" in ins:
            for n in nodes.values():
                if n["type"] == "escalate":
                    n["mode"] = "second_call"
                    n["text"] = "I'll have a specialist call you back today."
        m = re.search(r"default (?:of|for) (\w+) (?:should )?(?:go|goes) to (\w+)", ins)
        if m and m.group(1) in nodes and m.group(2) in nodes:
            nodes[m.group(1)]["default"] = m.group(2)
        return _normalize_and_check(f)


def _extract_offer(description: str) -> str:
    m = re.search(r"(?:about|for|regarding)\s+([^.]{4,60})", description, re.I)
    return m.group(1).strip() if m else ""


def _flow_name(description: str) -> str:
    words = re.findall(r"[a-zA-Z]+", description)[:4]
    return (" ".join(words).title() or "Call") + " Flow"


def make_compiler():
    """Claude when NLP_PROVIDER=claude and a key exists, mock otherwise. Never guesses."""
    if os.environ.get("NLP_PROVIDER", "mock").lower() == "claude" and os.environ.get("ANTHROPIC_API_KEY"):
        return ClaudeCompiler()
    return MockCompiler()
