"use client";

import { useFrame } from "@react-three/fiber";
import { useState, type ReactNode } from "react";
import { useAge } from "./useAge";

/** Mounts what it holds `seconds` after itself. */
export function After({ seconds, children }: { seconds: number; children: ReactNode }) {
  const age = useAge();
  const [due, setDue] = useState(seconds === 0);
  useFrame(({ clock }) => {
    if (!due && age(clock.elapsedTime) >= seconds) setDue(true);
  });
  return due && children;
}
