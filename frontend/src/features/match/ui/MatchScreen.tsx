"use client";

import { useCallback, useState } from "react";
import { boardPresetFor, type BoardPreset } from "@/features/shared/presets/boards";
import type { MapId } from "@/features/shared/presets/maps";
import { rosterOf, type CharacterId, type RosterEntry } from "@/features/characters";
import { preferences } from "@/features/settings/preferences";
import { countMatch, wornLook } from "@/features/wardrobe/wardrobe";
import { OpenedLooks } from "@/features/wardrobe/OpenedLooks";
import { sideOf } from "@/game/domain/core/teams";
import { useMatch, type Autosave } from "../hooks/useMatch";
import { chooseMatch } from "../model/chooseMatch";
import { clearSavedMatch, saveMatch, type MatchSetup } from "@/features/shared/savedMatch";
import type { GameState } from "@/game/domain/types";
import type { MatchRecording } from "@/game/application/replayGameClient";
import { useGameAudio, type GameAudio } from "../hooks/useGameAudio";
import { useMatchAudio } from "../hooks/useMatchAudio";
import { LoadingCurtain } from "./hud/LoadingCurtain";
import { MatchTable } from "./screen/MatchTable";
import { usePreloadedRoster } from "./screen/usePreloadedRoster";

interface MatchScreenProps {
  boardId: string;
  /** The world it's played in (see maps.ts): scenery only. */
  mapId: MapId;
  /** One player per character, in turn order (picked on /jogar); the same character may repeat. */
  characters: readonly [CharacterId, ...CharacterId[]];
  /** Test mode: every ability starts charged. */
  chargedAbilities: boolean;
  /** Each turn has TURN_SECONDS to think, and players may pause (see Hourglass). */
  hourglass: boolean;
  /** Dev only: the seat ("p2") this screen is pinned to, as online; null = everyone at this screen. */
  seat: string | null;
  /** Seats (0-based) the computer plays. */
  bots?: readonly number[];
  /** Players per team (see seatTeams); 0 when everyone plays alone. */
  teamSize?: number;
  /** Picks up the saved match with this same setup, if there is one. */
  resume?: boolean;
}

/** A local match on the chosen board: everyone plays at this screen, taking turns. */
export function MatchScreen({
  boardId,
  mapId,
  characters: asked,
  chargedAbilities,
  hourglass,
  seat,
  bots = [],
  teamSize = 0,
  resume = false,
}: MatchScreenProps) {
  const preset = boardPresetFor(boardId);
  const [{ setup, saved }] = useState(() =>
    chooseMatch({ boardId, mapId, characters: asked, bots, hourglass, teamSize }, resume, preferences.level.get()),
  );
  const [roster] = useState(() =>
    rosterOf(setup.characters, teamSize).map((entry, index) => ({
      ...entry,
      name: bots.includes(index) ? `${entry.name} · bot` : entry.name,
      // One device, one level: its owner's opens the cards of the whole table.
      level: preferences.level.get(),
      look: bots.includes(index) ? null : wornLook(entry.character),
    })),
  );
  const seatId = roster.find(({ id }) => id.split(":")[0] === seat)?.id ?? null;
  const audio = useGameAudio();
  usePreloadedRoster(roster);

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

/** Rounds a match must have had to count towards the outfits. */
const MIN_ROUNDS = 3;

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
  const [opened, setOpened] = useState<ReturnType<typeof countMatch>>([]);
  const onFinished = useCallback(
    (state: GameState) => {
      setOpened([]);
      // Given up before it really began: nothing was played.
      if (state.turn < roster.length * MIN_ROUNDS) return;
      const winners = state.winnerId ? sideOf(state.players, state.winnerId).map(({ id }) => id) : [];
      const people = roster.filter((_, index) => !bots.includes(index));
      setOpened(countMatch(people.map(({ id, character }) => ({ character, won: winners.includes(id) }))));
    },
    [roster, bots],
  );
  const { store, view, replaying, watchReplay, leaveReplay, onSceneReady } = useMatch(
    preset.definition,
    roster,
    { chargedAbilities, seat, bots, resume: saved },
    setup ? autosave : undefined,
    onFinished,
  );
  useMatchAudio(store, audio.sounds);
  if (!view || !store.board) {
    return (
      <main className="relative h-dvh w-full overflow-hidden bg-[#05060b] text-white select-none">
        <LoadingCurtain ready={false} />
      </main>
    );
  }
  // More people at this screen play on without whoever leaves, so there the match can't be handed over.
  const people = roster.filter((_, index) => !bots.includes(index));
  const mayGiveUp = !replaying && (roster.length === 2 || (roster.length > 2 && people.length === 1));
  const quitter = people.length === 1 ? people[0]?.id : view.activePlayerId;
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
      leaveNote={
        replaying
          ? null
          : setup
            ? "Ela fica salva neste navegador a cada jogada. Para voltar, use “Continuar partida” no menu."
            : "Esta partida não fica salva."
      }
      giveUp={
        mayGiveUp && quitter
          ? {
              note: `${roster.length === 2 ? "A vitória fica com o outro jogador." : "A vitória fica com o bot que estiver mais na frente."} A partida acaba aqui.`,
              run: () => store.giveUp(quitter),
            }
          : null
      }
      onReplay={watchReplay}
      onReady={onSceneReady}
    >
      {view.winnerId !== null && !view.isAnimating && !replaying && <OpenedLooks opened={opened} />}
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
