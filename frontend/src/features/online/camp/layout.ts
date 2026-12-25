/** Where everyone stands in the camp: my side to the left of the fire, the rivals to its right. */

export const FIGURE_HEIGHT = 1.7;
export const CAMERA_FOV = 30;
export const LOOK_AT_Y = 1;
export const FIRE = { x: 0, z: 0.35 };

/** The first one from the fire, the gap between two in a row, and how far back the next row stands. */
const INNER = 1.4;
const APART = 1.15;
const ROW_DEPTH = 1.35;
/** A row behind stands in the gaps of the one before it. */
const ROW_SHIFT = 1;
/** Those further out come forward, closing the circle round the fire. */
const CURVE = 0.22;
/** With no teams, a side fills two abreast. */
const ABREAST = 2;
const VIEW_HEIGHT = 3.3;
const SIDE_MARGIN = 0.75;

export interface CampSeat {
  id: string;
  team: number | null;
  is_me: boolean;
}

export interface CampSpot {
  x: number;
  z: number;
  /** Turned a little towards the fire. */
  turn: number;
  /** On my side of the fire. */
  mine: boolean;
}

/** Everyone's place by seat id. With no teams, the others spread over both sides so neither looks empty. */
export function campSpots(seats: readonly CampSeat[]): Map<string, CampSpot> {
  const me = seats.find((seat) => seat.is_me);
  const spots = new Map<string, CampSpot>();
  const place = (side: -1 | 1, row: number, column: number, id: string) => {
    const x = side * (INNER + column * APART + (row % 2) * ROW_SHIFT);
    spots.set(id, { x, z: column * CURVE - row * ROW_DEPTH, turn: -x * 0.13, mine: side < 0 });
  };
  const team = me?.team ?? null;
  if (team === null) {
    const ordered = [...seats.filter((seat) => seat.is_me), ...seats.filter((seat) => !seat.is_me)];
    ordered.forEach(({ id }, index) => {
      const inSide = Math.floor(index / 2);
      place(index % 2 === 0 ? -1 : 1, Math.floor(inSide / ABREAST), inSide % ABREAST, id);
    });
    return spots;
  }
  const mates = [...seats].filter((seat) => seat.team === team).sort((a, b) => Number(b.is_me) - Number(a.is_me));
  mates.forEach(({ id }, column) => place(-1, 0, column, id));
  // One row per rival team.
  const rivals = [...new Set(seats.map((seat) => seat.team).filter((other) => other !== team))].sort(
    (a, b) => (a ?? 0) - (b ?? 0),
  );
  rivals.forEach((rival, row) =>
    seats.filter((seat) => seat.team === rival).forEach(({ id }, column) => place(1, row, column, id)),
  );
  return spots;
}

/** Distance from the fire at which everyone fits a view `aspect` wide for its height; the same for both sides. */
export function cameraDistance(spots: Iterable<CampSpot>, aspect: number): number {
  // Room for one across the fire even while alone: the camera barely moves as people come in.
  let halfWidth = INNER + APART;
  for (const { x } of spots) halfWidth = Math.max(halfWidth, Math.abs(x));
  const halfHeight = Math.max(VIEW_HEIGHT / 2, (halfWidth + SIDE_MARGIN) / aspect);
  return halfHeight / Math.tan((CAMERA_FOV * Math.PI) / 360);
}
