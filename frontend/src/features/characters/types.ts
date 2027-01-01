import type { AbilityId } from "@/game/domain/abilities/ability";
import type { CrownId } from "./accessories/HeadCrown";
import type { ChairId } from "./accessories/chairs";
import type { WingsId } from "./accessories/wingLooks";
import type { FingerFlameBeats } from "./akane/FingerFlame";
import type { CoinBeats } from "./auric/coinToss";
import type { SnowBreathBeats } from "./fairy/SnowBreath";
import type { HandScaleBeats } from "./themis/scaleSway";

/** Animation clips a model may carry; what each one is for is in this folder's README. */
export type CharacterClip =
  | "idle"
  | "run"
  | "cast"
  | "intro"
  | "showcase"
  | "dash"
  | "land"
  | "shove"
  | "knocked"
  | "rest"
  | "hop"
  | "brake"
  | "sit"
  | "guard"
  | "scoff"
  | "strike"
  | "fume"
  | "quake"
  | "tide"
  | "flare"
  | "gust"
  | "converge"
  | "vault"
  | "punch"
  | "ouch"
  | "dance"
  | "kiss"
  | "refuse"
  | "ignite"
  | "summon"
  | "signature"
  | "victory"
  | "triumph"
  | "defeat"
  | "laugh"
  | "wave"
  | "help"
  | "dragged"
  | "getUp"
  | "leap"
  | "warm"
  | "chat";

/** Seconds each clip lasts, for the clips a model has. */
export type ClipLengths = Partial<Record<CharacterClip, number>>;

