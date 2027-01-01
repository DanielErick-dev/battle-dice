"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState, type RefObject } from "react";
import { BackSide, Vector3 } from "three";
import type { CharacterDefinition } from "@/features/characters";
import type { LookStyle } from "@/features/characters/looks";
import { AdditiveMaterial } from "@/features/characters/shared/additive";
import { beamTexture } from "@/features/characters/shared/beamTexture";
import { useCanvasTexture } from "@/features/characters/shared/canvas";
import type { EffectsQuality } from "@/features/shared/config";
import { addLightOnly } from "@/features/shared/three/clearGlow";
import { Ktx2Support } from "@/features/shared/three/ktx2";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";
import { Confetti } from "./Confetti";
import { CAMERA_FOV, cameraDistance, LOOK_AT_Y, podiumSpots, type PodiumSpot } from "./layout";
import { PodiumFigure } from "./PodiumFigure";

export interface PodiumPlayer {
  id: string;
  name: string;
  place: number;
  color: string;
  character: CharacterDefinition | null;
  fallen: boolean;
  /** The outfit they played in. */
  look: LookStyle | null;
}

const GOLD = "#e0a526";
const STONE = "#262a38";
const CHAMPION_RADIUS = 0.72;
const STAND_RADIUS = 0.52;

/** The champion (or the whole winning team) in front and everyone else behind, by place. `players` come in finishing order. */
export default function PodiumScene({
  players,
  quality,
}: {
  players: readonly PodiumPlayer[];
  quality: EffectsQuality;
}) {
  const [ready, setReady] = useState(false);
  const tags = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const champions = players.filter(({ place }) => place === 1).length;
  const spots = podiumSpots(players.length, champions);
  const color = players[0]?.color ?? GOLD;
  return (
    <div className={cn("relative h-full w-full transition-opacity duration-700", ready ? "opacity-100" : "opacity-0")}>
      <Canvas
        shadows="percentage"
        dpr={quality === "high" ? [1, 1.5] : 1}
        camera={{ fov: CAMERA_FOV }}
        gl={{ alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => addLightOnly(gl)}
      >
        <Ktx2Support />
        <PodiumCamera spots={spots} still={reducedMotion} />
        <TagPlacer spots={spots} champions={champions} tags={tags} />
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[2.5, 6, 6]}
          intensity={2.4}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
        />
        <directionalLight position={[-4, 3, -5]} intensity={2.5} color={color} />
        <Environment resolution={64}>
          <Lightformer position={[0, 4, 3]} scale={[8, 2, 1]} intensity={1.6} color="#fff1d6" />
          <Lightformer position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} intensity={0.8} color={color} />
          <Lightformer
            position={[5, 1, 1]}
            rotation-y={-Math.PI / 2}
            scale={[4, 3, 1]}
            intensity={0.8}
            color="#93c5fd"
          />
        </Environment>
        {/* Held back together, so the podium fades in whole. */}
        <Suspense fallback={null}>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0, -0.8]} receiveShadow>
            <circleGeometry args={[5.2, 96]} />
            <meshStandardMaterial color="#12141d" roughness={0.35} metalness={0.4} />
          </mesh>
          {players.map((player, index) => {
            const spot = spots[index];
            return spot && <Stand key={player.id} player={player} spot={spot} seat={index} />;
          })}
          {spots.slice(0, champions).map((spot, index) => (
            <ChampionBeam key={index} color={players[index]?.color ?? color} spot={spot} />
          ))}
          {!reducedMotion && <Confetti color={color} count={quality === "high" ? 170 : 60} />}
          <Shown onShown={() => setReady(true)} />
        </Suspense>
      </Canvas>
      {/* Plain DOM: drei's Html unmounts a React root of its own in the middle of a render. */}
      <div ref={tags} className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* The champions' names are the screen's title. */}
        {players.slice(champions, spots.length).map((player) => (
          <p
            key={player.id}
            className="absolute top-0 left-0 flex max-w-32 items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1 text-xs font-bold whitespace-nowrap text-white ring-1 ring-white/15"
          >
            <span className="text-amber-200">{player.place}º</span>
            <span className="truncate" style={{ color: player.color }}>
              {player.name}
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}

function Stand({ player, spot, seat }: { player: PodiumPlayer; spot: PodiumSpot; seat: number }) {
  const champion = player.place === 1;
  const radius = champion ? CHAMPION_RADIUS : STAND_RADIUS;
  return (
    <group position={[spot.x, 0, spot.z]}>
      <mesh position-y={spot.step / 2} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.06, spot.step, 64]} />
        <meshStandardMaterial color={STONE} roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position-y={spot.step} rotation-x={Math.PI / 2}>
        <torusGeometry args={[radius, champion ? 0.03 : 0.018, 12, 96]} />
        <meshStandardMaterial color={champion ? GOLD : player.color} roughness={0.25} metalness={champion ? 1 : 0.6} />
      </mesh>
      {/* Turned a little towards the middle of the stage. */}
      <group position-y={spot.step} rotation-y={-spot.x * 0.09}>
        {player.character ? (
          <PodiumFigure
            character={player.character}
            fallen={player.fallen}
            look={player.look}
            champion={champion}
            seat={seat}
          />
        ) : (
          <mesh position-y={0.8} castShadow>
            <capsuleGeometry args={[0.28, 0.9, 8, 24]} />
            <meshStandardMaterial color={player.color} />
          </mesh>
        )}
      </group>
    </group>
  );
}

