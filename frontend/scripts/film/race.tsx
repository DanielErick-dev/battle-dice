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

/** Where the camera stands and looks, measured from the runner it is on (`lap` goes 0 to 1 while it stays there). */
type Angle = (lap: number) => {
  from: readonly [number, number, number];
  at: readonly [number, number, number];
  fov: number;
};

/** One take: the camera races along a line of runners and whips from each to the one ahead, on the beat. */
function relay(legs: readonly { id: CharacterId; fallen?: boolean; angle: Angle }[], beats: number): Shot {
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
        const { from, at, fov } = legs[index]!.angle(Math.max(0, Math.min(1, s / lap - index)));
        const [x, z] = [spot(index, t), lane(index)];
        return [x + from[0], from[1], z + from[2], x + at[0], at[1], z + at[2], fov];
      };
      const near = Math.round(s / lap);
      const crossing = near > 0 && near < legs.length && Math.abs(s - near * lap) < WHIP;
      const [a, b] = crossing ? [seen(near - 1), seen(near)] : [seen(leg), seen(leg)];
      const share = crossing ? ease(near * lap - WHIP, near * lap + WHIP, s) : 0;
      const [x, y, z, lookX, lookY, lookZ, fov] = a.map((value, index) => value + (b[index]! - value) * share);
      return { from: [x!, y!, z!], at: [lookX!, lookY!, lookZ!], fov: fov! + Math.sin(Math.PI * share) * 14 };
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
    camera: (t) => ({ from: [-4 + t * RUN * 0.72, 0.55, 27], at: [-4.8 + t * RUN * 0.8, 2.9, 0], fov: 21 - t * 0.6 }),
  },
  relay(
    [
      { id: "kage", angle: (l) => ({ from: [1.5 - l * 0.8, 0.4, 2.1], at: [0.15, 1.05, 0], fov: 52 }) },
      { id: "akane", angle: (l) => ({ from: [2.0 - l * 0.5, 0.9, 1.5], at: [0, 1.15, 0], fov: 46 }) },
      { id: "bjorn", angle: (l) => ({ from: [2.7 - l * 0.7, 0.3, 0.9], at: [0, 1.2, 0], fov: 54 }) },
      { id: "monk", angle: (l) => ({ from: [-0.9 + l * 1.5, 0.45, 2.3], at: [0.2, 1.0, 0], fov: 52 }) },
      { id: "zarek", angle: (l) => ({ from: [2.4 - l * 0.6, 0.55 + l * 0.3, 1.7], at: [0, 1.2, 0], fov: 46 }) },
    ],
    3,
  ),
  // The Fallen Angel comes straight at the lens...
  {
    seconds: 4 * BEAT,
    rate: () => 1.3,
    shake: 3,
    actors: [{ ...runner("seraphiel", running(0, -9, RUN), 0), fallen: true }],
    camera: (t) => ({ from: [0.75, 0.4, -4.9 + t * RUN * 0.72], at: [0, 1.2, -9 + t * RUN], fov: 48 }),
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
    camera: (t, s) => ({ from: [2.3 - s * 0.35, 0.8 + s * 0.1, 3.4 - s * 0.3], at: [-0.7, 1.35, -0.5], fov: 48 }),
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
    camera: (t) => ({
      from: [0.6, 0.35, 4.1],
      at: [0, 1.15 + ease(0.4, 1.1, t) * 0.75, -1.5 + t * 0.8],
      fov: 50,
    }),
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
    camera: (t) => ({ from: [0.4, 0.5, 2.6], at: [-0.1, 1.7 + t * 0.35, -5 + t * 3.4], fov: 48 }),
  },
  relay(
    [
      { id: "alva", angle: (l) => ({ from: [2.2 - l * 0.6, 0.5, 1.6], at: [0, 1.1, 0], fov: 50 }) },
      { id: "necromancer", angle: (l) => ({ from: [0.2 + l * 0.7, 0.35, 2.2], at: [0.1, 1.05, 0], fov: 52 }) },
      { id: "auric", angle: (l) => ({ from: [2.5 - l * 0.6, 0.8, 1.1], at: [0, 1.2, 0], fov: 46 }) },
      { id: "themis", angle: (l) => ({ from: [1.2 - l * 0.8, 0.4, 2.1], at: [0.1, 1.05, 0], fov: 50 }) },
      { id: "cronos", angle: (l) => ({ from: [2.4 - l * 0.7, 0.6, 1.3], at: [0, 1.15, 0], fov: 48 }) },
      { id: "vinicius", angle: (l) => ({ from: [0.9 - l * 0.4, 0.5, 2.2], at: [0.1, 1.0, 0], fov: 50 }) },
    ],
    2,
  ),
  // Everyone for the citadel: the camera lets them pass and climbs.
  {
    seconds: 12 * BEAT,
    actors: horde,
    camera: (t) => {
      const climb = ease(0.6, 5, t);
      return {
        from: [2.4 - climb * 1.6, 0.7 + climb * 3.6, 9 - t * RUN * 0.55],
        at: [0.3, 1.3 + climb * 2.4, -4 - t * RUN * 0.8],
        fov: 46,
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
    sunColor: "#ffb27a",
    sky: "#7f93cf",
    ground: "#a8683f",
    fill: 2,
  },
  (at) => {
    const shown = ease(TITLE, TITLE + 0.5, at);
    title.style.opacity = String(shown);
    title.style.transform = `scale(${1.25 - shown * 0.25})`;
  },
);
