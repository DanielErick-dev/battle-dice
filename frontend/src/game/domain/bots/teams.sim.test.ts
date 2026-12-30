import { describe, expect, it } from "vitest";
import { applyCommand, createGame } from "../core/engine";
import { alliesOf, isRival, sameSide } from "../core/teams";
import { CLASSIC_BOARD, POWER_TOURNAMENT_BOARD } from "../board/presets";
import { botMove } from "./simpleBot";
import { ABILITIES, drawAbilities } from "./simDraw";
import type { AbilityId } from "../abilities/ability";
import type { GameEvent } from "../core/events";
import type { GameState, Player, PlayerId } from "../core/state";

// A handful of matches in the normal run; MATCHES=1000 BALANCE=1 for a real sample with its win rates.
const MATCHES = Number(process.env.MATCHES ?? 24);
/** First match of the sample, to split a big one over several runs. */
const FROM = Number(process.env.FROM ?? 0);
const MOVE_CAP = 6000;
/** Teams × players each: duos, trios, and three duos. */
const FORMATS = [
  { teams: 2, size: 2 },
  { teams: 2, size: 3 },
  { teams: 3, size: 2 },
] as const;

/** Losses a teammate's command could only cause by striking them. */
function losses(before: Player, after: Player): string[] {
  const lost = [
    after.skipTurns > before.skipTurns && "skipTurns",
    after.energy < before.energy && "energy",
    after.hand.length < before.hand.length && "hand",
    after.position < before.position && "position",
    after.burning > before.burning && "burning",
    after.silencedTurns > before.silencedTurns && "silenced",
    after.reversedRolls > before.reversedRolls && "reversedRolls",
    after.justiceMarks > before.justiceMarks && "justiceMarks",
    after.containedRolls > before.containedRolls && "containedRolls",
    after.corrupted > before.corrupted && "corrupted",
    after.emp > before.emp && "emp",
    after.moveDebt > before.moveDebt && "moveDebt",
    after.abilityCharge < before.abilityCharge && "abilityCharge",
    after.chargeHeld > before.chargeHeld && "chargeHeld",
    after.voidBound !== null && before.voidBound === null && "voidBound",
    after.charm !== null && before.charm === null && "charm",
    after.soakedBy !== null && before.soakedBy === null && "soakedBy",
    after.prophecy !== null && before.prophecy === null && "prophecy",
    after.hand.some((card) => card.scroll) && !before.hand.some((card) => card.scroll) && "scroll",
    after.hand.filter((card) => card.poisoned).length > before.hand.filter((card) => card.poisoned).length && "poison",
    after.hand.filter((card) => card.bluffedBy).length > before.hand.filter((card) => card.bluffedBy).length && "bluff",
  ];
  return lost.filter((name) => name !== false);
}

/** Moved by a teammate's card (the shove, Blind Justice), the board itself may bite: that isn't friendly fire. */
const WALKED_BY_TEAMMATE = ["friendlyShove", "blindJustice"];
/** Two of one team charmed by the same Enchantress: her Love Shield turns the attack of one onto the other. */
const TURNED = "loveShieldStruck";

/** Going off as a rival's turn starts, at the end of the command: the rival's doing, not the actor's. */
const OF_NEXT_TURN = ["leviathanLeapt", "memoryOverload"];

/** A rival made to dance or to play a card still strikes whoever they play against, the puppeteer's team included. */
const PUPPETEERED = ["crimsonBallDanced", "handSpasm"];

/** What `actor`'s command cost their teammates, told as "event list → what was lost". */
function friendlyFire(before: GameState, after: GameState, actor: PlayerId, events: readonly GameEvent[]): string[] {
  if (events.some(({ type }) => type === TURNED || PUPPETEERED.includes(type))) return [];
  if (events.some((event) => event.type === "cardPlayed" && WALKED_BY_TEAMMATE.includes(event.card.cardId))) return [];
  return alliesOf(before.players, actor).flatMap((ally) => {
    const now = after.players.find(({ id }) => id === ally.id);
    const struckByRival = events.some(
      (event) =>
        isRivalBeasts(before.players, ally.id, event) ||
        (OF_NEXT_TURN.includes(event.type) && "playerId" in event && isRival(before.players, ally.id, event.playerId)),
    );
    // Their own turn starting or being skipped is not the actor's doing.
    if (
      !now ||
      struckByRival ||
      events.some(
        (event) => /^turn(Changed|Skipped)$/.test(event.type) && "playerId" in event && event.playerId === ally.id,
      )
    )
      return [];
    const lost = losses(ally, now);
    return lost.length > 0 ? [`${events.map(({ type }) => type).join(",")} → ${ally.ability}: ${lost.join(",")}`] : [];
  });
}

