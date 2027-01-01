import type { Emote } from "@/game/application/party";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import type { CardInstance, Element, PlayerId, TileId } from "@/game/domain/types";

// Every animation below carries an `id` that changes with each one, so the scene and audio replay it once.

/** Dormant Fury's lightning dash; kept after arrival so the bolt can fade. */
interface DashView {
  id: number;
  playerId: PlayerId;
  /** The start tile, then every tile crossed. */
  path: readonly TileId[];
  arrived: boolean;
}

/** A card shown face down, flipped in the middle of the screen, then dealt to the hand. */
export interface CardDrawView {
  id: number;
  playerId: PlayerId;
  card: CardInstance;
  /** The reveal's length (drawRevealMs), so the CSS animation follows a fast-pace match. */
  durationMs: number;
  /** Name of the player it was taken from (Card Gamble), rather than drawn off the deck. */
  takenFrom?: string;
  /** Name of the teammate who handed it over. */
  givenBy?: string;
}

/** Auric's water rolling over `path` as it floods (his tile or the first flooded one first). */
interface TideView {
  id: number;
  playerId: PlayerId;
  path: readonly TileId[];
  /** The camera watches it until what it washed away is gone. */
  rolling: boolean;
}

interface VolleyView {
  id: number;
  playerId: PlayerId;
  from: TileId;
  targets: readonly TileId[];
  /** The rain has landed: the camera goes back to the archer while the arrows fade. */
  settled?: boolean;
}

/** Bjorn's trample in phases: `shove`, `flying`, then `over` until he moves again. */
interface TrampleView {
  id: number;
  by: PlayerId;
  victim: PlayerId;
  tile: TileId;
  /** `rise`: the victim was seated and gets up before the shove. */
  phase: "rise" | "shove" | "flying" | "over";
  /** A Susanoo throwing them back: only the flight, `by` stays put. */
  susanoo?: boolean;
}

/** One of Akane's fires going off: a fireball thrown, a ring bursting out, a pillar, or the Supernova. */
export interface BlazeView {
  id: number;
  kind: "bolt" | "burst" | "pillar" | "nova" | "lob" | "fume";
  playerId: PlayerId;
  /** Hit by fireballs from him (bolt, burst). */
  targetIds: readonly PlayerId[];
  /** Nova: the scarlet tiles whose fire streams back into him. Lob: the tiles his fireball sets alight, in order. */
  tiles: readonly TileId[];
  /** The clip he acts it out with. */
  act?: "strike" | "fume";
}

/** Silent Verdict: a giant scale over the two of them `weigh`s, then `tip`s down on the attacker's side. */
export interface VerdictView {
  id: number;
  judgeId: PlayerId;
  attackerId: PlayerId;
  phase: "weigh" | "tip";
}

/** Hell's Drag: a hand rises on `from` and closes on the target (`grab`), sinks with them, and they're in hell. */
export interface DragView {
  id: number;
  playerId: PlayerId;
  targetId: PlayerId;
  from: TileId;
  phase: "grab" | "sink" | "over";
}

/** Zarek's Void surfacing as a rift on a tile to swallow, open, set down or take something. */
export interface VoidRiftView {
  id: number;
  playerId: PlayerId;
  tile: TileId;
  action: "swallow" | "open" | "cast" | "seize";
}

/** Snow streaming from the Crystal Fairy's wand to a tile she's enchanting. */
interface FrostStreamView {
  id: number;
  playerId: PlayerId;
  tile: TileId;
}

export interface CardCastView {
  id: number;
  playerId: PlayerId;
  card: CardInstance;
  targetId: PlayerId | null;
  value: number | null;
}

/** Three copies fusing into one in the middle of the screen. */
interface CardFusionView {
  id: number;
  playerId: PlayerId;
  card: CardInstance;
}

