import type { MatchRecording } from "@/game/application/replayGameClient";

/** What the setup screen chose: enough to open the same match again. */
export interface MatchSetup {
  boardId: string;
  mapId: string;
  characters: readonly string[];
  /** Seats (0-based) the computer plays. */
  bots: readonly number[];
  hourglass: boolean;
}

export interface SavedMatch {
  version: typeof VERSION;
  setup: MatchSetup;
  recording: MatchRecording;
  savedAt: number;
}

/** Bumped whenever the rules change in a way an old recording would replay differently. */
const VERSION = 1;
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
    const saved = JSON.parse(storage?.getItem(KEY) ?? "null") as SavedMatch | null;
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
    a.characters.join(",") === b.characters.join(",") &&
    [...a.bots].sort().join(",") === [...b.bots].sort().join(",")
  );
}

/** The match page's address for a setup, as the setup screen builds it; `resume` picks the saved match up. */
export function matchHref(setup: MatchSetup, resume = false): string {
  const query = [
    `tabuleiro=${encodeURIComponent(setup.boardId)}`,
    `mapa=${encodeURIComponent(setup.mapId)}`,
    `jogadores=${encodeURIComponent(setup.characters.join(","))}`,
    ...(setup.hourglass ? [] : ["ampulheta=0"]),
    ...(setup.bots.length > 0 ? [`bots=${setup.bots.map((index) => index + 1).join(",")}`] : []),
    ...(resume ? ["retomar=1"] : []),
  ];
  return `/partida?${query.join("&")}`;
}
