import type { AbilityId } from "@/game/domain/abilities/ability";
import type { CardId } from "@/game/domain/cards/catalog";
import { pick } from "@/features/shared/collections/items";

/** A line a character shouts: a recording in public/audio/voices/<character>/ (one picked at random), heard `delay` seconds after its cue. */
export interface VoiceLine {
  src: string | readonly string[];
  delay: number;
}

/** Shouts timed against each cast clip; until a recording exists, a synthesized stand-in or nothing plays (see SynthSounds). */
export const ABILITY_VOICES: Partial<Record<AbilityId, VoiceLine>> = {
  // A roar, then "Indomável!", over the chest beats of Bjorn's cast.
  untamed: { src: "/audio/voices/bjorn/bjorn-untamed.mp3", delay: 0 },
  // One of Themis's two cold lines, as the giant scale fades in (verdictTimeline's appear).
  // One of the Fairy's lines as her snow settles on the traps ahead.
  fairyBloom: { src: takes("fairy/fairy-bloom", 3), delay: 0.3 },
  silentVerdict: { src: [1, 2].map((take) => `/audio/voices/themis/themis-verdict-${take}.mp3`), delay: 0.3 },
};

/** Said as one of a character's own cards is cast. */
export const CARD_VOICES: Partial<Record<CardId, VoiceLine>> = {
  frostBreath: { src: "/audio/voices/fairy/fairy-card-frostBreath.mp3", delay: 0.2 },
  slipperyTrack: { src: "/audio/voices/fairy/fairy-card-slipperyTrack.mp3", delay: 0.2 },
  crystalWings: { src: "/audio/voices/fairy/fairy-card-crystalWings.mp3", delay: 0.2 },
  glacialHarvest: { src: "/audio/voices/fairy/fairy-card-glacialHarvest.mp3", delay: 0.2 },
  absoluteZero: { src: "/audio/voices/fairy/fairy-card-absoluteZero.mp3", delay: 0.2 },
};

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

function takes(stem: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => `/audio/voices/${stem}-${index + 1}.mp3`);
}

export function voiceTake({ src }: VoiceLine, random = Math.random): string {
  return typeof src === "string" ? src : pick(src, random());
}
