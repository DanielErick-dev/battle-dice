from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from app.core.config import get_settings
from tests.helpers import PASSWORD, Player, account, guest

ANA = {"name": "Ana", "email": "ana@example.com", "password": PASSWORD}


def test_register_then_me(api: TestClient) -> None:
    body = api.post("/auth/register", json={**ANA, "email": "ANA@Example.com", "name": "  Ana "}).json()
    assert body["user"] | {"id": ""} == {
        "id": "",
        "name": "Ana",
        "username": None,
        "email": "ana@example.com",
        "is_guest": False,
        "has_organizador": False,
    }
    assert Player(api, "Ana", body["access_token"]).call("GET", "/me")["name"] == "Ana"


def test_the_password_is_stored_hashed(api: TestClient, db) -> None:
    account(api, "Ana")
    (stored,) = db.execute("SELECT password_hash FROM users").fetchone()
    assert stored.startswith("$argon2") and PASSWORD not in stored


def test_an_email_registers_once(api: TestClient) -> None:
    api.post("/auth/register", json=ANA)
    response = api.post("/auth/register", json={**ANA, "email": "Ana@example.com"})
    assert (response.status_code, response.json()) == (409, {"code": "EMAIL_TAKEN"})


def test_bad_registrations_are_refused(api: TestClient) -> None:
    for wrong in ({"email": "nope"}, {"password": "short"}, {"name": " a "}, {"name": "x" * 21}):
        assert api.post("/auth/register", json={**ANA, **wrong}).status_code == 422


def test_login_hides_which_half_was_wrong(api: TestClient) -> None:
    account(api, "Ana")
    ok = api.post("/auth/login", json={"email": "ANA@example.com", "password": PASSWORD})
    wrong_password = api.post("/auth/login", json={"email": "ana@example.com", "password": "nope"})
    wrong_email = api.post("/auth/login", json={"email": "bia@example.com", "password": PASSWORD})
    assert ok.status_code == 200
    assert wrong_password.status_code == wrong_email.status_code == 401
    assert wrong_password.json() == wrong_email.json() == {"code": "WRONG_CREDENTIALS"}


def test_guessing_passwords_is_cut_off(api: TestClient) -> None:
    account(api, "Ana")
    guess = {"email": "ana@example.com", "password": "nope"}
    codes = [api.post("/auth/login", json=guess).status_code for _ in range(11)]
    assert codes == [401] * 10 + [429]


def test_the_cookie_renews_the_access_token_until_logout(api: TestClient) -> None:
    cookie = api.post("/auth/register", json=ANA).headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie and "path=/auth" in cookie
    renewed = api.post("/auth/refresh").json()
    assert Player(api, "Ana", renewed["access_token"]).call("GET", "/me")["name"] == "Ana"

    stolen = api.cookies["battle_dice_session"]
    assert api.post("/auth/logout").status_code == 204
    assert api.post("/auth/refresh").status_code == 401
    api.cookies.set("battle_dice_session", stolen, path="/auth")
    assert api.post("/auth/refresh").json() == {"code": "SESSION_EXPIRED"}


def test_forged_and_expired_tokens_are_refused(api: TestClient) -> None:
    user_id = account(api, "Ana").call("GET", "/me")["id"]
    future, past = datetime.now(UTC) + timedelta(hours=1), datetime.now(UTC) - timedelta(seconds=1)
    secret = get_settings().jwt_secret
    tokens = [
        "garbage",
        jwt.encode({"sub": user_id, "exp": future}, "another-secret-that-is-long-enough-1234", "HS256"),
        jwt.encode({"sub": user_id, "exp": past}, secret, "HS256"),
        jwt.encode({"sub": user_id}, secret, "HS256"),
        jwt.encode({"sub": user_id, "exp": future}, None, "none"),
    ]
    for token in tokens:
        assert Player(api, "", token).error("GET", "/me") == "UNAUTHORIZED"


def test_a_guest_becomes_an_account_and_keeps_who_they_are(api: TestClient) -> None:
    visitor = guest(api, "Visitante")
    before = visitor.call("GET", "/me")
    assert before["is_guest"]
    after = visitor.call("POST", "/auth/register", ANA)["user"]
    assert (after["id"], after["is_guest"], after["name"]) == (before["id"], False, "Ana")
    # Logged in already: registering again opens another account instead of taking this one over.
    other = visitor.call("POST", "/auth/register", {**ANA, "email": "bia@example.com"})["user"]
    assert other["id"] != after["id"]


