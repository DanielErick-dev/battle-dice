import { session } from "@/features/account/session";
import type { MatchRecording } from "@/game/application/replayGameClient";
import type { Method } from "@/lib/api/http";
import type {
  BotPatch,
  CompanionIn,
  JoinIn,
  MatchOut,
  RankingEntry,
  ReplayOut,
  RoomIn,
  RoomListing,
  RoomOut,
  RoomPatch,
  SeatPatch,
  StatsOut,
} from "@/lib/api/rest";

// The API's own types, generated from its schemas (see contracts/README.md), so in snake_case.
export type {
  MatchOut as PlayedMatch,
  RankingEntry,
  RoomListing,
  RoomOut as Room,
  SeatOut as RoomSeat,
  StatsOut as Record,
} from "@/lib/api/rest";

const call = <T>(method: Method, path: string, body?: unknown) => session.api.request<T>(method, path, body);

const at = (code: string) => `/rooms/${encodeURIComponent(code)}`;

export const onlineApi = {
  openRooms: () => call<RoomListing[]>("GET", "/rooms"),
  myRoom: () => call<RoomOut | null>("GET", "/me/room"),
  create: (room: RoomIn) => call<RoomOut>("POST", "/rooms", room),
  room: (code: string) => call<RoomOut>("GET", at(code)),
  join: (code: string, character: string, look: string | null) =>
    call<RoomOut>("POST", `${at(code)}/join`, { character, look } satisfies JoinIn),
  leave: (code: string) => call<void>("POST", `${at(code)}/leave`),
  update: (code: string, patch: RoomPatch) => call<RoomOut>("PATCH", at(code), patch),
  updateMe: (code: string, patch: SeatPatch) => call<RoomOut>("PATCH", `${at(code)}/me`, patch),
  addCompanion: (code: string, name: string, character: string, look: string | null) =>
    call<RoomOut>("POST", `${at(code)}/companions`, { name, character, look } satisfies CompanionIn),
  updateCompanion: (code: string, seat: string, patch: BotPatch) =>
    call<RoomOut>("PATCH", `${at(code)}/companions/${seat}`, patch),
  addBot: (code: string, character: string) =>
    call<RoomOut>("POST", `${at(code)}/bots`, { character } satisfies JoinIn),
  updateBot: (code: string, seat: string, patch: BotPatch) => call<RoomOut>("PATCH", `${at(code)}/bots/${seat}`, patch),
  removeSeat: (code: string, seat: string) => call<RoomOut>("DELETE", `${at(code)}/seats/${seat}`),
  start: (code: string) => call<RoomOut>("POST", `${at(code)}/start`),
  backToLobby: (code: string) => call<RoomOut>("POST", `${at(code)}/lobby`),
  matches: () => call<MatchOut[]>("GET", "/me/matches"),
  record: () => call<StatsOut>("GET", "/me/stats"),
  ranking: () => call<RankingEntry[]>("GET", "/ranking"),
  replay: (id: string) =>
    call<Omit<ReplayOut, "recording"> & { recording: MatchRecording }>(
      "GET",
      `/matches/${encodeURIComponent(id)}/replay`,
    ),
};
