import { session } from "@/features/account/session";
import type { Method } from "@/lib/api/http";
import type { FriendIn, FriendProfileOut, FriendsOut, InviteIn } from "@/lib/api/rest";

export type { FriendOut as Friend, FriendsOut as Friends, PersonOut as Person, Presence } from "@/lib/api/rest";

const call = <T>(method: Method, path: string, body?: unknown) => session.api.request<T>(method, path, body);
const one = (id: string) => `/me/friends/${encodeURIComponent(id)}`;

export const friendsApi = {
  all: () => call<FriendsOut>("GET", "/me/friends"),
  ask: (username: string) => call<void>("POST", "/me/friends", { username } satisfies FriendIn),
  accept: (id: string) => call<void>("POST", `${one(id)}/accept`),
  /** Unfriends, refuses or takes a request back. */
  remove: (id: string) => call<void>("DELETE", one(id)),
  profile: (id: string) => call<FriendProfileOut>("GET", one(id)),
  invite: (code: string, friendId: string) =>
    call<void>("POST", `/rooms/${encodeURIComponent(code)}/invites`, { friend_id: friendId } satisfies InviteIn),
  /** A friendship with somebody seated at the same table. */
  askInRoom: (code: string, id: string) =>
    call<void>("POST", `/rooms/${encodeURIComponent(code)}/friends`, { friend_id: id } satisfies InviteIn),
  dismiss: (code: string) => call<void>("DELETE", `/me/invites/${encodeURIComponent(code)}`),
};

/** How often an open screen asks for its friends; it also shows this player as online to them. */
export const FRIENDS_POLL_MS = 5000;
