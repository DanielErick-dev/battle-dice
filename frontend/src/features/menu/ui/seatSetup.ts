import { CHARACTER_IDS, CHARACTERS, type CharacterId } from "@/features/characters";
import { matchHref, roomHref } from "@/features/shared/savedMatch";
import { lockedUntil } from "@/features/unlocks/unlocks";
import { seatTeams } from "@/game/domain/core/teams";

/** A place in the match being set up, in turn order. */
export interface SetupSeat {
  character: CharacterId;
  bot: boolean;
}

/** The size the seats really split into: 0 when `size` doesn't fit them. */
export function fittingTeamSize(seatCount: number, size: number): number {
  return typeof seatTeams(seatCount, size)[0] === "number" ? size : 0;
}

/** Playable characters nobody picked yet, then the picked ones again. */
export function spareCharacters(seats: readonly SetupSeat[], level: number | null): CharacterId[] {
  const open = CHARACTER_IDS.filter((id) => CHARACTERS[id].playable && lockedUntil(id, level) === null);
  const taken = new Set(seats.map(({ character }) => character));
  return [...open.filter((id) => !taken.has(id)), ...open];
}

/** `teams` teams of `size`, each keeping who it had (of `from` teams); what's missing is filled from `fill`, in order. */
export function withTeams(
  seats: readonly SetupSeat[],
  { size, teams, from }: { size: number; teams: number; from: number },
  fill: readonly SetupSeat[],
): SetupSeat[] {
  let filled = 0;
  return Array.from({ length: size * teams }, (_, index) => {
    const team = index % teams;
    const kept = team < from ? seats[Math.floor(index / teams) * from + team] : undefined;
    return kept ?? fill[filled++ % fill.length]!;
  });
}

/** The table for `count` players: everyone who fits, in turn order, then `fill`; `benched` are those left out. */
export function resized(
  seats: readonly SetupSeat[],
  count: number,
  fill: readonly SetupSeat[],
): { seats: SetupSeat[]; benched: SetupSeat[] } {
  return { seats: [...seats, ...fill].slice(0, count), benched: seats.slice(count) };
}

/** The seat trades places with the one of the next team, so both teams keep their size. */
export function changeTeam(seats: readonly SetupSeat[], seat: number, teams: number): SetupSeat[] {
  const other = seat - (seat % teams) + ((seat + 1) % teams);
  return seats.map((kept, index) => seats[index === seat ? other : index === other ? seat : index] ?? kept);
}

/** Seats (0-based) the computer takes when everyone plays on one screen: all but the first. */
export function soloBots(seatCount: number): number[] {
  return Array.from({ length: Math.max(0, seatCount - 1) }, (_, index) => index + 1);
}

/** The bot seats that still exist after seats were removed. */
export function seatedBots(bots: readonly number[], seatCount: number): number[] {
  return bots.filter((seat) => seat < seatCount);
}

export function toggleBot(bots: readonly number[], seat: number): number[] {
  return bots.includes(seat) ? bots.filter((other) => other !== seat) : [...bots, seat];
}

/** The bot seats once `removed` leaves the table: the seats after it move up one. */
export function botsWithoutSeat(bots: readonly number[], removed: number): number[] {
  return bots.flatMap((seat) => (seat === removed ? [] : [seat > removed ? seat - 1 : seat]));
}

export interface SetupLink {
  party: boolean;
  boardId: string;
  mapId: string;
  seats: readonly string[];
  bots: readonly number[];
  hourglass: boolean;
  chargedAbilities: boolean;
  /** Players per team, 0 when everyone plays alone. */
  teamSize?: number;
}

/** Where "Start" goes: the TV room (/mesa) in party mode, otherwise the match. */
export function setupHref({
  party,
  boardId,
  mapId,
  seats,
  bots,
  hourglass,
  chargedAbilities,
  teamSize = 0,
}: SetupLink): string {
  const setup = { boardId, mapId, characters: seats, bots, teamSize };
  return party ? roomHref(setup, chargedAbilities) : matchHref({ ...setup, hourglass }, { chargedAbilities });
}
