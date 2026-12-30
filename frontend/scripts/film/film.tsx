/** The film behind the loading screen: everyone charging over a plain at sunset (see studio.tsx and render.mjs). */
import type { CharacterId } from "@/features/characters";
import { HAZE, Motes, Plain, Sky, SUN } from "./set";
import { ease, jump, run, RUN, running, shoot, sideways, type Actor, type Shot } from "./studio";

/** Everyone, in a loose wedge: rank by rank, no two in line. */
const WEDGE: CharacterId[][] = [
  ["zarek", "seraphiel", "bjorn"],
  ["akane", "kage", "enchantress", "monk"],
  ["fairy", "warden", "zephyr", "auric", "themis"],
  ["morwen", "cronos", "alva", "archer"],
  ["necromancer", "jester", "vinicius", "alchemist", "scribe"],
];

const charge = (from: number): Actor[] =>
  WEDGE.flatMap((rank, row) =>
    rank.map((id, column): Actor => ({
      id,
      track: running(
        (column - (rank.length - 1) / 2) * (1.45 + row * 0.12) + Math.sin(row * 5 + column * 3) * 0.2,
        from - row * 1.9 - Math.abs(column - (rank.length - 1) / 2) * 0.55,
      ),
      turn: 0,
      clip: run,
      dusty: true,
    })),
  );