def test_rename(api: TestClient) -> None:
    ana = account(api, "Ana")
    assert ana.call("PATCH", "/me", {"name": "Aninha"})["name"] == "Aninha"
    ana.call("PATCH", "/me", {"name": ""}, status=422)


def expired(player: Player) -> Player:
    claims = {"sub": player.call("GET", "/me")["id"], "exp": datetime.now(UTC) - timedelta(seconds=1)}
    return Player(player.api, player.name, jwt.encode(claims, get_settings().jwt_secret, "HS256"))


def test_a_guest_whose_token_ran_out_is_not_registered_as_someone_else(
    api: TestClient,
) -> None:
    visitor = guest(api, "Visitante")
    before = visitor.call("GET", "/me")["id"]
    assert expired(visitor).error("POST", "/auth/register", ANA) == "UNAUTHORIZED"
    renewed = Player(api, "Visitante", api.post("/auth/refresh").json()["access_token"])
    assert renewed.call("POST", "/auth/register", ANA)["user"]["id"] == before


def test_the_ranking_is_open_but_a_stale_token_is_told_so(api: TestClient) -> None:
    assert api.get("/ranking").status_code == 200
    assert expired(account(api, "Ana")).error("GET", "/ranking") == "UNAUTHORIZED"


def test_a_token_of_someone_deleted_is_refused(api: TestClient, db) -> None:
    ana = account(api, "Ana")
    db.execute("DELETE FROM users")
    assert ana.error("GET", "/me") == "UNAUTHORIZED"
    assert api.post("/auth/refresh").status_code == 401


def test_names_take_accents_and_emoji_but_no_control_characters(api: TestClient) -> None:
    for name in ("a\x00b", "a\nb", "a\x1b[31m"):
        assert api.post("/auth/guest", json={"name": name}).status_code == 422
    assert guest(api, "Zé 👩‍🚀").call("GET", "/me")["name"] == "Zé 👩‍🚀"


def test_a_burst_of_guesses_gets_no_more_tries_than_one_at_a_time(api: TestClient) -> None:
    account(api, "Ana")
    guess = {"email": "ana@example.com", "password": "nope"}
    with ThreadPoolExecutor(20) as pool:
        codes = list(pool.map(lambda _: api.post("/auth/login", json=guess).status_code, range(20)))
    assert sorted(codes) == [401] * 10 + [429] * 10


def test_logging_in_right_never_counts_as_a_guess(api: TestClient) -> None:
    account(api, "Ana")
    right = {"email": "ana@example.com", "password": PASSWORD}
    assert {api.post("/auth/login", json=right).status_code for _ in range(12)} == {200}


def test_new_accounts_per_address_are_limited(api: TestClient) -> None:
    codes = [api.post("/auth/guest", json={"name": "Visita"}).status_code for _ in range(31)]
    assert codes == [201] * 30 + [429]


def test_a_login_lasts_thirty_days_from_its_last_use(api: TestClient, db) -> None:
    account(api, "Ana")
    db.execute("UPDATE login_sessions SET expires_at = now() + interval '1 day'")
    assert api.post("/auth/refresh").status_code == 200
    (renewed,) = db.execute("SELECT expires_at > now() + interval '29 days' FROM login_sessions").fetchone()
    assert renewed
    db.execute("UPDATE login_sessions SET expires_at = now() - interval '1 second'")
    assert api.post("/auth/refresh").json() == {"code": "SESSION_EXPIRED"}
    # Logging in again clears the dead one away.
    api.post("/auth/login", json={"email": "ana@example.com", "password": PASSWORD})
    assert db.execute("SELECT count(*) FROM login_sessions").fetchone() == (1,)


def test_without_a_cookie_there_is_nothing_to_renew_or_close(api: TestClient) -> None:
    assert api.post("/auth/refresh").json() == {"code": "SESSION_EXPIRED"}
    assert api.post("/auth/logout").status_code == 204
