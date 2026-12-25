/** The frame held just before an ability's blow lands, the camera leaning in: time stops, then everything breaks loose. */
import type { GameEvent } from "@/game/domain/core/events";
import type { PlaybackTimings } from "@/features/shared/config";
import { nextFxId, withFx, type MatchView } from "../matchView";
import type { PlaybackStep } from "./types";

interface Blow {
  /** The step the blow lands in, counted from the last one when negative. */
  step: number;
  /** How far into that step it lands. */
  afterMs?: number;
}

/** Special abilities and trumps only: a trap or a common card isn't worth stopping the world for. */
function blowOf(event: GameEvent, timings: PlaybackTimings): Blow | null {
  switch (event.type) {
    // Bjorn's shove connects as they start to fly.
    case "playerTrampled":
      return { step: -2 };
    case "arrowsLoosed":
    case "verdictPassed":
      return { step: 1 };
    // Akane's fists hit the ground.
    case "hotBloodBurst":
    case "impetusUnleashed":
      return { step: 0, afterMs: 1000 };
    // The old man, crouched, about to become lightning.
    case "playerMoved":
      return event.dash ? { step: 0, afterMs: timings.dashLaunchMs } : null;
    case "susanooRepelled":
    case "combustionExploded":
    case "supernova":
    case "finalJudgment":
    case "empPulsed":
    case "apocalypseProtocol":
    case "voidApex":
    case "magnumOpus":
    case "apocalypseFallen":
      return { step: 0 };
    default:
      return null;
  }
}

/** `steps` with the held frame slipped in where `event`'s blow lands; untouched when it has none. */
export function withHeldFrame(event: GameEvent, steps: PlaybackStep[], timings: PlaybackTimings): PlaybackStep[] {
  const blow = blowOf(event, timings);
  if (!blow) return steps;
  const at = blow.step < 0 ? steps.length + blow.step : blow.step;
  const struck = steps[at];
  if (!struck) return steps;
  const hold: PlaybackStep = {
    apply: (view) => withFx(view, { held: { id: nextFxId(view.fx.held) } }),
    durationMs: timings.heldFrameMs,
  };
  const release = (view: MatchView) => withFx(view, { held: null });
  const { afterMs = 0 } = blow;
  const around =
    afterMs > 0 && afterMs < struck.durationMs
      ? [
          { apply: struck.apply, durationMs: afterMs },
          hold,
          { apply: release, durationMs: struck.durationMs - afterMs },
        ]
      : [hold, { apply: (view: MatchView) => struck.apply(release(view)), durationMs: struck.durationMs }];
  return [...steps.slice(0, at), ...around, ...steps.slice(at + 1)];
}
