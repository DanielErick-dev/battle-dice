"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import { Color, Fog, type AmbientLight, type HemisphereLight, type PointLight } from "three";
import { atmosphere } from "../atmosphere/atmosphereState";
import { SkyLight } from "./SkyLight";
import type { RealmKind } from "@/game/domain/types";
import { HEMI_GROUND, HEMI_SKY, SKY } from "./mix/palette";
import { blendRealm, stepRealmMix, type RealmMix } from "./mix/realmMix";
import { RealmMixContext } from "./mix/useRealmMix";
import { createWorldLook, lookAt } from "../environment/world/palette";

const LOOK = createWorldLook();
/** The sky's own light (see SkyLight) now fills the shade, so the flat fill lights give up this share of theirs. */
const FILL_KEPT = 0.6;
/** The sun's glow in the sky's light, set each frame. */
const SKY_SUN = new Color();
/** Each fog's own distances, kept from the first frame, so a shower can close the view in and give it back. */
const FOG_BASE = new WeakMap<Fog, { near: number; far: number }>();

function closeFog(fog: Fog, closing: number): void {
  const base = FOG_BASE.get(fog) ?? { near: fog.near, far: fog.far };
  FOG_BASE.set(fog, base);
  fog.near = base.near * closing;
  fog.far = base.far * closing;
}

interface RealmAtmosphereProps {
  /** The world the camera's player is in; null for the night sea. */
  realm: RealmKind | null;
  children: ReactNode;
}

/**
 * Eases the realm mix towards the current realm and repaints what isn't a shader of its own:
 * background, fog and the scene's fill lights (red glow rising from the lava, warm daylight).
 */
export function RealmAtmosphere({ realm, children }: RealmAtmosphereProps) {
  const mix = useRef<RealmMix>({ infernal: 0, celestial: 0 });
  const scene = useThree((state) => state.scene);
  const hemisphere = useRef<HemisphereLight>(null);
  const ambient = useRef<AmbientLight>(null);
  const lavaLight = useRef<PointLight>(null);
  const scratch = useRef({
    color: new Color(),
    look: createWorldLook(),
    fog: null as { near: number; far: number } | null,
  });

  useFrame(({ clock }, delta) => {
    const current = mix.current;
    stepRealmMix(current, realm, delta);
    // The night sea's colours come from the world clock: dawn, day, dusk and showers (see environment/world).
    const look = lookAt(clock.elapsedTime, LOOK);

    const { color } = scratch.current;
    blendRealm(color, look.horizon, SKY.infernal.horizon, SKY.celestial.horizon, current);
    if (scene.background instanceof Color) scene.background.copy(color);
    if (scene.fog instanceof Fog) {
      scene.fog.color.copy(color);
      closeFog(scene.fog, 1 - look.rain * 0.35 * (1 - current.infernal - current.celestial));
    }

    if (hemisphere.current) {
      blendRealm(hemisphere.current.color, look.hemiSky, HEMI_SKY.infernal, HEMI_SKY.celestial, current);
      blendRealm(hemisphere.current.groundColor, look.hemiGround, HEMI_GROUND.infernal, HEMI_GROUND.celestial, current);
      const mortal = 1 - current.infernal - current.celestial;
      hemisphere.current.intensity =
        (look.hemiIntensity * mortal + current.infernal * 1 + current.celestial * 1.1) * FILL_KEPT;
    }
    if (ambient.current)
      ambient.current.intensity =
        (look.ambientIntensity * (1 - current.celestial) + current.celestial * 0.52) * FILL_KEPT;
    SKY_SUN.copy(look.keyColor).multiplyScalar((0.04 + look.daylight * 0.3) * (1 - look.rain * 0.8));
    if (lavaLight.current) lavaLight.current.intensity = current.infernal * 60;
  });

  return (
    <RealmMixContext.Provider value={mix}>
      <ambientLight ref={ambient} intensity={0.36} />
      <hemisphereLight ref={hemisphere} args={["#6c7c96", "#0b0a0e", 0.75]} />
      {/* Hellfire from below: lights the underside of the arena and the infernal track. */}
      <pointLight ref={lavaLight} position={[0, -3, 0]} color="#ff4a12" intensity={0} distance={60} decay={1.4} />
      <SkyLight hemisphere={hemisphere} sunColor={SKY_SUN} sunDirection={atmosphere.sunDirection} />
      {children}
    </RealmMixContext.Provider>
  );
}
