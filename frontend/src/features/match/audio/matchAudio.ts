import type { AbilityId } from "@/game/domain/abilities/ability";
import { DEFAULT_TIMINGS } from "@/features/shared/config";
import type { MatchView, TileEffectKind, TileEffectView } from "../model/matchView";
import type { DeadSound } from "./deadSounds";
import type { MatchSounds } from "./soundEffects";
import { BJORN_VOICES, CARD_VOICES, KAGE_VOICES, SERAPH_VOICES, SNOW_VOICES, WINTER_VOICES } from "./voices";

interface ViewSource {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => MatchView | null;
  /** How many times faster the playback runs (2×, a skip): sounds timed into an animation come that much sooner. */
  readonly playbackRate?: number;
}

/** Plays sounds by diffing consecutive views: driven by the view, not game events, so it stays in sync with the animation. */
export function connectMatchAudio(source: ViewSource, sounds: MatchSounds): () => void {
  let previous = source.getSnapshot();

  return source.subscribe(() => {
    const next = source.getSnapshot();
    if (previous && next && next !== previous) playTransition(previous, next, sounds, source.playbackRate ?? 1);
    previous = next;
  });
}

type EffectSound = (sounds: MatchSounds, effect: TileEffectView, rate: number, view: MatchView) => void;

