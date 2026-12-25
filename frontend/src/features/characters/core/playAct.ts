import type { RefObject } from "react";
import type { CharacterClip } from "..";
import { CLIP_PLAYBACK } from "./clipPlayback";

/** A clip asked for by name (the animation viewer, an emote); a new `id` plays the same one again. */
export interface Act {
  id: number;
  clip: CharacterClip;
}

/** Long enough for a frame to see the pause: the model only starts a clip again after showing another. */
const RESTART_MS = 80;

/** Plays a clip over whatever the figure does, then calls `rest`; a loop goes on, unless `oneRound`. Returns a cancel. */
export function playAct(
  clip: RefObject<CharacterClip>,
  wanted: CharacterClip,
  seconds: number | undefined,
  rest: () => void,
  oneRound = false,
): () => void {
  if (seconds === undefined) return () => {};
  const again = clip.current === wanted;
  const start = () => (clip.current = wanted);
  if (again) clip.current = "idle";
  else start();
  const delay = again ? RESTART_MS : 0;
  const timers = [
    ...(again ? [window.setTimeout(start, delay)] : []),
    ...(CLIP_PLAYBACK[wanted].once || oneRound
      ? [window.setTimeout(rest, delay + (seconds / CLIP_PLAYBACK[wanted].speed) * 1000)]
      : []),
  ];
  return () => timers.forEach((timer) => window.clearTimeout(timer));
}
