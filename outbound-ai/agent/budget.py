"""Global spend guard persisted to SPEND_FILE under a file lock.

The calling engine shares this file and its format: {"spent": 1.23}, with a lock beside it. No file means nothing was
spent yet. A file that can't be read or makes no sense means nobody knows what was spent, so nothing more may be, and
the file is left as it is for a person to look at.
"""
from __future__ import annotations

import fcntl
import json
import logging
import math
import os
from collections.abc import Callable
from pathlib import Path

from agent.config import load_config

log = logging.getLogger(__name__)


class SpendUnknown(Exception):
    """The spend file is there, but what it says can't be trusted."""


class Budget:
    def __init__(self, path: str | None = None, ceiling: float | None = None) -> None:
        cfg = load_config()
        self.path = Path(path or os.environ.get("SPEND_FILE", "./data/spend.json"))
        self.ceiling = float(ceiling if ceiling is not None else cfg["budget"]["global_ceiling_usd"])
        self.costs = cfg["costs"]

    def sms_cost(self) -> float:
        return float(self.costs["sms_usd"])

    def call_cost(self, minutes: float | None = None) -> float:
        mins = float(minutes if minutes is not None else self.costs["call_estimate_minutes"])
        return round(mins * float(self.costs["call_per_minute_usd"]), 6)

    def estimate_lead(self) -> float:
        return round(self.sms_cost() + self.call_cost(), 6)

    def _read(self) -> float:
        try:
            text = self.path.read_text()
        except FileNotFoundError:
            return 0.0
        except OSError as exc:
            raise SpendUnknown(f"the spend file {self.path} can't be read; fix it before anything more is spent") from exc
        try:
            spent = json.loads(text)["spent"]
            if isinstance(spent, bool) or not math.isfinite(spent) or spent < 0:
                raise ValueError(spent)
        except (ValueError, KeyError, TypeError) as exc:
            raise SpendUnknown(f"the spend file {self.path} is damaged; fix it before anything more is spent") from exc
        return float(spent)

    def spent(self) -> float:
        """What was spent, or the whole ceiling when nobody can tell."""
        try:
            return self._read()
        except SpendUnknown:
            return self.ceiling

    def remaining(self) -> float:
        return max(0.0, self.ceiling - self.spent())

    def _room_for(self, spent: float, estimate: float) -> str:
        """Why this much can't be spent, or nothing when it can."""
        if spent >= self.ceiling:
            return f"global budget exhausted (${self.ceiling:.2f})"
        left = self.ceiling - spent
        return f"estimated ${estimate:.3f} exceeds remaining ${left:.3f}" if estimate > left else ""

    def can_start(self, estimate: float) -> tuple[bool, str]:
        try:
            why = self._room_for(self._read(), estimate)
        except SpendUnknown as exc:
            why = str(exc)
        return not why, why

    def _change(self, how: Callable[[float], float]) -> float:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with open(self.path.with_suffix(".lock"), "w") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            total = max(0.0, how(self._read()))
            tmp = self.path.with_suffix(".tmp")
            tmp.write_text(json.dumps({"spent": round(total, 8)}))
            os.replace(tmp, self.path)
        return total

    def add(self, amount: float) -> float:
        if amount <= 0:
            return self.spent()
        try:
            return self._change(lambda spent: spent + amount)
        except SpendUnknown as exc:
            log.error("$%.4f was spent and could not be written down: %s", amount, exc)
            return self.ceiling

    def reserve(self, estimate: float) -> tuple[bool, str]:
        """Sets the money aside before it is spent, so that several calls at once can't pass the ceiling together.
        If the program dies in between, it stays counted as spent."""
        refused = ""

        def take(spent: float) -> float:
            nonlocal refused
            refused = self._room_for(spent, estimate)
            return spent if refused else spent + estimate

        try:
            self._change(take)
        except SpendUnknown as exc:
            refused = str(exc)
        return not refused, refused

    def settle(self, reserved: float, actual: float) -> None:
        """Gives back what was set aside and not used."""
        try:
            self._change(lambda spent: spent - reserved + actual)
        except SpendUnknown as exc:
            log.error("$%.4f was spent and could not be settled: %s", actual, exc)

    def snapshot(self) -> dict[str, float]:
        spent = self.spent()
        return {"spent": round(spent, 6), "remaining": round(max(0.0, self.ceiling - spent), 6),
                "ceiling": self.ceiling}