const EFFECT_SOUNDS: Record<TileEffectKind, EffectSound> = {
  portal: (sounds) => sounds.portal(),
  trap: (sounds) => sounds.trap(),
  hiddenTrap: (sounds) => sounds.trap(),
  advance: (sounds) => sounds.boost(),
  extraTurn: (sounds) => sounds.bonus(),
  skipTurn: (sounds) => sounds.penalty(),
  turnSkipped: (sounds) => sounds.penalty(),
  snowDrained: (sounds) => sounds.penalty(),
  voidSwallowed: (sounds) => sounds.hellGrasp(),
  riftOpened: (sounds) => sounds.portal(),
  voidCast: (sounds) => sounds.portal(),
  voidSeized: (sounds) => sounds.hellGrasp(),
  voidEchoed: (sounds) => sounds.hellGrasp(),
  trapBlocked: (sounds) => sounds.shieldBlock(),
  abilityBlocked: (sounds) => sounds.shieldBlock(),
  trapCurse: (sounds) => sounds.penalty(),
  realmEnter: (sounds, effect) => sounds.realmGate(effect.realm ?? "infernal"),
  blessing: (sounds) => sounds.bonus(),
  teleport: (sounds) => sounds.portal(),
  abilityReady: (sounds) => sounds.bonus(),
  abilityUsed: (sounds, effect, rate, view) => {
    sounds.powerUp();
    // Once her Eternal Winter reigns, the Fairy's ability freezes a tile instead of snowing: its own lines.
    if (effect.ability?.id === "fairyBloom" && view.winter) sounds.voice(WINTER_VOICES.freeze, rate);
    else if (effect.ability) sounds.abilityVoice(effect.ability.id, rate);
  },
  cleansed: (sounds) => sounds.portal(),
  trampled: (sounds, _effect, rate, view) => {
    sounds.shove();
    // Akane tramples too during her Impetus: only Bjorn gloats.
    if (abilityOf(view, view.fx.trample?.by) === "untamed") sounds.voice(BJORN_VOICES.trample, rate);
  },
  repelled: (sounds, _effect, rate) => {
    sounds.shove();
    sounds.voice(KAGE_VOICES.repelled, rate);
  },
  timeBent: (sounds) => sounds.portal(),
  fallen: (sounds, _effect, rate) => {
    sounds.fall();
    sounds.voice(SERAPH_VOICES.fell, rate);
  },
  crown: (sounds, effect, rate) => {
    // The infernal crown comes with the fall, whose line already plays.
    if (effect.crown === "infernal") return sounds.powerUp();
    sounds.bonus();
    sounds.voice(SERAPH_VOICES.crowned, rate);
  },
  heavenBarred: (sounds) => sounds.penalty(),
  dragged: (sounds) => sounds.realmGate("infernal"),
  // Reactive, so no abilityUsed carries her line: the verdict itself does.
  verdict: (sounds, _effect, rate) => {
    sounds.abilityVoice("silentVerdict", rate);
    sounds.shieldBlock();
    sounds.thunder(0.9);
  },
  marked: (sounds) => sounds.shieldBlock(),
  marched: (sounds) => sounds.boost(),
  scarletLit: (sounds) => sounds.powerUp(),
  ignited: (sounds) => sounds.trap(),
  quenched: (sounds) => sounds.shieldBlock(),
  kindled: (sounds) => sounds.bonus(),
  impetus: (sounds) => sounds.powerUp(),
  emberSlid: (sounds) => sounds.boost(),
  emberStep: (sounds) => sounds.bonus(),
  hotBlood: (sounds) => sounds.thunder(0.5),
  fuel: (sounds) => sounds.bonus(),
  weeded: (sounds) => sounds.shieldBlock(),
  burntRoll: (sounds) => sounds.penalty(),
  fireFed: (sounds) => sounds.bonus(),
  supernova: (sounds) => {
    sounds.thunder(0.8);
    sounds.powerUp();
  },
  timedOut: (sounds) => sounds.penalty(),
  gaveUp: (sounds) => sounds.penalty(),
  decree: (sounds) => sounds.penalty(),
  judgment: (sounds) => {
    sounds.thunder(0.7);
    sounds.powerUp();
  },
  luckRigged: (sounds) => sounds.powerUp(),
  rouletteSpin: () => {},
  rouletteLanded: (sounds, effect) => (effect.roulette?.won ? sounds.bonus() : sounds.penalty()),
  bluffCalled: (sounds) => sounds.trap(),
  coinToss: () => {},
  coinLanded: (sounds, effect) => (effect.coin?.heads ? sounds.bonus() : sounds.penalty()),
  gambleEnergy: (sounds, effect) => (effect.gambleEnergy?.won ? sounds.bonus() : sounds.penalty()),
  forged: (sounds) => sounds.bonus(),
  gamble: (sounds, effect) => (effect.gamble?.won ? sounds.bonus() : sounds.penalty()),
  // Breaking one's own seal (alone on the board) pays out; anyone else's strikes.
  seal: (sounds, effect) => (effect.seal?.owner === effect.playerId ? sounds.bonus() : sounds.trap()),
  // The fairy's own enchanted tile carries her on; anyone else's traps them in the snow.
  enchanted: (sounds, effect, rate, view) => {
    const own = effect.enchanted?.owner === effect.playerId;
    if (own) sounds.boost();
    else sounds.penalty();
    // Only the Fairy's own snow speaks: not the violet snow Zarek took from her.
    if (abilityOf(view, effect.enchanted?.owner) !== "fairyBloom") return;
    if (own) sounds.voice(SNOW_VOICES.slide, rate);
    else if ((effect.enchanted?.frozen ?? 0) > 0) sounds.voice(SNOW_VOICES.caught, rate);
  },
  flames: (sounds, effect, rate, view) => {
    sounds.trap();
    // Only Kage's own flame speaks: not a devoured one Zarek set down.
    if (abilityOf(view, effect.flames?.owner) === "ocularAwakening") sounds.voice(KAGE_VOICES.scorched, rate);
  },
  winter: (sounds, _effect, rate) => {
    sounds.boost();
    sounds.voice(WINTER_VOICES.began, rate);
  },
  armour: (sounds) => sounds.shieldBlock(),
  specter: (sounds) => sounds.penalty(),
  elementBent: (sounds) => sounds.powerUp(),
  attuned: (sounds) => sounds.bonus(),
  convergence: (sounds) => {
    sounds.thunder(0.6);
    sounds.powerUp();
  },
  wallRaised: (sounds) => sounds.thunder(0.4),
  wallStrengthened: (sounds) => sounds.shieldBlock(),
  wallHit: (sounds) => sounds.shieldBlock(),
  wallCrumbled: (sounds) => sounds.thunder(0.3),
  eternalEclipse: (sounds) => sounds.morwen("moon"),
  entranced: (sounds) => sounds.penalty(),
  susanooSword: (sounds) => sounds.thunder(0.6),
  amaterasuBreeze: (sounds) => sounds.powerUp(),
  tetherBound: (sounds) => sounds.boost(),
  tetherPulled: (sounds) => sounds.boost(),
  tetherSwapped: (sounds) => sounds.boost(),
  combustionReady: (sounds) => sounds.bonus(),
  combustion: (sounds) => sounds.thunder(0.8),
  breezeArmed: (sounds) => sounds.bonus(),
  breezeStolen: (sounds) => sounds.penalty(),
  breezeResisted: (sounds) => sounds.shieldBlock(),
  inversion: (sounds) => sounds.powerUp(),
  tileInverted: (sounds, effect) =>
    ["pushBack", "loseTurn", "discard", "drain", "hell"].includes(effect.inverted ?? "")
      ? sounds.penalty()
      : sounds.bonus(),
  graveyardOpened: (sounds) => sounds.bonus(),
  magnumOpus: (sounds) => sounds.powerUp(),
  emp: (sounds) => sounds.thunder(),
  memoryOverload: (sounds) => sounds.electricRush(1.2),
  corrupted: (sounds) => sounds.penalty(),
  firewall: (sounds) => sounds.shieldBlock(),
  dataCollapse: (sounds) => sounds.penalty(),
  alvaThrust: (sounds) => sounds.boost(),
  apocalypse: (sounds) => sounds.thunder(),
  voidApex: (sounds) => sounds.thunder(),
  voidRollTaken: (sounds) => sounds.portal(),
  specterPlanted: (sounds) => sounds.portal(),
  wardenFaded: (sounds) => sounds.portal(),
  pocketPicked: (sounds) => sounds.penalty(),
  wardenRevealed: (sounds) => sounds.shieldBlock(),
  cloneRaised: (sounds) => sounds.portal(),
  cloneShattered: (sounds) => sounds.shieldBlock(),
  faceStolen: (sounds) => sounds.powerUp(),
  stolenUsed: (sounds) => sounds.powerUp(),
  mirrorArmed: (sounds) => sounds.bonus(),
  eclipse: (sounds) => sounds.thunder(),
  flooded: (sounds) => sounds.portal(),
  whirlpool: (sounds) => sounds.hellGrasp(),
  surfed: (sounds) => sounds.boost(),
  soaked: (sounds) => sounds.penalty(),
  tideToll: (sounds) => sounds.bonus(),
  currentReversed: (sounds) => sounds.powerUp(),
  tunnel: (sounds) => sounds.portal(),
  leviathan: (sounds) => sounds.thunder(),
  deluge: (sounds) => sounds.thunder(),
  sealsWritten: (sounds) => sounds.portal(),
  prophecyWritten: (sounds) => sounds.powerUp(),
  prophecyJudged: (sounds, effect) => ((effect.count ?? 0) > 0 ? sounds.penalty() : sounds.shieldBlock()),
  contractSigned: (sounds) => sounds.cardDraw(),
  cardsPoisoned: (sounds) => sounds.penalty(),
  scrollBroken: (sounds, effect) => (effect.count === 1 ? sounds.bonus() : sounds.penalty()),
  poisonBacklash: (sounds) => sounds.penalty(),
  handSpasm: (sounds) => sounds.penalty(),
  doubleImpact: (sounds) => sounds.powerUp(),
  crystalsRaised: (sounds) => sounds.thunder(0.3),
  crystalShattered: (sounds) => sounds.shove(),
  moveDebt: (sounds) => sounds.penalty(),
  charmed: (sounds) => sounds.bonus(),
  charmFaded: (sounds) => sounds.shieldBlock(),
  loveRefused: (sounds) => sounds.shieldBlock(),
  loveShieldStruck: (sounds) => sounds.shieldBlock(),
  crimsonBall: (sounds) => sounds.powerUp(),
  waltz: (sounds) => sounds.portal(),
  breathShared: (sounds) => sounds.bonus(),
  battleCried: (sounds) => sounds.powerUp(),
  heartBorrowed: (sounds) => sounds.bonus(),
  debtPaid: (sounds) => sounds.shieldBlock(),
  echoReady: (sounds) => sounds.bonus(),
  echoed: (sounds) => sounds.bonus(),
  pillarRaised: (sounds) => sounds.realmGate("celestial"),
  seraphJudgment: (sounds) => sounds.realmGate("celestial"),
  desecrated: (sounds) => sounds.penalty(),
  ashAura: (sounds) => sounds.realmGate("infernal"),
  apocalypseFall: (sounds) => sounds.hellGrasp(),
  hellGate: (sounds) => sounds.realmGate("infernal"),
  soulMarked: (sounds) => sounds.realmGate("infernal"),
  soulPaid: (sounds) => sounds.penalty(),
  // What the beasts themselves do is heard as they act (see playMorwen).
  beast: (sounds, effect) => {
    if (effect.beast?.act === "portalBarred") sounds.shieldBlock();
    else if (effect.beast?.act === "dollReturned") sounds.bonus();
    else if (effect.beast?.act === "morwenClung") sounds.beast("spider", "pull");
    else if (effect.beast?.act === "spiderlingTied") sounds.beast("spider", "arrive");
  },
  // The skeletons themselves are heard as they act (see playNecromancer).
  undead: (sounds, effect) => {
    const sound = effect.undead && DEAD_EFFECT_SOUNDS[effect.undead.act];
    if (sound) sounds.dead(sound);
  },
};

