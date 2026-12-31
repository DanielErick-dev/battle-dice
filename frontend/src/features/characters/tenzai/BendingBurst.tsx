"use client";

import { QuadraticBezierLine } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Element } from "@/game/domain/types";
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { Sparkles } from "@/features/shared/three/Sparkles";
import { useAge } from "@/features/shared/three/useAge";
import { FireRing, FlamePillar } from "../akane/Blaze";
import { After } from "@/features/shared/three/After";
import { DustPuff } from "./DustPuff";
import { FourfoldHelix } from "./FourfoldHelix";
import { GroundMark } from "./GroundMark";
import { GATHER_SECONDS } from "./helix";
import { CONVERGENCE, ELEMENT_COLOR } from "./palette";
import { Spray } from "./Spray";
import { Vortex } from "./Vortex";

/** One bending's burst where it lands: broken ground, a splash, a ring of fire, a whirlwind, the explosion or the Convergence. */
export function BendingBurst({ kind }: { kind: Element | "explosion" | "convergence" }) {
  switch (kind) {
    case "earth":
      return (
        <>
          <GroundMark kind="cracks" size={3.2} seconds={1.8} />
          <DustPuff count={14} radius={1} seconds={1.2} />
          <Spray kind="chips" count={22} reach={2} lift={3.4} />
        </>
      );
    case "water":
      return (
        <>
          <GroundMark kind="ripples" size={4.2} seconds={1.2} />
          <Spray kind="drops" count={60} reach={1.7} lift={4} />
        </>
      );
    case "fire":
      return (
        <>
          <GroundMark kind="scorch" size={3.6} seconds={1.1} />
          <Spray kind="embers" count={34} reach={1.7} lift={2.4} />
        </>
      );
    case "wind":
      return <Whirlwind />;
    case "explosion":
      return (
        <>
          <FireRing reach={3.2} flames={18} seconds={1} />
          <FlamePillar seconds={1} size={1.2} />
          <Spray kind="embers" count={70} reach={3.4} lift={4} />
          <DustPuff count={12} radius={1.6} seconds={1.4} />
        </>
      );
    case "convergence":
      return (
        <>
          <FourfoldHelix />
          <GroundMark kind="cracks" size={4} seconds={GATHER_SECONDS + 1} />
          <After seconds={GATHER_SECONDS}>
            <GroundMark kind="scorch" size={5.4} seconds={0.9} />
            <GroundMark kind="ripples" size={6.6} seconds={1.2} />
            <Spray kind="drops" count={44} reach={3.4} lift={3.4} seed={1} />
            <Spray kind="embers" count={60} reach={3.2} lift={2.6} seed={2} />
            <Spray kind="chips" count={24} reach={3.4} lift={3.2} seed={3} />
            <Spray kind="motes" count={30} reach={2.4} lift={2.4} seed={4} />
            <DustPuff count={12} radius={1.5} seconds={1.2} />
          </After>
          <Sparkles count={40} scale={[2, 3, 2]} position-y={1.2} size={7} speed={2} color={CONVERGENCE} />
        </>
      );
  }
}

function Whirlwind() {
  return (
    <>
      <GroundMark kind="whorl" size={3.6} seconds={1.4} />
      <Vortex height={2.5} radius={0.95} seconds={1.4} />
      <Spray kind="motes" count={40} reach={0.7} lift={2.2} radius={0.5} />
    </>
  );
}

/** The Breeze Heist: a streak of wind from the robbed figure to him. */
export function HeistStreak({ from, to }: { from: Vec3; to: Vec3 }) {
  const age = useAge();
  const line = useRef<{ material: { opacity: number } } | null>(null);
  useFrame(({ clock }) => {
    if (line.current) line.current.material.opacity = Math.max(0, 1 - age(clock.elapsedTime) / 1.2);
  });
  const mid: Vec3 = [(from[0] + to[0]) / 2, Math.max(from[1], to[1]) + 2, (from[2] + to[2]) / 2];
  return (
    <QuadraticBezierLine
      ref={line as never}
      start={[from[0], from[1] + 1, from[2]]}
      end={[to[0], to[1] + 1, to[2]]}
      mid={mid}
      color={ELEMENT_COLOR.wind}
      lineWidth={4}
      transparent
    />
  );
}
