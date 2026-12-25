/** Where everyone stands on the podium, and how far back the camera goes to frame them (figures stand FIGURE_HEIGHT). */

export const FIGURE_HEIGHT = 1.7;
export const CAMERA_FOV = 30;
/** What the camera looks at: the champion's chest, leaving the sky for the title and the floor for the buttons. */
export const LOOK_AT_Y = 1.25;

const VIEW_HEIGHT = 4.4;
const SIDE_MARGIN = 0.75;

export interface PodiumSpot {
  x: number;
  z: number;
  /** Height of the block under their feet. */
  step: number;
}

const CHAMPION: PodiumSpot = { x: 0, z: 0.7, step: 0.55 };

/** 2nd and 3rd right behind the champion, the next pair wider, and a last row raised to look over them. */
const BEHIND: readonly PodiumSpot[] = [
  { x: -1.3, z: -0.9, step: 0.36 },
  { x: 1.3, z: -0.9, step: 0.26 },
  { x: -2.5, z: -0.7, step: 0.16 },
  { x: 2.5, z: -0.7, step: 0.16 },
  { x: -1.9, z: -2.3, step: 0.95 },
  { x: 1.9, z: -2.3, step: 0.95 },
  { x: -3.1, z: -2.3, step: 0.95 },
];

/** A winning team shares the front row; its rivals stand in the gaps between them. */
const TEAM_ROWS: Readonly<Record<number, readonly PodiumSpot[]>> = {
  2: [
    { ...CHAMPION, x: -0.78 },
    { ...CHAMPION, x: 0.78 },
    { x: -2.05, z: -0.9, step: 0.36 },
    { x: 2.05, z: -0.9, step: 0.36 },
    { x: -3.2, z: -0.7, step: 0.16 },
    { x: 3.2, z: -0.7, step: 0.16 },
    { x: -1.5, z: -2.3, step: 0.95 },
    { x: 1.5, z: -2.3, step: 0.95 },
  ],
  3: [
    CHAMPION,
    { ...CHAMPION, x: -1.55 },
    { ...CHAMPION, x: 1.55 },
    { x: -2.8, z: -0.9, step: 0.36 },
    { x: 2.8, z: -0.9, step: 0.36 },
    { x: 0.95, z: -2.3, step: 0.95 },
  ],
};

/** One spot per player, the `champions` (one, or a whole team) first. */
export function podiumSpots(players: number, champions = 1): PodiumSpot[] {
  return (TEAM_ROWS[champions] ?? [CHAMPION, ...BEHIND]).slice(0, players);
}

/** Distance from the champion at which every spot fits a screen `aspect` wide for its height. */
export function cameraDistance(spots: readonly PodiumSpot[], aspect: number): number {
  const halfWidth = Math.max(...spots.map(({ x }) => Math.abs(x))) + SIDE_MARGIN;
  const halfHeight = Math.max(VIEW_HEIGHT / 2, halfWidth / aspect);
  return halfHeight / Math.tan((CAMERA_FOV * Math.PI) / 360);
}
