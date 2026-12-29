import { describe, it } from "vitest";
import { applyCommand, createGame } from "../core/engine";
import { POWER_TOURNAMENT_BOARD } from "../board/presets";
import { botMove } from "./simpleBot";
import { drawAbilities } from "./simDraw";
import type { AbilityId } from "../abilities/ability";
import type { GameState } from "../core/state";

// Off in the normal test run: `npm run balance` (MATCHES=300 PLAYERS=4 to change the sample, FOCUS for one kit).
const RUN = process.env.BALANCE === "1";
const MATCHES = Number(process.env.MATCHES ?? 200);
const PLAYERS = Number(process.env.PLAYERS ?? 4);
/** FOCUS=beastCall seats that kit in every match. */
const FOCUS = process.env.FOCUS as AbilityId | undefined;
/** First match of the sample, to split a big one over several runs. */
const FROM = Number(process.env.FROM ?? 0);
const MOVE_CAP = 6000;

/** Bots only, on the Power Tournament: who wins how often, per ability (seat order shuffled by the seed). */
describe.runIf(RUN)("balance simulation", () => {
  it("prints each ability's win rate", { timeout: 30 * 60_000 }, () => {
    const played = new Map<AbilityId, number>();
    const won = new Map<AbilityId, number>();
    const used = new Map<AbilityId, number>();
    let unfinished = 0;
    for (let match = FROM; match < FROM + MATCHES; match++) {
      const drawn = drawAbilities(match, PLAYERS);
      const seat = match % PLAYERS;
      const picks = FOCUS && !drawn.includes(FOCUS) ? drawn.with(seat, FOCUS) : drawn;
      const players = picks.map((ability, seat) => ({ id: `p${seat}`, name: ability, ability }));
      let state: GameState = createGame(POWER_TOURNAMENT_BOARD, players, { seed: 1000 + match });
      for (let move = 0; move < MOVE_CAP && state.status !== "finished"; move++) {
        const command = state.players.map((player) => botMove(state, player.id)).find((next) => next !== null);
        if (!command) break;
        const result = applyCommand(state, command);
        for (const event of result.events) {
          if (event.type === "abilityUsed") used.set(event.ability, (used.get(event.ability) ?? 0) + 1);
        }
        state = result.state;
      }
      picks.forEach((ability) => played.set(ability, (played.get(ability) ?? 0) + 1));
      // By seat, not by the winner's ability: Seraphiel's changes when he falls.
      const winner = picks[state.players.findIndex((player) => player.id === state.winnerId)];
      if (winner) won.set(winner, (won.get(winner) ?? 0) + 1);
      else unfinished += 1;
    }
    const table = [...played.entries()]
      .map(([ability, count]) => ({
        ability,
        matches: count,
        winRate: `${(((won.get(ability) ?? 0) / count) * 100).toFixed(1)}%`,
        // Zero here means the bot never fires the kit: a bot gap, not a weak kit.
        usesPerMatch: ((used.get(ability) ?? 0) / count).toFixed(1),
      }))
      .sort((a, b) => parseFloat(b.winRate) - parseFloat(a.winRate));
    console.table(table);
    console.log(
      `${MATCHES} partidas de ${PLAYERS}; esperado ~${(100 / PLAYERS).toFixed(1)}% cada; sem vencedor: ${unfinished}`,
    );
  });
});