const championRays = () =>
  beamTexture({
    midStop: 0.45,
    midAlpha: 0.4,
    streakEvery: 5,
    streakWidth: (x) => 1 + (x % 3),
    streakAlpha: 0.15,
    streakAlphaStep: 0.12,
  });

/** A soft column of light rising round the champion. */
function ChampionBeam({ color, spot }: { color: string; spot: PodiumSpot }) {
  const rays = useCanvasTexture(championRays);
  return (
    <mesh position={[spot.x, spot.step + 1.6, spot.z]}>
      <cylinderGeometry args={[0.95, 0.7, 3.2, 48, 1, true]} />
      {/* The back half only: in front it would veil the champion. */}
      <AdditiveMaterial map={rays} color={color} opacity={0.35} side={BackSide} />
    </mesh>
  );
}

const ENTRANCE_SECONDS = 2.4;

/** Pulls back from the champion to take in the whole podium, then sways a little. */
function PodiumCamera({ spots, still }: { spots: readonly PodiumSpot[]; still: boolean }) {
  useFrame(({ camera, clock, size }) => {
    const far = cameraDistance(spots, size.width / size.height);
    const t = still ? 1 : Math.min(1, clock.elapsedTime / ENTRANCE_SECONDS);
    const eased = 1 - (1 - t) ** 3;
    const sway = still ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.02 * eased;
    const distance = far * (0.72 + 0.28 * eased);
    const front = spots[0]?.z ?? 0;
    camera.position.set(Math.sin(sway) * distance, LOOK_AT_Y + 0.35, front + Math.cos(sway) * distance);
    camera.lookAt(0, LOOK_AT_Y, front);
  });
  return null;
}

const anchor = new Vector3();

/** Keeps each name tag on the front of its block; mounted after the camera, so it reads this frame's view. */
function TagPlacer({
  spots,
  champions,
  tags,
}: {
  spots: readonly PodiumSpot[];
  champions: number;
  tags: RefObject<HTMLDivElement | null>;
}) {
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    spots.slice(champions).forEach((spot, index) => {
      const tag = tags.current?.children[index];
      if (!(tag instanceof HTMLElement)) return;
      anchor.set(spot.x, spot.step * 0.5, spot.z + STAND_RADIUS).project(camera);
      const x = ((anchor.x + 1) / 2) * size.width;
      const y = ((1 - anchor.y) / 2) * size.height;
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    });
  });
  return null;
}

/** Tells once the podium has been drawn (mounted only when every sibling has loaded). */
function Shown({ onShown }: { onShown: () => void }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    // The entrance starts now, not while the models were loading.
    get().clock.elapsedTime = 0;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(onShown);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on the first full draw
  }, []);
  return null;
}