export interface CharacterDefinition {
  name: string;
  /** Short title under the name on the character picker. */
  epithet: string;
  /** Accent for the ring under the token, the HUD and the menus. */
  color: string;
  /** Rigged, animated GLB (see CharacterClip). */
  model: string;
  ability: AbilityId;
  /** Ability of a second form the character can turn into mid-match; the codex shows both. */
  fallenAbility?: AbilityId;
  /** Can be picked; the others show on the picker as coming soon (being remade). */
  playable: boolean;
  /** Level in the Organizador that opens them (see features/unlocks); without one they are open from the start. */
  unlockLevel?: number;
  /** Blades of light appear in their hands during the intro (their modelled swords can't move). */
  energyBlades?: boolean;
  /** Seconds into their cast clip when the blow lands: the ability's burst waits for it. */
  castImpactSeconds?: number;
  /** The same for a gesture that strikes nothing: the burst waits for it, without the crack in the ground. */
  castBeatSeconds?: number;
  /** Turned this far round (radians) while the cast clip plays: a throw made side-on still aims down the path. */
  castTurn?: number;
  /** Tint of their Arcane Shield bubble (cyan by default). */
  shieldColor?: string;
  /** Holds her sword in the right hand, always (see JusticeSword). */
  holdsSword?: boolean;
  /** His hoe: stood beside him on the menu (PlantedHoe), out in the match only to hoe a trap out (HeldHoe). */
  holdsHoe?: boolean;
  /** In both his hands between these seconds of his intro, biting the soil at each of `blows` (see WorkedHoe). */
  introHoe?: { from: number; to: number; blows: readonly number[] };
  /** His fire, always: a live flame off each palm (see BodyFlames) and his clothes burning without burning up (ClothFire). */
  handFlame?: boolean;
  /** A prop made in code, held in the right hand in the moves that use it (see HeldVial). */
  handProp?: "vial";
  /** Carries a handbag on her arm for the menu intro's first `seconds` (see Handbag); not a hand prop in the match. */
  introBag?: { seconds: number };
  /** Blows a kiss at the screen `seconds` into the intro: a heart flies there off her lips (see ScreenKiss). */
  introKiss?: { seconds: number };
  /** Walks onto the menu stage over the intro's first `seconds`, from `distance` figure heights back (an in-place walk),
   * at one pace for the `steady` share of that time and then slowing to a stop. */
  introWalk?: { distance: number; seconds: number; steady: number };
  /** Carries her bow slung on her back (see BackBow), and her shot in each clip that has one (see DrawnBow). */
  bow?: BowShots;
  /** Seconds into their own gesture (`signature`) while their hand prop is out. */
  signatureProp?: { from: number; to: number };
  /** Kunai hang from her sash (see SashKunai); one is in her hand between these seconds of her own gesture. */
  sashKunai?: { from: number; to: number };
  /** What they bring out only in their own gesture (see GestureProp). */
  gesture?: GestureBeats;
  /** Juggles through their own gesture between these seconds (see JugglingBalls). */
  juggles?: { from: number; to: number };
  /** Holds the frost wand (see FrostWand) through the intro and while using the ability, instead of leaping. */
  wand?: boolean;
  /** Seconds into their hop clip when the feet leave the ground (a burst of snow round them). */
  hopTakeoffSeconds?: number;
  /** Her intro: when snow and fairy dust pour off the wand (seconds). */
  introWand?: { from: number; to: number };
  /** Wears wings on the back (see Wings): the models are made without them. */
  wings?: WingsId;
  /** Seraphiel's wings once he has fallen (with fallenModel). */
  fallenWings?: WingsId;
  /** Wears a crown on the head (see HeadCrown), and the one once fallen. */
  crown?: CrownId;
  fallenCrown?: CrownId;
  /** Seraphiel's chair once he has fallen. */
  fallenChair?: ChairId;
  /** Their own chair to sit on while they've lost turns (see RestChair); a plain wooden one without. */
  chair?: ChairId;
  /**
   * Their own way of sitting (a sit clip), not the shared rest: the chair is scaled to meet their hips
   * and turned (radians) to the way they end up facing.
   */
  seat?: { scale: number; turn: number };
  /** Seconds into their cast clip when the hand prop is taken out (it's thrown at castImpactSeconds). */
  castPropSeconds?: number;
  /** Seconds into the intro when the held vial is tipped over and poured out, bursting into smoke. */
  introPourSeconds?: number;
  /** Her staff, out in the right hand through her intro and as she uses her ability (see MorwenStaff). */
  holdsStaff?: boolean;
  /** Bends the four elements one after the other in his intro (Tenzai, see TenzaiEntrance). */
  introBending?: boolean;
  /** Their menu intro is a descent out of heaven in a column of light, landing on the pedestal (see HeavenDescent). */
  descends?: boolean;
  /** Seconds into the intro when they break loose: the wings snap open and the ground cracks (see fallenEntrance). */
  introBurstSeconds?: number;
  /** Playing cards circle them through the intro and gather into their raised hand (see JesterCards). */
  introCards?: IntroCardBeats;
  /** She plants her sword in the ground through the intro and calls it back to her hand (see ThemisIntro). */
  introSword?: IntroSwordBeats;
  /** A line they say through their intro on the menu stage, `seconds` into it (a file in public/audio/voices/<character>/). */
  introVoice?: { src: string; seconds: number };
  /** Through the intro they write a sigil in the air that bursts into four scrolls (see ScribeIntro). */
  introSeals?: IntroSealBeats;
  /** Bones and skulls rise from the ground round them through the intro (see BoneRise). */
  introBones?: IntroBoneBeats;
  /** Frost gathers on their fist and the floor freezes over where it slams down in the intro (see FrostSlam). */
  introFrost?: IntroFrostBeats;
  /** Their intro gets up off a school chair that burns away as they rise, then snaps their fingers (see ChairIntro). */
  introChair?: { riseSeconds: number; snapSeconds: number };
  /** The ground they stand on in the menu, in place of the rune pedestal (see menu/stage/scenery). */
  stage?: SceneryId;
  /**
   * Lightning trails their hands and feet through the intro and their lightning dash, and crackles
   * in their hands while it waits for the roll (see LimbLightning).
   */
  limbLightning?: boolean;
  /** Bands of energy climbing their body on the menu stage, once `delaySeconds` into the intro (see BodyEnergy). */
  bodyEnergy?: { delaySeconds: number };
  /** Playback speed of their intro (1 by default); the intro's beats below are in the clip's own seconds. */
  introSpeed?: number;
  /** Seconds into the intro when they stamp and lightning falls on them and around them (with limbLightning). */
  introStrikeSeconds?: number;
  /** Uses their ability without moving (no cast clip, no leap, no burst): the effect is the show. */
  castsStill?: boolean;
  /** Seconds into their land clip when the feet touch the ground: the shockwave goes off. */
  landImpactSeconds?: number;
  /** Seconds into their shove clip when the hands hit (a trample's blow, see Untamed). */
  shoveImpactSeconds?: number;
  /**
   * Their ability takes hold as an aura of their own (at castImpactSeconds into the cast) in place
   * of the generic burst, and stays while it lasts (see FrostAura).
   */
  castAura?: "frost";
  /** Their armour (Spectral Armour and the like) shows as a look of their own instead of the shield bubble. */
  armourLook?: "susanoo";
  /**
   * Seraphiel's form after the Fall (see seraph.ts), with the same clips; until it's made, his own
   * model is drawn charred instead.
   */
  fallenModel?: string;
  /** What the fallen form shows of its own on the menu stage; its model, wings and crown are the fields above (see formOf). */
  fallenMenu?: Partial<
    Pick<CharacterDefinition, "name" | "epithet" | "color" | "stage" | "introVoice" | "introBurstSeconds" | "descends">
  >;
}

