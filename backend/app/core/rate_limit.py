import time
from collections import defaultdict, deque

from app.core.errors import AppError


class RateLimit:
    """At most `limit` hits per key in the last `seconds`; in memory, like the live matches."""

    def __init__(self, limit: int, seconds: float) -> None:
        self.limit = limit
        self.seconds = seconds
        self._hits: defaultdict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        hits = self._recent(key)
        if len(hits) >= self.limit:
            raise AppError(429, "TOO_MANY_ATTEMPTS")

    def hit(self, key: str) -> None:
        self._recent(key).append(time.monotonic())

    def clear(self) -> None:
        self._hits.clear()

    def _recent(self, key: str) -> deque[float]:
        oldest = time.monotonic() - self.seconds
        if len(self._hits) > 10_000:
            for stale in [k for k, hits in self._hits.items() if not hits or hits[-1] < oldest]:
                del self._hits[stale]
        hits = self._hits[key]
        while hits and hits[0] < oldest:
            hits.popleft()
        return hits
