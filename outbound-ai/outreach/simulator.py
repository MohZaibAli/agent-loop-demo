"""Test mode: walk a flow with a scripted caller persona and report what happened."""
from __future__ import annotations

from typing import Any

from outreach.flow import validate

PERSONAS: dict[str, dict[str, Any]] = {
    "eager": {"label": "Eager lead, books right away",
              "answers": {"has_time": "yes", "need": "ICU day shifts near Denver", "wants_booking": "yes", "slot": "tomorrow 10am",
                          "budget": "around 5k", "which_shift_do_you": "days"}},
    "busy": {"label": "Busy, wants a callback",
             "answers": {"has_time": "no", "callback_slot": "friday 3pm", "need": "a quick overview", "budget": "not yet",
                         "wants_booking": "yes", "slot": "friday 3pm", "which_shift_do_you": "days"}},
    "hesitant": {"label": "Not ready, declines booking",
                 "answers": {"has_time": "yes", "need": "just browsing", "wants_booking": "no", "budget": "not sure", "which_shift_do_you": "nights"}},
    "unclear": {"label": "Gives unexpected answers",
                "answers": {"has_time": "maybe", "need": "um", "wants_booking": "what does it cost", "budget": "depends", "which_shift_do_you": "any"}},
}
MAX_TURNS = 40


def simulate(flow: dict[str, Any], persona: str | dict[str, Any] = "eager") -> dict[str, Any]:
    p = PERSONAS.get(persona, persona) if isinstance(persona, str) else persona
    answers: dict[str, str] = {k: str(v) for k, v in (p.get("answers") or {}).items()}
    lint = validate(flow)
    turns: list[dict[str, Any]] = []
    vars_: dict[str, str] = {}
    visited: list[str] = []
    cur = flow.get("start")
    outcome, reason = "incomplete", ""
    for _ in range(MAX_TURNS):
        node = flow["nodes"].get(cur)
        if node is None:
            outcome, reason = "error", f"missing node '{cur}'"
            break
        visited.append(cur)
        t = node["type"]
        if t == "say":
            turns.append({"node": cur, "agent": node["text"]})
            cur = node.get("next")
        elif t in {"ask", "book"}:
            ans = answers.get(node.get("var", ""), "")
            if not ans:
                ans = "(no answer)"
            vars_[node["var"]] = ans.lower()
            turns.append({"node": cur, "agent": node["text"], "caller": ans})
            cur = node.get("next")
        elif t == "branch":
            val = vars_.get(node.get("var", ""), "")
            first = val.split()[0] if val else ""
            nxt = next((c["next"] for c in node.get("cases", []) if c["value"] == first), None)
            took = "case"
            if nxt is None:
                nxt, took = node.get("default"), "default"
            turns.append({"node": cur, "decision": f"{node.get('var')}={val or '∅'} → {took} → {nxt}"})
            cur = nxt
        elif t == "escalate":
            turns.append({"node": cur, "agent": node.get("text", ""), "escalate": node.get("mode")})
            outcome, reason = "escalated", node.get("mode", "")
            break
        elif t == "end":
            turns.append({"node": cur, "agent": node["text"]})
            outcome = "booked" if any(k in vars_ for k in ("slot", "callback_slot")) else "ended"
            break
        if not cur:
            outcome, reason = "dead_end", f"nothing after '{visited[-1]}'"
            break
    else:
        outcome, reason = "loop", "exceeded max turns"
    issues = list(lint)
    if outcome in {"dead_end", "error", "loop"}:
        issues.insert(0, f"{outcome}: {reason}")
    unanswered = [t["node"] for t in turns if t.get("caller") == "(no answer)"]
    if unanswered:
        issues.append("persona had no answer for: " + ", ".join(unanswered) + " (the branch below took its default)")
    return {"persona": p.get("label", "custom"), "outcome": outcome, "reason": reason, "turns": turns,
            "visited": visited, "variables": vars_, "issues": issues, "passed": not issues and outcome in {"booked", "ended", "escalated"}}


def run_suite(flow: dict[str, Any]) -> dict[str, Any]:
    results = {name: simulate(flow, name) for name in PERSONAS}
    return {"passed": all(r["passed"] for r in results.values()), "results": results,
            "coverage": sorted({n for r in results.values() for n in r["visited"]}),
            "unvisited": sorted(set(flow["nodes"]) - {n for r in results.values() for n in r["visited"]})}
