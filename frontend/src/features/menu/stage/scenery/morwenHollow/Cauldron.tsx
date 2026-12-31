"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type Mesh, type Sprite } from "three";
import { usePropMesh, useSoftDisc } from "../kit/matchAssets";
import type { Struck } from "../kit/struck";
import { boilAt } from "./calling";
import { glowSprite } from "./glow";
import { CAULDRON } from "./layout";

/** It stands on legs this high. */
const POT_LIFT = 0.07;

/** The cauldron (a Meshy prop) is 2 tall in its export: drawn at this scale, half its height. */
const POT_SCALE = 0.11;

/** Its brim, from the export: 0.96 above the bottom and 0.48 across inside. */
const BREW_Y = POT_LIFT + 0.96 * POT_SCALE;

const BREW_RADIUS = 0.48 * POT_SCALE;

const BUBBLES = 5;

const STEAM = 14;

const STEAM_RISE = 0.5;

const BREW = new Color("#ff2436").multiplyScalar(1.6);

const FLAME = new Color("#ff9a3a").multiplyScalar(2.2);

/** The cauldron on its iron legs over a log fire, the brew bubbling and steaming red; it boils over as she calls. */
export function Cauldron({ struck }: { struck: Struck }) {
  const disc = useSoftDisc();
  const cauldron = usePropMesh("morwenCauldron");
  const materials = useMemo(
    () => ({
      iron: new MeshStandardMaterial({ color: "#1c1b1f", metalness: 0.7, roughness: 0.55, side: DoubleSide }),
      wood: new MeshStandardMaterial({ color: "#2b1d14", roughness: 1 }),
      brew: new MeshBasicMaterial({ color: BREW, toneMapped: false }),
      bubble: new MeshBasicMaterial({ color: new Color("#ff5a64").multiplyScalar(1.8), toneMapped: false }),
      flame: glowSprite(disc, FLAME, 1),
      fireHalo: glowSprite(disc, new Color("#ff7a2a"), 0.18),
      brewHalo: glowSprite(disc, new Color("#ff2030"), 0.22),
      steam: Array.from({ length: STEAM }, () => glowSprite(disc, new Color("#ff3344"), 0)),
    }),
    [disc],
  );
  useEffect(
    () => () =>
      Object.values(materials)
        .flat()
        .forEach((material) => material.dispose()),
    [materials],
  );
  const flames = useRef<(Sprite | null)[]>([]);
  const bubbles = useRef<(Mesh | null)[]>([]);
  const steam = useRef<(Sprite | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const boil = boilAt(struck());
    flames.current.forEach((flame, index) => {
      if (!flame) return;
      const flicker = 1 + 0.15 * Math.sin(t * 12 + index * 2.3) + 0.08 * Math.sin(t * 27 + index);
      flame.scale.set(0.05 * flicker, 0.09 * (2 - flicker) * (1 + boil * 0.7), 1);
    });
    bubbles.current.forEach((bubble, index) => {
      if (!bubble) return;
      // Each swells on the surface, then pops and starts over.
      const life = (t * 0.7 + index / BUBBLES) % 1;
      bubble.scale.setScalar(life < 0.85 ? (life / 0.85) * 0.022 * (1 + boil) : 0);
    });
    steam.current.forEach((puff, index) => {
      if (!puff) return;
      const life = (t * 0.28 + index / STEAM) % 1;
      puff.position.set(
        Math.sin(life * 5 + index * 1.7) * 0.08 * life,
        BREW_Y + life * STEAM_RISE * (1 + boil * 0.4),
        0,
      );
      puff.scale.setScalar(0.05 + life * (0.2 + boil * 0.08));
      puff.material.opacity = (0.16 + 0.12 * boil) * Math.sin(life * Math.PI);
    });
  });

  return (
    <group position={[CAULDRON.x, 0, CAULDRON.z]} rotation-y={-0.4} scale={CAULDRON.size}>
      {[0, 1, 2].map((leg) => {
        const angle = (leg / 3) * Math.PI * 2;
        return (
          <mesh
            key={leg}
            material={materials.iron}
            position={[Math.cos(angle) * 0.1, POT_LIFT / 2 + 0.01, Math.sin(angle) * 0.1]}
            rotation={[Math.sin(angle) * 0.25, 0, -Math.cos(angle) * 0.25]}
          >
            <cylinderGeometry args={[0.012, 0.008, POT_LIFT + 0.02, 6]} />
          </mesh>
        );
      })}
      <mesh
        geometry={cauldron.geometry}
        material={cauldron.material}
        scale={POT_SCALE}
        position-y={POT_LIFT + POT_SCALE}
      />
      <mesh material={materials.brew} position-y={BREW_Y} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[BREW_RADIUS, 28]} />
      </mesh>
      {Array.from({ length: BUBBLES }, (_, index) => {
        const angle = index * 2.4;
        const radius = BREW_RADIUS * (0.2 + (index % 3) * 0.23);
        return (
          <mesh
            key={index}
            ref={(mesh) => {
              bubbles.current[index] = mesh;
            }}
            material={materials.bubble}
            position={[Math.cos(angle) * radius, BREW_Y, Math.sin(angle) * radius]}
          >
            <sphereGeometry args={[1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        );
      })}
      <sprite material={materials.brewHalo} position-y={BREW_Y + 0.05} scale={0.6} />
      {Array.from({ length: STEAM }, (_, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            steam.current[index] = sprite;
          }}
          material={materials.steam[index]}
        />
      ))}
      {/* Logs crossed under the pot, the fire licking up between its legs. */}
      {[0, 1, 2].map((log) => (
        <mesh
          key={log}
          material={materials.wood}
          position-y={0.016}
          rotation={[0, (log / 3) * Math.PI + 0.3, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.016, 0.016, 0.2, 7]} />
        </mesh>
      ))}
      {[-0.04, 0.03, 0.0].map((x, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            flames.current[index] = sprite;
          }}
          material={materials.flame}
          position={[x, 0.06, index === 2 ? 0.05 : 0]}
        />
      ))}
      <sprite material={materials.fireHalo} position-y={0.05} scale={0.55} />
    </group>
  );
}