/** A gesture's own prop and its beats, in the clip's seconds. */
export type GestureBeats =
  | ({ kind: "coin" } & CoinBeats)
  | ({ kind: "fingerFlame" } & FingerFlameBeats)
  | ({ kind: "snowBreath" } & SnowBreathBeats)
  | ({ kind: "handScale" } & HandScaleBeats);

/** Beats of an intro the cards follow (see CharacterDefinition.introCards). */
export interface IntroCardBeats {
  /** Seconds into the intro when the pirouette starts: the ring whirls into a rising spiral. */
  spinSeconds: number;
  /** Seconds into the intro when the pose is struck: the cards gather into the raised hand. */
  revealSeconds: number;
}

/** Beats of Themis's intro (see ThemisIntro). */
export interface IntroSwordBeats {
  /** Seconds into the intro clip when the sword strikes the ground and stays planted there. */
  plantSeconds: number;
  /** When it starts to tremble, called back by her gestures. */
  trembleSeconds: number;
  /** When it tears itself out of the ground. */
  riseSeconds: number;
  /** When it lands back in her fist. */
  catchSeconds: number;
}

/** Beats of the archer's shot in a clip, in its own seconds. */
export interface ShotBeats {
  /** The bow is in her hand. */
  takeSeconds: number;
  /** The arrow is on the string. */
  nockSeconds: number;
  /** It's loosed. */
  releaseSeconds: number;
  /** The bow goes back over her shoulder. */
  lowerSeconds: number;
}

export type BowShots = Readonly<Partial<Record<"intro" | "cast" | "signature", ShotBeats>>>;

/** Beats of an intro the rising bones follow (see CharacterDefinition.introBones). */
export interface IntroBoneBeats {
  /** Seconds into the intro when the arms start rising: the ground wakes. */
  raiseSeconds: number;
  /** Seconds into the intro when the arms are up: the skulls hang round the head. */
  peakSeconds: number;
  /** Seconds into the intro when the arms come down: the skulls burst into soul fire. */
  releaseSeconds: number;
}

/** Beats of an intro the frost follows (see CharacterDefinition.introFrost). */
export interface IntroFrostBeats {
  /** Seconds into the intro when the fist starts rising: frost gathers round it. */
  raiseSeconds: number;
  /** Seconds into the intro when the fist hits the floor: it freezes over and ice bursts out. */
  impactSeconds: number;
}

/** Beats of an intro the sigil and scrolls follow (see CharacterDefinition.introSeals). */
export interface IntroSealBeats {
  /** Seconds into the intro when the finger starts writing, and when the writing is done. */
  writeSeconds: number;
  writtenSeconds: number;
  /** Seconds into the intro when the arms go up: the sigil bursts into scrolls. */
  raiseSeconds: number;
  /** Seconds into the intro when the arms come down: the scrolls burn away. */
  releaseSeconds: number;
}

/** The stages a sheet can name; features/menu/stage/scenery draws each one. */
export type SceneryId =
  | "graveyard"
  | "scriptorium"
  | "tundra"
  | "sanctuary"
  | "scorchedSanctuary"
  | "voidRift"
  | "mistRuins"
  | "burningShrine"
  | "crimsonSanctuary"
  | "tribunal"
  | "sunkenTemple"
  | "gearworks"
  | "hangar"
  | "glade"
  | "grove"
  | "peak"
  | "temple"
  | "morwenHollow"
  | "alchemyLab"
  | "cardTable"
  | "sakuraCourtyard"
  | "farmPlot";

export const model = (id: string) => `/models/characters/${id}.glb`;
