"use client";

import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/** Hides the scene while covered; switching the canvas's frameloop instead would reset its clock mid-effect. */
export function SceneCurtain({ covered }: { covered: boolean }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    if (!covered) return;
    const { scene } = get();
    scene.visible = false;
    return () => {
      scene.visible = true;
    };
  }, [covered, get]);
  return null;
}
