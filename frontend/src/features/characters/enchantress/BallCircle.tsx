"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  Object3D as Dummy,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type InstancedMesh,
  type Mesh,
} from "three";
import { uniform } from "@/features/shared/three/uniform";
import { useDisposable, useDisposables } from "../shared/disposal";
import { petalGeometry } from "../shared/petal";
import type { FigureAnchors } from "./anchors";

/** The circle on the ground round her, in world units, and the petals spiralling up it. */
const RADIUS = 2.4;
const PETALS = 40;
const PETAL_RISE = 3.6;
/** Over 1 so the bloom catches the runes. */
const CRIMSON = new Color("#e11d48").multiplyScalar(1.6);
const GOLD = new Color("#fbbf24").multiplyScalar(1.6);
const PETAL_RED = new Color("#be123c");
const PETAL_GOLD = new Color("#f59e0b");

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Rings, a hexagram and turning rune ticks from distances to lines, antialiased by their screen size: no texture.
const FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uStrength;
  uniform vec3 uColor;
  varying vec2 vUv;
  float line(float d, float width) {
    float aa = fwidth(d);
    return 1.0 - smoothstep(width, width + aa * 1.5, abs(d));
  }
  float side(vec2 p, float angle, float offset) { return dot(p, vec2(cos(angle), sin(angle))) - offset; }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float a = atan(p.y, p.x);
    float rings = line(r - 0.94, 0.008) + line(r - 0.8, 0.005) + line(r - 0.36, 0.005);
    float ticks = line(r - 0.87, 0.04) * step(0.5, fract((a + uTime * 0.25) * 24.0 / 6.2832)) * 0.6;
    float star = 0.0;
    for (int i = 0; i < 6; i++) {
      float angle = float(i) * 1.0472 - uTime * 0.15;
      star += line(side(p, angle, 0.4), 0.005) * step(r, 0.8);
    }
    float shape = clamp(rings + ticks + star, 0.0, 1.0) + smoothstep(1.0, 0.0, r) * 0.12;
    float pulse = 0.8 + 0.2 * sin(uTime * 3.0);
    gl_FragColor = vec4(uColor * shape * pulse, shape * uStrength);
  }
`;

/** Through her Ball (gold in the Grand Ball): a rune circle turns under `dancer`, petals spiral up round it. */
export function BallCircle({
  dancer,
  grand,
  figures,
}: {
  dancer: string | null;
  grand: boolean;
  figures: FigureAnchors;
}) {
  const circle = useRef<Mesh>(null);
  const petals = useRef<InstancedMesh>(null);
  const strength = useRef(0);
  const at = useMemo(() => new Vector3(), []);
  const dummy = useMemo(() => new Dummy(), []);
  const plane = useDisposable(useMemo(() => new PlaneGeometry(RADIUS * 2, RADIUS * 2), []));
  const petal = useDisposable(useMemo(() => petalGeometry(), []));
  const materials = useMemo(
    () => ({
      circle: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uTime: { value: 0 }, uStrength: { value: 0 }, uColor: { value: CRIMSON.clone() } },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
      // Lit like real petals, with a little glow of their own from the spell.
      petal: new MeshStandardMaterial({
        color: PETAL_RED,
        emissive: PETAL_RED,
        emissiveIntensity: 0.35,
        roughness: 0.55,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    }),
    [],
  );
  useDisposables(materials);

  useFrame(({ clock }, delta) => {
    const time = clock.elapsedTime;
    strength.current += ((dancer ? 1 : 0) - strength.current) * Math.min(1, delta * 3);
    const shown = strength.current > 0.01;
    const live = dancer ? figures.positions.get(dancer) : undefined;
    if (live) at.copy(live);
    if (circle.current) {
      circle.current.visible = shown;
      circle.current.position.set(at.x, at.y + 0.04, at.z);
      uniform(materials.circle, "uTime").value = time;
      uniform(materials.circle, "uStrength").value = strength.current;
      (uniform(materials.circle, "uColor").value as Color).copy(grand ? GOLD : CRIMSON);
    }
    const instances = petals.current;
    if (!instances) return;
    instances.visible = shown;
    if (!shown) return;
    tintPetals(materials.petal, grand ? PETAL_GOLD : PETAL_RED, strength.current * 0.9);
    for (let index = 0; index < PETALS; index++) {
      // Each petal climbs its own turn of the spiral, then starts again at the bottom.
      const climb = (time * 0.22 + index / PETALS) % 1;
      const angle = index * 2.399 + time * 0.9 + climb * 4;
      const radius = RADIUS * (0.95 - climb * 0.45);
      dummy.position.set(
        at.x + Math.cos(angle) * radius,
        at.y + 0.15 + climb * PETAL_RISE,
        at.z + Math.sin(angle) * radius,
      );
      dummy.rotation.set(time * 2 + index, angle, time * 1.3 + index * 0.7);
      dummy.scale.setScalar(0.16 * Math.sin(Math.PI * climb));
      dummy.updateMatrix();
      instances.setMatrixAt(index, dummy.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <mesh ref={circle} geometry={plane} material={materials.circle} rotation-x={-Math.PI / 2} visible={false} />
      <instancedMesh ref={petals} args={[petal, materials.petal, PETALS]} visible={false} frustumCulled={false} />
    </>
  );
}

function tintPetals(material: MeshStandardMaterial, tint: Color, opacity: number): void {
  material.color.copy(tint);
  material.emissive.copy(tint);
  material.opacity = opacity;
}
