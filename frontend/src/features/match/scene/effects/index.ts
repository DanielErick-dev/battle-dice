// Every effect on a figure or the board, in mount order; a new one gets a component in its owner's file and a line here.
import { AbilityFlash } from "./abilities";
import { Blaze, Burning, EmberFeet, FuelFire, HandFlame, InnerFlame, PitchFire, ScarletFlames } from "./akane";
import { PinnedTraps, SlungBow, Volley } from "./arrowRain";
import { KnockedBurst, ShoveImpact, UntamedAura, IceCrystals } from "./bjorn";
import { ArcaneBlastFx, DiceSwirl, HealingHerbFx, PoweredAura, RedAura, ShieldFx, WindStepFx } from "./cards";
import { BentTime, GearClock } from "./cronos";
import { Tide } from "./cleansingTide";
import { DashBolt, DashLanding, FuryField, LimbBolts } from "./dormantFury";
import { EnchantedTiles, EternalWinter, FrostWandProp, Snowbound, SnowHop, SnowStream } from "./fairy";
import { AegisFx, HeavenCastFx } from "./heaven";
import { ArmourShell, BlackFlames, Eclipse, HungKunai, SusanooArmour, SwordCuts, Trance } from "./kage";
import { Beasts, Doll, Moon, Presence, Shapes } from "./morwen";
import { Juggling, OwnGesture } from "./gestures";
import { SummonStaff } from "./summonStaff";
import {
  Colossi,
  Dead,
  DeadOfNight,
  GraveCall,
  GraveGrip,
  LostSouls,
  PlagueCloud,
  Rebirth,
  Sickness,
} from "./necromancer";
import { Seals } from "./seals";
import { Fall, HeavenChains, HellsDrag, HellGates } from "./seraphiel";
import { ShadowTraps, WardenSmoke } from "./specters";
import { Flooding, LeviathanLeap, Whirlpools } from "./auric";
import { FootDust, FootShadow } from "./footsteps";
import { HitBurst } from "./impact";
import { Gate, HiddenTrap, MysticGate } from "./tiles";
import { HandVial, VialThrow } from "./transmutation";
import { HeldSword, JusticeMark, Verdict } from "./verdict";
import { Hoe } from "./vinicius";
import { BlownKisses, BorrowedHearts, CharmHearts, CharmRose, CharmThreads, CrimsonBallCircle } from "./enchantress";
import { Bending, BendingHands, Combustion, LitRunes, HiddenBreeze, Orbit, StoneWalls, Tethers } from "./tenzai";
import { ApexPocket, LightBlades, Rifts, SmashedTraps, TheVoid, VoidAtWork } from "./void";
import type { BoardEffect, FigureEffect, TokenEffect } from "./types";
import { BackWings, WornCrown } from "./wings";

export const TOKEN_EFFECTS: {
  /** Round the figure, scaled to its size. */
  aura: readonly TokenEffect[];
  /** At its feet, unscaled. */
  ground: readonly TokenEffect[];
  /** In the figure's own frame, turning with it; mounted before the model. */
  body: readonly TokenEffect[];
  /** Held by the model's bones. */
  figure: readonly FigureEffect[];
} = {
  aura: [
    PoweredAura,
    RedAura,
    Fall,
    UntamedAura,
    Snowbound,
    SnowHop,
    HeavenChains,
    ShoveImpact,
    KnockedBurst,
    DiceSwirl,
    ShieldFx,
    ArmourShell,
    AegisFx,
    HeavenCastFx,
    WindStepFx,
    HealingHerbFx,
    Burning,
    InnerFlame,
    FuelFire,
    EmberFeet,
    Orbit,
    Combustion,
    Moon,
    Eclipse,
    Trance,
    Presence,
    GraveCall,
    Sickness,
    GearClock,
    AbilityFlash,
  ],
  ground: [FuryField, DashLanding, JusticeMark, HitBurst, FootDust, FootShadow],
  body: [SusanooArmour, SwordCuts, VialThrow],
  figure: [
    LightBlades,
    LimbBolts,
    SummonStaff,
    HandVial,
    FrostWandProp,
    HeldSword,
    Hoe,
    HandFlame,
    PitchFire,
    BackWings,
    WornCrown,
    CharmRose,
    SlungBow,
    Juggling,
    OwnGesture,
    HungKunai,
    LitRunes,
    BendingHands,
  ],
};

/** On the board, mounted before the figures. */
export const BOARD_EFFECTS: readonly BoardEffect[] = [
  Gate,
  SmashedTraps,
  Rifts,
  VoidAtWork,
  TheVoid,
  ApexPocket,
  PinnedTraps,
  EnchantedTiles,
  EternalWinter,
  BlackFlames,
  ScarletFlames,
  StoneWalls,
  Tethers,
  CharmThreads,
  BlownKisses,
  CrimsonBallCircle,
  CharmHearts,
  BorrowedHearts,
  HiddenBreeze,
  Flooding,
  IceCrystals,
  HellGates,
  ShadowTraps,
  WardenSmoke,
  Beasts,
  Shapes,
  Doll,
  LostSouls,
  Dead,
  Colossi,
  GraveGrip,
  PlagueCloud,
  Rebirth,
  DeadOfNight,
  Whirlpools,
  LeviathanLeap,
  Seals,
  Volley,
  Tide,
  BentTime,
  HellsDrag,
  Verdict,
  Blaze,
  Bending,
  SnowStream,
  DashBolt,
  HiddenTrap,
  MysticGate,
];

/** Mounted after the figures. */
export const OVERLAY_EFFECTS: readonly BoardEffect[] = [ArcaneBlastFx];

export type { BoardFx, TokenSignals } from "./types";
