import type { AbilityId } from "@/game/domain/abilities/ability";
import { CARD_CATALOG, type CardId } from "@/game/domain/cards/catalog";
import { pick } from "@/features/shared/collections/items";

/** A line a character shouts: a recording in public/audio/voices/<character>/ (one picked at random), heard `delay` seconds after its cue. */
export interface VoiceLine {
  src: string | readonly string[];
  delay: number;
}

/** Shouts timed against each cast clip; until a recording exists, a synthesized stand-in or nothing plays (see SynthSounds). */
export const ABILITY_VOICES: Partial<Record<AbilityId, VoiceLine>> = {
  // A roar into "Indomável!" or "Nada me detém!", over the chest beats of Bjorn's cast.
  untamed: { src: takes("bjorn/bjorn-untamed", 2), delay: 0.3 },
  // One of the Fairy's lines as her snow settles on the traps ahead.
  fairyBloom: { src: takes("fairy/fairy-bloom", 3), delay: 0.3 },
  // One of Themis's two cold lines, as the giant scale fades in (verdictTimeline's appear).
  silentVerdict: { src: [1, 2].map((take) => `/audio/voices/themis/themis-verdict-${take}.mp3`), delay: 0.3 },
  seraphielBlessing: { src: takes("seraphiel/seraphiel-blessing", 3), delay: 0.3 },
  hellsDrag: { src: takes("seraphiel/seraphiel-drag", 2), delay: 0.2 },
};

/** Said as one of a character's own cards is cast. */
export const CARD_VOICES: Partial<Record<CardId, VoiceLine>> = {
  frostBreath: { src: "/audio/voices/fairy/fairy-card-frostBreath.mp3", delay: 0.2 },
  slipperyTrack: { src: "/audio/voices/fairy/fairy-card-slipperyTrack.mp3", delay: 0.2 },
  crystalWings: { src: "/audio/voices/fairy/fairy-card-crystalWings.mp3", delay: 0.2 },
  glacialHarvest: { src: "/audio/voices/fairy/fairy-card-glacialHarvest.mp3", delay: 0.2 },
  absoluteZero: { src: "/audio/voices/fairy/fairy-card-absoluteZero.mp3", delay: 0.2 },
  ...cardLines("kage", ["bloodTear", "scarletMirage", "amaterasuBreeze", "susanooSword", "eternalEclipse"]),
  ...cardLines("bjorn", ["scentOfBlood", "doubleImpact", "glacialPunch", "avalanche", "glacialHunt"]),
  ...cardLines("seraphiel", [
    "swiftPrayer",
    "graceFlight",
    "firmamentPortal",
    "holyPillar",
    "seraphJudgment",
    "darkRite",
    "celestialDesecration",
    "abyssRift",
    "ashAura",
    "apocalypseFall",
  ]),
};

/** Seraphiel's turning points: crowned on leaving heaven, and his fall into hell. */
export const SERAPH_VOICES = {
  crowned: { src: "/audio/voices/seraphiel/seraphiel-crowned.mp3", delay: 0.3 },
  fell: { src: "/audio/voices/seraphiel/seraphiel-fell.mp3", delay: 0.2 },
} as const satisfies Record<string, VoiceLine>;

/** The Fairy's Eternal Winter: her line as it begins, and the ones for freezing a tile once it reigns. */
export const WINTER_VOICES = {
  began: { src: "/audio/voices/fairy/fairy-winter.mp3", delay: 0.2 },
  freeze: { src: takes("fairy/fairy-freeze", 3), delay: 0.3 },
} as const satisfies Record<string, VoiceLine>;

/** The Fairy on her own snow: carried on as she lands, or gloating over an opponent caught in it. */
export const SNOW_VOICES = {
  slide: { src: takes("fairy/fairy-slide", 3), delay: 0.15 },
  caught: { src: takes("fairy/fairy-caught", 2), delay: 0.3 },
} as const satisfies Record<string, VoiceLine>;

/**
 * Kage Rubra: silent through the hand signs, then the name of the jutsu as she acts it out; her black flame burning
 * someone, her Susanoo turning something away, and the kunai drawn in her own gesture.
 */
export const KAGE_VOICES = {
  summon: { src: takes("kage/kage-summon", 2), delay: 0 },
  ignite: { src: takes("kage/kage-ignite", 2), delay: 0 },
  gesture: { src: "/audio/voices/kage/kage-gesture.mp3", delay: 0.8 },
  scorched: { src: "/audio/voices/kage/kage-scorched.mp3", delay: 0.3 },
  repelled: { src: "/audio/voices/kage/kage-repelled.mp3", delay: 0.2 },
} as const satisfies Record<string, VoiceLine>;

/** Bjorn as he runs someone over. */
export const BJORN_VOICES = {
  trample: { src: takes("bjorn/bjorn-trample", 1), delay: 0.1 },
} as const satisfies Record<string, VoiceLine>;

/** Lines a character says that no ability or card of theirs carries; Seraphiel's fall brings his Hell's Drag. */
const KIT_VOICES: Partial<Record<AbilityId, readonly VoiceLine[]>> = {
  fairyBloom: [...Object.values(WINTER_VOICES), ...Object.values(SNOW_VOICES)],
  ocularAwakening: Object.values(KAGE_VOICES),
  untamed: Object.values(BJORN_VOICES),
  seraphielBlessing: Object.values(SERAPH_VOICES),
};

/** An ability a character takes on mid-match: Seraphiel's fall brings his Hell's Drag and its cards. */
const LATER_ABILITY: Partial<Record<AbilityId, AbilityId>> = { seraphielBlessing: "hellsDrag" };

/** Every recording the characters with these abilities may say in a match: their ability, cards and kit lines. */
export function voiceFilesOf(abilities: readonly AbilityId[]): string[] {
  const kits = abilities.flatMap((ability) => {
    const later = LATER_ABILITY[ability];
    return later ? [ability, later] : [ability];
  });
  const lines = kits.flatMap((ability) => [
    ABILITY_VOICES[ability],
    ...(KIT_VOICES[ability] ?? []),
    ...Object.entries(CARD_VOICES)
      .filter(([card]) => CARD_CATALOG[card as CardId].exclusive === ability)
      .map(([, line]) => line),
  ]);
  const files = lines.flatMap((line) => (line ? (typeof line.src === "string" ? [line.src] : line.src) : []));
  return [...new Set(files)];
}

function cardLines(character: string, cards: readonly CardId[]): Partial<Record<CardId, VoiceLine>> {
  return Object.fromEntries(
    cards.map((card) => [card, { src: `/audio/voices/${character}/${character}-card-${card}.mp3`, delay: 0.2 }]),
  );
}

function takes(stem: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => `/audio/voices/${stem}-${index + 1}.mp3`);
}

export function voiceTake({ src }: VoiceLine, random = Math.random): string {
  return typeof src === "string" ? src : pick(src, random());
}
