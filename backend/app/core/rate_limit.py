import time
from collections import defaultdict, deque

from app.core.errors import AppError


class RateLimit:
    """At most `limit` attempts per key in the last `seconds`; in memory, like the live matches."""

    def __init__(self, limit: int, seconds: float) -> None:
        self.limit = limit
        self.seconds = seconds
        self._hits: defaultdict[str, deque[float]] = defaultdict(deque)

    def take(self, key: str) -> None:
        """Counts the attempt before it's made, or a burst of them would all find the count at zero."""
        hits = self._recent(key)
        if len(hits) >= self.limit:
            raise AppError(429, "TOO_MANY_ATTEMPTS")
        hits.append(time.monotonic())

    def give_back(self, key: str) -> None:
        """The attempt turned out fine."""
        if hits := self._recent(key):
            hits.pop()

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
