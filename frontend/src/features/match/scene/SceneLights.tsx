"use client";

import { lightning, moonCover, strikeSeed } from "./environment/sky/weather";
import { createWorldLook, lookAt } from "./environment/world/palette";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Color, Vector3, type DirectionalLight } from "three";
import { shadowExtentStep, shadowRadius } from "./quality";
import { useRealmMix } from "./realm/mix/useRealmMix";

const SHADOW_MAP = 2048;
/** The moon's direction (per unit of board scale) from the point its shadows centre on. */
const MOON_OFFSET = new Vector3(7, 14, 8);
/** The shadowed square's half-size per unit of camera distance: enough to cover what's on screen. */
const SHADOW_REACH = 0.85;
/** Off the surface by this much (world units), so rough ground doesn't shade itself in crawling stripes. */
const NORMAL_BIAS = 0.03;

/** A lightning flash's light: cold white, from low in the sky somewhere round the board. */
const FLASH_COLOR = new Color("#dfe8ff");
const FLASH_HEIGHT = 9;
const FLASH_REACH = 12;
const flashOffset = new Vector3();
const ground = new Vector3();
/** The shadow camera's own axes: its square is snapped along them. */
const toMoon = MOON_OFFSET.clone().normalize();
const across = new Vector3(0, 1, 0).cross(toMoon).normalize();
const upwards = toMoon.clone().cross(across);
const look = createWorldLook();
const sight = new Vector3();

/** The moonlight and the rim light at rest, before clouds and lightning. */
const MOON_INTENSITY = 2;
const RIM_INTENSITY = 0.7;

interface SceneLightsProps {
  scale: number;
  shadowExtent: number;
  /** Shadow edge blur in shadow-map texels at the current quality (see QualityStep). */
  shadowSoftness: number;
}

/** The shadow camera covers only a small square following the view, so shadows are sharper and skip off-screen work. */
export function SceneLights({ scale, shadowExtent, shadowSoftness }: SceneLightsProps) {
  const moon = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);
  const extent = useRef(0);
  const scene = useThree((state) => state.scene);
  const mix = useRealmMix();

  // The light aims at its target object, which must be in the scene to follow it.
  useLayoutEffect(() => {
    const target = moon.current?.target;
    if (!target) return;
    scene.add(target);
    return () => void scene.remove(target);
  }, [scene]);

  useFrame(({ camera, clock }) => {
    const light = moon.current;
    if (!light) return;
    // Clouds dim the moonlight as they pass it; a far-off lightning flash lights everything for an instant.
    const time = clock.elapsedTime;
    // By day the same light is the sun (warm, stronger), golden at dawn and dusk, grey in a shower.
    lookAt(time, look);
    const veil = moonCover(time) * 0.45 * (1 - look.daylight);
    // The storm is over the island: neither hell nor heaven is lit by its lightning.
    const flash = lightning(time) * Math.max(0, 1 - mix.current.infernal - mix.current.celestial);
    light.color.copy(look.keyColor).lerp(FLASH_COLOR, Math.min(1, flash * 1.5));
    light.intensity = look.keyIntensity * (MOON_INTENSITY / 2) * (1 - veil) + flash * (3 + look.rain * 2);
    light.shadow.radius = shadowRadius(shadowSoftness, look.daylight, look.rain);
    if (rim.current) rim.current.intensity = RIM_INTENSITY * (1 - look.daylight * 0.5) + flash * 1.5;
    // Where the camera's line of sight meets the ground (or a point in front of it when looking level).
    camera.getWorldDirection(sight);
    const down = sight.y < -0.05 ? -camera.position.y / sight.y : 20 * scale;
    ground.copy(camera.position).addScaledVector(sight, down).setY(0);
    const distance = camera.position.distanceTo(ground);

    const wanted = Math.min(shadowExtent, Math.max(8 * scale, distance * SHADOW_REACH));
    const stepped = shadowExtentStep(extent.current, wanted);
    const shadowCamera = light.shadow.camera;
    if (stepped !== extent.current) {
      extent.current = stepped;
      shadowCamera.left = shadowCamera.bottom = -stepped;
      shadowCamera.right = shadowCamera.top = stepped;
      shadowCamera.updateProjectionMatrix();
    }
    // Moved a whole shadow texel at a time: sliding smoothly makes the shadow edges crawl.
    const texel = (2 * stepped) / SHADOW_MAP;
    const [right, up] = [ground.dot(across), ground.dot(upwards)];
    ground
      .addScaledVector(across, Math.round(right / texel) * texel - right)
      .addScaledVector(upwards, Math.round(up / texel) * texel - up);
    light.target.position.copy(ground);
    light.position.copy(ground).addScaledVector(MOON_OFFSET, scale);
    // While a bolt flashes, the shadows swing round to where it struck, then back.
    if (flash > 0.01) {
      const angle = strikeSeed(time) * Math.PI * 2;
      flashOffset.set(Math.cos(angle) * FLASH_REACH, FLASH_HEIGHT, Math.sin(angle) * FLASH_REACH).multiplyScalar(scale);
      light.position.copy(ground).add(flashOffset);
    }
  });

  return (
    <>
      {/* Cold moonlight; warmth comes only from fires, torches and lanterns. */}
      <directionalLight
        ref={moon}
        position={[7 * scale, 14 * scale, 8 * scale]}
        intensity={MOON_INTENSITY}
        color="#c6d1e6"
        castShadow
        shadow-mapSize={[SHADOW_MAP, SHADOW_MAP]}
        shadow-normalBias={NORMAL_BIAS}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-far={60 * scale}
      />
      {/* Cool rim light from the moon's side of the sky. */}
      <directionalLight ref={rim} position={[-0.3, 0.28, -0.8]} intensity={RIM_INTENSITY} color="#8da0c2" />
    </>
  );
}
