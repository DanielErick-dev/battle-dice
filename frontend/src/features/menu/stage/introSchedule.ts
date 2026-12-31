import type { CharacterDefinition } from "@/features/characters";
import { BEGINS, releasedAt, STOMP } from "@/features/characters/tenzai/entrance";
import { ELEMENTS } from "@/game/domain/characters/tenzai/types";
import type { Element } from "@/game/domain/types";

// Intro pour (CharacterDefinition.introPourSeconds): tip, pour, and the drops' fall to the floor.
const POUR_TIP_MS = 300;
const POUR_MS = 1000;
const POUR_DROP_MS = 550;

export type IntroCue =
  | "introEnd"
  | "showcase"
  | "bend"
  | "stomp"
  | "thunder"
  | "frostImpact"
  | "burst"
  | "voice"
  | "kiss"
  | "hoe"
  | "swordPlant"
  | "tip"
  | "pour"
  | "smoke"
  | "pourEnd";

export interface IntroBeat {
  at: number;
  cue: IntroCue;
  /** Of a "bend": what he bends. */
  element?: Element;
}

type IntroBeats = Pick<
  CharacterDefinition,
  | "introBurstSeconds"
  | "introFrost"
  | "introHoe"
  | "introKiss"
  | "introPourSeconds"
  | "introSword"
  | "introVoice"
  | "introSpeed"
  | "introBending"
  | "introStrikeSeconds"
>;

/** When each intro beat fires (ms after the clips load), in the order they're scheduled: same-time beats keep it. */
export function introSchedule(character: IntroBeats, introSeconds: number): IntroBeat[] {
  const introMs = introSeconds * 1000;
  const speed = character.introSpeed ?? 1;
  // Straight on from the intro (it hands over before its end, see shownSeconds): a held last pose looks frozen.
  const beats: IntroBeat[] = [
    { at: introMs, cue: "introEnd" },
    { at: introMs, cue: "showcase" },
  ];
  if (introMs <= 0) return beats;
  if (character.introBending) {
    beats.push(...ELEMENTS.map((element) => ({ at: releasedAt(element) * 1000, cue: "bend" as const, element })));
    beats.push({ at: (BEGINS.earth + STOMP) * 1000, cue: "stomp" });
  }
  if (character.introStrikeSeconds) beats.push({ at: (character.introStrikeSeconds / speed) * 1000, cue: "thunder" });
  if (character.introFrost) beats.push({ at: character.introFrost.impactSeconds * 1000, cue: "frostImpact" });
  if (character.introBurstSeconds) beats.push({ at: (character.introBurstSeconds / speed) * 1000, cue: "burst" });
  if (character.introVoice) beats.push({ at: (character.introVoice.seconds / speed) * 1000, cue: "voice" });
  if (character.introKiss) beats.push({ at: (character.introKiss.seconds / speed) * 1000, cue: "kiss" });
  for (const blow of character.introHoe?.blows ?? []) beats.push({ at: (blow / speed) * 1000, cue: "hoe" });
  if (character.introSword) {
    beats.push({ at: (character.introSword.plantSeconds / speed) * 1000, cue: "swordPlant" });
  }
  const pourAt = (character.introPourSeconds ?? Infinity) * 1000;
  if (pourAt < introMs) {
    beats.push(
      { at: pourAt, cue: "tip" },
      { at: pourAt + POUR_TIP_MS, cue: "pour" },
      { at: pourAt + POUR_TIP_MS + POUR_DROP_MS, cue: "smoke" },
      { at: pourAt + POUR_TIP_MS + POUR_MS, cue: "pourEnd" },
    );
  }
  return beats;
}
