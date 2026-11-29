"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, Float32BufferAttribute, ShaderMaterial, Vector3, type LineSegments } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { uniform } from "@/features/shared/three/uniform";
import { worldNow } from "./now";

const DROPS = 3500;
const DROPS_LOW = 1200;
/** The box of rain kept round the spot the camera looks at: width and depth, and height. */
const SPAN = 44;
const HEIGHT = 30;
const FALL_SPEED = 26;
const STREAK = 0.75;
/** How far in front of the camera the box sits, so few drops fall behind it. */
const AHEAD = 14;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform vec3 uCentre;
  attribute vec3 aSeed;
  attribute float aTail;
  varying float vFade;
  void main() {
    float span = ${SPAN.toFixed(1)};
    float height = ${HEIGHT.toFixed(1)};
    // Anchored to the world, wrapped round the box: the rain doesn't slide along when the camera moves.
    float x = uCentre.x + mod(aSeed.x * span - uCentre.x, span) - span * 0.5;
    float z = uCentre.z + mod(aSeed.z * span - uCentre.z, span) - span * 0.5;
    float speed = ${FALL_SPEED.toFixed(1)} * (0.85 + aSeed.y * 0.3);
    float y = uCentre.y + mod(aSeed.y * height - uTime * speed, height) - height * 0.35;
    // A slight slant, as if the wind pushes it.
    vec3 drop = vec3(x, y, z) + vec3(0.18, 1.0, 0.08) * aTail * ${STREAK.toFixed(2)};
    vFade = 1.0 - aTail * 0.8;
    gl_Position = projectionMatrix * viewMatrix * vec4(drop, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float uRain;
  uniform float uDay;
  varying float vFade;
  void main() {
    vec3 colour = mix(vec3(0.55, 0.62, 0.75), vec3(0.8, 0.84, 0.9), uDay);
    gl_FragColor = vec4(colour, uRain * 0.32 * vFade);
  }
`;

const ahead = new Vector3();

/** Streaks of rain falling round what the camera looks at, in one draw; drawn only while it rains. */
export function Rain({ low }: { low: boolean }) {
  const lines = useRef<LineSegments>(null);
  const geometry = useMemo(() => {
    const random = seededRandom(733);
    const count = low ? DROPS_LOW : DROPS;
    const seeds: number[] = [];
    const tails: number[] = [];
    for (let index = 0; index < count; index++) {
      const seed = [random(), random(), random()];
      seeds.push(...seed, ...seed);
      tails.push(0, 1);
    }
    const result = new BufferGeometry();
    result.setAttribute("position", new Float32BufferAttribute(new Float32Array(count * 6), 3));
    result.setAttribute("aSeed", new Float32BufferAttribute(seeds, 3));
    result.setAttribute("aTail", new Float32BufferAttribute(tails, 1));
    return result;
  }, [low]);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uTime: { value: 0 }, uCentre: { value: new Vector3() }, uRain: { value: 0 }, uDay: { value: 0 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera, clock }) => {
    if (!lines.current) return;
    // Already none in heaven and hell (see WorldWeather).
    const rain = worldNow.rain;
    lines.current.visible = rain > 0.01;
    if (rain <= 0.01) return;
    camera.getWorldDirection(ahead);
    ahead.setY(0).normalize().multiplyScalar(AHEAD).add(camera.position);
    uniform(material, "uCentre")
      .value.copy(ahead)
      .setY(camera.position.y * 0.5);
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uRain").value = rain;
    uniform(material, "uDay").value = worldNow.daylight;
  });
  return <lineSegments ref={lines} geometry={geometry} material={material} frustumCulled={false} visible={false} />;
}
