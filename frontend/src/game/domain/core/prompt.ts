import type { PlayerId } from "./ids";

type Asked = { playerId: PlayerId } | null;

/** The questions that stop a match until someone answers, as the state and the screen's view of it both keep them. */
export interface Prompts {
  pendingDiscard: Asked;
  pendingWard: Asked;
  pendingGrace: Asked;
  pendingBluff: Asked;
  pendingOmen: Asked;
  pendingRaid: { owner: PlayerId } | null;
}

/** Whoever the open question waits on, or null when none is open. */
export function promptedPlayer(state: Prompts): PlayerId | null {
  return (
    state.pendingDiscard?.playerId ??
    state.pendingWard?.playerId ??
    state.pendingGrace?.playerId ??
    state.pendingBluff?.playerId ??
    state.pendingOmen?.playerId ??
    state.pendingRaid?.owner ??
    null
  );
}