const DEAD_EFFECT_SOUNDS: Partial<Record<NonNullable<TileEffectView["undead"]>["act"], DeadSound>> = {
  soulReleased: "soul",
  colossusRose: "colossus",
  colossusFell: "colossusFall",
  nightOfDeadFell: "night",
  nightOfDeadEnded: "dawn",
};

function abilityOf(view: MatchView, playerId: string | undefined): AbilityId | null {
  return view.players.find((player) => player.id === playerId)?.ability ?? null;
}

function playMorwen(previous: MatchView, next: MatchView, sounds: MatchSounds): void {
  const { beast, doll, shift } = next.fx;
  if (beast && beast.id !== previous.fx.beast?.id) {
    const kind = next.beasts.find(({ id }) => id === beast.beastId)?.kind;
    if (kind) sounds.beast(kind, beast.act);
  }
  if (doll && doll.id !== previous.fx.doll?.id) sounds.morwen(doll.failed ? "charred" : "pins");
  if (shift && shift.id !== previous.fx.shift?.id) sounds.morwen("shift");
  if (next.effect !== previous.effect && next.effect?.beast?.act === "crimsonMoonRose") sounds.morwen("moon");
}

function playNecromancer(previous: MatchView, next: MatchView, sounds: MatchSounds): void {
  const { dead, plague, graveHands, rebirth } = next.fx;
  const before = previous.fx;
  // A skeleton beaten in a duel already fell apart to that sound.
  const beaten = dead?.act === "crumble" && before.dead?.act === "duel" && before.dead.ids[0] === dead.ids[0];
  if (dead && dead.id !== before.dead?.id && !beaten)
    sounds.dead(dead.act === "duel" ? (dead.won ? "duelWon" : "duelLost") : dead.act);
  if (plague && plague.id !== before.plague?.id) sounds.dead("plague");
  if (graveHands && graveHands.id !== before.graveHands?.id) sounds.dead("hands");
  if (rebirth && rebirth.phase !== (before.rebirth?.id === rebirth.id ? before.rebirth.phase : null))
    sounds.dead(rebirth.phase === "fall" ? "fall" : "wake");
}

