"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Mesh, ShaderMaterial } from "three";
import { useDisposable } from "../shared/disposal";
import { createFlameMaterial, createFlames, setUniforms, type Flame } from "./flameShader";

/** Many flames in a single draw, each upright and turned to the camera like a FlameCard. `flames` must keep its identity. */
export function Flames({ flames }: { flames: readonly Flame[] }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useDisposable(useMemo(() => createFlames(flames), [flames]));
  const material = useDisposable(useMemo(() => createFlameMaterial(true), []));
  useFrame(({ clock }) => {
    if (mesh.current) setUniforms(mesh.current.material as ShaderMaterial, { uTime: clock.elapsedTime });
  });
  return <mesh ref={mesh} geometry={geometry} material={material} renderOrder={2} />;
}