const BLOW = 0.95;
const SHOTS: Shot[] = [
  // Everyone at a run, the camera flying back low in front of them.
  {
    seconds: 3.6,
    actors: charge(-9),
    camera: (t) => ({
      from: [1.5 - t * 0.7, 0.75 + t * 0.12, -4.6 + t * (RUN + 0.1)],
      at: [-0.1, 1.15, -10 + t * RUN],
      fov: 42,
    }),
  },
  // Alongside five of them, the grass whipping past.
  {
    seconds: 3,
    actors: [
      { id: "kage", track: sideways(0, -7.2, RUN * 1.02), turn: Math.PI / 2, clip: run, dusty: true },
      { id: "akane", track: sideways(-0.9, -8.6, RUN * 1.06), turn: Math.PI / 2, clip: run, dusty: true },
      { id: "monk", track: sideways(-0.4, -10.2, RUN * 1.08), turn: Math.PI / 2, clip: run, dusty: true },
      { id: "themis", track: sideways(-1.7, -7.0, RUN), turn: Math.PI / 2, clip: run, dusty: true },
      { id: "alva", track: sideways(-2.2, -9.6, RUN * 1.03), turn: Math.PI / 2, clip: run, dusty: true },
      { id: "warden", track: sideways(-2.7, -11.4, RUN * 1.04), turn: Math.PI / 2, clip: run, dusty: true },
    ],
    camera: (t) => ({
      from: [-6.9 + t * RUN * 1.05, 0.8, 4.1 - t * 0.35],
      at: [-8.6 + t * RUN * 1.05, 1.02, -0.8],
      fov: 36,
    }),
  },
  // Three leaps over the lens, slowed at the top.
  {
    seconds: 3,
    rate: (s) => 1 - 0.72 * ease(0.55, 0.85, s) * (1 - ease(2, 2.35, s)),
    actors: [
      {
        id: "bjorn",
        track: jump(running(-0.15, -5.4, 5.2), 0.55, 1.65, 1.35),
        turn: 0,
        clip: (t) => (t > 0.12 ? "leap" : "run"),
        dusty: true,
      },
      {
        id: "jester",
        track: jump(running(1.75, -6.6, 5.2), 0.62, 1.7, 1.1),
        turn: -0.1,
        clip: (t) => (t > 0.19 ? "leap" : "run"),
        dusty: true,
      },
      {
        id: "enchantress",
        track: jump(running(-1.95, -7.0, 5.2), 0.68, 1.75, 1.05),
        turn: 0.1,
        clip: (t) => (t > 0.25 ? "leap" : "run"),
        dusty: true,
      },
      { id: "scribe", track: running(-3.4, -8.4), turn: 0, clip: run, dusty: true },
      { id: "archer", track: running(3.3, -8.2), turn: 0, clip: run, dusty: true },
    ],
    camera: (t) => ({
      from: [0.55, 0.32, 3.3],
      at: [0, 1.05 + ease(0.4, 1.1, t) * 0.75, -1.5 + t * 0.8],
      fov: 50,
    }),
  },
  // Face to face: the blow lands and time almost stops.
  {
    seconds: 3.4,
    rate: (s) => 1 - 0.8 * ease(0.86, 0.98, s) * (1 - ease(1.9, 2.3, s)),
    actors: [
      { id: "zarek", track: () => [-0.62, 0, 0], turn: Math.PI / 2, clip: (t) => (t > 0 ? "punch" : "idle") },
      {
        id: "auric",
        track: (t) => [0.62 + ease(BLOW, BLOW + 0.5, t) * 0.55, 0, 0],
        turn: -Math.PI / 2,
        clip: (t) => (t > BLOW ? "ouch" : "idle"),
      },
      { id: "vinicius", track: running(-3.4, -7), turn: 0.2, clip: run, dusty: true },
      { id: "alchemist", track: running(3.1, -8), turn: -0.2, clip: run, dusty: true },
    ],
    hits: [{ at: [0.6, 0, 0], t: BLOW }],
    camera: (t, s) => {
      const round = -0.65 + s * 0.36;
      return {
        from: [Math.sin(round) * 3.4, 1.15, Math.cos(round) * 3.4],
        at: [0.05, 1.12, 0],
        fov: 38 - ease(0.85, 1.3, s) * 7,
      };
    },
  },
  // Tenzai lets the fire go, with Morwen and the fairy in the air behind him.
  {
    seconds: 3.2,
    rate: (s) => 1.15 - 0.6 * ease(0.8, 1, s) * (1 - ease(1.7, 2, s)),
    actors: [
      {
        id: "zephyr",
        track: () => [0, 0, 0],
        turn: 0.55,
        clip: (t) => (t > 0 ? "flare" : "idle"),
        bends: { element: "fire", from: 0.05 },
      },
      { id: "morwen", track: (t) => [-2.1, 0.7 + Math.sin(t * 2) * 0.1, -1.9], turn: 0.4, clip: () => "float" },
      { id: "fairy", track: (t) => [2.1, 0.55 + Math.sin(t * 2.3 + 1) * 0.12, -1.7], turn: -0.1, clip: () => "idle" },
      { id: "cronos", track: running(-3.6, -11), turn: 0, clip: run, dusty: true },
      { id: "necromancer", track: running(4.0, -11), turn: 0, clip: run, dusty: true },
    ],
    camera: (t, s) => ({
      from: [1.9 - s * 0.75, 0.85 + s * 0.1, 3.9 - s * 0.25],
      at: [0.1, 1.1, -0.4],
      fov: 40,
    }),
  },
  // From above as they all go by, down to where the first shot begins.
  {
    seconds: 3.8,
    actors: charge(-15),
    camera: (t) => {
      const down = ease(0.4, 3.8, t);
      return {
        from: [4.6 - down * 3.1, 3.4 - down * 2.6, -8.6 + t * (RUN + 0.05)],
        at: [0.2 - down * 0.3, 0.9 + down * 0.2, -15.4 + t * RUN],
        fov: 44,
      };
    },
  },
];

shoot(SHOTS, {
  scenery: (
    <>
      <Sky />
      <Plain />
      <Motes />
    </>
  ),
  haze: { color: HAZE, near: 14, far: 75 },
  sun: SUN,
  sunColor: "#ffb070",
  sunPower: 4.6,
  sky: "#8fa4d8",
  ground: "#8a5a38",
  fill: 0.9,
});
