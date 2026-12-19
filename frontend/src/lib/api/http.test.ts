import { describe, expect, it, vi } from "vitest";
import { ApiClient, ApiError, tokenExpiry } from "./http";

const jwt = (exp: number) => `x.${btoa(JSON.stringify({ exp })).replace(/=/g, "")}.x`;
const later = () => Math.floor(Date.now() / 1000) + 600;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function setup(answer: (auth: string | null) => Response, renewed: string | null) {
  const renew = vi.fn(async () => renewed);
  const fetcher = vi.fn(async (_url: unknown, init?: RequestInit) =>
    answer(new Headers(init?.headers).get("Authorization")),
  );
  const client = new ApiClient(renew, fetcher as typeof fetch, () => "http://api");
  return { client, renew, fetcher };
}

describe("ApiClient", () => {
  it("renews an expired token once for everyone waiting and repeats the requests", async () => {
    const { client, renew } = setup(
      (auth) => (auth === "Bearer new" ? json(200, { ok: true }) : json(401, { code: "UNAUTHORIZED" })),
      "new",
    );
    client.setToken("old");
    const answers = await Promise.all([client.request("GET", "/me"), client.request("GET", "/me/stats")]);
    expect(answers).toEqual([{ ok: true }, { ok: true }]);
    expect(renew).toHaveBeenCalledTimes(1);
  });

  it("gives up with the server's code when the login is over", async () => {
    const { client, fetcher } = setup(() => json(401, { code: "UNAUTHORIZED" }), null);
    client.setToken("old");
    await expect(client.request("GET", "/me")).rejects.toMatchObject({ status: 401, code: "UNAUTHORIZED" });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("doesn't try to renew a wrong password", async () => {
    const { client, renew } = setup(() => json(401, { code: "WRONG_CREDENTIALS" }), "new");
    await expect(client.request("POST", "/auth/login", {})).rejects.toMatchObject({ code: "WRONG_CREDENTIALS" });
    expect(renew).not.toHaveBeenCalled();
  });

  it("turns silence and unknown bodies into codes", async () => {
    const down = new ApiClient(
      async () => null,
      () => Promise.reject(new TypeError("fetch failed")),
      () => "http://api",
    );
    await expect(down.request("GET", "/me")).rejects.toEqual(new ApiError(0, "OFFLINE"));
    const { client } = setup(() => new Response("<html>", { status: 502 }), null);
    await expect(client.request("GET", "/me")).rejects.toMatchObject({ status: 502, code: "UNEXPECTED" });
  });

  it("hands sockets a token that won't expire under them", async () => {
    const good = jwt(later());
    const { client, renew } = setup(() => json(200, {}), good);
    expect(await client.freshToken()).toBeNull();
    client.setToken(jwt(1));
    expect(await client.freshToken()).toBe(good);
    expect(await client.freshToken()).toBe(good);
    expect(renew).toHaveBeenCalledTimes(1);
  });

  it("reads a token's expiry, and nothing from rubbish", () => {
    expect(tokenExpiry(jwt(1234))).toBe(1234);
    expect(tokenExpiry("rubbish")).toBe(0);
  });
});
