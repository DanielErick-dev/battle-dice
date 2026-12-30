import { session } from "@/features/account/session";
import type { Emote } from "@/game/application/party";
import type { MatchRecording } from "@/game/application/replayGameClient";
import type { Method } from "@/lib/api/http";

// Mirrors the API's schemas (backend/app/modules/{rooms,matches}/schemas.py), so in snake_case.
export interface RoomSeat {
  id: string;
  /** Null for a bot or a friend on someone's screen. */
  user_id: string | null;
  /** Null for a bot. */
  name: string | null;
  character: string;
  is_bot: boolean;
  is_host: boolean;
  is_me: boolean;
  /** Played on this screen: my seat, or a friend's beside me. */
  is_mine: boolean;
  /** Name of the account whose screen a friend plays on. */
  companion_of: string | null;
  ready: boolean;
  /** Null when everyone plays alone. */
  team: number | null;
  emote: Emote | null;
  emote_at: string | null;
}

export interface Room {
  code: string;
  kind: "online" | "party";
  status: "lobby" | "playing" | "closed";
  board: string;
  map: string;
  is_public: boolean;
  hourglass: boolean;
  /** Players per team: 0 (alone), 2 or 3. */
  team_size: number;
  is_host: boolean;
  is_member: boolean;
  seats: RoomSeat[];
}

export interface RoomListing {
  code: string;
  board: string;
  map: string;
  host_name: string;
  characters: string[];
  max_players: number;
  team_size: number;
}

export interface NewRoom {
  board: string;
  map: string;
  character: string;
  is_public: boolean;
}

export type RoomPatch = Partial<Pick<Room, "board" | "map" | "is_public" | "hourglass" | "team_size">>;

export interface PlayedMatch {
  id: string;
  board: string;
  map: string;
  finished_at: string;
  winner_id: string | null;
  players: {
    player_id: string;
    name: string;
    character: string;
    team: number | null;
    is_bot: boolean;
    is_me: boolean;
    won: boolean;
  }[];
}

export interface Record {
  played: number;
  won: number;
  characters: { character: string; played: number; won: number }[];
}

export interface RankingEntry {
  name: string;
  played: number;
  won: number;
  is_me: boolean;
}

const call = <T>(method: Method, path: string, body?: unknown) => session.api.request<T>(method, path, body);

const at = (code: string) => `/rooms/${encodeURIComponent(code)}`;

export const onlineApi = {
  openRooms: () => call<RoomListing[]>("GET", "/rooms"),
  myRoom: () => call<Room | null>("GET", "/me/room"),
  create: (room: NewRoom) => call<Room>("POST", "/rooms", room),
  room: (code: string) => call<Room>("GET", at(code)),
  join: (code: string, character: string) => call<Room>("POST", `${at(code)}/join`, { character }),
  leave: (code: string) => call<void>("POST", `${at(code)}/leave`),
  update: (code: string, patch: RoomPatch) => call<Room>("PATCH", at(code), patch),
  updateMe: (code: string, patch: { character?: string; team?: number; ready?: boolean; emote?: Emote }) =>
    call<Room>("PATCH", `${at(code)}/me`, patch),
  addCompanion: (code: string, name: string, character: string) =>
    call<Room>("POST", `${at(code)}/companions`, { name, character }),
  updateCompanion: (code: string, seat: string, patch: { character?: string; team?: number }) =>
    call<Room>("PATCH", `${at(code)}/companions/${seat}`, patch),
  addBot: (code: string, character: string) => call<Room>("POST", `${at(code)}/bots`, { character }),
  updateBot: (code: string, seat: string, patch: { character?: string; team?: number }) =>
    call<Room>("PATCH", `${at(code)}/bots/${seat}`, patch),
  removeSeat: (code: string, seat: string) => call<Room>("DELETE", `${at(code)}/seats/${seat}`),
  start: (code: string) => call<Room>("POST", `${at(code)}/start`),
  backToLobby: (code: string) => call<Room>("POST", `${at(code)}/lobby`),
  matches: () => call<PlayedMatch[]>("GET", "/me/matches"),
  record: () => call<Record>("GET", "/me/stats"),
  ranking: () => call<RankingEntry[]>("GET", "/ranking"),
  replay: (id: string) =>
    call<{ match: PlayedMatch; recording: MatchRecording }>("GET", `/matches/${encodeURIComponent(id)}/replay`),
};
