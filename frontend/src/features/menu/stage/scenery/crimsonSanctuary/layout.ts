/** Her dais, in stage units (she stands 1.7 tall at its middle, on y = 0). */
export const DAIS = { radius: 1.8, lower: 2.05, step: 0.09 };

/** The three arches: their scale on the fitted model, where its middle stands, and the opening she walks in by. */
export const ARCHES = { wide: 1.74, tall: 2.5, z: -0.72, sunk: 0.03 };
export const DOOR = { half: 0.5, z: -1.17, spring: 1.25, top: 1.86 };
/** The arch to her left; the right one mirrors it. `turn` faces it to the middle. */
export const SIDE_ARCH = { x: 1.46, z: -0.44, turn: 0.78, width: 1, spring: 1.12, top: 1.6 };

/** The candelabra to her left; the right one mirrors it. */
export const CANDELABRA = { x: 1.12, z: 0.3, height: 1.15 };
