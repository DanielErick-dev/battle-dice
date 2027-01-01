import type { ComponentType, RefObject } from "react";
import type { Object3D, Vector3 } from "three";
import type { Board, Player, PlayerId, TileId } from "@/game/domain/types";
import type { CharacterClip, CharacterDefinition } from "@/features/characters";
import type { Acting } from "@/features/characters/core/acting";
import type { CardCastView, MatchView } from "../../model/matchView";
import type { BoardLayout } from "@/features/shared/board/boardLayout";
import type { Footing } from "../environment/shared/footing";
import type { Hit } from "../token/impact";

/** What the view says a figure is doing now (see tokenSignals). */
export interface TokenSignals {
  /** Leaps in an arc instead of running to its next tile. */
  isTeleporting: boolean;
  /** Its next tile is where its walk ends: it slows to a stop on the way (the brake clip). */
  isArriving: boolean;
  /** How long that last tile's braking takes at the match's pace. */
  arriveSeconds: number;
  /** Crossing the board as lightning (Dormant Fury): unseen. */
  isDashing: boolean;
  /** Dormant Fury awake, waiting for the roll. */
  isFuryAwake: boolean;
  isActive: boolean;
  isPowered: boolean;
  /** Sits on its chair while it has lost turns (not while snowbound or chained). */
  isResting: boolean;
  /** A fresh id per trample this figure acts out as Bjorn. */
  shove: number | null;
  /** A fresh id each time this figure's Susanoo throws someone back. */
  repels: number | null;
  /** A fresh id each time her Susanoo is about to punch the wolf leaping at her. */
  punches: number | null;
  /** A fresh id each time she cuts with the Susanoo's sword. */
  slashes: number | null;
  /** The Eternal Eclipse hanging over her, by its id. */
  eclipsed: number | null;
  /** Walking into Kage's black fire in a trance. */
  entranced: boolean;
  /** A fresh id per trample (or Susanoo) that sends this figure flying. */
  knocked: number | null;
  /** A fresh id per hop on the Crystal Fairy's own snow. */
  hop: number | null;
  /**
   * Hell's Drag on this figure: held, dragged under, then climbing back out in hell (`over`). `willing`: the
   * Necromancer leaving one body for another the same way, without a cry for help.
   */
  dragged: { id: number; phase: "grab" | "sink" | "over"; willing?: boolean } | null;
  /** Diving into the Mystic Gate's portal, then out of the one at the far end. */
  gate: { id: number; phase: "in" | "out" } | null;
  /** The card this player just cast. */
  cast: CardCastView | null;
  /** A fresh id per use of their ability. */
  abilityCast: number | null;
  /** A fresh id when Seraphiel falls. */
  fell: number | null;
  /** A fresh id per verdict Themis passes: she guards, points at the one judged and scoffs at them. */
  verdict: number | null;
  /** A fresh id per outburst Akane acts out (striking the ground, stomping in a fury) and its clip. */
  outburst: { id: number; clip: CharacterClip } | null;
  /** A fresh id per gesture their player asks for, made only while nothing else is going on. */
  emote: { id: number; clip: CharacterClip } | null;
  /** A fresh id per trap Vinicius hoes out. */
  weeded: number | null;
  /** On a wall's tile mid-walk: jumping over it (his own, or knocked back across one). */
  overWall: boolean;
  /** Dragged along by one of Morwen's beasts or by hands out of the grave: off their feet, not running. */
  hauled: boolean;
  /** Held so fast (down a frog's throat, in hands of bone) that they cry for help even while not moved. */
  gripped: boolean;
  /** Squaring up to a skeleton, dice in the air. */
  duelling: boolean;
  /** The latest hit taken or blast dealt (see token/impact). */
  hit: Hit | null;
}

/** Refs the token's frame loop fills every frame, for the effects that follow its motion. */
interface TokenLive {
  seated: RefObject<boolean>;
  /** The cast clip itself is playing (not the hold after it). */
  bladesOut: RefObject<boolean>;
  /** Lightning trails the limbs (into and out of a dash). */
  crackling: RefObject<boolean>;
  charged: RefObject<boolean>;
  /** The hand prop is held, before the cast throws it. */
  propHeld: RefObject<boolean>;
  wandOut: RefObject<boolean>;
  /** Its cast or a gesture under way, null otherwise. */
  acting: RefObject<Acting | null>;
  /** Running on foot: the legs' pace (0 when not running), for the dust at its feet. */
  stride: RefObject<number>;
  /** 1 while the body is drawn, fading as it sinks, 0 while it's hidden, gone or a bolt of lightning. */
  shown: RefObject<number>;
}

/** Everything a token effect may need about its figure. */
export interface TokenFx extends TokenSignals {
  player: Player;
  character: CharacterDefinition | null;
  color: string;
  /** Seraphiel after the Fall, drawn charred (no fallen model of his own). */
  charred: boolean;
  /** Filled every frame with the frost wand's tip, in world space. */
  wandTip?: Vector3;
  live: TokenLive;
  /** Set by the frame loop as each one starts, so their bursts fire once and outlive the signal. */
  hopBurst: number | null;
  shoveAt: number | null;
  landing: number | null;
  /** The model has a shove clip (else Bjorn lunges in code). */
  hasShoveClip: boolean;
}

/** Everything a board effect may need. */
export interface BoardFx {
  view: MatchView;
  board: Board;
  layout: BoardLayout;
  footing: Footing;
  /** Sees what their own seals and apparitions are; null shows no secrets. */
  viewerId: PlayerId | null;
  /** The tile's realm track is showing: spells on a sunk track hide with it. */
  shown: (tile: TileId) => boolean;
  /** Each fairy's wand tip, filled by her wand every frame. */
  wandTips: ReadonlyMap<PlayerId, Vector3>;
}

export type TokenEffect = ComponentType<{ token: TokenFx }>;
export type FigureEffect = ComponentType<{ token: TokenFx; figure: Object3D }>;
export type BoardEffect = ComponentType<{ fx: BoardFx }>;
