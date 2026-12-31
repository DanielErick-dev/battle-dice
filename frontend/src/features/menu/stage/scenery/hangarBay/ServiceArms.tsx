"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  MeshStandardMaterial,
  SpriteMaterial,
  type Group,
  type PointLight,
  type Sprite,
} from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { useSoftDisc } from "../kit/matchAssets";
import { reachFor, toolAt } from "./arms";
import type { Finishes } from "./finishes";
import { ARM, ARMS, POWER_OFF_SECONDS, powerAt } from "./layout";
import { armShapes, type ArmShapes, type Finish } from "./shapes";

const SPARKS = 14;

/** Two arms that wake with her and go over her armour, one welding, one feeling its way with a lit claw. */
export function ServiceArms({ introSeconds, finishes }: { introSeconds: () => number | null; finishes: Finishes }) {
  return ARMS.map((arm) => <ServiceArm key={arm.tool} arm={arm} introSeconds={introSeconds} finishes={finishes} />);
}

function ServiceArm({
  arm,
  introSeconds,
  finishes,
}: {
  arm: (typeof ARMS)[number];
  introSeconds: () => number | null;
  finishes: Finishes;
}) {
  const shapes = useMemo(() => armShapes(arm.tool), [arm.tool]);
  useDisposables(useMemo(() => Object.values(shapes).flatMap((link) => Object.values(link)), [shapes]));
  const disc = useSoftDisc();
  const lights = useMemo(() => {
    const eye = new MeshStandardMaterial({ color: "#04141a", emissive: "#5fd8ff", toneMapped: false });
    const glow = (color: string, strength: number) =>
      new SpriteMaterial({
        map: disc,
        color: new Color(color).multiplyScalar(strength),
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      });
    return {
      eye,
      flash: glow("#bfeaff", 1.8),
      spark: glow("#ffc27a", 2.4),
      see: (level: number) => void (eye.emissiveIntensity = level),
    };
  }, [disc]);
  useDisposables(lights.eye);
  useDisposables(lights.flash);
  useDisposables(lights.spark);
  const [turret, upper, fore, wrist] = [
    useRef<Group>(null),
    useRef<Group>(null),
    useRef<Group>(null),
    useRef<Group>(null),
  ];
  const flash = useRef<Sprite>(null);
  const flare = useRef<PointLight>(null);
  const sparks = useRef<(Sprite | null)[]>([]);
  const side = Math.sign(arm.x);
  const welds = arm.tool === "torch";

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const seconds = introSeconds() ?? 0;
    const { at, working } = toolAt(seconds - POWER_OFF_SECONDS, side);
    // A working tool jigs about its spot.
    const jig = working ? 0.012 : 0.003;
    const joints = reachFor([at[0], at[1] + Math.sin(t * 7) * jig, at[2] + Math.sin(t * 5.3) * jig], arm);
    if (turret.current) turret.current.rotation.y = joints.yaw;
    if (upper.current) upper.current.rotation.x = joints.shoulder;
    if (fore.current) fore.current.rotation.x = joints.elbow;
    if (wrist.current) {
      // The tool levels off towards her whatever the arm above it does.
      wrist.current.rotation.x = Math.PI / 2 + 0.15 - joints.shoulder - joints.elbow;
      wrist.current.rotation.y = welds ? 0 : Math.sin(t * 1.4) * 0.9;
    }
    lights.see(powerAt(seconds) * (2 + 0.5 * Math.sin(t * 5)));
    const burning = welds && working ? 0.6 + 0.4 * Math.sin(t * 61) * Math.sin(t * 37) : 0;
    if (flash.current) flash.current.scale.setScalar(0.001 + burning * 0.2);
    if (flare.current) flare.current.intensity = burning * 1.6;
    sparks.current.forEach((spark, index) => {
      if (!spark) return;
      const life = (t * 1.9 + index / SPARKS) % 1;
      const turn = index * 2.4;
      const speed = 0.12 + (index % 5) * 0.035;
      spark.visible = burning > 0;
      // They fly off the seam and fall: up the tool is +Y here, the ground is down its -Z.
      spark.position.set(
        Math.cos(turn) * speed * life,
        0.16 - Math.abs(Math.sin(turn)) * speed * life,
        0.05 * life + 0.34 * life * life,
      );
      spark.scale.setScalar(0.022 * (1 - life) + 0.003);
    });
  });

  return (
    <group position={[arm.x, 0, arm.z]}>
      <LinkMeshes link={shapes.foot} finishes={finishes} />
      <group ref={turret}>
        <LinkMeshes link={shapes.turret} finishes={finishes} />
        <group ref={upper} position-y={ARM.shoulder}>
          <LinkMeshes link={shapes.upper} finishes={finishes} />
          <group ref={fore} position-y={ARM.upper}>
            <LinkMeshes link={shapes.fore} finishes={finishes} />
            <mesh material={lights.eye} position={[0, ARM.fore * 0.2, 0.046]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.017, 14, 10]} />
            </mesh>
            <group ref={wrist} position-y={ARM.fore}>
              <LinkMeshes link={shapes.tool} finishes={finishes} />
              {welds ? (
                <>
                  <sprite ref={flash} material={lights.flash} position-y={0.158} />
                  <pointLight ref={flare} position-y={0.2} color="#a8e4ff" distance={1.2} decay={2} intensity={0} />
                  {Array.from({ length: SPARKS }, (_, index) => (
                    <sprite
                      key={index}
                      ref={(sprite) => void (sparks.current[index] = sprite)}
                      material={lights.spark}
                      visible={false}
                    />
                  ))}
                </>
              ) : (
                <mesh material={lights.eye} position-y={0.09}>
                  <sphereGeometry args={[0.013, 14, 10]} />
                </mesh>
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

function LinkMeshes({ link, finishes }: { link: ArmShapes[keyof ArmShapes]; finishes: Finishes }) {
  return (Object.keys(link) as Finish[]).map((finish) => (
    <mesh key={finish} geometry={link[finish]} material={finishes[finish]} castShadow />
  ));
}
