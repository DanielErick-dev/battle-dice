"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  DataTexture,
  LinearFilter,
  RedFormat,
  UniformsLib,
  UniformsUtils,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  type ShaderMaterial,
} from "three";
import type { Seabed } from "../island/seabed";
import { SKY } from "../../realm/mix/palette";
import { blendRealm } from "../../realm/mix/realmMix";
import { useRealmMix } from "../../realm/mix/useRealmMix";
import { OCEAN_FRAGMENT, OCEAN_VERTEX } from "./oceanShader";
import { uniform } from "@/features/shared/three/uniform";
import { worldNow } from "../world/now";
import { cloudRelief } from "./cloudRelief";
import { waterFeatures } from "./waterFeatures";
import { worldSurface } from "../shared/lampGlow";

interface OceanProps {
  /** Water surface height. */
  level: number;
  /** Side of the square water plane; should reach past the fog so the edge never shows. */
  size: number;
  /** Half extents of the island and how far back its middle lies, where the foam breaks. */
  shoreHalfSize: [number, number];
  shoreCenterZ: number;
  /** World position of the moon, for the glitter path on the water. */
  moonPosition: [number, number, number];
  /** How deep the water lies over the island's ground (see island/seabed.ts); without one, all the sea is deep. */
  seabed?: Seabed;
}

/** Stays water in hell (only the sky burns) and turns to a sea of clouds in heaven. */
export function Ocean({ level, size, shoreHalfSize, shoreCenterZ, moonPosition, seabed }: OceanProps) {
  const material = useRef<ShaderMaterial>(null);
  const mix = useRealmMix();
  // The shared uniforms go in after the merge: merging copies them, and these must stay the very same objects.
  const uniforms = useMemo(
    () =>
      Object.assign(
        UniformsUtils.merge([
          UniformsLib.fog,
          {
            uTime: { value: 0 },
            uDeep: { value: new Color("#02070c") },
            uShallow: { value: new Color("#0a1d26") },
            uSky: { value: new Color("#1b2430") },
            uFoam: { value: new Color("#8fa2b2") },
            uLagoon: { value: new Color("#0f4a52") },
            uMoonColor: { value: new Color("#d9e2ec") },
            uMoonPosition: { value: new Vector3() },
            uShoreHalf: { value: new Vector2() },
            uShoreCenterZ: { value: 0 },
            uCelestial: { value: 0 },
            uHorizon: { value: new Color() },
            uDaylight: { value: 0 },
            uRain: { value: 0 },
            uSeabed: { value: null },
            uSeabedBounds: { value: new Vector4(0, 0, 1, 1) },
            uHasSeabed: { value: 0 },
          },
        ]),
        { uClouds: { value: cloudRelief() } },
        waterFeatures,
        { worldLamps: worldSurface.worldLamps },
      ),
    [],
  );
  const seabedMap = useMemo(() => {
    if (!seabed) return null;
    const texture = new DataTexture(seabed.depths, seabed.size, seabed.size, RedFormat, UnsignedByteType);
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, [seabed]);
  useEffect(() => () => seabedMap?.dispose(), [seabedMap]);

  useFrame((_, delta) => {
    const current = material.current;
    if (!current) return;
    const realm = mix.current;
    uniform(current, "uTime").value += delta;
    uniform(current, "uCelestial").value = realm.celestial;
    uniform(current, "uDaylight").value = worldNow.daylight;
    uniform(current, "uRain").value = worldNow.rain;
    blendRealm(
      uniform(current, "uHorizon").value,
      SKY.mortal.horizon,
      SKY.infernal.horizon,
      SKY.celestial.horizon,
      realm,
    );
    uniform(current, "uMoonPosition").value.set(...moonPosition);
    uniform(current, "uShoreHalf").value.set(...shoreHalfSize);
    uniform(current, "uShoreCenterZ").value = shoreCenterZ;
    uniform(current, "uSeabed").value = seabedMap;
    uniform(current, "uHasSeabed").value = seabedMap ? 1 : 0;
    if (seabed) uniform(current, "uSeabedBounds").value.set(...seabed.bounds);
  });

  return (
    <mesh name="mar" rotation-x={-Math.PI / 2} position-y={level}>
      <planeGeometry args={[size, size, 160, 160]} />
      <shaderMaterial
        ref={material}
        vertexShader={OCEAN_VERTEX}
        fragmentShader={OCEAN_FRAGMENT}
        uniforms={uniforms}
        fog
      />
    </mesh>
  );
}