/** A rival Morwen's beasts strike on their own time, whoever's turn it is. */
function isRivalBeasts(players: readonly Player[], allyId: PlayerId, event: GameEvent): boolean {
  switch (event.type) {
    case "wolfBit":
      return isRival(players, allyId, event.by);
    case "webTugged":
    case "webYanked":
    case "frogSwallowed":
    case "frogSpat":
      return isRival(players, allyId, event.owner);
    default:
      return false;
  }
}

/** Events that name who struck (`by`, `owner`, `from`) never pair two of one team. */
const HARMFUL =
  /pushed|trampled|specterStruck|pocketPicked|skipTurnGained|ignited|charmed|stolen|scorched|broken|breezeStolen|soaked|toll|Shattered|corruptedInjected|contractSigned|cardBlocked|voidRollTaken|snowDrained|whirlpool|wolfBit|frogSwallowed/i;

function struckTeammate(players: readonly Player[], event: GameEvent): boolean {
  if (!HARMFUL.test(event.type)) return false;
  const named = Object.entries(event).filter(([key]) =>
    ["playerId", "by", "owner", "from", "targetId", "victimId"].includes(key),
  );
  const ids = [...new Set(named.map(([, value]) => value as PlayerId))];
  const people = ids.map((id) => players.find((player) => player.id === id)).filter((player) => player !== undefined);
  return people.some((a, index) => people.slice(index + 1).some((b) => sameSide(a, b)));
}

function playMatch(match: number) {
  const { teams, size } = FORMATS[match % FORMATS.length]!;
  const board = match % 2 === 0 ? POWER_TOURNAMENT_BOARD : CLASSIC_BOARD;
  const picks = drawAbilities(match, teams * size);
  // Seats arrive team by team, as a lobby may hand them: createGame has to alternate them.
  const seats = picks.map((ability, seat) => ({
    id: `p${seat}`,
    name: ability,
    ability,
    team: Math.floor(seat / size),
  }));
  let state = createGame(board, seats, { seed: 5000 + match });
  const fire: string[] = [];
  const turned: string[] = [];
  let used = 0;
  for (let move = 0; move < MOVE_CAP && state.status !== "finished"; move++) {
    const command = state.players.map((player) => botMove(state, player.id)).find((next) => next !== null);
    if (!command || !("playerId" in command)) break;
    const result = applyCommand(state, command);
    fire.push(...friendlyFire(state, result.state, command.playerId, result.events));
    if (!result.events.some(({ type }) => type === TURNED)) {
      turned.push(
        ...result.events.filter((event) => struckTeammate(state.players, event)).map((event) => JSON.stringify(event)),
      );
    }
    used += result.events.filter(
      (e) =>
        e.type === "breathShared" ||
        e.type === "battleCried" ||
        (e.type === "cardPlayed" && e.card.cardId === "friendlyShove"),
    ).length;
    state = result.state;
  }
  return { state, picks, fire, turned, used, teams, size };
}

describe("team matches between bots", () => {
  it(
    "end with one team winning, alternate the teams' turns and never strike a teammate",
    { timeout: 30 * 60_000 },
    () => {
      const played = new Map<AbilityId, number>();
      const won = new Map<AbilityId, number>();
      const fire: string[] = [];
      let allyCards = 0;
      for (let match = FROM; match < FROM + MATCHES; match++) {
        const { state, picks, used, teams, size, ...found } = playMatch(match);
        const winner = state.players.find((player) => player.id === state.winnerId);
        expect(winner, `match ${match} has no winner`).toBeDefined();
        const order = state.players.map(({ team }) => team);
        expect(order).toEqual(Array.from({ length: teams * size }, (_, seat) => seat % teams));
        fire.push(...found.fire.map((line) => `#${match} ${line}`), ...found.turned.map((line) => `#${match} ${line}`));
        allyCards += used;
        for (const ability of picks) played.set(ability, (played.get(ability) ?? 0) + 1);
        // By the team they were drawn into, not by who they ended as: Seraphiel's ability changes when he falls.
        for (const [seat, ability] of picks.entries()) {
          if (Math.floor(seat / size) === winner?.team) won.set(ability, (won.get(ability) ?? 0) + 1);
        }
      }
      if (process.env.BALANCE === "1") {
        console.table(
          ABILITIES.map((ability) => ({
            ability,
            matches: played.get(ability) ?? 0,
            teamWinRate: `${(((won.get(ability) ?? 0) / (played.get(ability) ?? 1)) * 100).toFixed(1)}%`,
          })).sort((a, b) => parseFloat(b.teamWinRate) - parseFloat(a.teamWinRate)),
        );
        console.log(`${MATCHES} partidas em times; cartas de aliado jogadas: ${allyCards}`);
      }
      expect(fire).toEqual([]);
    },
  );
});
