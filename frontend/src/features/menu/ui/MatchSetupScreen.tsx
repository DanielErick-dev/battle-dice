"use client";

import { Hourglass, Play, Tv, Zap } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { CHARACTERS, MAX_LOCAL_PLAYERS, parseCharacterList } from "@/features/characters";
import { PAUSES_PER_PLAYER, TURN_SECONDS } from "@/features/shared/config";
import { preferences, usePreference } from "@/features/settings/preferences";
import { openSeats, useLevel } from "@/features/unlocks/unlocks";
import { LookPicker } from "@/features/wardrobe/LookPicker";
import { LazyCharacterStage as CharacterStage } from "../stage/LazyCharacterStage";
import { BoardAndMapPicker } from "./BoardAndMapPicker";
import { CharacterGrid } from "./CharacterGrid";
import { MenuPage } from "@/features/shared/ui/MenuShell";
import { SeatPicker, TeamSizePicker } from "./SeatPicker";
import {
  botsWithoutSeat,
  changeTeam,
  fittingTeamSize,
  resized,
  seatedBots,
  setupHref,
  soloBots,
  spareCharacters,
  toggleBot,
  withTeams,
  type SetupSeat,
} from "./seatSetup";
import { Toggle } from "./SetupControls";

/** The test switches (abilities charged from the start) only show while developing. */
const TEST_MODE = process.env.NODE_ENV !== "production";

