"""Small, dependency-free protections for the public lead endpoint."""
from __future__ import annotations

import re
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

PHONE_RE = re.compile(r"^\+?[0-9]{7,15}$")


def normalize_phone(raw: str) -> str | None:
    digits = "".join(ch for ch in raw if ch.isdigit())
    if not 7 <= len(digits) <= 15:
        return None
    if len(digits) == 10:
        digits = "1" + digits  # assume North America for 10-digit numbers
    return "+" + digits


def origin_allowed(origin: str | None, allowed: list[str]) -> bool:
    """Empty allow-list means the tenant has not locked origins yet (demo). Otherwise exact host match."""
    if not allowed:
        return True
    if not origin:
        return False
    host = urlparse(origin).hostname or origin
    return any(host == a or host.endswith("." + a) for a in (x.lower().strip() for x in allowed))


class RateLimiter:
    """Sliding window per key. Default: 5 leads per 10 minutes per tenant+ip, 30 per tenant."""

    def __init__(self, per_key: int = 5, per_tenant: int = 30, window_s: int = 600) -> None:
        self.per_key, self.per_tenant, self.window = per_key, per_tenant, window_s
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def _count(self, key: str, now: float) -> int:
        q = self._hits[key]
        while q and q[0] < now - self.window:
            q.popleft()
        return len(q)

    def allow(self, tenant_id: str, ip: str) -> tuple[bool, str]:
        now = time.monotonic()
        if self._count(f"t:{tenant_id}", now) >= self.per_tenant:
            return False, "tenant rate limit reached"
        if self._count(f"k:{tenant_id}:{ip}", now) >= self.per_key:
            return False, "too many requests from this address"
        self._hits[f"t:{tenant_id}"].append(now)
        self._hits[f"k:{tenant_id}:{ip}"].append(now)
        return True, ""


def sanitize(text: str, limit: int) -> str:
    return re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text or "").strip()[:limit]
