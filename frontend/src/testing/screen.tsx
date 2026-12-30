import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, beforeEach, vi } from "vitest";
import type { Account } from "@/features/account/session";

// For tests that draw a screen. Import it before the screen, and start the file with `// @vitest-environment jsdom`.

type Answer = unknown | ((body: unknown) => unknown);

/** What the fake server refuses a request with. */
export class Refusal {
  constructor(
    readonly code: string,
    readonly status = 409,
  ) {}
}

/** A server in memory: answers by "METHOD /path" and keeps what it was asked. */
export class FakeServer {
  readonly asked: { request: string; body: unknown }[] = [];
  private answers = new Map<string, Answer>();

  on(request: string, answer: Answer): this {
    this.answers.set(request, answer);
    return this;
  }

  /** The bodies sent to one route, in order. */
  sentTo(request: string): unknown[] {
    return this.asked.filter((call) => call.request === request).map(({ body }) => body);
  }

  reset(): void {
    this.asked.length = 0;
    this.answers.clear();
    this.on("GET /progress", { level: null })
      .on("GET /auth/ways", { organizador: false })
      .on("GET /me/friends", { friends: [], received: [], sent: [], invites: [] });
  }

  readonly fetch = async (url: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const request = `${init?.method ?? "GET"} ${new URL(String(url)).pathname}`;
    const body: unknown = init?.body ? JSON.parse(String(init.body)) : undefined;
    this.asked.push({ request, body });
    if (!this.answers.has(request)) throw new TypeError(`No answer for ${request}`);
    const answer = this.answers.get(request);
    const result: unknown = typeof answer === "function" ? await answer(body) : answer;
    if (result instanceof Refusal) return Response.json({ code: result.code }, { status: result.status });
    return result === undefined ? new Response(null, { status: 204 }) : Response.json(result);
  };
}

export const server = new FakeServer();
export const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };

export const ANA: Account = {
  id: "ana",
  name: "Ana",
  username: "ana",
  email: "ana@example.com",
  is_guest: false,
  has_organizador: false,
};
export const GUEST: Account = {
  id: "guest",
  name: "Visita",
  username: null,
  email: null,
  is_guest: true,
  has_organizador: false,
};

/** The session store is one per page: logs this account in for the screen about to be drawn. */
export async function logIn(user: Account): Promise<void> {
  const { session } = await import("@/features/account/session");
  server.on("POST /auth/guest", { access_token: "token", user });
  await session.playAsGuest(user.name);
}

export async function logOut(): Promise<void> {
  const { session } = await import("@/features/account/session");
  server.on("POST /auth/logout", undefined);
  await session.logout();
}

export function show(screen: ReactElement) {
  return { user: userEvent.setup(), ...render(screen) };
}

vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test");

beforeEach(() => {
  window.localStorage.clear();
  server.reset();
  vi.stubGlobal("fetch", server.fetch);
  Object.values(router).forEach((move) => move.mockReset());
});

afterEach(cleanup);
