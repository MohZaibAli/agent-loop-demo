"""Call-flow graph: the single structure the compiler emits, the chart draws and the simulator walks.

Node types (kept deliberately small):
  say      -> speak `text`, go to `next`
  ask      -> speak `text`, store the caller's answer in `var`, go to `next`
  branch   -> look at `var`, pick `cases[value]` else `default`
  book     -> offer/confirm a time (`text`), store in `var`, go to `next`
  escalate -> hand off: `mode` is "second_call" (schedule a follow-up call) or "human"; ends the call
  end      -> speak `text` and hang up
"""
from __future__ import annotations

from typing import Any

NODE_TYPES = {"say", "ask", "branch", "book", "escalate", "end"}
TERMINAL = {"escalate", "end"}
MAX_NODES = 60

FLOW_JSON_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "name": {"type": "string"},
        "start": {"type": "string"},
        "nodes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "type": {"type": "string", "enum": sorted(NODE_TYPES)},
                    "text": {"type": "string"},
                    "var": {"type": "string"},
                    "next": {"type": "string"},
                    "default": {"type": "string"},
                    "mode": {"type": "string", "enum": ["second_call", "human"]},
                    "cases": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {"value": {"type": "string"}, "next": {"type": "string"}},
                            "required": ["value", "next"],
                            "additionalProperties": False,
                        },
                    },
                },
                "required": ["id", "type", "text", "var", "next", "default", "mode", "cases"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["name", "start", "nodes"],
    "additionalProperties": False,
}


class FlowError(ValueError):
    pass


def normalize(raw: dict[str, Any]) -> dict[str, Any]:
    """Accept either list-form nodes (LLM output) or dict-form and return the canonical dict form."""
    nodes_in = raw.get("nodes") or []
    if isinstance(nodes_in, dict):
        nodes_in = [{"id": k, **v} for k, v in nodes_in.items()]
    nodes: dict[str, dict[str, Any]] = {}
    for n in nodes_in:
        nid = str(n.get("id", "")).strip()
        if not nid:
            raise FlowError("node without id")
        node = {"type": n.get("type"), "text": (n.get("text") or "").strip()}
        for k in ("var", "next", "default", "mode"):
            if n.get(k):
                node[k] = str(n[k]).strip()
        cases = n.get("cases") or []
        if isinstance(cases, dict):
            cases = [{"value": k, "next": v} for k, v in cases.items()]
        if cases:
            node["cases"] = [{"value": str(c["value"]).strip().lower(), "next": str(c["next"]).strip()} for c in cases]
        nodes[nid] = node
    return {"name": (raw.get("name") or "Call flow").strip(), "start": str(raw.get("start") or "").strip(), "nodes": nodes}


def validate(flow: dict[str, Any]) -> list[str]:
    """Return a list of problems (empty means valid). Problems are plain sentences for the UI."""
    issues: list[str] = []
    nodes = flow.get("nodes", {})
    if not nodes:
        return ["flow has no nodes"]
    if len(nodes) > MAX_NODES:
        issues.append(f"flow has {len(nodes)} nodes; maximum is {MAX_NODES}")
    if flow.get("start") not in nodes:
        issues.append(f"start node '{flow.get('start')}' does not exist")
    for nid, n in nodes.items():
        t = n.get("type")
        if t not in NODE_TYPES:
            issues.append(f"{nid}: unknown type '{t}'")
            continue
        if t in {"say", "ask", "book", "end"} and not n.get("text"):
            issues.append(f"{nid}: {t} node has no text")
        if t in {"ask", "book"} and not n.get("var"):
            issues.append(f"{nid}: {t} node stores no variable")
        if t in {"say", "ask", "book"}:
            if not n.get("next"):
                issues.append(f"{nid}: dead end ({t} node has no next)")
            elif n["next"] not in nodes:
                issues.append(f"{nid}: next points to missing node '{n['next']}'")
        if t == "branch":
            if not n.get("var"):
                issues.append(f"{nid}: branch has no variable to look at")
            if not n.get("cases"):
                issues.append(f"{nid}: branch has no cases")
            for c in n.get("cases", []):
                if c["next"] not in nodes:
                    issues.append(f"{nid}: case '{c['value']}' points to missing node '{c['next']}'")
            if not n.get("default"):
                issues.append(f"{nid}: branch has no default path (an unexpected answer would strand the caller)")
            elif n["default"] not in nodes:
                issues.append(f"{nid}: default points to missing node '{n['default']}'")
        if t == "escalate" and n.get("mode") not in {"second_call", "human"}:
            issues.append(f"{nid}: escalate needs mode second_call or human")
    reach = reachable(flow)
    for nid in nodes:
        if nid not in reach:
            issues.append(f"{nid}: unreachable from start")
    if not any(nodes[n]["type"] in TERMINAL for n in reach):
        issues.append("no reachable end or escalate node: the call could never finish")
    return issues


def successors(node: dict[str, Any]) -> list[tuple[str, str]]:
    """(label, target) pairs leaving a node."""
    out: list[tuple[str, str]] = []
    if node.get("next"):
        out.append(("", node["next"]))
    for c in node.get("cases", []):
        out.append((c["value"], c["next"]))
    if node.get("default"):
        out.append(("else", node["default"]))
    return out


def reachable(flow: dict[str, Any]) -> set[str]:
    nodes = flow["nodes"]
    seen: set[str] = set()
    stack = [flow.get("start")]
    while stack:
        cur = stack.pop()
        if not cur or cur in seen or cur not in nodes:
            continue
        seen.add(cur)
        stack.extend(t for _, t in successors(nodes[cur]))
    return seen


def to_prompt(flow: dict[str, Any], brand: dict[str, str]) -> str:
    """Render the flow as the call script the voice agent receives as a dynamic variable."""
    lines = [f"You are {brand.get('agent_name', 'the receptionist')} calling on behalf of {brand.get('company', 'the company')}.",
             "Follow this call flow. Keep each turn short and natural.", ""]
    order = _walk_order(flow)
    for nid in order:
        n = flow["nodes"][nid]
        t = n["type"]
        if t == "say":
            lines.append(f"[{nid}] Say: {n['text']}")
        elif t == "ask":
            lines.append(f"[{nid}] Ask: {n['text']} (remember the answer as {n['var']})")
        elif t == "book":
            lines.append(f"[{nid}] Book: {n['text']} (remember the slot as {n['var']})")
        elif t == "branch":
            opts = ", ".join(f"if {n['var']} is '{c['value']}' go to [{c['next']}]" for c in n.get("cases", []))
            lines.append(f"[{nid}] Decide: {opts}; otherwise go to [{n.get('default')}]")
        elif t == "escalate":
            what = "schedule a second call with a specialist" if n.get("mode") == "second_call" else "transfer to a human"
            lines.append(f"[{nid}] If you reach here: {n.get('text') or 'explain the next step'} then {what} and end the call.")
        elif t == "end":
            lines.append(f"[{nid}] End: {n['text']}")
    return "\n".join(lines)


def _walk_order(flow: dict[str, Any]) -> list[str]:
    order: list[str] = []
    seen: set[str] = set()
    queue = [flow["start"]]
    while queue:
        cur = queue.pop(0)
        if cur in seen or cur not in flow["nodes"]:
            continue
        seen.add(cur)
        order.append(cur)
        queue.extend(t for _, t in successors(flow["nodes"][cur]))
    return order
