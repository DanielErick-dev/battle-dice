export type EffectsQuality = "high" | "low";

export interface PlaybackTimings {
  diceRollMs: number;
  diceRevealMs: number;
  stepMs: number;
  /** The last tile of a walk: slowing from a run to a stop on it (see the brake clip). */
  arriveMs: number;
  effectWarmupMs: number;
  effectTravelMs: number;
  /** A hidden trap bursting out of its tile before the player is thrown back. */
  hiddenTrapRevealMs: number;
  /** A realm gate opening before the player is carried into the track. */
  realmGateMs: number;
  /** How long a notice without movement (extra turn, lost turn) stays up. */
  noticeMs: number;
  /** The Jester's coin spinning before it lands (the coin-heads and coin-tails keyframes). */
  coinTossMs: number;
  /** The Jester's roulette spinning before the ball settles (the roulette-spin keyframes). */
  rouletteSpinMs: number;
  /** A card flying into the arena before its effect plays out. */
  castMs: number;
  /** A drawn card leaving the deck and flipping face up in the middle of the screen. */
  drawRevealMs: number;
  /** Three cards flying together and the fused one revealed (see FusionOverlay). */
  fusionMs: number;
  /** A drawn card sliding into the hand. */
  drawMs: number;
  /** The Alchemist's cast: the vial taken out, thrown (2.3 s in), landing and bursting into smoke, before the Inversion. */
  vialThrowMs: number;
  /** The frame held just before an ability's blow lands, the camera leaning in. */
  heldFrameMs: number;
  /** Each tile of a knock-back (Arcane Blast): faster than walking. */
  pushStepMs: number;
  /** Dormant Fury: the player crouches and throws themselves forward, crackling with lightning. */
  dashLaunchMs: number;
  /** Dormant Fury: lightning strikes the player, who vanishes into it, before the dash. */
  dashStrikeMs: number;
  /** Each tile of the lightning dash: a blur. */
  dashStepMs: number;
  /** Lightning strikes the tile the dash ends on and the player steps out of it. */
  dashArriveMs: number;
  /** Arrow Rain: the archer draws and aims at the sky before loosing. */
  arrowAimMs: number;
  /** Arrow Rain: the arrows fly up out of sight and rain down on their targets. */
  arrowVolleyMs: number;
  /** Arrow Rain: the arrows hit, before the opponents are knocked back. */
  arrowImpactMs: number;
  /** Cleansing Tide: the wave rises and rolls over the tiles ahead, before the spells there are gone. */
  tideMs: number;
  /** Auric's Sea Dragon leaping over the board and diving back in. */
  leviathanMs: number;
  /** A gesture acted out in full before play goes on (Bjorn's roar, Morwen's staff, the Necromancer's haul). */
  longCastMs: number;
  /** Cronos winding his gears and the Monk calling the storm down: up to the beat of the gesture, and a moment past it. */
  gearCastMs: number;
  stormCastMs: number;
  /** The Crystal Fairy hops on her own snow (crouch, jump, landing) before it carries her on. */
  snowHopMs: number;
  /** Time bent on an opponent: the camera goes over to them and stays (halted, they sit down on their chair). */
  timeBentMs: number;
  /** Held on someone knocked back, before they fly and once they've landed. */
  pushFocusMs: number;
  /** Held on a player who just lost turns, long enough to watch them sit down. */
  sitDownMs: number;
  /** A trample on someone seated on their chair: they get up before Bjorn shoves. */
  trampleRiseMs: number;
  /** A trample: Bjorn steps ahead of the one he ran into, turns on them and shoves, up to the blow. */
  trampleShoveMs: number;
  /** A trample: the one shoved flies back to where the knock-back leaves them. */
  trampleFlightMs: number;
  /** A trample: they've landed and Bjorn turns back to run on. */
  trampleRecoverMs: number;
  /** The Fall: Seraphiel's light turns to fire before play goes on. */
  fallMs: number;
  /** Hell's Drag: a red glow wells up around the Fallen Angel as he reaches out. */
  dragCastMs: number;
  /** Hell's Drag: the ground cracks under the victim and the hand rises and closes on them. */
  dragGrabMs: number;
  /** Hell's Drag: the hand sinks back with the victim, before they appear in hell. */
  dragSinkMs: number;
  /** Mystic Gate: the portal opens ahead of the figure and it dives in. */
  gateOpenMs: number;
  /** Mystic Gate: carried across the board unseen, then out of the portal at the far end. */
  gateTravelMs: number;
  /** Silent Verdict: the scale rises over the board and weighs, swinging. */
  verdictWeighMs: number;
  /** Silent Verdict: the scale drops on the attacker's side and judgment strikes them. */
  verdictTipMs: number;
  /** Fairy Bloom: she raises her wand and points it ahead before the snow flies. */
  frostAimMs: number;
  /** Akane's Fire Zone: his pitch winds up and lets go of the fireball (1.6 s into his cast) before the fire lands. */
  fireThrowMs: number;
  /** Akane striking the ground (Hot Blood, the Impetus): the blow lands at 1 s, the fire bursts out after it. */
  fireStrikeMs: number;
  /** Kage's Ocular Awakening: her hand signs, up to the last one held. */
  signsMs: number;
  /** Her hand comes off her eye and the black fire catches (22 frames into her ignite clip). */
  kindleMs: number;
  /** She sinks and pulls the Susanoo out of the ground (18 frames into her summon clip). */
  summonMs: number;
  /** The Susanoo climbs over her and roars. */
  susanooMs: number;
  /** Fairy Bloom: the snow streams from her wand to one tile, and lands. */
  frostStreamMs: number;
  /** Zarek's Void surfaces as a rift on a tile and does its work there. */
  voidRiftMs: number;
  /** A turn's outcome stays in view this long before play (and the camera) moves on to the next player. */
  turnHandoffMs: number;
  /** The handoff after a plain walk: the arrival's brake already held the figure in view where the turn ended. */
  settledHandoffMs: number;
}

