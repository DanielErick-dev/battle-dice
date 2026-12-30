/** Taken by Morwen's wolf: knocked onto their back, dragged by the leg in tugs, then back on their feet. */
import type { Vec3 } from "@/features/shared/board/boardLayout";
import { BEAST_MS, JAWS_HEIGHT, LET_GO_SECONDS, tugAt } from "@/features/characters/morwen/beastTiming";
import { easeInOut } from "./motion";

export interface MaulSignal {
  /** The bite's own id: a new one starts it over. */
  id: number;
  /** The way they are dragged (unit, on the ground); the wolf is on that side. */
  way: Vec3;
}

export interface Maul {
  id: number;
  stage: "caught" | "down" | "rising" | "over";
  since: number;
  way: Vec3;
  /** When they were last seen moving. */
  movedAt: number;
}

interface MaulStep {
  maul: Maul | null;
  offset: Vec3;
  /** Tipped onto their back (radians, negative). */
  pitch: number;
  /** Rolling from shoulder to shoulder as they are wrenched along. */
  roll: number;
}

const LUNGE_SECONDS = BEAST_MS.lunge / 1000;
const FALL_SECONDS = 0.32;
const RISE_SECONDS = 0.8;
/** Past flat: the leg is up in the jaws, the shoulders on the ground. */
const ON_THEIR_BACK = -1.72;
const ROLL = 0.16;
const UPRIGHT = { offset: [0, 0, 0] as Vec3, pitch: 0, roll: 0 };

/** Steps the mauling by the clock; `moving` says whether the figure is being dragged this frame. */
export function stepMaul(maul: Maul | null, signal: MaulSignal | null, moving: boolean, now: number): MaulStep {
  if (signal && signal.id !== maul?.id) maul = { ...signal, stage: "caught", since: now, movedAt: now };
  // The act was replaced while they were still down: they get up all the same.
  else if (!signal && maul && (maul.stage === "caught" || maul.stage === "over")) maul = null;
  if (!maul) return { maul, ...UPRIGHT };

  if (moving) maul = { ...maul, movedAt: now };
  if (maul.stage === "caught" && now - maul.since >= LUNGE_SECONDS)
    maul = { ...maul, stage: "down", since: maul.since + LUNGE_SECONDS, movedAt: now };
  if (maul.stage === "down" && now - Math.max(maul.movedAt, maul.since + FALL_SECONDS) >= LET_GO_SECONDS)
    maul = { ...maul, stage: "rising", since: now };
  if (maul.stage === "rising" && now - maul.since >= RISE_SECONDS) maul = { ...maul, stage: "over" };

  const elapsed = now - maul.since;
  switch (maul.stage) {
    case "caught":
    case "over":
      return { maul, ...UPRIGHT };
    case "down": {
      const fallen = Math.min(1, elapsed / FALL_SECONDS) ** 2;
      const tug = tugAt(elapsed) * fallen;
      return {
        maul,
        offset: [maul.way[0] * tug, JAWS_HEIGHT * fallen, maul.way[2] * tug],
        pitch: ON_THEIR_BACK * fallen,
        roll: Math.sin(elapsed * 9) * ROLL * fallen,
      };
    }
    case "rising": {
      const left = 1 - easeInOut(Math.min(1, elapsed / RISE_SECONDS));
      return { maul, offset: [0, JAWS_HEIGHT * left ** 2, 0], pitch: ON_THEIR_BACK * left, roll: 0 };
    }
  }
}

export function isDown(maul: Maul | null): boolean {
  return maul?.stage === "down" || maul?.stage === "rising";
}
