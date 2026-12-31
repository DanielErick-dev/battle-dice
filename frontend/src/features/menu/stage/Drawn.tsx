import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

/** The first frame compiles everything's shaders and may take seconds; from the next one on it runs. */
const FRAMES = 2;

/** Mounted beside a scene, calls `onDrawn` (keep it stable) once that scene has been drawn. */
export function Drawn({ onDrawn }: { onDrawn: () => void }) {
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === FRAMES + 1) onDrawn();
  });
  return null;
}
