"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial } from "three";
import { jitter } from "../shared/hash";
import { useDisposable } from "../shared/disposal";
import { uniform } from "@/features/shared/three/uniform";

const COUNT = 26;

/** Specks of light drifting up round a figure, in its own units (Meshy figures stand 1.7): part of some outfits. */
export function LookSparks({ color }: { color: string }) {
  const geometry = useMemo(() => {
    const seeds = new Float32Array(COUNT * 3);
    for (let i = 0; i < seeds.length; i++) seeds[i] = jitter(i, 17);
    const made = new BufferGeometry();
    made.setAttribute("position", new BufferAttribute(seeds, 3));
    return made;
  }, []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uColor: { value: new Color(color) }, uScreen: { value: 1 } },
        vertexShader: SPARK_VERTEX,
        fragmentShader: SPARK_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [color],
  );
  useDisposable(geometry);
  useDisposable(material);
  useFrame(({ clock, size, viewport }) => {
    uniform(material, "uTime").value = clock.elapsedTime;
    uniform(material, "uScreen").value = size.height * viewport.dpr;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

const SPARK_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScreen;
  varying float vGlow;
  void main() {
    float life = fract(uTime * (0.1 + position.y * 0.12) + position.x);
    float turn = position.z * 6.2831 + life * 2.2 + uTime * 0.15;
    float far = 0.34 + 0.2 * position.y + 0.06 * sin(uTime * 1.7 + position.x * 20.0);
    vec4 seen = modelViewMatrix * vec4(cos(turn) * far, 0.05 + life * 1.75, sin(turn) * far, 1.0);
    gl_Position = projectionMatrix * seen;
    vGlow = sin(life * 3.1416) * (0.55 + 0.45 * sin(uTime * 6.0 + position.z * 40.0));
    float size = (0.012 + 0.016 * position.z) * length(modelMatrix[1].xyz);
    gl_PointSize = max(1.0, size * projectionMatrix[1][1] * uScreen / gl_Position.w);
  }`;

const SPARK_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vGlow;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = max(1.0 - d, 0.0);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * core * 0.6) * core * core * vGlow * 1.6, 1.0);
    #include <colorspace_fragment>
  }`;
