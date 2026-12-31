// Wire protocol between the match host (TV tab today, FastAPI room later) and each controller. Types only.
import type { GameCommand } from "../../domain/core/commands";
import type { GameErrorCode } from "../../domain/core/errors";
import type { GameEvent } from "../../domain/core/events";
import type { PlayerId } from "../../domain/core/ids";
import type { GameState } from "../../domain/types";

/** Refusals decided by the host before the rules run; never reach the domain. */
export type HostErrorCode =
  "NOT_SEATED" | "NOT_YOUR_SEAT" | "RESTART_NOT_ALLOWED" | "GIVE_UP_NOT_ALLOWED" | "SERVER_ERROR";

/** The last three only come from the room server: a bad or expired login, no such room, and see CloseReason. */
export type JoinRefusal =
  "ROOM_FULL" | "SEAT_TAKEN" | "UNKNOWN_SEAT" | "UNAUTHORIZED" | "UNKNOWN_ROOM" | "RULES_CHANGED";

/**
 * HOST_CLOSED: the match ended for everyone; SEAT_RELEASED: the host freed this client's seat;
 * RULES_CHANGED: the server was updated and the match belongs to rules it no longer runs.
 */
export type CloseReason = "HOST_CLOSED" | "SEAT_RELEASED" | "RULES_CHANGED";

export type WireCommandResult = { ok: true } | { ok: false; code: GameErrorCode | HostErrorCode };

// ---- controller → host. `clientId` is stable per screen (kept across reloads) so a seat can be reclaimed.

export interface JoinMessage {
  type: "join";
  clientId: string;
  /** "spectator" sees no secrets and sends no commands (the TV, or a phone still picking a seat). */
  role: "player" | "spectator";
  /** Omitted: the seat this client already holds, else the first free one. */
  seat?: PlayerId;
  /** Shown to the table in presence. */
  name?: string;
  /** The character the player wants; only a hint for a future pre-game lobby, the seats are fixed today. */
  character?: string;
  /** The account's access token; online rooms seat players by account, party rooms ignore it. */
  token?: string;
}

export interface CommandMessage {
  type: "command";
  clientId: string;
  /**
   * Echoed in the result so the controller can match it to its pending send.
   * @asType integer
   */
  requestId: number;
  command: GameCommand;
}

export interface ResyncMessage {
  type: "resync";
  clientId: string;
  /**
   * The last seq this controller applied; the host replays what follows or sends a fresh snapshot.
   * @asType integer
   */
  sinceSeq: number;
}

/** The board is on this screen: from here on the player's time counts. Sent again after each join. */
export interface ReadyMessage {
  type: "ready";
  clientId: string;
}

/** A gesture a figure can make for the others: a clip of its model ("signature" is each character's own). */
export type Emote = "wave" | "laugh" | "victory" | "defeat" | "kiss" | "refuse" | "signature";

/** Only for show: nothing in the match changes, and one sent too soon after the last is dropped. */
export interface EmoteMessage {
  type: "emote";
  clientId: string;
  /** Which of this screen's players, when friends share it. */
  playerId?: PlayerId;
  emote: Emote;
}

export interface LeaveMessage {
  type: "leave";
  clientId: string;
}

export type ControllerMessage =
  JoinMessage | CommandMessage | ResyncMessage | ReadyMessage | EmoteMessage | LeaveMessage;

// ---- host → controller. `to` names the receiving clientId (a shared channel delivers to everyone).

/** Sent on join and when a resync can't be replayed; the same shape as the GameClient Snapshot. */
export interface SnapshotWireMessage {
  type: "snapshot";
  to: string;
  /** @asType integer */
  seq: number;
  /** Already projected for this client's seat. */
  state: GameState;
  /** null = spectator. */
  localPlayerId: PlayerId | null;
  /** Every seat this screen plays, when friends share it; its state then shows each of their hands. */
  localPlayerIds?: PlayerId[];
}

export interface JoinRefusedMessage {
  type: "joinRefused";
  to: string;
  reason: JoinRefusal;
}

export interface UpdateWireMessage {
  type: "update";
  to: string;
  /** @asType integer */
  seq: number;
  state: GameState;
  events: GameEvent[];
}

export interface CommandResultMessage {
  type: "commandResult";
  to: string;
  /** @asType integer */
  requestId: number;
  result: WireCommandResult;
}

export interface SeatPresence {
  playerId: PlayerId;
  /** The in-game player name. */
  playerName: string;
  /** Who holds the seat (their join name), null while free. */
  controllerName: string | null;
  /** Hint sent by the controller holding the seat. */
  character: string | null;
  /** The computer plays it, so no controller may take it. */
  computer?: boolean;
  /**
   * Their team; left out when everyone plays alone.
   * @asType integer
   */
  team?: number;
}

/** Sent to every client whenever someone joins or leaves. */
export interface PresenceMessage {
  type: "presence";
  to: string;
  seats: SeatPresence[];
  /** @asType integer */
  spectators: number;
}

export interface ClosedMessage {
  type: "closed";
  to: string;
  reason: CloseReason;
}

/** A player's figure makes a gesture, for every screen. */
export interface EmotedMessage {
  type: "emoted";
  to: string;
  playerId: PlayerId;
  emote: Emote;
}

export type HostMessage =
  | SnapshotWireMessage
  | JoinRefusedMessage
  | UpdateWireMessage
  | CommandResultMessage
  | PresenceMessage
  | EmotedMessage
  | ClosedMessage;