/** Before a match: mode, map, local players (repeats allowed) and their characters, test mode; all remembered. */
export function MatchSetupScreen() {
  const boardId = usePreference(preferences.board);
  const mapId = usePreference(preferences.map);
  const level = useLevel();
  const seats = openSeats(parseCharacterList(usePreference(preferences.players)), level);
  const chargedAbilities = usePreference(preferences.chargedAbilities);
  const hourglass = usePreference(preferences.hourglass);
  const fastPace = usePreference(preferences.fastPace);
  /** The seat the character picker fills. */
  const [picking, setPicking] = useState(0);
  const seat = Math.min(picking, seats.length - 1);
  const characterId = seats[seat] ?? seats[0];
  /** An outfit on the stage without being worn (still locked). */
  const [tried, setTried] = useState<string | undefined>(undefined);
  const setSeats = (next: readonly string[]) => preferences.players.set(next.join(","));
  /** Party mode: the TV opens a room and each player joins from a phone (/mesa draws the room code). */
  const [party, setParty] = useState(false);
  /** Seats (0-based) the computer plays; in party mode the TV plays them. Playing alone, everyone but you starts as one. */
  // Null until edited: seeded from the stored seats, which only arrive after hydration.
  const [chosenBots, setBots] = useState<readonly number[] | null>(null);
  const bots = chosenBots ?? soloBots(seats.length);
  const switchParty = (next: boolean) => {
    setParty(next);
    // At the TV the seats are phones; on one screen, the computer fills them.
    setBots(next ? [] : null);
  };
  const botSeats = seatedBots(bots, seats.length);
  const table: SetupSeat[] = seats.map((character, index) => ({ character, bot: botSeats.includes(index) }));
  const setTable = (next: readonly SetupSeat[]) => {
    setSeats(next.map(({ character }) => character));
    setBots(next.flatMap(({ bot }, index) => (bot ? [index] : [])));
  };
  /** Players each team size had when last left, and whoever didn't fit since. */
  const counts = useRef<Partial<Record<number, number>>>({});
  const benched = useRef<readonly SetupSeat[]>([]);
  const teamSize = fittingTeamSize(seats.length, usePreference(preferences.teamSize));
  /** Whoever a smaller table left out comes back first; in party mode a new seat is a phone until said otherwise. */
  const newcomers = (): SetupSeat[] => [
    ...benched.current,
    ...spareCharacters([...table, ...benched.current], level).map((character) => ({ character, bot: !party })),
  ];
  const setTeams = (size: number, teams: number) => {
    const from = teamSize > 0 ? seats.length / teamSize : teams;
    const next = withTeams(table, { size, teams, from }, newcomers());
    benched.current = benched.current.slice(Math.max(0, next.length - seats.length));
    setTable(next);
    setPicking(Math.min(seat, next.length - 1));
  };
  const pickTeamSize = (size: number) => {
    if (size === teamSize) return;
    counts.current[teamSize] = seats.length;
    preferences.teamSize.set(size);
    // Back to a size already set up: as many players as it had. Otherwise everyone, in whole teams.
    const whole =
      size === 0 ? seats.length : Math.min(Math.ceil(seats.length / size), Math.floor(MAX_LOCAL_PLAYERS / size));
    const count = counts.current[size] ?? (size === 0 ? whole : Math.max(2, whole) * size);
    const next = resized(table, count, newcomers());
    // Those already out go after the ones leaving now, so coming back undoes it in order.
    benched.current = [...next.benched, ...benched.current.slice(Math.max(0, count - seats.length))];
    setTable(next.seats);
    setPicking(Math.min(seat, count - 1));
  };
  const startHref = setupHref({
    party,
    boardId,
    mapId,
    seats,
    bots: botSeats,
    hourglass,
    chargedAbilities: TEST_MODE && chargedAbilities,
    teamSize,
  });

  return (
    <MenuPage title="Nova partida" subtitle="Escolha o modo, os jogadores e os personagens." wide>
      {/* On wide screens the stage becomes a tall panel on the left, kept in view; everything else stacks on the right. */}
      <div className="flex flex-col gap-8 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,46rem)] xl:gap-x-0 2xl:grid-cols-[minmax(0,1fr)_minmax(0,60rem)]">
        <BoardAndMapPicker
          boardId={boardId}
          mapId={mapId}
          onBoard={preferences.board.set}
          onMap={preferences.map.set}
        />

        <section aria-labelledby="players-title" className="flex flex-col gap-3 xl:col-start-2">
          <h2 id="players-title" className="text-xs font-bold tracking-[0.3em] text-zinc-400 uppercase">
            Jogadores
          </h2>
          <p className="text-sm text-zinc-400">
            {party
              ? "A TV mostra o tabuleiro e cada jogador usa o celular como controle. Escolha um jogador e depois o personagem dele."
              : "Todos jogam nesta tela, um de cada vez. Escolha um jogador e depois o personagem dele."}
          </p>
          <TeamSizePicker size={teamSize} onPick={pickTeamSize} />
          <SeatPicker
            seats={table}
            teamSize={teamSize}
            picked={seat}
            onPick={setPicking}
            onToggleBot={(index) => setBots(toggleBot(botSeats, index))}
            onRemove={(index) => {
              setSeats(seats.filter((_, other) => other !== index));
              setBots(botsWithoutSeat(botSeats, index));
              if (index <= seat) setPicking(Math.max(0, seat - 1));
            }}
            onAdd={() => {
              setSeats([...seats, characterId]);
              if (!party) setBots([...botSeats, seats.length]);
              setPicking(seats.length);
            }}
            onTeams={(teams) => setTeams(teamSize, teams)}
            onChangeTeam={(index) => {
              setTable(changeTeam(table, index, seats.length / teamSize));
              setPicking(index);
            }}
          />
          {TEST_MODE && (
            <Toggle
              on={chargedAbilities}
              onChange={preferences.chargedAbilities.set}
              icon={<Zap className="size-3.5 text-amber-300" />}
              label="Habilidades carregadas"
              hint="Modo teste: todos começam com a habilidade pronta."
            />
          )}
          {!party && (
            <Toggle
              on={hourglass}
              onChange={preferences.hourglass.set}
              icon={<Hourglass className="size-3.5 text-amber-300" />}
              label="Ampulheta"
              hint={`${TURN_SECONDS} segundos para pensar a cada vez; ${PAUSES_PER_PLAYER} pausas por jogador.`}
            />
          )}
          {!party && (
            <Toggle
              on={fastPace}
              onChange={preferences.fastPace.set}
              icon={<Zap className="size-3.5 text-amber-300" />}
              label="Partida rápida"
              hint="Menos espera entre os avisos, a caminhada e as cartas; as animações das habilidades seguem inteiras."
            />
          )}
          <Toggle
            on={party}
            onChange={switchParty}
            icon={<Tv className="size-3.5 text-amber-300" />}
            label="Modo festa"
            hint="Esta tela vira a TV da mesa; cada jogador entra pelo celular com o código da sala."
          />
        </section>

        <section aria-labelledby="character-title" className="flex flex-col gap-3 xl:contents">
          <div className="flex items-baseline justify-between gap-3 xl:col-start-2">
            <h2 id="character-title" className="text-xs font-bold tracking-[0.3em] text-zinc-400 uppercase">
              {seats.length > 1 ? `Personagem do jogador ${seat + 1}` : "Personagem"}
            </h2>
            <Link
              href={`/personagens?personagem=${characterId}`}
              className="relative z-20 text-xs font-bold tracking-wider text-amber-300/90 uppercase hover:text-amber-200"
            >
              Ver detalhes de {CHARACTERS[characterId].name} →
            </Link>
          </div>
          {/* The stage stays in view at the top while the character list scrolls past it. */}
          <div className="grid items-start gap-4 md:grid-cols-[18rem_1fr] xl:contents">
            {/* At most 80% of its column, at its left (the canvas bleeds a fifth of its width past each side, short of the
              cards), and always 5:6, as the camera frames by height: a narrow box would crop the figure. Kept 15dvh down
              while scrolling, room for the canvas's top bleed (a fifth of at most 72dvh), so tall scenery isn't cut. */}
            <CharacterStage
              characterId={characterId}
              look={tried}
              className="mx-auto h-72 w-64 md:sticky md:top-8 md:h-96 md:w-72 xl:col-start-1 xl:row-span-6 xl:row-start-1 xl:top-[15dvh] xl:mx-0 xl:mt-16 xl:aspect-[5/6] xl:h-auto xl:w-[min(80%,calc(72dvh*5/6))] xl:self-start xl:justify-self-start"
            />
            <LookPicker characterId={characterId} onTry={setTried} className="xl:col-start-2" />
            <CharacterGrid
              characterId={characterId}
              onPick={(id) => setSeats(seats.map((other, index) => (index === seat ? id : other)))}
            />
          </div>
        </section>

        <div className="flex justify-end xl:col-start-2">
          <Link
            href={startHref}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-orange-700 px-10 text-lg font-black tracking-wider uppercase shadow-[0_10px_40px_rgba(234,88,12,0.45)] transition hover:bg-orange-600 active:scale-[0.98] sm:w-auto"
          >
            {party ? <Tv className="size-5" /> : <Play className="size-5 fill-current" />}
            {party ? "Abrir a sala" : "Começar partida"}
          </Link>
        </div>
      </div>
    </MenuPage>
  );
}
