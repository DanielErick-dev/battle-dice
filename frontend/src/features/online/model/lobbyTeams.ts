import { MAX_LOCAL_PLAYERS } from "@/features/characters";
import type { RoomSeat } from "../api";

type InTeam = Pick<RoomSeat, "team">;

/** Two or more teams, all full; or nobody in any. The server has the last word. */
export function evenTeams(seats: readonly InTeam[], teamSize: number): boolean {
  if (teamSize === 0) return true;
  const teams = new Set(seats.map(({ team }) => team));
  return teams.size > 1 && seats.length === teams.size * teamSize;
}

/** Friends on this screen who aren't all on one side, though they can read each other's cards. */
export function splitScreen(seats: readonly (InTeam & Pick<RoomSeat, "is_mine">)[]): boolean {
  const mine = seats.filter((seat) => seat.is_mine);
  return mine.length > 1 && mine.some(({ team }) => team === null || team !== mine[0]?.team);
}

/** Seats the room has: whole teams only. */
export function roomCapacity(teamSize: number): number {
  return teamSize === 0 ? MAX_LOCAL_PLAYERS : MAX_LOCAL_PLAYERS - (MAX_LOCAL_PLAYERS % teamSize);
}

/** The teams worth showing: two at least, everyone's, and an empty one to open while there's room for it. */
export function shownTeams(seats: readonly InTeam[], teamSize: number): number[] {
  const most = roomCapacity(teamSize) / teamSize;
  const taken = new Set(seats.map(({ team }) => team));
  const firstEmpty = Array.from({ length: most }, (_, team) => team).find((team) => !taken.has(team));
  return Array.from({ length: most }, (_, team) => team).filter(
    (team) => team < 2 || taken.has(team) || team === firstEmpty,
  );
}

/** The next team round with a free seat for `seat`, null when every other is full. */
export function nextTeam(seats: readonly InTeam[], seat: InTeam, teamSize: number): number | null {
  if (seat.team === null || teamSize === 0) return null;
  const most = roomCapacity(teamSize) / teamSize;
  for (let step = 1; step < most; step++) {
    const team = (seat.team + step) % most;
    if (seats.filter((other) => other.team === team).length < teamSize) return team;
  }
  return null;
}
