"use client";

import { useCallback, useEffect, useState } from "react";
import { boardPresetFor, type BoardPreset } from "@/features/shared/presets/boards";
import type { MapId } from "@/features/shared/presets/maps";
import { rosterOf, type CharacterId, type RosterEntry } from "@/features/characters";
import { useMatch, type Autosave } from "../hooks/useMatch";
import { clearSavedMatch, loadSavedMatch, sameSetup, saveMatch, type MatchSetup } from "../model/savedMatch";
import type { MatchRecording } from "@/game/application/replayGameClient";
import { useGameAudio, type GameAudio } from "../hooks/useGameAudio";
import { useMatchAudio } from "../hooks/useMatchAudio";
import { preloadCharacterModel } from "@/features/characters/core/CharacterModel";
import { preloadChairs } from "@/features/characters/accessories/chairs";
import { preloadRosterProps } from "@/features/characters/core/rosterProps";
import { LoadingCurtain } from "./hud/LoadingCurtain";
import { chairsOf, modelsOf } from "./screen/characterAssets";
import { MatchTable } from "./screen/MatchTable";

interface MatchScreenProps {
  boardId: string;
  /** The world it's played in (see maps.ts): scenery only. */
  mapId: MapId;
  /** One player per character, in turn order (picked on /jogar); the same character may repeat. */
  characters: readonly CharacterId[];
  /** Test mode: every ability starts charged. */
  chargedAbilities: boolean;
  /** Each turn has TURN_SECONDS to think, and players may pause (see Hourglass). */
  hourglass: boolean;
  /** Dev only: the seat ("p2") this screen is pinned to, as online; null = everyone at this screen. */
  seat: string | null;
  /** Seats (0-based) the computer plays. */
  bots?: readonly number[];
  /** Picks up the saved match with this same setup, if there is one. */
  resume?: boolean;
}

/** A local match on the chosen board: everyone plays at this screen, taking turns. */
export function MatchScreen({
  boardId,
  mapId,
  characters,
  chargedAbilities,
  hourglass,
  seat,
  bots = [],
  resume = false,
}: MatchScreenProps) {
  const preset = boardPresetFor(boardId);
  const [setup] = useState<MatchSetup>(() => ({ boardId, mapId, characters, bots, hourglass }));
  const [saved] = useState(() => {
    const found = resume ? loadSavedMatch() : null;
    return found && sameSetup(found.setup, setup) ? found.recording : null;
  });
  const [roster] = useState(() =>
    rosterOf(characters).map((entry, index) =>
      bots.includes(index) ? { ...entry, name: `${entry.name} · bot` } : entry,
    ),
  );
  const seatId = roster.find(({ id }) => id.split(":")[0] === seat)?.id ?? null;
  const audio = useGameAudio();
  // Start fetching the models while the arena's code is still loading.
  useEffect(() => roster.flatMap(({ character }) => modelsOf(character)).forEach(preloadCharacterModel), [roster]);
  useEffect(() => preloadChairs(roster.flatMap(({ character }) => chairsOf(character))), [roster]);
  useEffect(() => preloadRosterProps(roster.map(({ character }) => character)), [roster]);

  return (
    <Match
      preset={preset}
      mapId={mapId}
      roster={roster}
      chargedAbilities={chargedAbilities}
      seat={seatId}
      hourglass={hourglass}
      audio={audio}
      bots={bots}
      saved={saved}
      // A pinned seat is a dev stand-in for an online one: nothing to keep.
      setup={seatId === null ? setup : null}
    />
  );
}

interface MatchProps {
  preset: BoardPreset;
  mapId: MapId;
  roster: readonly RosterEntry[];
  chargedAbilities: boolean;
  seat: string | null;
  hourglass: boolean;
  audio: GameAudio;
  bots: readonly number[];
  /** The saved match to pick up, or null for a new deal. */
  saved: MatchRecording | null;
  /** Kept after every move so the match can be continued from the menu; null keeps nothing. */
  setup: MatchSetup | null;
}

function Match({ preset, mapId, roster, chargedAbilities, seat, hourglass, audio, bots, saved, setup }: MatchProps) {
  const autosave = useCallback<Autosave>(
    (recording, finished) => (finished ? clearSavedMatch() : setup && saveMatch(setup, recording)),
    [setup],
  );
  const { store, view, replaying, watchReplay, leaveReplay, onSceneReady } = useMatch(
    preset.definition,
    roster,
    { chargedAbilities, seat, bots, resume: saved },
    setup ? autosave : undefined,
  );
  useMatchAudio(store, audio.sounds);
  if (!view || !store.board) {
    return (
      <main className="relative h-dvh w-full overflow-hidden bg-[#05060b] text-white select-none">
        <LoadingCurtain ready={false} />
      </main>
    );
  }
  return (
    <MatchTable
      // A fresh scene for the replay and again for the live match: neither carries the other's animations.
      key={replaying ? "replay" : "live"}
      store={store}
      view={view}
      plainBoard={store.board}
      preset={preset}
      mapId={mapId}
      roster={roster}
      hourglass={hourglass && !replaying}
      audio={audio}
      onReplay={watchReplay}
      onReady={onSceneReady}
    >
      {replaying && (
        <div className="pointer-events-auto absolute top-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/70 py-1.5 pr-1.5 pl-4 ring-1 ring-white/15">
          <span className="flex items-center gap-2 text-xs font-black tracking-[0.3em] text-red-400 uppercase">
            <span className="size-2 animate-pulse rounded-full bg-red-500" /> Replay
          </span>
          <button
            type="button"
            onClick={leaveReplay}
            className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase hover:bg-white/20"
          >
            Sair do replay
          </button>
        </div>
      )}
    </MatchTable>
  );
}
