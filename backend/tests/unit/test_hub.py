import asyncio
from types import SimpleNamespace

import pytest

from app.modules.matches import hub as hub_module
from app.modules.matches.hub import MatchHub


def test_one_failed_sweep_does_not_stop_the_next(monkeypatch, caplog) -> None:
    monkeypatch.setattr(hub_module, "SWEEP_SECONDS", 0)
    sweeps: list[int] = []

    async def sweep() -> None:
        sweeps.append(1)
        if len(sweeps) == 1:
            raise OSError("database restarting")
        if len(sweeps) == 3:
            raise asyncio.CancelledError

    hub = MatchHub(None, None, None)
    monkeypatch.setattr(hub, "sweep", sweep)
    with pytest.raises(asyncio.CancelledError):
        asyncio.run(hub.sweep_forever())
    assert len(sweeps) == 3 and "Sweeping old rooms failed" in caplog.text


def test_a_match_that_ended_does_not_take_its_rooms_next_one_with_it() -> None:
    hub = MatchHub(None, None, None)
    old, new = SimpleNamespace(code="ABCD"), SimpleNamespace(code="ABCD")
    hub._live["ABCD"] = new
    hub._forget(old)
    assert hub._live == {"ABCD": new}
    hub._forget(new)
    assert hub._live == {}
