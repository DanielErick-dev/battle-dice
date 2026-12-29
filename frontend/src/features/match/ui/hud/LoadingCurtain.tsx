"use client";

import { useProgress } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { PIPS } from "../../diceFaces";
import { useCurtainMusic } from "../../hooks/useCurtainMusic";
import { advanceCurtain } from "./curtainProgress";

/** Seconds each tip stays on the curtain. */
const TIP_SECONDS = 4.5;
/** How often the bar is advanced. */
const TICK_MS = 120;
/** A curtain mounted this soon after another went away (placeholder → table) carries its bar on. */
const CARRY_MS = 3000;

/** The bar left by the last curtain that went away still down. */
let carried: { bar: number; base: number; at: number } | null = null;

function startSession() {
  if (carried && performance.now() - carried.at < CARRY_MS) return { bar: carried.bar, base: carried.base };
  return { bar: 0, base: useProgress.getState().loaded };
}

/** A longer wait up front instead of stalls mid-match; one bar from mount to lift (see curtainProgress). */
export function LoadingCurtain({ ready, tips = [] }: { ready: boolean; tips?: readonly string[] }) {
  useCurtainMusic(!ready);
  const [tipIndex, setTipIndex] = useState(0);
  useEffect(() => {
    if (ready || tips.length < 2) return;
    const timer = setInterval(() => setTipIndex((index) => (index + 1) % tips.length), TIP_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [ready, tips.length]);
  const tip = tips[tipIndex % Math.max(1, tips.length)];

  const [session] = useState(startSession);
  const [bar, setBar] = useState(session.bar);
  const loadingFiles = useProgress((state) => state.active);
  useEffect(() => {
    if (ready) {
      carried = null;
      return;
    }
    let current = session.bar;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const { loaded, total, active } = useProgress.getState();
      current = advanceCurtain(current, { files: { loaded, total }, active, ready: false }, session.base, now - last);
      last = now;
      setBar(current);
    }, TICK_MS);
    return () => {
      clearInterval(timer);
      carried = { bar: current, base: session.base, at: performance.now() };
    };
  }, [ready, session]);
  const filled = ready ? 1 : bar;
  const percent = Math.round(filled * 100);

  return (
    <div
      aria-hidden={ready}
      className={`absolute inset-0 z-50 grid place-items-center bg-[#05060b] transition-opacity duration-700 ${
        ready ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <CurtainFilm playing={!ready} />
      <div className="relative flex w-72 flex-col items-center gap-4 self-end pb-28 [text-shadow:0_2px_12px_rgb(0_0_0/0.8)]">
        <CurtainDie />
        <h2 className="text-2xl font-black tracking-[0.2em] uppercase">
          Battle <span className="text-orange-500">Dice</span>
        </h2>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-black/50 ring-1 ring-white/20"
          role="progressbar"
          aria-valuenow={percent}
        >
          <div
            className="h-full rounded-full bg-orange-500 transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(2, filled * 100)}%` }}
          />
        </div>
        <p className="text-xs font-semibold tracking-widest text-zinc-200 uppercase tabular-nums">
          {loadingFiles && !ready ? "Carregando arena…" : "Preparando efeitos…"} {percent}%
        </p>
      </div>
      {tip && (
        // Keyed by the tip, so each new one fades in instead of swapping in place.
        <p
          key={tip}
          className="animate-in fade-in absolute inset-x-6 bottom-12 mx-auto max-w-md text-center text-sm text-zinc-100 duration-700 [text-shadow:0_1px_8px_rgb(0_0_0/0.9)]"
        >
          <span className="mr-2 text-[10px] font-black tracking-[0.2em] text-orange-400 uppercase">Dica</span>
          {tip}
        </p>
      )}
    </div>
  );
}

/** Where the film had got to when the last curtain went away: the next one carries on from there. */
let reel = 0;

/** Everyone charging, leaping and fighting behind the bar (scripts/film); a still of it for who asked for less motion. */
function CurtainFilm({ playing }: { playing: boolean }) {
  const still = useReducedMotion();
  const film = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = film.current;
    if (!video || !playing) return;
    video.currentTime = reel;
    // Refused while the tab is hidden or on battery saver: the still stays.
    Promise.resolve(video.play()).catch(() => {});
    return () => {
      reel = video.currentTime;
      video.pause();
    };
  }, [playing, still]);
  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden bg-[url(/videos/charge.webp)] bg-cover bg-center">
      {!still && (
        <video
          ref={film}
          className="size-full object-cover"
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
        >
          <source src="/videos/charge.webm" type="video/webm" />
          <source src="/videos/charge.mp4" type="video/mp4" />
        </video>
      )}
      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-black/30" />
    </div>
  );
}

/** Each face's turn onto the cube, in die order (opposite faces add up to 7). */
const FACE_TURNS = [
  "rotateY(0deg)",
  "rotateX(90deg)",
  "rotateY(90deg)",
  "rotateY(-90deg)",
  "rotateX(-90deg)",
  "rotateY(180deg)",
];

/** A CSS die slowly tumbling over a pulsing glow: no WebGL, so it moves while the scene loads. */
function CurtainDie() {
  return (
    <div className="relative grid size-24 place-items-center [perspective:400px]">
      <div className="curtain-glow absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.45),transparent_65%)]" />
      <div className="curtain-die relative size-12 [transform-style:preserve-3d]">
        {FACE_TURNS.map((turn, face) => (
          <div
            key={turn}
            className="absolute inset-0 grid grid-cols-3 grid-rows-3 place-items-center rounded-lg border border-orange-200/40 bg-gradient-to-br from-zinc-50 to-zinc-300 p-1.5"
            style={{ transform: `${turn} translateZ(1.5rem)` }}
          >
            {Array.from({ length: 9 }, (_, slot) => (
              <span
                key={slot}
                className={`size-1.5 rounded-full ${PIPS[face + 1]?.includes(slot) ? "bg-zinc-900" : ""}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