/** Screen-only one-shots kept apart from board state so the final sync never touches them. */
export interface MatchFx {
  cast: CardCastView | null;
  drawing: CardDrawView | null;
  fusing: CardFusionView | null;
  dash: DashView | null;
  volley: VolleyView | null;
  tide: TideView | null;
  /** Null once Bjorn runs on. */
  trample: TrampleView | null;
  drag: DragView | null;
  /** The camera follows it to each tile. */
  frostStream: FrostStreamView | null;
  voidRift: VoidRiftView | null;
  verdict: VerdictView | null;
  blaze: BlazeView | null;
  /** Kage's jutsu after her signs (or out of a `card`): black fire or the Susanoo; Morwen's `cast` tears fire off a frog. */
  conjuring: { id: number; playerId: PlayerId; clip: "ignite" | "summon" | "cast" | null; card?: true } | null;
  /** The Susanoo's sword cutting ahead of her. */
  slash: { id: number; playerId: PlayerId } | null;
  /** Her breeze over every black fire. */
  breeze: { id: number } | null;
  /** Her Eternal Eclipse: hangs over her for as long as the Susanoo it brought. */
  eclipse: { id: number; playerId: PlayerId } | null;
  /** Walking into her black fire in a trance. */
  entranced: { playerId: PlayerId } | null;
  /** Blind Justice under way: the camera follows each walker in turn. */
  march: { playerId: PlayerId } | null;
  /** Tenzai bending: a burst of the element at his figure (or at `tile`), `targetId` for a bond or a heist. */
  bending: BendingView | null;
  /** Whirlpools spinning on `tiles`. */
  whirlpool: { id: number; playerId: PlayerId; tiles: readonly TileId[] } | null;
  /** Auric's Sea Dragon leaping over the board, its wave breaking on `tiles`. */
  leviathan: { id: number; playerId: PlayerId; tiles: readonly TileId[] } | null;
  /** The Shadow Warden fading into (or out of) the dark, or his clone turning to smoke on `tile`. */
  smoke: { id: number; playerId: PlayerId; tile: TileId } | null;
  /** One of Morwen's beasts doing something (see BeastFigure). */
  beast: BeastActView | null;
  /** The Voodoo Doll taking its pins; `failed` when the target was protected. */
  doll: { id: number; playerId: PlayerId; targetId: PlayerId; failed: boolean } | null;
  /** Morwen in a beast's shape until she stops. */
  shift: { id: number; playerId: PlayerId; form: BeastKind } | null;
  /** The Necromancer's skeletons doing something (see characters/necromancer/Skeleton). */
  dead: DeadActView | null;
  /** The Necromancer leaving one body (`fall`) and getting up in another (`rise`). */
  rebirth: { id: number; playerId: PlayerId; phase: "fall" | "rise"; from: TileId; to: TileId } | null;
  /** Hands of bone holding these players on their way to a trap. */
  graveHands: { id: number; playerIds: readonly PlayerId[] } | null;
  /** The Plague breathed out by, or jumping from, `from` to `to`. */
  plague: { id: number; from: PlayerId; to: PlayerId } | null;
  /** The camera darts over to `tile` and watches it (Tenzai's wall going up there). */
  glance: { tile: TileId } | null;
  /** Time stopped just before an ability's blow (see heldFrame.ts). */
  held: { id: number } | null;
  /** The last gesture each player made (see features/characters/emotes): a new id plays it. */
  emotes: Readonly<Record<PlayerId, { id: number; emote: Emote }>>;
}

/** `playerId` is who it is done to. */
export interface BeastActView {
  id: number;
  beastId: string;
  act:
    | "arrive"
    | "attack"
    | "recoil"
    | "punched"
    | "pull"
    | "love"
    | "howl"
    | "tongue"
    | "spit"
    | "ignite"
    | "flee"
    | "douse"
    | "ash"
    | "leave";
  playerId?: PlayerId;
}

export interface DeadActView {
  id: number;
  /** `merge`: torn apart to build the Colossus. */
  act: "rise" | "duel" | "crumble" | "merge";
  ids: readonly string[];
  /** Who it is done to (or by). */
  playerId?: PlayerId;
  /** The duel's dice, theirs first, and whether they won. */
  dice?: readonly [number, number];
  won?: boolean;
}

export interface BendingView {
  id: number;
  playerId: PlayerId;
  kind: Element | "explosion" | "heist" | "convergence";
  tile?: TileId;
  targetId?: PlayerId;
}

export const NO_FX: MatchFx = {
  cast: null,
  drawing: null,
  fusing: null,
  dash: null,
  volley: null,
  tide: null,
  trample: null,
  drag: null,
  frostStream: null,
  voidRift: null,
  verdict: null,
  blaze: null,
  conjuring: null,
  slash: null,
  breeze: null,
  eclipse: null,
  entranced: null,
  march: null,
  bending: null,
  whirlpool: null,
  leviathan: null,
  smoke: null,
  beast: null,
  doll: null,
  shift: null,
  dead: null,
  rebirth: null,
  graveHands: null,
  plague: null,
  glance: null,
  held: null,
  emotes: {},
};

// Generic over the view so this module needn't import view.ts (which imports MatchFx from here).
export function withFx<V extends { fx: MatchFx }>(view: V, patch: Partial<MatchFx>): V {
  return { ...view, fx: { ...view.fx, ...patch } };
}

/** The id for the next animation of a kind (see MatchFx). */
export function nextFxId(current: { id: number } | null): number {
  return (current?.id ?? 0) + 1;
}
