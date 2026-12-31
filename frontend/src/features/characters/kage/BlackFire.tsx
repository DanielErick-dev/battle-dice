"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  ShaderMaterial,
  Sphere,
  Vector3,
} from "three";
import { useDisposable } from "../shared/disposal";

/** One tongue of Amaterasu: where it stands, how wide and tall it burns (world units). */
export interface Fire {
  at: readonly [number, number, number];
  width: number;
  height: number;
}

/** Cards that turn to the camera, leaning back with it so they don't flatten seen from above. */
const VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec3 aSize;
  varying vec2 vUv;
  varying float vSeed;
  uniform float uPower;
  void main() {
    vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
    vSeed = aSize.z;
    vec3 across = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 upright = normalize(vec3(0.0, 1.0, 0.0) + 0.7 * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));
    float scale = length(modelMatrix[1].xyz);
    vec3 foot = (modelMatrix * vec4(aAt, 1.0)).xyz;
    vec3 place = foot + (across * position.x * aSize.x + upright * (position.y + 0.5) * aSize.y * mix(0.35, 1.0, uPower)) * scale;
    gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
  }
`;

/**
 * Fire that flows: noise carried upwards bends the flame, then eats it into tongues. The body is black and hides what
 * is behind it; light lives only in its burning edge and in faint folds inside, so it never washes out.
 */
const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;
  varying float vSeed;
  // Not the shared noise: its sine hash breaks into blocks this far from the origin.
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float layers(vec2 p) {
    return noise(p) * 0.5 + noise(p * 2.1 + 7.3) * 0.31 + noise(p * 4.3 + 19.1) * 0.19;
  }
  void main() {
    float y = vUv.y;
    float t = uTime + vSeed * 13.0;
    vec2 lift = vec2(vUv.x * 1.7 + vSeed * 31.0, y * 1.9 - t * 1.15);
    vec2 bend = vec2(layers(lift), layers(lift + vec2(5.2, 1.3))) - 0.5;
    float x = vUv.x + bend.x * (0.3 + y * 1.25) + sin(t * 1.3 + y * 3.0) * 0.1 * y;
    float width = (0.34 + 0.5 * smoothstep(0.0, 0.16, y)) * pow(max(1.0 - y, 0.0), 1.05);
    float licks = layers(vec2(x * 4.2 + vSeed * 17.0, y * 1.7 - t * 1.9 + bend.y));
    float body = (1.0 - abs(x) / max(width, 0.001)) * 0.62 + (licks - 0.53) * (1.1 + y * 2.6) - y * y * 0.55;
    float alpha = smoothstep(0.0, 0.1, body) * smoothstep(0.0, 0.07, y) * smoothstep(1.0, 0.86, y) * smoothstep(1.0, 0.8, abs(vUv.x));
    if (alpha < 0.004) discard;
    float edge = smoothstep(0.0, 0.1, body) * (1.0 - smoothstep(0.08, 0.3, body));
    float thread = smoothstep(0.02, 0.07, body) * (1.0 - smoothstep(0.07, 0.15, body));
    float folds = pow(1.0 - abs(layers(vec2(x * 3.1, y * 2.6 - t * 1.4) + vSeed * 9.0) * 2.0 - 1.0), 5.0);
    float low = 1.0 - y * 0.55;
    vec3 light = vec3(0.13, 0.002, 0.008) * edge * low + vec3(0.85, 0.09, 0.035) * thread * thread * low
      + vec3(0.018, 0.0005, 0.002) * folds * smoothstep(0.2, 0.6, body);
    gl_FragColor = vec4((vec3(0.004, 0.001, 0.003) + light) * alpha, alpha * 0.96) * min(uPower, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Every flame of a place in one draw. `power`, read every frame, lets it catch and die down (0 to 1) or flare up past its height. */
export function BlackFire({
  fires,
  power,
  renderOrder,
}: {
  fires: readonly Fire[];
  power?: RefObject<number>;
  renderOrder?: number;
}) {
  const geometry = useDisposable(useMemo(() => flameCards(fires), [fires]));
  const material = useDisposable(
    useMemo(
      () =>
        new ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          uniforms: { uTime: { value: 0 }, uPower: { value: 1 } },
          transparent: true,
          depthWrite: false,
          premultipliedAlpha: true,
          toneMapped: false,
        }),
      [],
    ),
  );
  const shown = useRef(material);
  useEffect(() => void (shown.current = material), [material]);
  useFrame(({ clock }) => {
    const { uTime, uPower } = shown.current.uniforms;
    uTime!.value = clock.elapsedTime;
    uPower!.value = power?.current ?? 1;
  });
  return <mesh geometry={geometry} material={material} renderOrder={renderOrder} />;
}

function flameCards(fires: readonly Fire[]): InstancedBufferGeometry {
  const card = new PlaneGeometry(1, 1);
  const cards = new InstancedBufferGeometry();
  cards.index = card.index;
  cards.setAttribute("position", card.getAttribute("position"));
  cards.setAttribute("uv", card.getAttribute("uv"));
  cards.setAttribute("aAt", new InstancedBufferAttribute(new Float32Array(fires.flatMap(({ at }) => [...at])), 3));
  const sizes = fires.flatMap(({ width, height }, index) => [width, height, (index * 0.618) % 1]);
  cards.setAttribute("aSize", new InstancedBufferAttribute(new Float32Array(sizes), 3));
  cards.instanceCount = fires.length;
  const reach = Math.max(
    ...fires.map(({ at, width, height }) => new Vector3(...at).length() + Math.max(width, height)),
  );
  cards.boundingSphere = new Sphere(new Vector3(), reach);
  return cards;
}
