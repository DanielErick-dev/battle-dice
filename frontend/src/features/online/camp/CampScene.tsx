"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Vector3 } from "three";
import { CHARACTERS, parseCharacterList } from "@/features/characters";
import { preferences, usePreference } from "@/features/settings/preferences";
import { teamLook } from "@/features/shared/teams";
import { Ktx2Support } from "@/features/shared/three/ktx2";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";
import type { RoomSeat } from "../api";
import { CampFigure } from "./CampFigure";
import { CampGrounds } from "./CampGrounds";
import { LowDetailContext } from "@/features/match/scene/environment/shared/detail";
import { neighbourOf } from "./moods";
import { NIGHT } from "./NightSky";
import { CAMERA_FOV, cameraDistance, campSpots, type CampSpot, FIRE, LOOK_AT_Y } from "./layout";

const READY = "#34d399";

/** Everyone in the room waiting round a campfire at night, my side on the left. One canvas for all of them. */
export default function CampScene({ seats }: { seats: readonly RoomSeat[] }) {
  const quality = usePreference(preferences.effectsQuality);
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(false);
  const tags = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const frame = useRef<HTMLDivElement>(null);
  // Scrolled away (phones), nothing is drawn.
  useEffect(() => {
    if (!frame.current) return;
    const watcher = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
    watcher.observe(frame.current);
    return () => watcher.disconnect();
  }, []);
  const spots = useMemo(() => campSpots(seats), [seats]);
  const mine = teamLook(seats.find((seat) => seat.is_me)?.team);
  const rivals = new Set(seats.filter((seat) => !spots.get(seat.id)?.mine).map((seat) => seat.team));
  // The tent on the right takes a colour only while a single team camps there.
  const theirs = rivals.size === 1 ? teamLook([...rivals][0]) : null;
  return (
    <div ref={frame} className="relative h-full w-full bg-[#0d1730]">
      <div className={cn("h-full w-full transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")}>
        <Canvas
          shadows="percentage"
          frameloop={onScreen ? "always" : "never"}
          dpr={quality === "high" ? [1, 1.5] : 1}
          camera={{ fov: CAMERA_FOV, far: 60 }}
          gl={{ powerPreference: "high-performance" }}
        >
          <Ktx2Support />
          <color attach="background" args={[NIGHT]} />
          <fog attach="fog" args={[NIGHT, 11, 30]} />
          <CampCamera spots={spots} still={reducedMotion} />
          <TagPlacer seats={seats} spots={spots} tags={tags} />
          <hemisphereLight args={["#8ea6e8", "#3b3020", 0.9]} />
          <directionalLight position={[3, 5, 6]} intensity={0.9} color="#ffe2c0" />
          <directionalLight
            position={[-4, 7, -3]}
            intensity={1.6}
            color="#9db7ff"
            castShadow={quality === "high"}
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
            shadow-camera-left={-7}
            shadow-camera-right={7}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
          />
          <Suspense fallback={null}>
            <LowDetailContext value={quality !== "high"}>
              <CampGrounds tints={[mine?.color ?? null, theirs?.color ?? null]} shadows={quality === "high"} />
            </LowDetailContext>
            <Shown onShown={() => setShown(true)} />
          </Suspense>
          {seats.map((seat) => {
            const spot = spots.get(seat.id);
            const [characterId] = parseCharacterList(seat.character);
            return (
              spot && (
                // Each on their own, so a newcomer's model loading doesn't blank the others.
                <Suspense key={`${seat.id}:${characterId}`} fallback={null}>
                  <CampFigure
                    characterId={characterId}
                    look={seat.look}
                    spot={spot}
                    neighbour={neighbourOf(spot, spots.values())}
                    color={teamLook(seat.team)?.color ?? (seat.ready ? READY : "#ffffff")}
                    ready={seat.ready}
                    emote={seat.emote}
                    emoteAt={seat.emote_at}
                  />
                </Suspense>
              )
            );
          })}
        </Canvas>
      </div>
      {/* Plain DOM at their feet: nothing floats over anyone's head. */}
      <div ref={tags} className="pointer-events-none absolute inset-0 overflow-hidden">
        {seats.map((seat) => (
          <SeatTag key={seat.id} seat={seat} />
        ))}
      </div>
    </div>
  );
}

function SeatTag({ seat }: { seat: RoomSeat }) {
  const [id] = parseCharacterList(seat.character);
  return (
    <p className="absolute top-0 left-0 flex max-w-36 flex-col items-center rounded-xl bg-black/70 px-2.5 py-1 text-center whitespace-nowrap ring-1 ring-white/15">
      <span
        className="max-w-full truncate text-sm font-bold"
        style={{ color: teamLook(seat.team)?.color ?? CHARACTERS[id].color }}
      >
        {seat.is_me ? "Você" : (seat.name ?? "Computador")}
      </span>
      <span className={cn("text-xs font-semibold", seat.ready ? "text-emerald-300" : "text-zinc-300")}>
        {seat.ready ? "Pronto" : "Escolhendo…"}
      </span>
    </p>
  );
}

const CAMERA_HEIGHT = 1.7;
const CAMERA_FOLLOW = 2.5;

/** Keeps everyone in frame, easing back as people come in, and sways a little. */
function CampCamera({ spots, still }: { spots: ReadonlyMap<string, CampSpot>; still: boolean }) {
  const distance = useRef<number | null>(null);
  useFrame(({ camera, clock, size }, delta) => {
    const wanted = cameraDistance(spots.values(), size.width / size.height);
    const from = distance.current ?? wanted;
    distance.current = from + (wanted - from) * (1 - Math.exp(-CAMERA_FOLLOW * delta));
    const sway = still ? 0 : Math.sin(clock.elapsedTime * 0.22) * 0.03;
    camera.position.set(Math.sin(sway) * distance.current, CAMERA_HEIGHT, FIRE.z + Math.cos(sway) * distance.current);
    camera.lookAt(0, LOOK_AT_Y, FIRE.z);
  });
  return null;
}

const anchor = new Vector3();

/** Keeps each tag at its figure's feet; mounted after the camera, so it reads this frame's view. */
function TagPlacer({
  seats,
  spots,
  tags,
}: {
  seats: readonly RoomSeat[];
  spots: ReadonlyMap<string, CampSpot>;
  tags: RefObject<HTMLDivElement | null>;
}) {
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    const placed: { x: number; y: number; half: number }[] = [];
    seats.forEach(({ id }, index) => {
      const tag = tags.current?.children[index];
      const spot = spots.get(id);
      if (!(tag instanceof HTMLElement) || !spot) return;
      anchor.set(spot.x, 0, spot.z + 0.35).project(camera);
      const x = ((anchor.x + 1) / 2) * size.width;
      const half = tag.offsetWidth / 2;
      let y = ((1 - anchor.y) / 2) * size.height;
      // On a narrow screen neighbours' tags would lie on each other: the later one goes under.
      for (const other of placed) {
        if (Math.abs(other.x - x) < half + other.half && Math.abs(other.y - y) < tag.offsetHeight) {
          y = other.y + tag.offsetHeight + 2;
        }
      }
      placed.push({ x, y, half });
      tag.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
      // Those in front cover those behind.
      tag.style.zIndex = `${Math.round(100 + spot.z * 10)}`;
    });
  });
  return null;
}

/** Tells once the clearing has been drawn (mounted only when it has loaded). */
function Shown({ onShown }: { onShown: () => void }) {
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(onShown);
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on the first full draw
  }, []);
  return null;
}
