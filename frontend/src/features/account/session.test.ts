// @vitest-environment jsdom
import { ANA, GUEST, Refusal, server } from "@/testing/screen";
import { describe, expect, it, vi } from "vitest";
import { AccountSession } from "./session";

const LOGIN = { access_token: "token", user: ANA };

describe("AccountSession", () => {
  it("picks the login up from the cookie, asking only once", async () => {
    server.on("POST /auth/refresh", LOGIN);
    const session = new AccountSession();
    expect(session.getState()).toEqual({ kind: "loading" });
    await Promise.all([session.restore(), session.restore()]);
    expect(session.getState()).toEqual({ kind: "in", user: ANA });
    expect(server.sentTo("POST /auth/refresh")).toHaveLength(1);
  });

  it("is logged out when the cookie is over, or nobody answers", async () => {
    const expired = new AccountSession();
    server.on("POST /auth/refresh", new Refusal("SESSION_EXPIRED", 401));
    await expired.restore();
    expect(expired.getState()).toEqual({ kind: "out" });
    const alone = new AccountSession();
    server.reset();
    await alone.restore();
    expect(alone.getState()).toEqual({ kind: "out" });
  });

  it("a login made while the cookie was being checked wins", async () => {
    server.on("POST /auth/refresh", new Refusal("SESSION_EXPIRED", 401)).on("POST /auth/login", LOGIN);
    const session = new AccountSession();
    const restoring = session.restore();
    await session.login({ email: "ana@example.com", password: "x" });
    await restoring;
    expect(session.getState()).toEqual({ kind: "in", user: ANA });
  });

  it("tells its listeners about every change: guest, account, name and leaving", async () => {
    server
      .on("POST /auth/guest", { access_token: "a", user: GUEST })
      .on("POST /auth/register", LOGIN)
      .on("PATCH /me", { ...ANA, name: "Aninha" })
      .on("POST /auth/logout", undefined);
    const session = new AccountSession();
    const listener = vi.fn();
    const stop = session.subscribe(listener);
    await session.playAsGuest("Visita");
    await session.register({ name: "Ana", email: "ana@example.com", password: "12345678" });
    await session.rename("Aninha");
    expect(session.getState()).toMatchObject({ user: { name: "Aninha" } });
    await session.logout();
    expect(session.getState()).toEqual({ kind: "out" });
    expect(listener).toHaveBeenCalledTimes(4);
    stop();
    await session.playAsGuest("Visita");
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it("comes back from the Organizador as whoever was playing before leaving", async () => {
    const linked = { ...GUEST, is_guest: false, has_organizador: true };
    server
      .on("POST /auth/organizador", { url: "http://there/" })
      .on("POST /auth/refresh", { access_token: "guest", user: GUEST })
      .on("POST /auth/organizador/finish", { access_token: "linked", user: linked });
    expect(await new AccountSession().askOrganizador()).toBe("http://there/");
    // Another page load: only the cookie knows who they are.
    const session = new AccountSession();
    await session.finishOrganizador({ code: "c", state: "s" });
    expect(session.getState()).toEqual({ kind: "in", user: linked });
    expect(server.asked.map(({ request }) => request)).toEqual([
      "POST /auth/organizador",
      "POST /auth/refresh",
      "POST /auth/organizador/finish",
    ]);
  });

  it("falls out when a renewal in the middle of a request is refused", async () => {
    server.on("POST /auth/login", LOGIN).on("GET /me", new Refusal("UNAUTHORIZED", 401));
    server.on("POST /auth/refresh", new Refusal("SESSION_EXPIRED", 401));
    const session = new AccountSession();
    await session.login({ email: "ana@example.com", password: "x" });
    await expect(session.api.request("GET", "/me")).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(session.getState()).toEqual({ kind: "out" });
  });
});
