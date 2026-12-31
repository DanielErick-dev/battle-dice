"use client";

import type { RefObject } from "react";
import type { Object3D } from "three";
import { FingerFlame } from "../akane/FingerFlame";
import { GoldCoin } from "../auric/GoldCoin";
import type { Acting } from "../core/acting";
import { SnowBreath } from "../fairy/SnowBreath";
import { HandScale } from "../themis/HandScale";
import type { GestureBeats } from "../types";

/** What someone brings out only in their own gesture (their signature clip). */
export function GestureProp({
  gesture,
  ...rest
}: {
  gesture: GestureBeats;
  figure: Object3D;
  /** The figure's height in the world. */
  size: number;
  acting: RefObject<Acting | null>;
}) {
  switch (gesture.kind) {
    case "coin":
      return <GoldCoin beats={gesture} {...rest} />;
    case "fingerFlame":
      return <FingerFlame beats={gesture} {...rest} />;
    case "snowBreath":
      return <SnowBreath beats={gesture} {...rest} />;
    case "handScale":
      return <HandScale beats={gesture} {...rest} />;
  }
}
