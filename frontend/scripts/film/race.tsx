/** The game's opening film: a race across the desert, cut on the beat of the charge's march (see render.mjs). */
import type { CharacterId } from "@/features/characters";
import { PROPS } from "@/features/characters/core/props";
import { MysticPortal } from "@/features/match/scene/vfx/MysticPortal";
import { BlownSand, DESERT_HAZE, DESERT_SUN, DesertSky, Dunes, Prop } from "./desert";
import { ease, jump, run, RUN, running, shoot, sideways, type Actor, type Shot } from "./studio";

const BEAT = 60 / 126;
const EAST = Math.PI / 2;
const AWAY = Math.PI;
/** The relay's clock runs ahead: legs and ground both, so feet still hold the sand. */
const HURRY = 1.45;
const PACE = RUN * 1.12;
/** Metres between one runner of a relay and the next, and the seconds the camera takes to whip across. */
const GAP = 5.2;
const WHIP = 0.17;

const runner = (id: CharacterId, track: Actor["track"], turn: number): Actor => ({
  id,
  track,
  turn,
  clip: run,
  dusty: true,
});

/**
 * The camera's swing around a runner while it is on them, from the first value to the second: degrees (0 is ahead of
 * them, 90 beside, 180 behind), metres away and metres off the ground.
 */
interface Swing {
  turn: readonly [number, number];
  far: readonly [number, number];
  high: readonly [number, number];
  fov: number;
}

const mix = ([from, to]: readonly [number, number], share: number) => from + (to - from) * share;

/** One take: the camera races along a line of runners and whips from each to the one ahead, on the beat. */
function relay(legs: readonly { id: CharacterId; fallen?: boolean; swing: Swing }[], beats: number): Shot {
  const lap = beats * BEAT;
  const start = -(legs.length * lap * HURRY * PACE + (legs.length - 1) * GAP) / 2;
  const lane = (index: number) => (index % 2 ? -0.5 : 0);
  const spot = (index: number, t: number) => start + index * GAP + t * PACE;
  return {
    seconds: legs.length * lap,
    rate: () => HURRY,
    shake: 3,
    actors: legs.map(({ id, fallen: other }, index) => ({
      ...runner(id, (t) => [spot(index, t), 0, lane(index)], EAST),
      fallen: other,
    })),
    // A blast of sand under whoever the camera leaves behind.
    hits: legs.slice(0, -1).map((_, index) => {
      const t = ((index + 1) * lap - WHIP * 0.6) * HURRY;
      return { at: [spot(index, t), 0, lane(index)] as const, t };
    }),
    scenery: legs.map((_, index) => {
      const x = spot(index, (index + 0.5) * lap * HURRY);
      return (
        <group key={index}>
          {standing(x + 2.5, -3.4 - (index % 3), 3.6 + (index % 3), 0.05 * ((index % 3) - 1))}
          {standing(x - 1.5, -8 - (index % 2) * 3, 5)}
        </group>
      );
    }),
    camera: (t, s) => {
      const leg = Math.min(legs.length - 1, Math.floor(s / lap));
      const seen = (index: number) => {
        const { turn, far, high, fov } = legs[index]!.swing;
        // Runs past both ends, so the camera is never still while it changes hands.
        const share = s / lap - index;
        const angle = (mix(turn, share) * Math.PI) / 180;
        const [x, z, away] = [spot(index, t), lane(index), mix(far, share)];
        return [
          x + Math.cos(angle) * away,
          Math.max(0.2, mix(high, share)),
          z + Math.sin(angle) * away,
          x + 0.1,
          1.1,
          z,
          fov,
        ];
      };
      const near = Math.round(s / lap);
      const crossing = near > 0 && near < legs.length && Math.abs(s - near * lap) < WHIP;
      const [a, b] = crossing ? [seen(near - 1), seen(near)] : [seen(leg), seen(leg)];
      const share = crossing ? ease(near * lap - WHIP, near * lap + WHIP, s) : 0;
      const [x, y, z, lookX, lookY, lookZ, fov] = a.map((value, index) => value + (b[index]! - value) * share);
      const whip = Math.sin(Math.PI * share);
      return {
        from: [x!, y!, z!],
        at: [lookX!, lookY!, lookZ!],
        fov: fov! + whip * 22,
        roll: Math.sin(s * 2.3) * 0.05 + whip * (near % 2 ? 0.2 : -0.2),
      };
    },
  };
}

const fallen = (x: number, z: number, turn: number) => (
  <Prop url={PROPS.greekColumn} height={3.4} position={[x, 0.22, z]} rotation={[0, turn, Math.PI / 2 - 0.06]} />
);
const standing = (x: number, z: number, height: number, lean = 0) => (
  <Prop url={PROPS.greekColumn} height={height} position={[x, -0.3, z]} rotation={[lean, x, lean * 0.7]} />
);

