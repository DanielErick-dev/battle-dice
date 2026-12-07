"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  type InstancedMesh,
} from "three";
import { wetWeather } from "@/features/shared/three/wetness";
import { figureFooting, figurePositions } from "./figureTrack";

/** Prints kept at once (the oldest is reused), how far apart a figure's steps fall, and how long a print lasts. */
const SLOTS = 96;
const STRIDE = 0.34;
const FEET_APART = 0.07;
const LAST_SECONDS = 9;
const FOOT = { width: 0.085, length: 0.17 };

/** A sole: a round heel and a wider ball, soft-edged, white on clear (the shader darkens by it). */
function soleTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.filter = "blur(1.5px)";
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(16, 46, 8, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(16, 20, 11, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return new CanvasTexture(canvas);
}

/** Damp, dark footprints left on wet ground by every walking figure, fading as they dry; none in dry weather. */
export function Footprints() {
  const mesh = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(FOOT.width, FOOT.length);
    plane.rotateX(-Math.PI / 2);
    plane.setAttribute("aBorn", new InstancedBufferAttribute(new Float32Array(SLOTS).fill(-1000), 1));
    (plane.getAttribute("aBorn") as InstancedBufferAttribute).setUsage(DynamicDrawUsage);
    return plane;
  }, []);
  const material = useMemo(() => {
    const result = new MeshBasicMaterial({
      map: soleTexture(),
      color: "#0b0906",
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    result.onBeforeCompile = (shader) => {
      shader.uniforms.uPrintTime = wetWeather.time;
      shader.uniforms.uPrintWet = wetWeather.wetness;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aBorn;\nvarying float vAge;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAge = aBorn;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uPrintTime;\nuniform float uPrintWet;\nvarying float vAge;",
        )
        .replace(
          "#include <alphamap_fragment>",
          `#include <alphamap_fragment>
          float age = uPrintTime - vAge;
          diffuseColor.a *= (1.0 - smoothstep(${(LAST_SECONDS * 0.4).toFixed(1)}, ${LAST_SECONDS.toFixed(1)}, age)) * step(0.0, age) * smoothstep(0.15, 0.5, uPrintWet) * 0.45;`,
        );
    };
    return result;
  }, []);
  const steps = useRef({ next: 0, last: new Map<string, { x: number; z: number; left: boolean }>() });
  const holder = useMemo(() => new Object3D(), []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(() => {
    const target = mesh.current;
    if (!target) return;
    const wet = wetWeather.wetness.value;
    target.visible = wet > 0.15;
    const born = geometry.getAttribute("aBorn") as InstancedBufferAttribute;
    let changed = false;
    for (const [id, at] of figurePositions) {
      const last = steps.current.last.get(id);
      if (!last) {
        steps.current.last.set(id, { x: at.x, z: at.z, left: true });
        continue;
      }
      const dx = at.x - last.x;
      const dz = at.z - last.z;
      const moved = Math.hypot(dx, dz);
      // A leap or a teleport leaves no trail between its ends.
      if (moved > STRIDE * 4) {
        steps.current.last.set(id, { x: at.x, z: at.z, left: last.left });
        continue;
      }
      if (moved < STRIDE) continue;
      // Hovering or gone: the stride passes without a print.
      if ((figureFooting.get(id) ?? 1) < 0.5) {
        steps.current.last.set(id, { x: at.x, z: at.z, left: last.left });
        continue;
      }
      const heading = Math.atan2(dx, dz);
      const side = last.left ? 1 : -1;
      if (wet > 0.15) {
        const slot = steps.current.next;
        holder.position.set(
          at.x + Math.cos(heading) * FEET_APART * side,
          at.y + 0.004,
          at.z - Math.sin(heading) * FEET_APART * side,
        );
        holder.rotation.set(0, heading, 0);
        holder.updateMatrix();
        target.setMatrixAt(slot, holder.matrix);
        born.setX(slot, wetWeather.time.value);
        steps.current.next = (slot + 1) % SLOTS;
        changed = true;
      }
      steps.current.last.set(id, { x: at.x, z: at.z, left: !last.left });
    }
    if (changed) {
      target.instanceMatrix.needsUpdate = true;
      born.needsUpdate = true;
    }
  });

  return (
    <instancedMesh
      ref={mesh}
      name="pegadas"
      args={[geometry, material, SLOTS]}
      frustumCulled={false}
      renderOrder={-0.4}
    />
  );
}