function playKage(previous: MatchView, next: MatchView, sounds: MatchSounds, rate: number): void {
  const { conjuring, emotes } = next.fx;
  // Out of a card, the card's own line is still being spoken.
  if (conjuring?.clip && conjuring.clip !== "cast" && conjuring.id !== previous.fx.conjuring?.id && !conjuring.card)
    sounds.voice(KAGE_VOICES[conjuring.clip], rate);
  if (emotes === previous.fx.emotes) return;
  for (const { id: playerId, ability } of next.players) {
    const made = emotes[playerId];
    if (ability === "ocularAwakening" && made?.emote === "signature" && made.id !== previous.fx.emotes[playerId]?.id)
      sounds.voice(KAGE_VOICES.gesture, rate);
  }
}

function playTransition(previous: MatchView, next: MatchView, sounds: MatchSounds, rate: number): void {
  // Die impacts come from the 3D throw itself (see DiceThrow), in sync with each bounce.
  if (!previous.isRolling && next.isRolling) sounds.diceShake();
  if (next.poweredPlayerId !== null && next.poweredPlayerId !== previous.poweredPlayerId) sounds.powerUp();

  // Dormant Fury: a whine and thunder as the dash starts, thunder again on arrival.
  if (next.fx.dash && next.fx.dash.id !== previous.fx.dash?.id) {
    sounds.electricRush(DEFAULT_TIMINGS.dashLaunchMs / 1000 / rate);
    sounds.thunder(DEFAULT_TIMINGS.dashLaunchMs / 1000 / rate);
  }
  if (next.fx.dash?.arrived && !previous.fx.dash?.arrived) sounds.thunder();
  if (next.fx.held && !previous.fx.held) sounds.heldFrame();
  playMorwen(previous, next, sounds);
  playNecromancer(previous, next, sounds);
  playKage(previous, next, sounds, rate);
  if (next.fx.drag && next.fx.drag.id !== previous.fx.drag?.id) sounds.hellGrasp();
  if (next.fx.volley && next.fx.volley.id !== previous.fx.volley?.id)
    sounds.arrowVolley(DEFAULT_TIMINGS.arrowVolleyMs / 1000 / rate);
  if (next.effect && next.effect !== previous.effect) EFFECT_SOUNDS[next.effect.kind](sounds, next.effect, rate, next);
  if (next.fx.cast && next.fx.cast.id !== previous.fx.cast?.id) {
    sounds.cardCast(next.fx.cast.card.cardId, rate);
    const line = CARD_VOICES[next.fx.cast.card.cardId];
    if (line) sounds.voice(line, rate);
  }
  if (next.fx.drawing && next.fx.drawing.id !== previous.fx.drawing?.id) sounds.cardFlip();
  if (next.lastDrawnUid !== null && next.lastDrawnUid !== previous.lastDrawnUid) sounds.cardDraw();

  // Footsteps come from the running figures themselves (see PlayerToken), on each foot as it lands: only leaps here.
  for (const player of next.players) {
    // A lightning dash is heard as thunder, not steps.
    if (next.fx.dash?.playerId === player.id && !next.fx.dash.arrived) continue;
    const before = previous.players.find((other) => other.id === player.id);
    if (!before || before.position === player.position) continue;

    const effect = next.effect;
    const isTeleport =
      (effect?.kind === "portal" ||
        effect?.kind === "trap" ||
        effect?.kind === "hiddenTrap" ||
        effect?.kind === "teleport") &&
      effect.playerId === player.id &&
      effect.to === player.position;
    if (isTeleport || Math.abs(player.position - before.position) > 1) sounds.leap();
  }

  if (previous.winnerId === null && next.winnerId !== null) sounds.win();
}
