"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import { BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { useDisposables } from "@/features/characters/shared/disposal";
import { GLOW } from "../kit/materials";
import type { Struck } from "../kit/struck";
import { callAt, soulAt, SOULS } from "./waking";

/** Beads in each soul's tail, and how far apart in time they follow. */
const TAIL = 40;
const APART = 0.014;

/** Souls let out of the graves: green sparks with long tails, winding up round him and away past the moon. */
export function Souls({ struck }: { struck: Struck }) {
  const { geometry, material } = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(SOULS * TAIL * 3), 3));
    geometry.setAttribute("lit", new BufferAttribute(new Float32Array(SOULS * TAIL), 1));
    geometry.setAttribute(
      "along",
      new BufferAttribute(
        Float32Array.from({ length: SOULS * TAIL }, (_, index) => (index % TAIL) / TAIL),
        1,
      ),
    );
    return { geometry, material: beads() };
  }, []);
  useDisposables(geometry);
  useDisposables(material);

  useFrame(() => {
    const since = struck();
    const call = 0.3 + 0.7 * callAt(since);
    const [position, lit] = [geometry.getAttribute("position"), geometry.getAttribute("lit")];
    for (let soul = 0; soul < SOULS; soul++)
      for (let bead = 0; bead < TAIL; bead++) {
        const at = soulAt(since, soul, bead * APART);
        const index = soul * TAIL + bead;
        lit.setX(index, at ? at.lit * call : 0);
        if (at) position.setXYZ(index, at.x, at.y, at.z);
      }
    position.needsUpdate = true;
    lit.needsUpdate = true;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

function beads(): ShaderMaterial {
  return new ShaderMaterial({
    ...GLOW,
    vertexShader: /* glsl */ `
      attribute float lit, along;
      varying float vLit, vAlong;
      void main() {
        vLit = lit;
        vAlong = along;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * seen;
        gl_PointSize = mix(210.0, 50.0, pow(along, 0.6)) * projectionMatrix[1][1] / -seen.z;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLit, vAlong;
      void main() {
        float reach = length(gl_PointCoord - 0.5) * 2.0;
        float halo = pow(max(0.0, 1.0 - reach), 2.2);
        float heart = smoothstep(0.3, 0.0, reach) * (1.0 - vAlong);
        vec3 color = (vec3(0.18, 0.85, 0.6) * halo * (0.42 - 0.36 * vAlong) + vec3(0.8, 1.0, 0.9) * heart * heart) * vLit;
        gl_FragColor = vec4(color, max(color.r, max(color.g, color.b)));
      }`,
  });
}
