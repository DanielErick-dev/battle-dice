import { LocalGameClient } from "@/game/application/localGameClient";
import type { MatchRecording } from "@/game/application/replayGameClient";

/** Whether today's rules still replay the match to the same winner; a rule changed since may break an old one. */
export function replaysTheSame(recording: MatchRecording, winnerId: string | null): boolean {
  try {
    return LocalGameClient.resume(recording).current.winnerId === winnerId;
  } catch {
    return false;
  }
}
