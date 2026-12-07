"use client";

import { lightning, moonCover } from "./weather";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  Color,
  Vector3,
  type Group,
  type MeshBasicMaterial,
  type ShaderMaterial,
} from "three";
import { glowColor } from "@/features/characters/shared/glowColor";
import { SKY } from "../../realm/mix/palette";
import { blendRealm } from "../../realm/mix/realmMix";
import { useRealmMix } from "../../realm/mix/useRealmMix";
import { SKY_FRAGMENT, SKY_VERTEX } from "./skyShader";
import { uniform } from "@/features/shared/three/uniform";
import { createWorldLook, lookAt } from "../world/palette";
import { setSkyOrb } from "../../skyOrb";
import { atmosphere } from "../../atmosphere/atmosphereState";

const look = createWorldLook();
/** Opposite the sun, as it stands low in the late afternoon after a shower, so the bow rises clear of the horizon. */
const RAINBOW_CENTRE = new Vector3(-7, 0, -8).normalize().setY(-0.12).normalize();

/** Past 1.0 so the moon (and the blood moon, and the sun) bloom. */
const ORB = {
  mortal: glowColor("#e2e9f3", 1.9),
  infernal: glowColor("#ff2a12", 2.6),
  celestial: glowColor("#fffaf0", 3.2),
};
const HALO = { mortal: new Color("#7d8ea8"), infernal: new Color("#ff3a10"), celestial: new Color("#ffe6a8") };
/** By day the mortal moon gives way to the sun, in the same spot (the key light keeps its direction). */
const SUN = glowColor("#fff4dc", 2.8);
const SUN_HALO = new Color("#ffd59a");
const DUSK_SUN = glowColor("#ff9a4a", 2.4);
const mortalOrb = new Color();
const mortalHalo = new Color();

interface SkyDomeProps {
  radius: number;
  moonPosition: [number, number, number];
  moonRadius: number;
}

/** Horizon matches the fog; the realm mix turns the moon blood red in hell and into the sun in heaven. */
export function SkyDome({ radius, moonPosition, moonRadius }: SkyDomeProps) {
  const mix = useRealmMix();
  const orb = useRef<MeshBasicMaterial>(null);
  const halos = useRef<(MeshBasicMaterial | null)[]>([]);
  const moon = useRef<Group>(null);
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uHorizon: { value: SKY.mortal.horizon.clone() },
      uZenith: { value: SKY.mortal.zenith.clone() },
      uInfernal: { value: 0 },
      uCelestial: { value: 0 },
      uTime: { value: 0 },
      uFlash: { value: 0 },
      uCloudTime: { value: 0 },
      uOvercast: { value: 0 },
      uDaylight: { value: 0 },
      uTwilight: { value: 0 },
      uOrbDirection: { value: atmosphere.orbDirection },
      uRainbow: { value: 0 },
      uRainbowCentre: { value: RAINBOW_CENTRE },
    }),
    [],
  );

  useFrame((_, delta) => {
    if (!material.current) return;
    const current = mix.current;
    const shader = material.current;
    uniform(shader, "uTime").value += delta;
    uniform(shader, "uInfernal").value = current.infernal;
    uniform(shader, "uCelestial").value = current.celestial;
    blendRealm(
      uniform(shader, "uHorizon").value,
      lookAt(uniform(shader, "uTime").value, look).horizon,
      SKY.infernal.horizon,
      SKY.celestial.horizon,
      current,
    );
    blendRealm(uniform(shader, "uZenith").value, look.zenith, SKY.infernal.zenith, SKY.celestial.zenith, current);

    mortalOrb
      .copy(ORB.mortal)
      .lerp(SUN, look.daylight)
      .lerp(DUSK_SUN, look.twilight * 0.6);
    mortalHalo.copy(HALO.mortal).lerp(SUN_HALO, look.daylight);
    if (orb.current) blendRealm(orb.current.color, mortalOrb, ORB.infernal, ORB.celestial, current);
    halos.current.forEach((halo) => halo && blendRealm(halo.color, mortalHalo, HALO.infernal, HALO.celestial, current));
    // A passing cloud veils the mortal moon; lightning lights the clouds from within.
    const time = uniform(shader, "uTime").value;
    // A shower's clouds hide the sun or moon almost entirely.
    const veil = Math.max(moonCover(time), look.rain * 0.9) * (1 - current.infernal) * (1 - current.celestial);
    if (orb.current) orb.current.color.multiplyScalar(1 - veil * 0.7);
    halos.current.forEach((halo) => halo?.color.multiplyScalar(1 - veil * 0.85));
    uniform(shader, "uCloudTime").value = atmosphere.time;
    // Only while the ground is still wet, the rain has stopped and the sun shines.
    uniform(shader, "uRainbow").value =
      look.daylight * Math.max(0, Math.min(1, (look.wetness - look.rain * 2 - 0.15) * 2.5)) * (1 - look.twilight * 0.5);
    uniform(shader, "uOvercast").value = atmosphere.overcast;
    uniform(shader, "uDaylight").value = look.daylight;
    uniform(shader, "uTwilight").value = look.twilight;
    uniform(shader, "uFlash").value = lightning(time) * (1 - current.infernal) * (1 - current.celestial);
    // The blood moon swells; the sun is a touch bigger too.
    moon.current?.scale.setScalar(1 + current.infernal * 0.35 + current.celestial * 0.2 + look.daylight * 0.15);
  });

  return (
    <group>
      <mesh renderOrder={-1}>
        <sphereGeometry args={[radius, 32, 16]} />
        <shaderMaterial
          ref={material}
          vertexShader={SKY_VERTEX}
          fragmentShader={SKY_FRAGMENT}
          uniforms={uniforms}
          side={BackSide}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      <group ref={moon} position={moonPosition}>
        {/* Light rays stream from it (see PostEffects), which wants it see-through and not writing depth. */}
        <mesh ref={setSkyOrb}>
          <sphereGeometry args={[moonRadius, 32, 16]} />
          {/* Colours are blended every frame (never the shared constants themselves). */}
          <meshBasicMaterial ref={orb} fog={false} toneMapped={false} transparent depthWrite={false} />
        </mesh>
        {[1.6, 2.6].map((scale, i) => (
          <mesh key={scale} scale={scale}>
            <sphereGeometry args={[moonRadius, 24, 12]} />
            <meshBasicMaterial
              ref={(material) => {
                halos.current[i] = material;
              }}
              transparent
              opacity={i === 0 ? 0.14 : 0.06}
              depthWrite={false}
              blending={AdditiveBlending}
              fog={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
