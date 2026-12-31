// Which finger is which, on a hand Meshy named wrong: read off how its bones branch and where they lie.

/** How much of the way to either side of a new joint its bend is spread over. */
const SPREAD = 0.15;

function chain(joint) {
  const [next] = joint.listChildren();
  return next ? [joint, ...chain(next)] : [joint];
}

/** The bone the index and the thumb share marks the hand's front; the rest follow from it, each past a bone of the palm. */
export function sortFingers(hand, placeOf) {
  const palms = hand.listChildren();
  const fork = palms.find((palm) => palm.listChildren().length === 2);
  if (!fork || palms.length !== 4) throw new Error(`${hand.getName()}: not the hand this puts right`);
  const [index, thumb] = fork
    .listChildren()
    .map(chain)
    .sort(([a], [b]) => away(placeOf(b), placeOf(hand)) - away(placeOf(a), placeOf(hand)));
  const others = palms
    .filter((palm) => palm !== fork)
    .map((palm) => chain(palm).slice(1))
    .sort(([a], [b]) => away(placeOf(a), placeOf(index[0])) - away(placeOf(b), placeOf(index[0])));
  return { index, thumb, others };
}

const away = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));

/** 0 for what lies before the middle of the way from `start` to `end`, 1 past it, eased between. */
export function splitShare(at, start, end) {
  const along = end.map((value, axis) => value - start[axis]);
  const far = along.reduce((sum, value) => sum + value * value, 0);
  const way = along.reduce((sum, value, axis) => sum + value * (at[axis] - start[axis]), 0) / far;
  const share = Math.min(1, Math.max(0, (way - 0.5 + SPREAD) / (2 * SPREAD)));
  return share * share * (3 - 2 * share);
}
