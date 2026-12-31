/**
 * Shoots a film with the game's own models: a list of shots on a set. `film.step(dt)` draws the next instant and
 * `film.length` says how long it runs (see render.mjs and the README).
 */
import { advance, Canvas, useFrame } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { createRoot } from "react-dom/client";
import { type DirectionalLight, Fog, type Group, type Object3D, type PerspectiveCamera, Vector3 } from "three";
import { formOf, type CharacterClip, type CharacterDefinition, type CharacterId } from "@/features/characters";
import { Outfit } from "@/features/characters/accessories/Outfit";
import { BodyEnergy } from "@/features/characters/alva/BodyEnergy";
import { CharacterModel } from "@/features/characters/core/CharacterModel";
import { LimbLightning } from "@/features/characters/monk/LimbLightning";
import { BendingBurst } from "@/features/characters/tenzai/BendingBurst";
import { BentElement } from "@/features/characters/tenzai/BendingHands";
import { MorwenStaff } from "@/features/characters/morwen/MorwenStaff";
import { FrostWand } from "@/features/characters/fairy/FrostWand";
import { EnergyBlades } from "@/features/characters/zarek/EnergyBlades";
import { ImpactBurst } from "@/features/match/scene/vfx/ImpactBurst";
import { Ktx2Support } from "@/features/shared/three/ktx2";
import { Dust, type Track } from "./set";

const SIZE = 1.75;
/** Metres a second the run clip covers. */
export const RUN = 4.6;
const ON = { current: true };

export interface Actor {
  id: CharacterId;
  /** Where they are at the shot's own time `t`. */
  track: Track;
  turn: number | ((t: number) => number);
  clip: (t: number) => CharacterClip;
  dusty?: boolean;
  /** Seraphiel's other form. */
  fallen?: boolean;
  /** Bends an element from this moment. */
  bends?: { element: "fire" | "wind" | "water" | "earth"; from: number };
}

export interface Shot {
  seconds: number;
  /** The shot's own time runs this fast at `s` seconds into it (slow motion); 1 by default. */
  rate?: (s: number) => number;
  actors: Actor[];
  /** Where a blow lands, and when in the shot's own time. */
  hits?: { at: readonly [number, number, number]; t: number }[];
  camera: (t: number, s: number) => { from: readonly number[]; at: readonly number[]; fov: number; roll?: number };
  /** Effects that start at a moment of the shot's own time. */
  cues?: { t: number; effect: ReactNode }[];
  /** How much the hand trembles; 1 by default. */
  shake?: number;
  /** What stands in this shot alone. */
  scenery?: ReactNode;
}

/** Where a film is shot. */
export interface Stage {
  scenery: ReactNode;
  haze: { color: string; near: number; far: number };
  /** Where the light comes from, low behind whoever is filmed. */
  sun: readonly [number, number, number];
  sunColor: string;
  sunPower: number;
  sky: string;
  ground: string;
  /** The light from the camera's side, on their faces. */
  fill: number;
}

export const ease = (from: number, to: number, x: number) => {
  const s = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return s * s * (3 - 2 * s);
};
export const running =
  (x: number, z: number, speed = RUN): Track =>
  (t) => [x, 0, z + t * speed];
export const run = () => "run" as const;

/** Off the ground between two moments, `high` at the top. */
export const jump =
  (track: Track, from: number, to: number, high: number): Track =>
  (t) => {
    const [x, y, z] = track(t);
    const s = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return [x, y + 4 * s * (1 - s) * high, z];
  };
export const sideways =
  (z: number, x: number, speed = RUN): Track =>
  (t) => [x + t * speed, 0, z];

/** Shot time is worked out in these steps, so slow motion adds up the same whatever the frame rate. */
const TICK = 1 / 240;

