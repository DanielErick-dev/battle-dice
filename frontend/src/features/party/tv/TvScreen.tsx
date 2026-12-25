"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { hostPartyOnChannel } from "@/game/application/party";
import { createGame } from "@/game/domain/core/engine";
import { preferences } from "@/features/settings/preferences";
import { rosterOf, type CharacterId } from "@/features/characters";
import { preloadCharacterModel } from "@/features/characters/core/CharacterModel";
import { preloadChairs } from "@/features/characters/accessories/chairs";
import { preloadRareProps, preloadRosterProps } from "@/features/characters/core/rosterProps";
import { useGameAudio } from "@/features/match/hooks/useGameAudio";
import { chairsOf, modelsOf } from "@/features/match/ui/screen/characterAssets";
import { boardPresetFor } from "@/features/shared/presets/boards";
import type { MapId } from "@/features/shared/presets/maps";
import { errorText } from "@/features/account/errorText";
import { HAS_SERVER } from "@/lib/api/url";
import { PartyRoom } from "./partyRoom";
import { ServerPartyRoom } from "./serverRoom";
import { serverTable } from "./serverTable";
import { TvLobby } from "./TvLobby";
import { OpeningRoom } from "./OpeningRoom";
import { TvMatch } from "./TvMatch";

interface TvScreenProps {
  /** The room code, already parsed (see parseRoomCode). */
  code: string;
  boardId: string;
  mapId: MapId;
  characters: readonly CharacterId[];
  chargedAbilities: boolean;
  /** Seats (0-based) the computer starts on, from the setup screen. */
  bots?: readonly number[];
  /** Players per team (see seatTeams); 0 when everyone plays alone. */
  teamSize?: number;
  /** This machine's address on the home network, for the phones' QR when the TV is open on localhost. */
  lanOrigin?: string | null;
}

/** Scales every rem on the page while the TV screen is up: the HUD is read from a sofa (see globals.css). */
function useTvScale(): void {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("party-tv");
    return () => root.classList.remove("party-tv");
  }, []);
}

/** The party TV: opens the room (on the server, or in this tab without one), shows the lobby until everyone is seated, then the board as a spectator. */
export function TvScreen({
  code,
  boardId,
  mapId,
  characters,
  chargedAbilities,
  bots = [],
  teamSize = 0,
  lanOrigin = null,
}: TvScreenProps) {
  const preset = boardPresetFor(boardId);
  const [roster] = useState(() =>
    // One device, one level: its owner's opens the cards of the whole table.
    rosterOf(characters, teamSize).map((entry) => ({ ...entry, level: preferences.level.get() })),
  );
  const [room] = useState(() => {
    if (HAS_SERVER) {
      return new ServerPartyRoom(serverTable({ code, boardId, mapId, characters, bots, teamSize, chargedAbilities }));
    }
    // Without a server the TV tab hosts the match, so it picks the seed.
    const state = createGame(preset.definition, roster, {
      seed: Math.floor(Math.random() * 2 ** 32),
      chargedAbilities,
    });
    return new PartyRoom(() => {
      const host = hostPartyOnChannel(code, state, { now: () => performance.now() });
      for (const index of bots) {
        const player = roster[index];
        if (player) host.setComputer(player.id, true);
      }
      return host;
    });
  });
  const snapshot = useSyncExternalStore(room.subscribe, room.getSnapshot, room.getSnapshot);
  const { host, seats, error } = snapshot;
  const roomCode = snapshot.code ?? code;
  const [started, setStarted] = useState(false);
  const audio = useGameAudio();
  useTvScale();
  useEffect(() => {
    room.open();
    return room.close;
  }, [room]);
  // Fetched during the lobby, so the board is ready sooner once it starts.
  useEffect(() => roster.flatMap(({ character }) => modelsOf(character)).forEach(preloadCharacterModel), [roster]);
  useEffect(() => preloadChairs(roster.flatMap(({ character }) => chairsOf(character))), [roster]);
  useEffect(() => {
    const characters = roster.map(({ character }) => character);
    preloadRosterProps(characters);
    // The lobby has time to spare: the rare props too, not only after the curtain.
    preloadRareProps(characters);
  }, [roster]);

  if (!host) return <OpeningRoom error={error ? errorText(error) : null} onRetry={room.open} />;
  if (!started)
    return (
      <TvLobby
        lanOrigin={lanOrigin}
        code={roomCode}
        seats={seats}
        roster={roster}
        onStart={() => {
          host.begin();
          setStarted(true);
        }}
        onToggleComputer={(seat) => host.setComputer(seat.playerId, !seat.computer)}
      />
    );
  return (
    <TvMatch host={host} code={roomCode} seats={seats} preset={preset} mapId={mapId} roster={roster} audio={audio} />
  );
}
