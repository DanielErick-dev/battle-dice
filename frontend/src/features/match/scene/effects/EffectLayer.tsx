"use client";

import { Suspense, type ComponentType } from "react";
import { WarmGroup } from "../WarmGroup";
import type { BoardFx } from "./types";

/** Each effect apart, so one whose models are still loading never blanks the scene; new shaders warm up out of sight. */
export function EffectLayer({ effects, fx }: { effects: readonly ComponentType<{ fx: BoardFx }>[]; fx: BoardFx }) {
  return effects.map((Effect, index) => (
    <Suspense key={index} fallback={null}>
      <WarmGroup>
        <Effect fx={fx} />
      </WarmGroup>
    </Suspense>
  ));
}
