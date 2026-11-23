import type { TileId, TimedBlessing } from "../../board/types";
import type { PlayerId } from "../../core/ids";

/** Seraphiel's crown: won coming out of heaven, turned infernal by the Fall. */
export type Crown = "seraphic" | "infernal";

/** Seraphiel's own state on his Player; everyone else keeps NO_SERAPH (see cards.ts). */
export interface SeraphState {
  /** Uses of Seraph's Blessing so far (the Celestial Echo wakes every ECHO_EVERY). */
  uses: number;
  /** The Celestial Echo is waiting for him to double a heaven card or blessing. */
  echo: boolean;
  /** Pillar of Holy Light: +PILLAR_BONUS on rolls while a blessing lasts. */
  pillar: boolean;
  /** Apocalypse Fall: his rolls left that open a hell gate behind him. */
  gateTurns: number;
}

/** A gate into hell the Fallen Angel left on a main-path tile: whoever else stops on it falls in. */
export interface HellGate {
  tile: TileId;
  owner: PlayerId;
}

export type SeraphielEvent =
  /** Seraphiel is the Fallen Angel for good. */
  | { type: "seraphielFell"; playerId: PlayerId; tile: TileId }
  /** Only the seraphic one; the infernal crown comes with seraphielFell. */
  | { type: "crownGained"; playerId: PlayerId; crown: Crown }
  /** The Fallen Angel on a celestial portal: heaven stays shut and chains him for `rounds`. */
  | { type: "heavenBarred"; playerId: PlayerId; tile: TileId; rounds: number }
  | {
      type: "graceOffered";
      playerId: PlayerId;
      tile: TileId;
      offer: "blessing" | "relic";
    }
  | { type: "echoReady"; playerId: PlayerId }
  /** The Celestial Echo copied a heaven card or doubled a blessing. */
  | { type: "echoed"; playerId: PlayerId; cardId?: string; blessing?: TimedBlessing }
  | { type: "pillarRaised"; playerId: PlayerId }
  | { type: "judgmentBlessed"; playerId: PlayerId; blessings: readonly TimedBlessing[] }
  | { type: "heavenDesecrated"; playerId: PlayerId; targetId: PlayerId; count: number }
  | { type: "ashAura"; playerId: PlayerId; victims: readonly PlayerId[] }
  | { type: "apocalypseFallen"; playerId: PlayerId; victims: readonly PlayerId[] }
  | { type: "hellGateOpened"; playerId: PlayerId; tile: TileId }
  | {
      type: "hellDragged";
      playerId: PlayerId;
      targetId: PlayerId;
      from: TileId;
      to: TileId;
    };
