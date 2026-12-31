// Hands Meshy rigged as one stiff piece: given a thumb and two joints for the fingers together, enough to close round a
// bow. No clip knows them: the game bends them (src/features/characters/core/mitten.ts).
import { bodyOf, holdAgain, NewJoints } from "./body.mjs";
import { bindPlace } from "./hair.mjs";

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const minus = (a, b) => a.map((value, axis) => value - b[axis]);
const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);
const unit = (a) => a.map((value) => value / Math.hypot(...a));
const along = (from, way, far) => from.map((value, axis) => value + way[axis] * far);

/** How `far` past the wrist is shared between the hand and the fingers' two joints, eased over `soft` at each. */
export function bentAt(far, knuckles, middle, soft) {
  const first = clamp01((far - knuckles) / soft + 0.5);
  const second = clamp01((far - middle) / soft + 0.5);
  return [1 - first, first - second, second];
}

/**
 * All in metres, from the wrist towards the fingertips: `knuckles` and `middle`, where the fingers bend;
 * `thumb`: { from, beyond }, how far along it starts, and how far to the front of the hand's middle all is thumb.
 */
export function jointHands({ knuckles, middle, thumb }) {
  return (document) => {
    const body = bodyOf(document);
    const { skin, joints, names, places, heldBy } = body;
    const matrices = skin.getInverseBindMatrices().getArray();
    const hands = ["Left", "Right"].map((side) => {
      const own = [`${side}Hand`, `${side}HandMiddle4`].map((name) => names.findIndex((full) => full.endsWith(name)));
      const [hand, tip] = own;
      const wrist = bindPlace(matrices, hand);
      const line = unit(minus(bindPlace(matrices, tip), wrist));
      // The way the thumb stands: to the front, square to the fingers.
      const front = unit(along([0, 0, 1], line, -line[2]));
      return { side, own, hand, wrist, line, front };
    });
    for (const one of hands) {
      const { side, hand, wrist, line, front } = one;
      const first = skin.listJoints().length;
      const grown = new NewJoints(document, skin, hand);
      const [base, bend] = [knuckles, middle].map((far) => grown.local(along(wrist, line, far)));
      const root = grown.add(`${side}Fingers_0`, joints[hand], base);
      grown.add(`${side}Fingers_1`, root, bend, base);
      const thumbAt = along(along(wrist, line, thumb.from), front, thumb.beyond * 0.7);
      grown.add(`${side}Thumb`, joints[hand], grown.local(thumbAt));
      grown.done();
      one.first = first;
    }
    let bent = 0;
    holdAgain(body, (vertex) => {
      const held = heldBy(vertex);
      const of = hands.find(
        ({ own }) => held.reduce((sum, [joint, w]) => sum + (own.includes(joint) ? w : 0), 0) > 0.5,
      );
      if (!of) return held;
      const { own, hand, wrist, line, front, first } = of;
      const from = minus([...places.slice(vertex * 3, vertex * 3 + 3)], wrist);
      const [far, aside] = [dot(from, line), dot(from, front)];
      const mine = held.reduce((sum, [joint, weight]) => sum + (own.includes(joint) ? weight : 0), 0);
      const [rest] = held.filter(([joint]) => !own.includes(joint)).sort((a, b) => b[1] - a[1]);
      const others = rest && mine < 1 ? [[rest[0], 1 - mine]] : [];
      const isThumb = far > thumb.from && aside > thumb.beyond;
      const soft = (middle - knuckles) * 0.7;
      const shares = isThumb ? [0, 0, 0] : bentAt(far, knuckles, middle, soft);
      const loose = clamp01((far - thumb.from) / soft);
      if (far > thumb.from) bent++;
      return isThumb
        ? [[hand, mine * (1 - loose)], [first + 2, mine * loose], ...others]
        : [[hand, mine * shares[0]], [first, mine * shares[1]], [first + 1, mine * shares[2]], ...others].slice(0, 4);
    });
    console.log(`  ${bent} vertices of hand hung on finger joints`);
  };
}
