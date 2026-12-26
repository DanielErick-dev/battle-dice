/**
 * The film behind the loading screen, shot with the game's own models. `film.step(dt)` draws the next instant and
 * `film.length` says how long it runs (see render.mjs and the README).
 */
import { advance, Canvas, useFrame } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createRoot } from "react-dom/client";
import { type DirectionalLight, Fog, type Group, type Object3D, type PerspectiveCamera, Vector3 } from "three";
import { CHARACTERS, type CharacterClip, type CharacterDefinition, type CharacterId } from "@/features/characters";
import { Outfit } from "@/features/characters/accessories/Outfit";
import { BodyEnergy } from "@/features/characters/alva/BodyEnergy";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { LimbLightning } from "@/features/characters/monk/LimbLightning";
import { BendingBurst } from "@/features/characters/tenzai/BendingBurst";
import { HandTrails } from "@/features/characters/tenzai/HandTrails";
import { WitchStaff } from "@/features/characters/witch/WitchStaff";
import { FrostWand } from "@/features/characters/fairy/FrostWand";
import { EnergyBlades } from "@/features/characters/zarek/EnergyBlades";
import { ImpactBurst } from "@/features/match/scene/vfx/ImpactBurst";
import { Ktx2Support } from "@/features/shared/three/ktx2";
import { Dust, HAZE, Motes, Plain, Sky, SUN, type Track } from "./set";

const SIZE = 1.75;
/** Metres a second the run clip covers. */
const RUN = 4.6;
const ON = { current: true };

interface Actor {
  id: CharacterId;
  /** Where they are at the shot's own time `t`. */
  track: Track;
  turn: number | ((t: number) => number);
  clip: (t: number) => CharacterClip;
  dusty?: boolean;
  /** Bends an element from this moment. */
  bends?: { element: "fire" | "wind" | "water" | "earth"; from: number };
}

interface Shot {
  seconds: number;
  /** The shot's own time runs this fast at `s` seconds into it (slow motion); 1 by default. */
  rate?: (s: number) => number;
  actors: Actor[];
  /** Where a blow lands, and when in the shot's own time. */
  hits?: { at: readonly [number, number, number]; t: number }[];
  camera: (t: number, s: number) => { from: readonly number[]; at: readonly number[]; fov: number };
}

const ease = (from: number, to: number, x: number) => {
  const s = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return s * s * (3 - 2 * s);
};
const running =
  (x: number, z: number, speed = RUN): Track =>
  (t) => [x, 0, z + t * speed];
const run = () => "run" as const;

