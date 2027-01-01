// Morwen's ability, her turn's clock and the answers to the questions her magic asks.

import { GameRuleError, type GameErrorCode } from "../../core/errors";
import { playerIn, type Draft } from "../../core/draft";
import { resolveLanding } from "../../board/landing";
import { charmOnLanding } from "../enchantress/charm";
import type { GameState, Player, PlayerId } from "../../core/state";
import type { AbilityChoice } from "../../core/commands";
import { beastsOf, huntable, onMainPath, patchMorwen } from "./beasts";
import { pinDoll } from "./doll";
import {
  askDouse,
  bidFarewell,
  callFrogs,
  douseFrogs,
  freeLilies,
  frogRoom,
  payToll,
  pondsOf,
  spitOut,
  swallow,
  tickFrogs,
  type Ponds,
} from "./frog";
import { callSpider, tickSpider, tugWebs } from "./spider";
import { callWolf, retargetWolves } from "./wolf";
import { BEASTS, type BeastKind, type Frog, type Omen, type OmenAnswer } from "./types";

type Table = Ponds & Pick<GameState, "players">;

/** The beasts she could call now: only from the main path, and those that hunt need someone out there. */
export function callable(table: Table, playerId: PlayerId): BeastKind[] {
  const { board, players, beasts } = table;
  const her = players.find((player) => player.id === playerId);
  if (!her || !onMainPath(board, her)) return [];
  return BEASTS.filter((kind) =>
    kind === "frog"
      ? frogRoom(beasts, playerId) > 0 && freeLilies(table).length > 0
      : huntable(board, players, playerId).length > 0,
  );
}

export function beastCallBlocker(table: Table, player: Player): GameErrorCode | null {
  if (!onMainPath(table.board, player)) return "BEASTS_STAY_OUT";
  return callable(table, player.id).length > 0 ? null : "NO_PREY";
}

export function callBeast(draft: Draft, playerId: PlayerId, { beast, targetIds, frogTiles }: AbilityChoice): void {
  const table = { ...pondsOf(draft), players: draft.players };
  if (!beast || !callable(table, playerId).includes(beast)) throw new GameRuleError("INVALID_BEAST");
  if (beast === "wolf") callWolf(draft, playerId, "grown");
  else if (beast === "spider") callSpider(draft, playerId, targetIds);
  else callFrogs(draft, playerId, frogTiles);
  const { doll } = playerIn(draft, playerId).morwen;
  if (doll === 0) return;
  patchMorwen(draft, playerId, { doll: doll - 1 });
  if (doll === 1) draft.events.push({ type: "dollReturned", playerId });
}

/** `playerId`'s turn starts: out of the frog they were in, and a round gone by for everything of theirs out there. */
export function tickMorwen(draft: Draft, playerId: PlayerId): void {
  spitOut(draft, playerId);
  const { moon, cling } = playerIn(draft, playerId).morwen;
  if (moon > 0) {
    patchMorwen(draft, playerId, { moon: moon - 1 });
    if (moon === 1) draft.events.push({ type: "crimsonMoonSet", playerId });
  }
  if (cling) {
    patchMorwen(draft, playerId, { cling: cling.rounds > 1 ? { ...cling, rounds: cling.rounds - 1 } : null });
    if (cling.rounds <= 1) draft.events.push({ type: "clingEnded", playerId });
  }
  for (const wolf of beastsOf(draft.beasts, playerId, "wolf")) {
    if (wolf.roundsLeft === null) continue;
    draft.beasts = draft.beasts.flatMap((beast) => {
      if (beast.id !== wolf.id) return [beast];
      return wolf.roundsLeft === 1 ? [] : [{ ...wolf, roundsLeft: (wolf.roundsLeft ?? 0) - 1 }];
    });
    if (wolf.roundsLeft === 1) {
      draft.events.push({ type: "beastLeft", owner: playerId, beastId: wolf.id, beast: "wolf" });
    }
  }
  for (const spider of beastsOf(draft.beasts, playerId, "spider")) tickSpider(draft, spider);
  // Whoever went back until now belongs to the round just counted.
  draft.wentBack = undefined;
  tickFrogs(draft, playerId);
  tugWebs(draft);
  retargetWolves(draft);
}

/** What was asked, answered; the dice are the roll's own business (see rollDice). */
export function answerOmen(draft: Draft, omen: Omen, answer: OmenAnswer): void {
  const { playerId } = omen;
  switch (omen.kind) {
    case "doll": {
      const taken = answer.targetId !== undefined && pinDoll(draft, playerId, omen.tile, answer.targetId);
      const dry = taken && omen.harm === "water";
      if (taken && !dry) charmOnLanding(draft, playerId);
      else resolveLanding(draft, playerId, omen.tile, { dollAsked: true, dry });
      return;
    }
    case "toll": {
      const frog = draft.beasts.find((beast): beast is Frog => beast.id === omen.beastId && beast.kind === "frog");
      if (!frog) return;
      if (answer.pay) payToll(draft, playerId, frog, omen.rest);
      else swallow(draft, playerId, frog);
      return;
    }
    case "farewell":
      bidFarewell(draft, omen.beastIds, answer.beastId);
      askDouse(draft, playerId);
      return;
    case "douse":
      if (answer.pay) douseFrogs(draft, playerId, omen.beastIds, omen.cost);
      return;
    case "dice":
      return;
  }
}
