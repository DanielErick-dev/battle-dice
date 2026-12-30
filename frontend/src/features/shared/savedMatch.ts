import type { MatchRecording } from "@/game/application/replayGameClient";
import { withCurrentIds } from "./renamed";

/** What the setup screen chose: enough to open the same match again. */
export interface MatchSetup {
  boardId: string;
  mapId: string;
  characters: readonly string[];
  /** Seats (0-based) the computer plays. */
  bots: readonly number[];
  hourglass: boolean;
  /** Players per team (see seatTeams); left out when everyone plays alone. */
  teamSize?: number;
}

export interface SavedMatch {
  version: typeof VERSION;
  setup: MatchSetup;
  recording: MatchRecording;
  savedAt: number;
}

/** Bumped whenever the rules change in a way an old recording would replay differently. */
const VERSION = 6;
const KEY = "battle-dice:partida-salva";

type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

function browserStorage(): Storage | null {
  return typeof window === "undefined" ? null : window.localStorage;
}

export function saveMatch(setup: MatchSetup, recording: MatchRecording, storage = browserStorage()): void {
  const saved: SavedMatch = { version: VERSION, setup, recording, savedAt: Date.now() };
  try {
    storage?.setItem(KEY, JSON.stringify(saved));
  } catch {
    // Storage full or blocked (private mode): the match simply isn't kept.
  }
}

export function loadSavedMatch(storage = browserStorage()): SavedMatch | null {
  try {
    const saved = JSON.parse(withCurrentIds(storage?.getItem(KEY) ?? "null")) as SavedMatch | null;
    return saved?.version === VERSION && saved.recording?.opening ? saved : null;
  } catch {
    return null;
  }
}

export function clearSavedMatch(storage = browserStorage()): void {
  storage?.removeItem(KEY);
}

export function sameSetup(a: MatchSetup, b: MatchSetup): boolean {
  return (
    a.boardId === b.boardId &&
    a.mapId === b.mapId &&
    a.hourglass === b.hourglass &&
    (a.teamSize ?? 0) === (b.teamSize ?? 0) &&
    a.characters.join(",") === b.characters.join(",") &&
    [...a.bots].sort().join(",") === [...b.bots].sort().join(",")
  );
}

export interface LinkOptions {
  /** Pick the saved match up instead of dealing a new one. */
  resume?: boolean;
  /** Dev-only switch: abilities start charged. */
  chargedAbilities?: boolean;
}

/** Setup fields both the match page and the TV room read; bots travel 1-based. */
function setupQuery(setup: Omit<MatchSetup, "hourglass">, chargedAbilities = false): string[] {
  return [
    `tabuleiro=${encodeURIComponent(setup.boardId)}`,
    `mapa=${encodeURIComponent(setup.mapId)}`,
    `jogadores=${encodeURIComponent(setup.characters.join(","))}`,
    ...(setup.teamSize ? [`times=${setup.teamSize}`] : []),
    ...(chargedAbilities ? ["carregadas=1"] : []),
  ];
}

function botQuery(bots: readonly number[]): string[] {
  return bots.length > 0 ? [`bots=${bots.map((index) => index + 1).join(",")}`] : [];
}

/** The match page's address for a setup. */
export function matchHref(setup: MatchSetup, { resume = false, chargedAbilities = false }: LinkOptions = {}): string {
  const query = [
    ...setupQuery(setup, chargedAbilities),
    ...(setup.hourglass ? [] : ["ampulheta=0"]),
    ...botQuery(setup.bots),
    ...(resume ? ["retomar=1"] : []),
  ];
  return `/partida?${query.join("&")}`;
}

/** The TV room's address: it has no hourglass, the phones keep the time. */
export function roomHref(setup: Omit<MatchSetup, "hourglass">, chargedAbilities = false): string {
  return `/mesa?${[...setupQuery(setup, chargedAbilities), ...botQuery(setup.bots)].join("&")}`;
}