/** Seconds into the clip that the fire leaves his hand. */
const FIRE_LEAVES = 0.88;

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
  const character: CharacterDefinition = formOf(actor.id, actor.fallen ?? false);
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
              {bending && actor.bends && <BentElement figure={figure} element={actor.bends.element} />}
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
      {character.holdsStaff && <MorwenStaff figure={figure} color={character.color} active={ON} />}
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
  const [cued, setCued] = useState(0);
  useFrame(() => {
    const s = film.at - start;
    now.current = ownTime(shot, s);
    pace.current = s > 0 ? (shot.rate?.(s) ?? 1) : 1;
    if (root.current) root.current.visible = s >= 0 && s < shot.seconds;
    const hit = shot.hits?.findLastIndex(({ t }) => now.current >= t) ?? -1;
    if (hit >= 0 && landed !== hit) setLanded(hit);
    const due = shot.cues?.filter(({ t }) => now.current >= t).length ?? 0;
    if (due !== cued) setCued(due);
  }, -1);
  return (
    <group ref={root}>
      {shot.actors.map((actor) => (
        <Player key={actor.id} actor={actor} now={now} pace={pace} />
      ))}
      {shot.scenery}
      {shot.cues?.slice(0, cued).map(({ effect }, index) => (
        <group key={index}>{effect}</group>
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

interface Reel {
  shots: readonly Shot[];
  starts: readonly number[];
  length: number;
  stage: Stage;
}

function focusOn(lens: DepthOfFieldEffect | null) {
  if (lens) lens.target = target;
}

/** The operator: each shot's move, a hand's tremble, and the focus on whoever it looks at. */
function Operator({
  reel: { shots, starts, length, stage },
  focus,
  sun,
}: {
  reel: Reel;
  focus: RefObject<DepthOfFieldEffect | null>;
  sun: RefObject<DirectionalLight | null>;
}) {
  useFrame(({ camera }) => {
    const at = Math.max(0, Math.min(film.at, length - 0.001));
    const index = starts.findLastIndex((start) => start <= at);
    const shot = shots[index]!;
    const s = at - starts[index]!;
    const { from, at: look, fov, roll = 0 } = shot.camera(ownTime(shot, s), s);
    const { shake: tremble = 1 } = shot;
    const shake = (seed: number) =>
      (Math.sin(at * 2.1 + seed) * 0.012 + Math.sin(at * 5.3 + seed * 3) * 0.006) * tremble +
      Math.sin(at * 31 + seed * 5) * 0.004 * (tremble - 1);
    camera.position.set(from[0]! + shake(1), from[1]! + shake(2), from[2]! + shake(4));
    target.set(look[0]!, look[1]!, look[2]!);
    camera.lookAt(target);
    camera.rotateZ(roll);
    const lens = camera as PerspectiveCamera;
    lens.fov = fov;
    lens.updateProjectionMatrix();
    focusOn(focus.current);
    if (sun.current) {
      sun.current.target.position.set(target.x, 0, target.z);
      sun.current.target.updateMatrixWorld();
      sun.current.position.set(target.x + stage.sun[0], stage.sun[1] + 3, target.z + stage.sun[2]);
    }
  });
  return null;
}

function Film({ reel }: { reel: Reel }) {
  const { shots, starts, stage } = reel;
  const focus = useRef<DepthOfFieldEffect | null>(null);
  const sun = useRef<DirectionalLight>(null);
  const haze = useMemo(() => new Fog(stage.haze.color, stage.haze.near, stage.haze.far), [stage]);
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
      <hemisphereLight args={[stage.sky, stage.ground, 1.15]} />
      <directionalLight
        ref={sun}
        intensity={stage.sunPower}
        color={stage.sunColor}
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
      <directionalLight position={[6, 5, 9]} intensity={stage.fill} color="#a9bfff" />
      <Suspense fallback={null}>
        {stage.scenery}
        {shots.map((shot, index) => (
          <Scene key={index} shot={shot} start={starts[index]!} />
        ))}
        <Ready />
      </Suspense>
      <Operator reel={reel} focus={focus} sun={sun} />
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

function Ready() {
  useEffect(() => void (studio.film.ready = true), []);
  return null;
}

/** Puts the film on the page; `onFrame` hears the film's time at each instant drawn. */
export function shoot(shots: readonly Shot[], stage: Stage, onFrame?: (at: number) => void): void {
  const starts = shots.map((_, index) => shots.slice(0, index).reduce((sum, { seconds }) => sum + seconds, 0));
  const length = shots.reduce((sum, { seconds }) => sum + seconds, 0);
  let clock = 0;
  studio.film = {
    ready: false,
    length,
    step: (dt) => {
      clock += dt;
      film.at += dt;
      onFrame?.(film.at);
      advance(clock);
      return film.at;
    },
  };
  createRoot(document.getElementById("r")!).render(<Film reel={{ shots, starts, length, stage }} />);
}
