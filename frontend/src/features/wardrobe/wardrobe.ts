"use client";

import { useEffect } from "react";
import { session, useSession } from "@/features/account/session";
import { isCharacterId, type CharacterId } from "@/features/characters";
import { LOOKS, type Look } from "@/features/characters/looks";
import { preferences, usePreference } from "@/features/settings/preferences";
import type { StatsOut } from "@/lib/api/rest";

/** Matches with one character. */
export interface Mastery {
  played: number;
  won: number;
}

type MasteryBook = Partial<Record<CharacterId, Mastery>>;

/** What opens each character's first and second outfit: matches played to the end, or won, with them. */
const GOALS = [
  { count: "played", needed: 2, text: "Termine 2 partidas" },
  { count: "won", needed: 3, text: "Vença 3 partidas" },
] as const satisfies readonly { count: keyof Mastery; needed: number; text: string }[];

/** "zarek:4/1,morwen:2/0": played and won. */
export function parseMastery(stored: string): MasteryBook {
  const book: MasteryBook = {};
  for (const entry of stored.split(",")) {
    const [, id = "", played, won] = /^(\w+):(\d+)\/(\d+)$/.exec(entry) ?? [];
    if (isCharacterId(id)) book[id] = { played: Number(played), won: Number(won) };
  }
  return book;
}

export function formatMastery(book: MasteryBook): string {
  return Object.entries(book)
    .map(([id, { played, won }]) => `${id}:${played}/${won}`)
    .join(",");
}

/** What was done with a character on this screen and online together. */
export function masteryOf(id: CharacterId, ...books: readonly MasteryBook[]): Mastery {
  return books.reduce<Mastery>(
    (sum, { [id]: { played, won } = { played: 0, won: 0 } }) => ({ played: sum.played + played, won: sum.won + won }),
    { played: 0, won: 0 },
  );
}

export interface LookProgress {
  look: Look;
  open: boolean;
  goal: string;
  done: number;
  needed: number;
}

export function progressOf(id: CharacterId, mastery: Mastery, allOpen = false): LookProgress[] {
  return LOOKS[id].map((look, index) => {
    const { count, needed, text } = GOALS[index === 0 ? 0 : 1];
    const done = Math.min(mastery[count], needed);
    return { look, open: allOpen || done >= needed, goal: text, done, needed };
  });
}

/** "zarek:blood,morwen:jade", and nothing for whoever wears the original. */
function parseLooks(stored: string): Partial<Record<string, string>> {
  return Object.fromEntries(
    stored
      .split(",")
      .filter(Boolean)
      .map((entry) => entry.split(":")),
  );
}

const testing = process.env.NODE_ENV !== "production";

/** The outfit this character wears on this browser, out of a match too; null for the original. */
export function wornLook(id: CharacterId): string | null {
  return wornAmong(
    id,
    preferences.looks.get(),
    preferences.localMastery.get(),
    preferences.onlineMastery.get(),
    preferences.allLooks.get(),
  );
}

function wornAmong(id: CharacterId, looks: string, local: string, online: string, all: boolean): string | null {
  const chosen = parseLooks(looks)[id];
  const mastery = masteryOf(id, parseMastery(local), parseMastery(online));
  const found = progressOf(id, mastery, testing && all).find(({ look, open }) => open && look.id === chosen);
  return found?.look.id ?? null;
}

export function useWornLook(id: CharacterId): string | null {
  return wornAmong(
    id,
    usePreference(preferences.looks),
    usePreference(preferences.localMastery),
    usePreference(preferences.onlineMastery),
    usePreference(preferences.allLooks),
  );
}

export function wearLook(id: CharacterId, look: string | null): void {
  const next = { ...parseLooks(preferences.looks.get()), [id]: look };
  preferences.looks.set(
    Object.entries(next)
      .filter(([, what]) => what)
      .map(([who, what]) => `${who}:${what}`)
      .join(","),
  );
}

/** How close this browser's player is to each outfit of a character, counting their online matches. */
export function useWardrobe(id: CharacterId): LookProgress[] {
  const state = useSession();
  const player = state.kind === "in" ? state.user.id : null;
  useEffect(() => {
    if (player) void refreshOnline();
  }, [player]);
  const local = parseMastery(usePreference(preferences.localMastery));
  const online = parseMastery(usePreference(preferences.onlineMastery));
  const all = usePreference(preferences.allLooks);
  return progressOf(id, masteryOf(id, local, online), testing && all);
}

/** Out of reach, the last count this browser heard stays. */
async function refreshOnline(): Promise<void> {
  const stats = await session.api.request<StatsOut>("GET", "/me/stats").catch(() => null);
  if (!stats) return;
  const book: MasteryBook = {};
  for (const { character, played, won } of stats.characters)
    if (isCharacterId(character)) book[character] = { played, won };
  const text = formatMastery(book);
  if (text !== preferences.onlineMastery.get()) preferences.onlineMastery.set(text);
}

/** A match ended on this screen: counts it for the people who played it, and tells which outfits it opened. */
export function countMatch(
  seats: readonly { character: CharacterId; won: boolean }[],
): { character: CharacterId; look: Look }[] {
  const book = parseMastery(preferences.localMastery.get());
  const online = parseMastery(preferences.onlineMastery.get());
  const openBefore = new Set<Look>();
  const cast = [...new Set(seats.map(({ character }) => character))];
  const open = (id: CharacterId) => progressOf(id, masteryOf(id, book, online)).filter((entry) => entry.open);
  for (const id of cast) open(id).forEach(({ look }) => openBefore.add(look));
  for (const { character, won } of seats) {
    const before = book[character] ?? { played: 0, won: 0 };
    book[character] = { played: before.played + 1, won: before.won + (won ? 1 : 0) };
  }
  preferences.localMastery.set(formatMastery(book));
  return cast.flatMap((character) =>
    open(character)
      .filter(({ look }) => !openBefore.has(look))
      .map(({ look }) => ({ character, look })),
  );
}
