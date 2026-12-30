"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ApiClient, ApiError } from "@/lib/api/http";
import { HAS_SERVER } from "@/lib/api/url";

export interface Account {
  id: string;
  name: string;
  /** The @ friends find them by; null until they pick one. */
  username: string | null;
  email: string | null;
  /** Playing without an account: only this browser's cookie leads back to them. */
  is_guest: boolean;
  /** Linked to the Organizador, whose level opens their characters. */
  has_organizador: boolean;
}

interface Login {
  access_token: string;
  user: Account;
}

export type SessionState =
  /** Still asking the server whether the cookie is good. */
  { kind: "loading" } | { kind: "out" } | { kind: "in"; user: Account };

export interface Credentials {
  email: string;
  password: string;
}

/** Who is logged in on this browser, shared by every screen. */
export class AccountSession {
  readonly api = new ApiClient(async (client) => {
    const login = await this.refresh(client);
    if (!login) this.set({ kind: "out" });
    return login?.access_token ?? null;
  });
  private state: SessionState = { kind: "loading" };
  private restoring: Promise<void> | null = null;
  private readonly listeners = new Set<() => void>();

  getState = (): SessionState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Picks the login up from the cookie; only the first call asks the server. */
  restore = (): Promise<void> => {
    this.restoring ??= this.refresh(this.api)
      .catch(() => null)
      .then((login) => {
        if (this.state.kind !== "loading") return;
        if (login) this.enter(login);
        else this.set({ kind: "out" });
      });
    return this.restoring;
  };

  login = async (data: Credentials): Promise<void> =>
    this.enter(await this.api.request<Login>("POST", "/auth/login", data));

  /** A guest who registers keeps their matches: the server turns the same user into an account. */
  register = async (data: Credentials & { name: string }): Promise<void> =>
    this.enter(await this.api.request<Login>("POST", "/auth/register", data));

  /** The Organizador's address to log in at; the server keeps this browser's half of the answer in a cookie. */
  askOrganizador = async (): Promise<string> =>
    (await this.api.request<{ url: string }>("POST", "/auth/organizador")).url;

  /** Whoever was playing here (a guest, an old account) keeps their matches, now linked to the Organizador. */
  finishOrganizador = async (answer: { code: string; state: string }): Promise<void> => {
    // The page has just loaded: without the login from the cookie, the server would take them for someone new.
    await this.restore();
    this.enter(await this.api.request<Login>("POST", "/auth/organizador/finish", answer));
  };

  playAsGuest = async (name: string): Promise<void> =>
    this.enter(await this.api.request<Login>("POST", "/auth/guest", { name }));

  rename = async (name: string): Promise<void> => {
    this.set({ kind: "in", user: await this.api.request<Account>("PATCH", "/me", { name }) });
  };

  pickUsername = async (username: string): Promise<void> => {
    this.set({ kind: "in", user: await this.api.request<Account>("PUT", "/me/username", { username }) });
  };

  logout = async (): Promise<void> => {
    await this.api.request("POST", "/auth/logout");
    this.api.setToken(null);
    this.set({ kind: "out" });
  };

  /** Null when the cookie is missing or over; throws when nobody answered, which doesn't log anyone out. */
  private async refresh(client: ApiClient): Promise<Login | null> {
    try {
      return await client.byCookie<Login>("POST", "/auth/refresh");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  }

  private enter({ access_token, user }: Login): void {
    this.api.setToken(access_token);
    this.set({ kind: "in", user });
  }

  private set(state: SessionState): void {
    this.state = state;
    this.listeners.forEach((listener) => listener());
  }
}

export const session = new AccountSession();

const LOADING: SessionState = { kind: "loading" };

/** The login on this browser, restored from the cookie on the first screen that asks. */
export function useSession(): SessionState {
  useEffect(() => {
    if (HAS_SERVER) void session.restore();
  }, []);
  return useSyncExternalStore(session.subscribe, session.getState, () => LOADING);
}
