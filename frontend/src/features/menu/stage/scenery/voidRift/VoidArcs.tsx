"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, DoubleSide, ShaderMaterial, Vector3 } from "three";
import { noise } from "@/features/characters/shared/hash";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "../kit/materials";
import { arcAt } from "./collapse";

const ARCS = 3;
const JOINTS = 14;
const WIDE = 0.03;

/** Violet lightning leaping from one hanging rock to another; `rocks` are their middles, in the parent's units. */
export function VoidArcs({ rocks }: { rocks: readonly Vector3[] }) {
  const { geometry, material } = useMemo(() => ({ geometry: ribbons(), material: arcMaterial() }), []);
  useDisposables(geometry);
  useDisposables(material);
  useFrame(({ clock }) => {
    if (rocks.length < 2) return;
    const [position, lit] = [geometry.getAttribute("position"), geometry.getAttribute("lit")];
    for (let arc = 0; arc < ARCS; arc++) {
      const { lit: bright, strike } = arcAt(clock.elapsedTime, arc);
      const seed = arc * 31 + strike * 7;
      const first = Math.floor(noise(seed) * rocks.length);
      const from = rocks[first % rocks.length]!;
      const to = rocks[(first + 1 + Math.floor(noise(seed + 1) * (rocks.length - 1))) % rocks.length]!;
      for (let joint = 0; joint < JOINTS; joint++) {
        const along = joint / (JOINTS - 1);
        const slack = Math.sin(along * Math.PI);
        const stray = (axis: number) => (noise(seed * 3 + joint * 5 + axis) - 0.5) * 0.12 * slack;
        const [x, y, z] = [
          from.x + (to.x - from.x) * along + stray(0),
          from.y + (to.y - from.y) * along + stray(1) + slack * 0.05,
          from.z + (to.z - from.z) * along + stray(2),
        ];
        for (const side of [0, 1]) {
          const index = (arc * JOINTS + joint) * 2 + side;
          position.setXYZ(index, x, y + (side - 0.5) * WIDE, z);
          lit.setX(index, bright);
        }
      }
    }
    position.needsUpdate = true;
    lit.needsUpdate = true;
  });
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}

function ribbons(): BufferGeometry {
  const count = ARCS * JOINTS * 2;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("lit", new BufferAttribute(new Float32Array(count), 1));
  geometry.setAttribute(
    "side",
    new BufferAttribute(
      Float32Array.from({ length: count }, (_, index) => index % 2),
      1,
    ),
  );
  const triangles = Array.from({ length: ARCS }, (_, arc) =>
    Array.from({ length: JOINTS - 1 }, (_, joint) => {
      const at = (arc * JOINTS + joint) * 2;
      return [at, at + 1, at + 2, at + 1, at + 3, at + 2];
    }),
  );
  geometry.setIndex(triangles.flat(2));
  return geometry;
}

function arcMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    ...GLOW,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute float lit, side;
      varying float vLit, vSide;
      void main() {
        vLit = lit;
        vSide = side * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying float vLit, vSide;
      void main() {
        float off = abs(vSide);
        vec3 colour = (vec3(0.45, 0.15, 1.0) * pow(1.0 - off, 1.5) + vec3(0.9, 0.8, 1.0) * smoothstep(0.35, 0.05, off)) * vLit;
        float bright = max(colour.r, max(colour.g, colour.b));
        // The blend multiplies by the alpha again: the colour goes out at full strength.
        gl_FragColor = vec4(colour / max(bright, 0.001), min(1.0, bright));
      }`,
  });
}
