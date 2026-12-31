import type { Player, PlayerId } from "./state";

/** Players per team a match can be split into. */
export const TEAM_SIZES = [2, 3] as const;
/** 0 when everyone plays alone. */
export type TeamSize = 0 | (typeof TEAM_SIZES)[number];

type Member = Pick<Player, "id" | "team">;

/** On the same side: a player and themselves, or two of one team. Saved matches from before teams have no `team` at all. */
export function sameSide(a: Member, b: Member): boolean {
  return a.id === b.id || (typeof a.team === "number" && a.team === b.team);
}

/** Whether `otherId` plays against `playerId`: only then does anything of one's harm the other. */
export function isRival(players: readonly Member[], playerId: PlayerId, otherId: PlayerId): boolean {
  if (playerId === otherId) return false;
  const player = players.find(({ id }) => id === playerId);
  const other = players.find(({ id }) => id === otherId);
  return !player || !other || !sameSide(player, other);
}

/** Everyone playing against `playerId`, in turn order. */
export function rivalsOf<P extends Member>(players: readonly P[], playerId: PlayerId): P[] {
  return players.filter((player) => isRival(players, playerId, player.id));
}

/** `playerId`'s teammates, themselves left out. */
export function alliesOf<P extends Member>(players: readonly P[], playerId: PlayerId): P[] {
  return players.filter((player) => player.id !== playerId && !isRival(players, playerId, player.id));
}

/** `playerId` and their teammates, or them alone. */
export function sideOf<P extends Member>(players: readonly P[], playerId: PlayerId): P[] {
  return players.filter((player) => !isRival(players, playerId, player.id));
}

/** Whether `viewerId` is let in on what `ownerId` keeps from the rivals: traps, seals, disguises; never the hand. */
export function sharesSecrets(players: readonly Member[], viewerId: PlayerId | null, ownerId: PlayerId): boolean {
  return viewerId !== null && !isRival(players, ownerId, viewerId);
}

/** Two or more teams of the same size (see TEAM_SIZES), or nobody in any. */
export function validTeams(teams: readonly (number | null)[]): boolean {
  if (teams.every((team) => team === null)) return true;
  if (teams.includes(null)) return false;
  const sizes = [...new Set(teams)].map((team) => teams.filter((other) => other === team).length);
  return sizes.length > 1 && new Set(sizes).size === 1 && TEAM_SIZES.some((size) => size === sizes[0]);
}

/** Each seat's team when `size` play together, taking turns team by team; everyone alone when the seats don't split. */
export function seatTeams(seats: number, size: number): (number | null)[] {
  const teams = Array.from({ length: seats }, (_, seat) => seat % Math.max(1, Math.floor(seats / size)));
  return size > 1 && validTeams(teams) ? teams : teams.map(() => null);
}

/** Seats dealt round the teams, so no team ever plays twice in a row; each team keeps its own order. */
export function alternateTeams<P extends { team?: number | null }>(players: readonly P[]): P[] {
  const teams = [...new Set(players.map(({ team }) => team ?? null))];
  if (teams.includes(null)) return [...players];
  const benches = teams.map((team) => players.filter((player) => player.team === team));
  return benches[0]!.flatMap((_, turn) => benches.flatMap((bench) => bench.slice(turn, turn + 1)));
}
