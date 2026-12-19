"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Vector3, type Mesh, type Object3D } from "three";
import { shadowCasters, throwsShadow } from "./shadowLod";

/** Stops the figure throwing its real shadow while it's far from the camera (see shadowLod). */
export function FigureShadow({ figure }: { figure: Object3D }) {
  // Read before any prop is hung on its bones, so only the body itself is switched.
  const casters = useMemo(() => shadowCasters(figure), [figure]);
  const thrown = useRef(true);
  const at = useMemo(() => new Vector3(), []);
  // Handed back casting, or the next one to wear this figure would find no casters.
  useEffect(
    () => () => {
      thrown.current = true;
      setCasting(casters, true);
    },
    [casters],
  );
  useFrame(({ camera }) => {
    const wanted = throwsShadow(
      camera.position.distanceTo(at.setFromMatrixPosition(figure.matrixWorld)),
      thrown.current,
    );
    if (wanted === thrown.current) return;
    thrown.current = wanted;
    setCasting(casters, wanted);
  });
  return null;
}

function setCasting(casters: readonly Mesh[], on: boolean): void {
  for (const mesh of casters) mesh.castShadow = on;
}