export const DEFAULT_TIMINGS: PlaybackTimings = {
  // The 3D die's last bounce settles at 1.12 s (DiceThrow): the result shows as it comes to rest.
  diceRollMs: 1150,
  diceRevealMs: 250,
  stepMs: 480,
  arriveMs: 1000,
  effectWarmupMs: 450,
  effectTravelMs: 750,
  hiddenTrapRevealMs: 900,
  realmGateMs: 1500,
  noticeMs: 1300,
  coinTossMs: 1200,
  rouletteSpinMs: 2200,
  castMs: 1100,
  drawRevealMs: 1500,
  fusionMs: 2600,
  drawMs: 700,
  vialThrowMs: 3400,
  heldFrameMs: 420,
  pushStepMs: 200,
  // The old man's push-off: he crouches, then is flying forward 1.1 s into his dash clip.
  dashLaunchMs: 1100,
  dashStrikeMs: 550,
  dashStepMs: 45,
  dashArriveMs: 700,
  arrowAimMs: 2500,
  arrowVolleyMs: 1500,
  arrowImpactMs: 450,
  tideMs: 2300,
  leviathanMs: 3200,
  longCastMs: 2200,
  gearCastMs: 3100,
  stormCastMs: 3100,
  timeBentMs: 2800,
  pushFocusMs: 450,
  sitDownMs: 2200,
  snowHopMs: 2100,
  trampleRiseMs: 1200,
  trampleShoveMs: 750,
  trampleFlightMs: 1000,
  trampleRecoverMs: 400,
  turnHandoffMs: 700,
  settledHandoffMs: 300,
  fallMs: 2600,
  dragCastMs: 1400,
  dragGrabMs: 1500,
  dragSinkMs: 1100,
  gateOpenMs: 2200,
  gateTravelMs: 1900,
  verdictWeighMs: 1900,
  verdictTipMs: 1300,
  frostAimMs: 1500,
  fireThrowMs: 1700,
  fireStrikeMs: 1800,
  signsMs: 1800,
  kindleMs: 920,
  summonMs: 750,
  susanooMs: 2600,
  frostStreamMs: 2300,
  voidRiftMs: 1800,
};

/** Seconds Akane's fireballs fly (Blaze), and between one tile of his Fire Zone catching and the next. */
export const FIRE_BOLT_SECONDS = 0.5;
export const FIRE_RACE_STEP = 0.2;

/** Each turn's time to think; out of it, the turn is lost. */
export const TURN_SECONDS = 60;
/** How many times each player may stop the match. */
export const PAUSES_PER_PLAYER = 3;

/** Fast pace: the waits between beats (notices, reveals, walking) cut down; animations timed to 3D effects keep theirs. */
const QUICKER: Partial<Record<keyof PlaybackTimings, number>> = {
  diceRevealMs: 0.6,
  stepMs: 0.75,
  arriveMs: 0.7,
  effectWarmupMs: 0.6,
  noticeMs: 0.55,
  drawRevealMs: 0.6,
  drawMs: 0.7,
  pushStepMs: 0.8,
  pushFocusMs: 0.6,
  sitDownMs: 0.7,
  timeBentMs: 0.6,
};

export function quickTimings(base: PlaybackTimings): PlaybackTimings {
  const quick = { ...base };
  for (const [key, factor] of Object.entries(QUICKER) as [keyof PlaybackTimings, number][]) {
    quick[key] = Math.round(base[key] * factor);
  }
  return quick;
}
