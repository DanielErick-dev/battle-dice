import pytest

from app.core.errors import AppError
from app.core.rate_limit import RateLimit


def test_attempts_are_forgotten_with_time(monkeypatch) -> None:
    clock = [0.0]
    monkeypatch.setattr("app.core.rate_limit.time.monotonic", lambda: clock[0])
    limit = RateLimit(2, seconds=60)
    limit.take("a")
    limit.take("a")
    with pytest.raises(AppError, match="TOO_MANY_ATTEMPTS"):
        limit.take("a")
    limit.take("b")
    for address in range(10_001):
        limit.take(str(address))
    clock[0] = 61
    limit.take("a")
    # Addresses that went quiet don't pile up in memory.
    assert len(limit._hits) == 1


def test_an_attempt_given_back_never_counted() -> None:
    limit = RateLimit(1, seconds=60)
    for _ in range(3):
        limit.take("a")
        limit.give_back("a")
    limit.give_back("nobody")
    limit.take("a")
    limit.clear()
    limit.take("a")


def test_each_attempt_counts_for_its_own_minute(monkeypatch) -> None:
    clock = [0.0]
    monkeypatch.setattr("app.core.rate_limit.time.monotonic", lambda: clock[0])
    limit = RateLimit(2, seconds=60)
    limit.take("a")
    clock[0] = 40
    limit.take("a")
    clock[0] = 61
    limit.take("a")
    with pytest.raises(AppError, match="TOO_MANY_ATTEMPTS"):
        limit.take("a")
