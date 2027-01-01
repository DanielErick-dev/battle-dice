"use client";

import { useSyncExternalStore } from "react";
import { BOARD_PRESETS, DEFAULT_BOARD_ID } from "@/features/shared/presets/boards";
import { DEFAULT_MAP_ID, MAP_PRESETS } from "@/features/shared/presets/maps";
import { DEFAULT_CHARACTER_ID } from "@/features/characters";
import type { EffectsQuality } from "@/features/shared/config";

/** A setting remembered per browser, kept in memory when storage is blocked (private mode, site data off). */
interface Preference<T> {
  subscribe: (listener: () => void) => () => void;
  get: () => T;
  set: (value: T) => void;
  fallback: T;
}

function createPreference<T>(
  key: string,
  fallback: T,
  parse: (stored: string) => T | undefined,
  serialize: (value: T) => string,
): Preference<T> {
  const listeners = new Set<() => void>();
  let memory = fallback;

  return {
    fallback,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get() {
      try {
        const stored = window.localStorage.getItem(key);
        return stored === null ? memory : (parse(stored) ?? memory);
      } catch {
        return memory;
      }
    },
    set(value) {
      memory = value;
      try {
        window.localStorage.setItem(key, serialize(value));
      } catch {
        // Keep the in-memory value for this session.
      }
      listeners.forEach((listener) => listener());
    },
  };
}

const booleanPreference = (key: string, fallback: boolean) =>
  createPreference(
    key,
    fallback,
    (stored) => stored === "1",
    (value) => (value ? "1" : "0"),
  );

/** A volume from 0 to 1; anything else stored is ignored. */
const levelPreference = (key: string, fallback: number) =>
  createPreference(
    key,
    fallback,
    (stored) => {
      const level = Number(stored);
      return stored !== "" && level >= 0 && level <= 1 ? level : undefined;
    },
    (value) => String(value),
  );

/** Anything stored outside `choices` is ignored. */
function choicePreference<T extends string>(key: string, fallback: T, choices: readonly T[]): Preference<T> {
  return createPreference(
    key,
    fallback,
    (stored) => choices.find((choice) => choice === stored),
    (value) => value,
  );
}

export const preferences = {
  muted: booleanPreference("battle-dice:muted", false),
  music: booleanPreference("battle-dice:music", true),
  soundVolume: levelPreference("battle-dice:sound-volume", 1),
  musicVolume: levelPreference("battle-dice:music-volume", 1),
  effectsQuality: choicePreference<EffectsQuality>("battle-dice:effects-quality", "high", ["high", "low"]),
  /** The local match's characters in turn order, comma-separated (read with parseCharacterList). */
  players: createPreference(
    "battle-dice:players",
    DEFAULT_CHARACTER_ID,
    (stored) => stored,
    (value) => value,
  ),
  /** Players per team in the local match, 0 when everyone plays alone. */
  teamSize: createPreference<number>(
    "battle-dice:team-size",
    0,
    (stored) => (/^[023]$/.test(stored) ? Number(stored) : undefined),
    (value) => String(value),
  ),
  /** The last level heard from the server (see features/unlocks); null when nothing is locked. */
  level: createPreference<number | null>(
    "battle-dice:level",
    null,
    (stored) => (/^\d+$/.test(stored) ? Number(stored) : undefined),
    (value) => String(value ?? ""),
  ),
  /** Test mode: every ability starts the match charged. */
  chargedAbilities: booleanPreference("battle-dice:charged-abilities", false),
  hourglass: booleanPreference("battle-dice:hourglass", true),
  /** Fast pace: shorter waits between the match's beats (see quickTimings). */
  fastPace: booleanPreference("battle-dice:fast-pace", false),
  /** Every match animation (playback and the 3D clock together) at 2×. */
  doubleSpeed: booleanPreference("battle-dice:double-speed", false),
  /** Abilities whose animation this browser has already shown are fast-forwarded. */
  skipSeenAbilities: booleanPreference("battle-dice:skip-seen-abilities", false),
  /** Gestures during a match: making them and seeing the others'. */
  matchEmotes: booleanPreference("battle-dice:match-emotes", false),
  /** Abilities seen played out in full, comma-separated (see markAbilitySeen). */
  seenAbilities: createPreference(
    "battle-dice:seen-abilities",
    "",
    (stored) => stored,
    (value) => value,
  ),
  /** The outfit each character wears here, as "zarek:blood,morwen:jade" (see features/wardrobe). */
  looks: createPreference(
    "battle-dice:looks",
    "",
    (stored) => stored,
    (value) => value,
  ),
  /** Matches finished and won with each character: on this screen, and the last count heard from the server. */
  localMastery: createPreference(
    "battle-dice:mastery",
    "",
    (stored) => stored,
    (value) => value,
  ),
  onlineMastery: createPreference(
    "battle-dice:online-mastery",
    "",
    (stored) => stored,
    (value) => value,
  ),
  /** Test mode: every outfit can be worn. */
  allLooks: booleanPreference("battle-dice:all-looks", false),
  board: choicePreference(
    "battle-dice:board",
    DEFAULT_BOARD_ID,
    BOARD_PRESETS.map((preset) => preset.id),
  ),
  map: choicePreference<string>(
    "battle-dice:map",
    DEFAULT_MAP_ID,
    MAP_PRESETS.map((preset) => preset.id),
  ),
};

/** Reads a preference and re-renders when it changes; the server render uses the fallback. */
export function usePreference<T>(preference: Preference<T>): T {
  return useSyncExternalStore(preference.subscribe, preference.get, () => preference.fallback);
}

export function hasSeenAbility(id: string): boolean {
  return preferences.seenAbilities.get().split(",").includes(id);
}

export function markAbilitySeen(id: string): void {
  if (hasSeenAbility(id)) return;
  const seen = preferences.seenAbilities.get();
  preferences.seenAbilities.set(seen === "" ? id : `${seen},${id}`);
}
