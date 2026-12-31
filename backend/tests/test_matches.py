import time

from fastapi.testclient import TestClient

from tests.helpers import (
    account,
    guest,
    new_room,
    open_screen,
    play_out,
    start_duel,
    wait_for,
)


def test_each_screen_gets_its_own_seat_and_secrets(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        assert one.join(token=ana.token)["localPlayerId"] == "p1:morwen"
        assert two.join(token=bia.token)["localPlayerId"] == "p2:archer"
        assert [player["name"] for player in one.state["players"]] == ["Ana", "Bia"]
        assert one.state["players"][0]["hand"] != two.state["players"][0]["hand"]
        assert one.state["players"][1]["hand"] != two.state["players"][1]["hand"]


def test_the_dice_seed_never_leaves_the_server(api: TestClient, db) -> None:
    code, (ana, _) = start_duel(api)
    (seed,) = db.execute("SELECT state->'rng'->>'seed' FROM matches").fetchone()
    with open_screen(api, code) as screen:
        assert str(seed) not in str(screen.join(token=ana.token))


def test_a_move_reaches_everyone_and_out_of_turn_is_refused(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        one.join(token=ana.token)
        two.join(token=bia.token)
        assert two.roll() == {"ok": False, "code": "NOT_YOUR_TURN"}
        assert one.roll() == {"ok": True}
        update = two.until("update")
        assert update["seq"] == 1 and update["events"][0]["type"] == "diceRolled"


def test_nobody_plays_for_someone_else(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two, open_screen(api, code) as tv:
        one.join(token=ana.token)
        two.join(token=bia.token)
        assert tv.join("spectator")["localPlayerId"] is None
        roll = {"type": "rollDice", "playerId": one.seat}
        assert two.play(roll) == {"ok": False, "code": "NOT_YOUR_SEAT"}
        assert tv.play(roll) == {"ok": False, "code": "NOT_SEATED"}
        assert one.play({"type": "restart"}) == {"ok": False, "code": "RESTART_NOT_ALLOWED"}


def test_who_may_not_sit(api: TestClient) -> None:
    code, _ = start_duel(api)
    stranger = guest(api, "Intruso")
    for extra, reason in [
        ({}, "UNAUTHORIZED"),
        ({"token": "forged"}, "UNAUTHORIZED"),
        ({"token": stranger.token}, "UNKNOWN_SEAT"),
    ]:
        with open_screen(api, code) as screen:
            assert screen.join(**extra) == {"type": "joinRefused", "reason": reason, "to": "tab"}
    with open_screen(api, "ZZZZ") as screen:
        assert screen.join()["reason"] == "UNKNOWN_ROOM"


def test_a_message_outside_the_contract_hangs_up(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    for rubbish in ("not json", '{"type": "dance"}', '{"type": "join"}', "[]"):
        with open_screen(api, code) as screen:
            screen.socket.send_text(rubbish)
            assert screen.socket.receive()["type"] == "websocket.close"
    # And the match goes on as if nothing had happened.
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        assert screen.roll() == {"ok": True}


def test_the_newest_tab_keeps_the_seat(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code, "old") as old:
        old.join(token=ana.token)
        with open_screen(api, code, "new") as new:
            new.join(token=ana.token)
            assert old.until("closed")["reason"] == "SEAT_RELEASED"
            assert new.roll() == {"ok": True}


def test_a_dropped_player_loses_the_turn_but_not_the_seat(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "b") as two:
        two.join(token=bia.token)
        assert two.until("presence")["seats"][0]["controllerName"] is None
        # Ana never connected: after the grace her turn passes and Bia plays.
        events = two.until("update")["events"]
        assert events[0] == {"type": "turnTimedOut", "playerId": "p1:morwen"}
        assert two.roll() == {"ok": True}
        with open_screen(api, code, "a") as one:
            assert one.join(token=ana.token)["localPlayerId"] == "p1:morwen"


def test_resync_replays_what_was_missed(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.roll()
        screen.send({"type": "resync", "sinceSeq": 0})
        assert screen.until("update")["seq"] == 1
        screen.send({"type": "resync", "sinceSeq": -40})
        assert screen.until("snapshot")["seq"] >= 1


def test_a_server_restart_resumes_the_match(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        screen.roll()
        seq, position = screen.seq, screen.state["players"][0]["position"]
    from app.main import create_app

    with TestClient(create_app()) as restarted, open_screen(restarted, code) as screen:
        screen.join(token=ana.token)
        assert screen.seq == seq
        assert screen.state["players"][0]["position"] == position


def test_a_match_from_before_a_rules_update_sends_the_table_back_to_its_lobby(api: TestClient, db) -> None:
    code, (ana, bia) = start_duel(api)
    db.execute("UPDATE matches SET rules = rules - 1")
    db.execute("UPDATE room_seats SET last_seen_at = now() - interval '1 hour'")
    with open_screen(api, code) as screen:
        assert screen.join(token=ana.token)["reason"] == "RULES_CHANGED"
    wait_for(lambda: ana.call("GET", f"/rooms/{code}")["status"] == "lobby")
    assert len(ana.call("GET", f"/rooms/{code}")["seats"]) == 2
    assert db.execute("SELECT status FROM matches").fetchone() == ("abandoned",)
    ana.call("POST", f"/rooms/{code}/start")
    with open_screen(api, code) as screen:
        assert screen.join(token=bia.token)["type"] == "snapshot"


def test_a_whole_match_against_a_bot_is_recorded(api: TestClient, db) -> None:
    code, (ana,) = start_duel(api, people=1)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        play_out(screen)
        winner = screen.state["winnerId"]

        (match,) = ana.call("GET", "/me/matches")
        assert match["winner_id"] == winner
        assert [(p["is_me"], p["is_bot"]) for p in match["players"]] == [(True, False), (False, True)]
        won = winner == "p1:morwen"
        record = ana.call("GET", "/me/stats")
        assert record == {
            "played": 1,
            "won": int(won),
            "characters": [{"character": "morwen", "played": 1, "won": int(won)}],
        }
        # Beating a bot is practice.
        assert api.get("/ranking").json() == []

        replay = ana.call("GET", f"/matches/{match['id']}/replay")
        assert len(replay["recording"]["commands"]) == screen.seq
        assert account(api, "Bia").error("GET", f"/matches/{match['id']}/replay") == "UNKNOWN_MATCH"

        # The host deals again in the same room, as a new match.
        assert screen.play({"type": "restart"}) == {"ok": True}
        assert screen.state["status"] == "playing"
        assert db.execute("SELECT status FROM matches ORDER BY created_at").fetchall() == [
            ("finished",),
            ("playing",),
        ]


def test_a_gesture_reaches_every_screen_but_not_a_flood_of_them(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        one.join(token=ana.token)
        two.join(token=bia.token)
        for emote in ("wave", "laugh"):
            one.send({"type": "emote", "emote": emote})
        two.send({"type": "emote", "emote": "signature"})
        for screen in (one, two):
            seen = [screen.until("emoted") for _ in range(2)]
            assert sorted((e["playerId"], e["emote"]) for e in seen) == [
                ("p1:morwen", "wave"),
                ("p2:archer", "signature"),
            ]


def test_back_to_the_lobby_with_the_same_people(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    assert ana.error("POST", f"/rooms/{code}/lobby") == "MATCH_IN_PROGRESS"
    with open_screen(api, code, "a") as one:
        one.join(token=ana.token)
        play_out(one)
        assert bia.error("POST", f"/rooms/{code}/lobby") == "NOT_HOST"
        room = ana.call("POST", f"/rooms/{code}/lobby")
        assert (room["status"], [s["ready"] for s in room["seats"]]) == ("lobby", [False, False])
        assert one.until("closed")["reason"] == "HOST_CLOSED"
    bia.call("PATCH", f"/rooms/{code}/me", {"character": "monk", "ready": True})
    ana.call("POST", f"/rooms/{code}/start")
    with open_screen(api, code) as screen:
        assert screen.join(token=bia.token)["localPlayerId"] == "p2:monk"
    # Two accounts played each other, so it counts.
    assert sum(entry["won"] for entry in api.get("/ranking").json()) == 1


def test_walking_out_hands_the_seat_to_the_computer(api: TestClient, db) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "b") as two:
        two.join(token=bia.token)
        ana.call("POST", f"/rooms/{code}/leave")
        while not two.presence.get("seats", [{}])[0].get("computer"):
            two.read()
        assert two.until("update")["events"][0].get("playerId") == "p1:morwen"
        assert bia.call("GET", f"/rooms/{code}")["is_host"]
    assert ana.call("GET", "/me/room") is None
    with open_screen(api, code) as screen:
        assert screen.join(token=ana.token)["reason"] == "UNKNOWN_SEAT"
    bia.call("POST", f"/rooms/{code}/leave")
    for _ in range(50):
        if db.execute("SELECT status, code FROM rooms").fetchone() == ("closed", None):
            break
        time.sleep(0.05)
    assert db.execute("SELECT status, code FROM rooms").fetchone() == ("closed", None)
    assert db.execute("SELECT status FROM matches").fetchone() == ("abandoned",)


def test_giving_up_a_duel_hands_the_win_over_at_once(api: TestClient, db) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=bia.token)
        # On Ana's turn: nobody has to wait for theirs to leave.
        assert screen.play({"type": "giveUp", "playerId": "p2:archer"}) == {"ok": True}
        assert screen.state["winnerId"] == "p1:morwen"
        room = ana.call("POST", f"/rooms/{code}/lobby")
        assert len(room["seats"]) == 2
    assert db.execute("SELECT status, winner_id FROM matches").fetchone() == ("finished", "p1:morwen")


def test_giving_up_never_ends_the_match_of_those_who_play_on(api: TestClient) -> None:
    code, players = start_duel(api, people=3)
    with open_screen(api, code) as screen:
        screen.join(token=players[0].token)
        give_up = {"type": "giveUp", "playerId": screen.seat}
        assert screen.play(give_up) == {"ok": False, "code": "GIVE_UP_NOT_ALLOWED"}


def test_forgotten_rooms_are_swept(api: TestClient, db) -> None:
    lobby = new_room(account(api, "Rosa"))
    code, _ = start_duel(api)
    db.execute("UPDATE rooms SET updated_at = now() - interval '2 days'")
    db.execute("UPDATE matches SET updated_at = now() - interval '2 days'")
    api.portal.call(api.app.state.hub.sweep)
    rooms = db.execute("SELECT status, code FROM rooms").fetchall()
    assert rooms == [("closed", None)] * 2, (lobby, code)
    assert db.execute("SELECT status FROM matches").fetchone() == ("abandoned",)


def test_whoever_only_watches_sees_no_hand(api: TestClient) -> None:
    code, (ana, _) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "tv") as tv:
        one.join(token=ana.token)
        tv.join("spectator")
        for player in range(2):
            assert tv.state["players"][player]["hand"] != one.state["players"][0]["hand"]
        one.roll()
        assert tv.until("update")["state"]["players"][0]["hand"] != one.state["players"][0]["hand"]


def test_giving_up_hangs_up_on_that_player_only(api: TestClient) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        one.join(token=ana.token)
        two.join(token=bia.token)
        ana.call("POST", f"/rooms/{code}/leave")
        assert one.until_closed()
        assert two.until("update")["seq"] == 1


def test_whoever_walked_out_has_no_part_in_the_win_or_the_rematch(api: TestClient, db) -> None:
    code, (ana, bia) = start_duel(api, people=2)
    bia.call("POST", f"/rooms/{code}/leave")
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        play_out(screen)
        # She played part of the first one, and can't have won it.
        record = bia.call("GET", "/me/stats")
        assert (record["played"], record["won"]) == (1, 0)
        assert screen.play({"type": "restart"}) == {"ok": True}
        play_out(screen)
    assert bia.call("GET", "/me/stats")["played"] == 1
    assert ana.call("GET", "/me/stats")["played"] == 2
    ranked = {entry["name"]: entry["played"] for entry in api.get("/ranking").json()}
    assert ranked == {"Ana": 1, "Bia": 1}
    rows = db.execute("SELECT user_id IS NULL, is_bot FROM match_players WHERE player_id LIKE 'p2%'")
    assert sorted(rows.fetchall()) == [(False, True), (True, True)]


def test_history_comes_in_pages_newest_first(api: TestClient) -> None:
    code, (ana,) = start_duel(api, people=1)
    with open_screen(api, code) as screen:
        screen.join(token=ana.token)
        play_out(screen)
        screen.play({"type": "restart"})
        play_out(screen)
    newest, oldest = ana.call("GET", "/me/matches")
    assert newest["finished_at"] > oldest["finished_at"]
    assert ana.call("GET", "/me/matches?limit=1&offset=1") == [oldest]
    ana.call("GET", "/me/matches?limit=0", status=422)


def test_closing_the_room_mid_match_ends_it_for_everyone(api: TestClient, db) -> None:
    code, (ana, bia) = start_duel(api)
    with open_screen(api, code) as screen:
        screen.join(token=bia.token)
        ana.call("DELETE", f"/rooms/{code}", status=204)
        assert screen.until("closed")["reason"] == "HOST_CLOSED"
    assert db.execute("SELECT status FROM matches").fetchone() == ("abandoned",)


def test_two_duos_on_two_screens(api: TestClient) -> None:
    ana, bia = account(api, "Ana"), account(api, "Bia")
    code = new_room(ana)
    bia.call("POST", f"/rooms/{code}/join", {"character": "archer"})
    ana.call("POST", f"/rooms/{code}/companions", {"name": "Caio", "character": "monk"})
    bia.call("POST", f"/rooms/{code}/companions", {"name": "Duda", "character": "jester"})
    room = ana.call("PATCH", f"/rooms/{code}", {"team_size": 2})
    assert [seat["team"] for seat in room["seats"]] == [0, 1, 0, 1]
    bia.call("PATCH", f"/rooms/{code}/me", {"ready": True})
    assert ana.call("PATCH", f"/rooms/{code}/me", {"ready": True})["status"] == "playing"
    with open_screen(api, code, "a") as one, open_screen(api, code, "b") as two:
        ours = one.join(token=ana.token)["localPlayerIds"]
        theirs = two.join(token=bia.token)["localPlayerIds"]
        names = {player["id"]: player["name"] for player in one.state["players"]}
        assert [names[i] for i in ours + theirs] == ["Ana", "Caio", "Bia", "Duda"]
        hands = [{p["id"]: p["hand"] for p in screen.state["players"]} for screen in (one, two)]
        assert all(hands[0][player] != hands[1][player] for player in names)

        # Ana hands Caio a card: her screen sees which, the rivals only that it happened.
        first, friend = ours
        for card in hands[0][first]:
            gift = {"type": "giveCard", "playerId": first, "targetId": friend, "cardUid": card["uid"]}
            result = one.play(gift)
            if result["ok"]:
                break
            assert result["code"] == "NOT_YOUR_CARD"
        assert result["ok"]
        after = {p["id"]: [c["uid"] for c in p["hand"]] for p in one.state["players"]}
        assert card["uid"] in after[friend] and card["uid"] not in after[first]
        seen = two.until("update")["events"][0]
        assert seen["type"] == "cardGiven" and seen["card"] != card
        assert one.play(gift)["code"] != "NOT_YOUR_SEAT"
        assert two.play({**gift, "playerId": friend}) == {"ok": False, "code": "NOT_YOUR_SEAT"}