/** Everyone, rank by rank, running away from the camera. */
const HORDE: CharacterId[][] = [
  ["zarek", "seraphiel", "bjorn"],
  ["akane", "kage", "enchantress", "monk"],
  ["themis", "warden", "zephyr", "auric", "archer"],
  ["cronos", "alva", "jester", "scribe"],
  ["necromancer", "vinicius", "alchemist"],
];
const horde = HORDE.flatMap((rank, row) =>
  rank.map((id, column) =>
    runner(
      id,
      running(
        (column - (rank.length - 1) / 2) * (1.7 + row * 0.15) + Math.sin(row * 5 + column * 3) * 0.25,
        3 + row * 1.9,
        -RUN,
      ),
      AWAY,
    ),
  ),
);

const SHOTS: Shot[] = [
  // Far off with a long lens: a line of runners crossing before the planet.
  {
    seconds: 6 * BEAT,
    rate: () => 1.25,
    actors: (["zarek", "kage", "themis", "bjorn", "akane", "archer", "cronos"] as const).map((id, index) =>
      runner(id, sideways(Math.sin(index * 2.4) * 0.8, 3.5 - index * 2.05, RUN), EAST),
    ),
    camera: (t) => {
      const dive = Math.min(1, t / (6 * BEAT * 1.25)) ** 1.1;
      const line = -2 + t * RUN;
      return {
        from: [line + 9 - dive * 12, 3.6 - dive * 3.2, 15 - dive * 11.6],
        at: [line + 0.5, 2 - dive * 0.9, 0],
        fov: 34 + dive * 24,
        roll: 0.1 - dive * 0.2,
      };
    },
  },
  relay(
    [
      { id: "kage", swing: { turn: [150, 40], far: [2.9, 2.1], high: [0.35, 0.9], fov: 56 } },
      { id: "akane", swing: { turn: [20, 105], far: [2.7, 2.1], high: [1.6, 0.4], fov: 54 } },
      { id: "bjorn", swing: { turn: [135, 30], far: [2.7, 2.5], high: [0.25, 0.6], fov: 58 } },
      { id: "monk", swing: { turn: [35, 135], far: [2.5, 2.4], high: [0.35, 1.7], fov: 56 } },
      { id: "zarek", swing: { turn: [115, 15], far: [2.5, 2.2], high: [0.3, 1.2], fov: 54 } },
    ],
    3,
  ),
  // The Fallen Angel comes straight at the lens...
  {
    seconds: 4 * BEAT,
    rate: () => 1.3,
    shake: 3,
    actors: [{ ...runner("seraphiel", running(0, -9, RUN), 0), fallen: true }],
    camera: (t) => {
      const [round, z] = [-1.1 + t * 0.8, -9 + t * RUN];
      const away = 3.8 - t * 0.7;
      return {
        from: [Math.sin(round) * away, 0.3 + t * 0.2, z + Math.cos(round) * away],
        at: [0, 1.25, z],
        fov: 56,
        roll: 0.12 - t * 0.09,
      };
    },
  },
  // ...and tears the air open.
  {
    seconds: 5 * BEAT,
    shake: 2,
    actors: [
      { id: "seraphiel", fallen: true, track: () => [0, 0, 0], turn: -2.2, clip: (t) => (t > 0 ? "cast" : "idle") },
    ],
    cues: [
      {
        t: 0.45,
        effect: (
          <group position={[-2.3, 0, -1.2]} rotation-y={0.75}>
            <MysticPortal crossedAt={1.2} closesAt={9} tint="#ff2a10" />
          </group>
        ),
      },
    ],
    camera: (_, s) => {
      const [round, away] = [1.35 - s * 0.6, 4.9 - s * 0.75];
      return {
        from: [Math.sin(round) * away - 0.5, 0.35 + s * 0.45, Math.cos(round) * away],
        at: [-0.8, 1.3, -0.5],
        fov: 50 + s * 4,
        roll: -0.08 + s * 0.06,
      };
    },
  },
  // Over the ruins, slowed at the top.
  {
    seconds: 6 * BEAT,
    rate: (s) => 1 - 0.7 * ease(0.35, 0.65, s) * (1 - ease(1.85, 2.2, s)),
    actors: [
      {
        ...runner("enchantress", jump(running(-0.1, -4.2, 5.2), 0.3, 1.4, 1.35), 0),
        clip: (t) => (t > 0 ? "leap" : "run"),
      },
      {
        ...runner("jester", jump(running(1.9, -5.2, 5.2), 0.4, 1.5, 1.2), -0.1),
        clip: (t) => (t > 0 ? "leap" : "run"),
      },
      {
        ...runner("bjorn", jump(running(-2.1, -5.7, 5.2), 0.46, 1.55, 1.2), 0.1),
        clip: (t) => (t > 0.05 ? "leap" : "run"),
      },
    ],
    scenery: (
      <>
        {fallen(2.1, -0.3, 0.05)}
        {fallen(-2.2, -0.6, -0.08)}
        {standing(-4.6, -5, 5.2, 0.05)}
        {standing(4.9, -7, 4.4, -0.07)}
        {standing(-6.5, -12, 5.6)}
        {standing(6.8, -14, 3.1, 0.12)}
      </>
    ),
    camera: (t, s) => {
      const [round, up] = [-0.75 + s * 0.5, ease(0.3, 0.8, t) * (1 - ease(1.2, 1.7, t))];
      return {
        from: [Math.sin(round) * 2.8, 0.35 + up * 0.7, 2.4 + t * 2.5],
        at: [0, 1.1 + up * 1.1, -4.4 + t * 5],
        fov: 56,
        roll: 0.1 - s * 0.07,
      };
    },
  },
  // Wings overhead, the others racing under them.
  {
    seconds: 4 * BEAT,
    actors: [
      {
        id: "seraphiel",
        track: (t) => [-0.7, 2.1 + Math.sin(t * 2) * 0.15, -7 + t * 6.2],
        turn: 0,
        clip: () => "idle",
      },
      { id: "fairy", track: (t) => [1.6, 1.7 + Math.sin(t * 2.6) * 0.15, -8.6 + t * 6.2], turn: 0, clip: () => "idle" },
      runner("zephyr", running(0.5, -7.6, 5.4), 0),
      runner("warden", running(-2.1, -8.4, 5.4), 0),
    ],
    camera: (t) => ({
      from: [2.8 - t * 2, 0.4 + t * 0.6, -0.8 + t * 4.5],
      at: [0, 1.8 + t * 0.35, -7.4 + t * 6.1],
      fov: 58,
      roll: -0.14 + t * 0.14,
    }),
  },
  relay(
    [
      { id: "alva", swing: { turn: [125, 45], far: [2.5, 2.1], high: [0.3, 0.9], fov: 56 } },
      { id: "necromancer", swing: { turn: [30, 105], far: [2.5, 2.2], high: [1.4, 0.4], fov: 56 } },
      { id: "auric", swing: { turn: [120, 35], far: [2.6, 2.2], high: [0.3, 1.0], fov: 54 } },
      { id: "themis", swing: { turn: [25, 100], far: [2.5, 2.2], high: [0.4, 1.4], fov: 56 } },
      { id: "cronos", swing: { turn: [125, 40], far: [2.6, 2.1], high: [0.3, 0.8], fov: 56 } },
      { id: "vinicius", swing: { turn: [30, 110], far: [2.4, 2.4], high: [1.2, 0.4], fov: 56 } },
    ],
    2,
  ),
  // Everyone for the citadel: the camera lets them pass and climbs.
  {
    seconds: 12 * BEAT,
    actors: horde,
    camera: (t) => {
      const climb = ease(0.5, 4.2, t);
      return {
        from: [5.4 - climb * 4.8, 0.45 + climb * 4, 10.5 - t * RUN * 0.83],
        at: [0.4, 1.2 + climb * 0.9, -5 - t * RUN * 0.95],
        fov: 58 - climb * 8,
        roll: 0.12 - climb * 0.12,
      };
    },
  },
];

