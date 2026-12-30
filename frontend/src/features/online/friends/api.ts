import { session } from "@/features/account/session";
import type { Method } from "@/lib/api/http";
import type { Record } from "../api";

// Mirrors backend/app/modules/friends/schemas.py, so in snake_case.
export interface Person {
  id: string;
  name: string;
  username: string | null;
}

export type Presence = "online" | "playing" | "offline";

export interface Friend extends Person {
  presence: Presence;
}

export interface Friends {
  friends: Friend[];
  /** Waiting for my answer. */
  received: Person[];
  /** Waiting for theirs. */
  sent: Person[];
  invites: { code: string; from_name: string }[];
}

export interface FriendProfile extends Person {
  since: string;
  stats: Record;
}

const call = <T>(method: Method, path: string, body?: unknown) => session.api.request<T>(method, path, body);
const one = (id: string) => `/me/friends/${encodeURIComponent(id)}`;

export const friendsApi = {
  all: () => call<Friends>("GET", "/me/friends"),
  ask: (username: string) => call<void>("POST", "/me/friends", { username }),
  accept: (id: string) => call<void>("POST", `${one(id)}/accept`),
  /** Unfriends, refuses or takes a request back. */
  remove: (id: string) => call<void>("DELETE", one(id)),
  profile: (id: string) => call<FriendProfile>("GET", one(id)),
  invite: (code: string, friendId: string) =>
    call<void>("POST", `/rooms/${encodeURIComponent(code)}/invites`, { friend_id: friendId }),
  dismiss: (code: string) => call<void>("DELETE", `/me/invites/${encodeURIComponent(code)}`),
};

/** How often an open screen asks for its friends; it also shows this player as online to them. */
export const FRIENDS_POLL_MS = 5000;