/** Everyone, in a loose wedge: rank by rank, no two in line. */
const WEDGE: CharacterId[][] = [
  ["zarek", "seraphiel", "bjorn"],
  ["akane", "kage", "enchantress", "monk"],
  ["fairy", "warden", "zephyr", "auric", "themis"],
  ["witch", "cronos", "alva", "archer"],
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

/** Off the ground between two moments, `high` at the top. */
const jump =
  (track: Track, from: number, to: number, high: number): Track =>
  (t) => {
    const [x, y, z] = track(t);
    const s = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return [x, y + 4 * s * (1 - s) * high, z];
  };
const sideways =
  (z: number, x: number, speed = RUN): Track =>
  (t) => [x + t * speed, 0, z];

const BLOW = 0.95;
/** Seconds into the clip that the fire leaves his hand. */
const FIRE_LEAVES = 0.88;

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
  // Tenzai lets the fire go, with the witch and the fairy in the air behind him.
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
      { id: "witch", track: (t) => [-2.1, 0.7 + Math.sin(t * 2) * 0.1, -1.9], turn: 0.4, clip: () => "float" },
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

const STARTS = SHOTS.map((_, index) => SHOTS.slice(0, index).reduce((sum, { seconds }) => sum + seconds, 0));
const LENGTH = SHOTS.reduce((sum, { seconds }) => sum + seconds, 0);
/** Shot time is worked out in these steps, so slow motion adds up the same whatever the frame rate. */
const TICK = 1 / 240;

/** The film's clock: seconds since it started. Before zero everything settles into its first pose. */
const film = { at: -1 };

/** A shot's own time (slowed by its `rate`) `s` seconds into it. */
function ownTime({ rate }: Shot, s: number): number {
  if (!rate || s <= 0) return s;
  let own = 0;
  for (let at = 0; at < s; at += TICK) own += rate(at) * Math.min(TICK, s - at);
  return own;
}

function Player({ actor, now, pace }: { actor: Actor; now: RefObject<number>; pace: RefObject<number> }) {
  const character: CharacterDefinition = CHARACTERS[actor.id];
  const place = useRef<Group>(null);
  const clip = useRef<CharacterClip>(actor.clip(-1));
  const [bending, setBending] = useState(false);
  const [burst, setBurst] = useState(false);
  useFrame(() => {
    const t = now.current;
    clip.current = actor.clip(t);
    place.current?.position.set(...actor.track(t));
    if (place.current) place.current.rotation.y = typeof actor.turn === "number" ? actor.turn : actor.turn(t);
    if (actor.bends && !bending && t > actor.bends.from) setBending(true);
    if (actor.bends && !burst && t > FIRE_LEAVES) setBurst(true);
  });
  return (
    <>
      <group ref={place}>
        <CharacterModel url={character.model} height={SIZE} clip={clip} speed={pace}>
          {(figure) => (
            <>
              <Outfit figure={figure} character={character} />
              <Extras figure={figure} character={character} />
              {bending && actor.bends && <HandTrails figure={figure} element={actor.bends.element} />}
            </>
          )}
        </CharacterModel>
      </group>
      {burst && (
        <group position={[...actor.track(0)]}>
          <BendingBurst kind="fire" />
        </group>
      )}
      {actor.dusty && <Dust track={actor.track} now={() => now.current} from={-2} />}
    </>
  );
}

function Extras({ figure, character }: { figure: Object3D; character: CharacterDefinition }) {
  return (
    <>
      {character.energyBlades && <EnergyBlades figure={figure} color={character.color} active={ON} />}
      {character.holdsStaff && <WitchStaff figure={figure} color={character.color} active={ON} />}
      {character.wand && <FrostWand figure={figure} active={ON} />}
      {character.bodyEnergy && <BodyEnergy figure={figure} color="#5fd8ff" delaySeconds={0} />}
      {character.limbLightning && <LimbLightning figure={figure} size={SIZE} color={character.color} active={ON} />}
    </>
  );
}

function Scene({ shot, start }: { shot: Shot; start: number }) {
  const root = useRef<Group>(null);
  const now = useRef(-1);
  const pace = useRef(1);
  const [landed, setLanded] = useState<number | null>(null);
  useFrame(() => {
    const s = film.at - start;
    now.current = ownTime(shot, s);
    pace.current = s > 0 ? (shot.rate?.(s) ?? 1) : 1;
    if (root.current) root.current.visible = s >= 0 && s < shot.seconds;
    const hit = shot.hits?.findIndex(({ t }) => now.current >= t) ?? -1;
    if (hit >= 0 && landed !== hit) setLanded(hit);
  }, -1);
  return (
    <group ref={root}>
      {shot.actors.map((actor) => (
        <Player key={actor.id} actor={actor} now={now} pace={pace} />
      ))}
      {shot.hits?.map(({ at }, index) => (
        <group key={index} position={[...at]}>
          <ImpactBurst trigger={landed === index ? index + 1 : null} strength={1.6} />
        </group>
      ))}
    </group>
  );
}

const target = new Vector3();

function focusOn(lens: DepthOfFieldEffect | null) {
  if (lens) lens.target = target;
}

/** The operator: each shot's move, a hand's tremble, and the focus on whoever it looks at. */
function Operator({
  focus,
  sun,
}: {
  focus: RefObject<DepthOfFieldEffect | null>;
  sun: RefObject<DirectionalLight | null>;
}) {
  useFrame(({ camera }) => {
    const at = Math.max(0, Math.min(film.at, LENGTH - 0.001));
    const index = STARTS.findLastIndex((start) => start <= at);
    const shot = SHOTS[index]!;
    const s = at - STARTS[index]!;
    const { from, at: look, fov } = shot.camera(ownTime(shot, s), s);
    const shake = (seed: number) => Math.sin(at * 2.1 + seed) * 0.012 + Math.sin(at * 5.3 + seed * 3) * 0.006;
    camera.position.set(from[0]! + shake(1), from[1]! + shake(2), from[2]! + shake(4));
    target.set(look[0]!, look[1]!, look[2]!);
    camera.lookAt(target);
    const lens = camera as PerspectiveCamera;
    lens.fov = fov;
    lens.updateProjectionMatrix();
    focusOn(focus.current);
    if (sun.current) {
      sun.current.target.position.set(target.x, 0, target.z);
      sun.current.target.updateMatrixWorld();
      sun.current.position.set(target.x + SUN[0], SUN[1] + 3, target.z + SUN[2]);
    }
  });
  return null;
}

function Film() {
  const focus = useRef<DepthOfFieldEffect | null>(null);
  const sun = useRef<DirectionalLight>(null);
  const haze = useMemo(() => new Fog(HAZE, 14, 75), []);
  return (
    <Canvas
      frameloop="never"
      shadows="percentage"
      dpr={1}
      camera={{ fov: 40, near: 0.05, far: 400 }}
      gl={{ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }}
      onCreated={({ gl }) => void (gl.localClippingEnabled = true)}
    >
      <Ktx2Support />
      <primitive object={haze} attach="fog" />
      <hemisphereLight args={["#8fa4d8", "#8a5a38", 1.15]} />
      <directionalLight
        ref={sun}
        intensity={4.6}
        color="#ffb070"
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-camera-left={-13}
        shadow-camera-right={13}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-far={60}
      />
      <directionalLight position={[6, 5, 9]} intensity={0.9} color="#a9bfff" />
      <Suspense fallback={null}>
        <Sky />
        <Plain />
        <Motes />
        {SHOTS.map((shot, index) => (
          <Scene key={index} shot={shot} start={STARTS[index]!} />
        ))}
        <Ready />
      </Suspense>
      <Operator focus={focus} sun={sun} />
      <EffectComposer multisampling={4}>
        <DepthOfField ref={focus as never} worldFocusRange={11} bokehScale={2.6} />
        <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.3} intensity={0.75} radius={0.75} />
        <Vignette offset={0.28} darkness={0.62} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
}

const studio = window as unknown as { film: { ready: boolean; length: number; step: (dt: number) => number } };
let clock = 0;
studio.film = {
  ready: false,
  length: LENGTH,
  step: (dt) => {
    clock += dt;
    film.at += dt;
    advance(clock);
    return film.at;
  },
};

function Ready() {
  useEffect(() => void (studio.film.ready = true), []);
  return null;
}

createRoot(document.getElementById("r")!).render(<Film />);