const TITLE = SHOTS.reduce((sum, { seconds }) => sum + seconds, 0) - 7 * BEAT;
const title = document.createElement("div");
title.innerHTML = `<span>BATTLE</span> <span style="color:#ff6a00">DICE</span>`;
title.style.cssText =
  "position:fixed;inset:0;display:grid;place-content:center;grid-auto-flow:column;gap:.35em;color:#fff;opacity:0;" +
  "font:900 9vw/1 'Arial Black',Arial,sans-serif;letter-spacing:.12em;text-shadow:0 .04em .5em #000a;padding-bottom:16vh";
document.body.append(title);

shoot(
  SHOTS,
  {
    scenery: (
      <>
        <DesertSky />
        <Dunes />
        <BlownSand />
        <Prop url={PROPS.voidCitadel} height={26} position={[7, 0, -92]} />
        {standing(-9, -13, 6)}
        {standing(11, -17, 4.6, 0.08)}
        {standing(-15, -20, 7)}
      </>
    ),
    haze: { color: DESERT_HAZE, near: 16, far: 150 },
    sun: DESERT_SUN,
    sunColor: "#ffa766",
    sunPower: 3.4,
    sky: "#7f93cf",
    ground: "#a8683f",
    fill: 3,
  },
  (at) => {
    const shown = ease(TITLE, TITLE + 0.5, at);
    title.style.opacity = String(shown);
    title.style.transform = `scale(${1.25 - shown * 0.25})`;
  },
);
