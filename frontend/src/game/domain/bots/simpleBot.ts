import { alliesOf, rivalsOf } from "../core/teams";
import { raidPiles } from "../characters/alchemist/condenser";
import { isAbilityReady } from "../abilities/charge";
import { isOverloaded } from "../characters/alva/systems";
import { isReactive } from "../abilities/ability";
import { CARD_CATALOG, DIVINE_CARDS, rarityLevel, type CardId } from "../cards/catalog";
import { applyCommand } from "../core/engine";
import type { AbilityChoice, GameCommand } from "../core/commands";
import type { GameState, Player, PlayerId } from "../core/state";
import { TIMED_BLESSINGS } from "../board/blessings";
import { INK_MAX, PROPHECY_CLAUSES } from "../characters/scribe/prophecy";
import type { RouletteColour } from "../characters/jester/types";
import type { Clause } from "../characters/scribe/types";

/** Clauses that can all come true together: a quick die, a card played, walking near someone. */
const BOT_CLAUSES: readonly Clause[] = ["hasty", "restless", "approach", "ambition"];
import { SCROLL_BREAK_ENERGY } from "../characters/scribe/contract";
import { FLAME_TILES, flammableTiles } from "../characters/kage/flames";
import { frozenTiles } from "../characters/fairy/winter";
import { wallableTiles } from "../characters/tenzai/elements";
import { wolfFood, wolvesAfter } from "../characters/morwen/wolf";
import { freeLilies, FROG_FOOD, frogRoom } from "../characters/morwen/frog";
import { webPairs } from "../characters/morwen/spider";
import { shapes, whistleOptions } from "../characters/morwen/cards";
import { huntable, refusesFood } from "../characters/morwen/beasts";
import type { BeastKind, PendingOmen } from "../characters/morwen/types";
import type { Board, TileId } from "../board/types";
import { deadOf, NIGHT_STEP } from "../characters/necromancer/dead";
import { COLOSSUS_DEAD, NIGHT_ROUNDS, swapBodies } from "../characters/necromancer/cards";
import type { Undead } from "../characters/necromancer/types";
import { looseCards } from "../cards/hand";
import { ELEMENTS, type Element } from "../characters/tenzai/types";
import { isHarm } from "../characters/zarek/void";
import { harmGround, spellGround } from "../characters/zarek/ground";

import { BALL_REACH } from "../characters/enchantress/ball";
import { rouletteVictims } from "../characters/jester/cards";
import { charmedBy } from "../characters/enchantress/charm";
import type { DanceStep } from "../characters/enchantress/types";
import { getTile, pathReached } from "../board/board";
import { sameSpace } from "../board/reach";
import { pushPath, walkPath } from "../board/paths";
import { aimWard } from "../core/playerStatus";

type Choice = AbilityChoice;

const BODY_GAIN = 4;
/** Energy it wants left after tearing the fire off its frogs. */
const DOUSE_SPARE = 2;
/** What the Night must be worth: about what three rounds of rolls walk, and a little more. */
const NIGHT_GAIN = 16;

/** Answers prompts, plays its rarest working card, uses its ability with the plainest choice, then rolls; else null. */
export function botMove(state: GameState, playerId: PlayerId): GameCommand | null {
  if (state.status === "finished") return null;
  const prompt = answerPrompt(state, playerId);
  if (prompt !== undefined) return prompt;
  if (
    state.pendingDiscard ||
    state.pendingWard ||
    state.pendingGrace ||
    state.pendingRaid ||
    state.pendingBluff ||
    state.pendingOmen
  ) {
    return null;
  }
  const me = state.players[state.currentPlayerIndex];
  if (!me || me.id !== playerId) return null;
  return (
    purge(state, me) ??
    feedWolves(state, me) ??
    breakScroll(state, me) ??
    echo(state, me) ??
    prophesy(state, me) ??
    playCard(state, me) ??
    activateIfReady(state, me) ??
    fireStolen(state, me) ??
    placeHeld(state, me) ??
    floodTile(state, me) ?? { type: "rollDice", playerId }
  );
}

/** The bot's answer to a prompt waiting on it; undefined when none is (null: one waits on someone else). */
function answerPrompt(state: GameState, playerId: PlayerId): GameCommand | null | undefined {
  const { pendingDiscard, pendingWard, pendingGrace, pendingRaid, pendingBluff, pendingOmen } = state;
  if (pendingDiscard?.playerId === playerId) {
    const me = playerOf(state, playerId);
    // A Sealed Scroll can't be thrown away.
    const cheapest = [...me.hand, pendingDiscard.drawn]
      .filter((card) => !card.scroll)
      .sort((a, b) => rarityLevel(a.cardId) - rarityLevel(b.cardId))[0];
    return cheapest ? { type: "discardCard", playerId, cardUid: cheapest.uid } : null;
  }
  if (pendingBluff?.playerId === playerId) {
    const [cheapest] = looseCards(playerOf(state, playerId).hand).sort(
      (a, b) => rarityLevel(a.cardId) - rarityLevel(b.cardId),
    );
    return cheapest ? { type: "payBluff", playerId, cardUid: cheapest.uid } : null;
  }
  if (pendingOmen?.playerId === playerId) return answerOmen(state, pendingOmen);
  if (pendingWard?.playerId === playerId) return { type: "answerWard", playerId, use: true };
  if (pendingGrace?.playerId === playerId) {
    return pendingGrace.offer === "blessing"
      ? { type: "chooseGrace", playerId, blessing: "wings" }
      : { type: "chooseGrace", playerId, cardId: DIVINE_CARDS[0] };
  }
  if (pendingRaid?.owner === playerId) {
    // The rarest cards on offer.
    const { offered, picks } = raidPiles(state.players, pendingRaid);
    const best = offered
      .map(({ card }) => card)
      .sort((a, b) => rarityLevel(b.cardId) - rarityLevel(a.cardId))
      .slice(0, picks);
    return { type: "raidGraveyard", playerId, cardUids: best.map((card) => card.uid) };
  }
  return undefined;
}

/** The doll goes to the leader, the frog is paid, the older one leaves and the higher die counts. */
function answerOmen(state: GameState, omen: PendingOmen): GameCommand {
  const answer = { type: "answerOmen", playerId: omen.playerId } as const;
  switch (omen.kind) {
    case "doll": {
      const targets = state.players.filter(({ id }) => omen.targetIds.includes(id));
      const open = targets.filter((player) => !aimWard(player) && !player.shielded);
      return { ...answer, targetId: furthest(state.board, open.length > 0 ? open : targets)?.id };
    }
    case "toll":
      return { ...answer, pay: playerOf(state, omen.playerId).energy >= FROG_FOOD };
    case "farewell":
      return { ...answer, beastId: omen.beastIds[0] };
    case "douse":
      // Not with its last energy: a card is worth more than a frog then.
      return { ...answer, pay: playerOf(state, omen.playerId).energy >= omen.cost + DOUSE_SPARE };
    case "dice":
      return { ...answer, value: Math.max(...omen.dice) };
  }
}

/** Hunted, it buys the bite off while it still has the energy for a card after. */
function feedWolves(state: GameState, me: Player): GameCommand | null {
  for (const wolf of wolvesAfter(state.beasts, me.id)) {
    if (wolf.fed || refusesFood(state.players, wolf) || me.energy < wolfFood(wolf) + 1) continue;
    const command: GameCommand = { type: "feedBeast", playerId: me.id, beastId: wolf.id };
    if (accepted(state, command)) return command;
  }
  return null;
}

/** Morwen's calls, best first: a wolf while there is none, frogs ahead of the pack, then the web. */
function beastCalls(state: GameState, me: Player): Choice[] {
  const { board, players, beasts } = state;
  const prey = huntable(board, players, me.id);
  const mine = (kind: BeastKind) => beasts.filter((beast) => beast.owner === me.id && beast.kind === kind).length;
  const last = prey.at(-1);
  const lilies = freeLilies(state);
  const ahead = lilies.filter((tile) => last && tile > progress(board, last));
  const frogTiles = [...ahead, ...lilies.filter((tile) => !ahead.includes(tile))].slice(0, frogRoom(beasts, me.id));
  const pair = webPairs(board, players, me.id)[0]?.map(({ id }) => id);
  const calls: Record<BeastKind, Choice> = {
    wolf: { beast: "wolf" },
    frog: { beast: "frog", frogTiles },
    spider: { beast: "spider", targetIds: pair ?? prey.slice(0, 1).map(({ id }) => id) },
  };
  const order: BeastKind[] = ["wolf", "frog", "spider"];
  return order.sort((a, b) => mine(a) - mine(b)).map((kind) => calls[kind]);
}

/** Seraphiel's Echo doubles the first of his blessings, else his first heaven card. */
function echo(state: GameState, me: Player): GameCommand | null {
  if (!me.seraph.echo) return null;
  const blessing = me.blessings[0]?.kind;
  const card = me.hand.find((held) => DIVINE_CARDS.includes(held.cardId));
  const command: GameCommand = blessing
    ? { type: "echoBlessing", playerId: me.id, blessing }
    : { type: "echoBlessing", playerId: me.id, cardUid: card?.uid };
  return accepted(state, command) ? command : null;
}

/** A Sealed Scroll in hand is torn up as soon as there's the energy for it. */
function breakScroll(state: GameState, me: Player): GameCommand | null {
  const scroll = me.hand.find((card) => card.scroll);
  if (!scroll || me.energy < SCROLL_BREAK_ENERGY) return null;
  const command: GameCommand = { type: "breakScroll", playerId: me.id, cardUid: scroll.uid };
  return accepted(state, command) ? command : null;
}

/** Full ink: a prophecy on the leader that bets on a quick die and a card played. */
function prophesy(state: GameState, me: Player): GameCommand | null {
  const leader = leadingOpponent(state, me.id);
  if (!leader || me.scribe.ink < INK_MAX) return null;
  const command: GameCommand = {
    type: "writeProphecy",
    playerId: me.id,
    targetId: leader.id,
    clauses: BOT_CLAUSES.slice(0, PROPHECY_CLAUSES),
  };
  return accepted(state, command) ? command : null;
}

/** Clears Unidade Alva's spyware while the hand is heavy enough for her Overload, giving up its commonest card. */
function purge(state: GameState, me: Player): GameCommand | null {
  if (me.corrupted === 0 || !isOverloaded(me)) return null;
  const [cheapest] = looseCards(me.hand).sort((a, b) => rarityLevel(a.cardId) - rarityLevel(b.cardId));
  if (!cheapest) return null;
  const command: GameCommand = { type: "purgeCorrupted", playerId: me.id, cardUid: cheapest.uid };
  return accepted(state, command) ? command : null;
}

function playCard(state: GameState, me: Player): GameCommand | null {
  const rivals = opponentsByLead(state, me.id);
  const ally = furthest(state.board, alliesOf(state.players, me.id));
  const byRarity = [...me.hand].sort((a, b) => rarityLevel(b.cardId) - rarityLevel(a.cardId));
  for (const card of byRarity) {
    if (wastesTheDead(state, me, card.cardId)) continue;
    const sacrifices = CARD_CATALOG[card.cardId].sacrifices ?? 0;
    const { targetsAlly, targetsOpponent, clauses = 0 } = CARD_CATALOG[card.cardId];
    const targets = targetsAlly ? [ally] : targetsOpponent ? rivals : [null];
    const [stirred] = card.cardId === "whistle" ? whistleOptions(state, me.id) : [];
    // A bound rival tows the spider for free; otherwise the shape that gets furthest.
    const able = card.cardId === "metamorphosis" ? shapes(state, me.id) : [];
    const form = (["spider", "frog", "wolf"] as const).find((shape) => able.includes(shape));
    // Most cards ask for no element: one pass is enough.
    const elements = card.cardId === "elementalExchange" ? ELEMENTS : ELEMENTS.slice(0, 1);
    const command = (target: Player | null, element: Element): GameCommand => ({
      type: "playCard",
      playerId: me.id,
      cardUid: card.uid,
      ...(target && { targetId: target.id }),
      ...(stirred && { beastId: stirred.beast.id, targetId: stirred.targets[0]?.id }),
      ...(card.cardId === "bodySwap" && { beastId: bestBody(state, me)?.id }),
      ...(form && { form }),
      value: 6,
      element,
      colour: betterColour(state, me),
      // More clauses on a prophecy of its own: those it hasn't got yet.
      clauses: BOT_CLAUSES.filter((clause) => !target?.prophecy?.clauses.includes(clause)).slice(0, clauses),
      blessings: TIMED_BLESSINGS.slice(0, CARD_CATALOG[card.cardId].blessingPicks ?? 0),
      dance: botDance(state, me, CARD_CATALOG[card.cardId].danceReach ?? 0, dancersOf(state, me)),
      ...(sacrifices > 0 && {
        sacrificeUids: me.hand
          .filter((other) => other.uid !== card.uid)
          .slice(0, sacrifices)
          .map((other) => other.uid),
      }),
    });
    for (const target of targets) {
      for (const element of elements) {
        const move = command(target, element);
        if (accepted(state, move)) return move;
      }
    }
  }
  return null;
}

/** The skeleton furthest along he could wake up in, when it takes him at least a die's worth ahead. */
function bestBody(state: GameState, me: Player): Undead | null {
  const [best] = swapBodies(state, me).sort((a, b) => b.tile - a.tile);
  return best && best.tile - me.position >= BODY_GAIN ? best : null;
}

/** A body further back, a Colossus made of those ahead of him or a Night that wouldn't catch him up: better kept. */
function wastesTheDead(state: GameState, me: Player, cardId: CardId): boolean {
  const at = progress(state.board, me);
  const mine = deadOf(state.dead, me.id);
  if (cardId === "bodySwap") return bestBody(state, me) === null;
  if (cardId === "boneColossus") return mine.filter(({ tile }) => tile <= at).length < COLOSSUS_DEAD;
  if (cardId === "nightOfTheDead") return !mine.some(({ tile }) => tile + NIGHT_ROUNDS * NIGHT_STEP > at + NIGHT_GAIN);
  return false;
}

/** Half the time either colour comes up: the one with more opponents standing on it. */
function betterColour({ board, players }: GameState, me: Player): RouletteColour {
  const hit = (colour: RouletteColour) => rouletteVictims(board, players, me.id, colour).length;
  return hit("black") > hit("red") ? "black" : "red";
}

function activateIfReady(state: GameState, me: Player): GameCommand | null {
  if (!me.ability || isReactive(me.ability) || !isAbilityReady(me)) return null;
  for (const choice of choices(state, me)) {
    const command: GameCommand = { type: "activateAbility", playerId: me.id, ...choice };
    if (accepted(state, command)) return command;
  }
  return null;
}

/** The Warden fires what he stole as soon as it goes off; a pair, fused. */
function fireStolen(state: GameState, me: Player): GameCommand | null {
  const { stolen } = me.warden;
  for (const [slot] of stolen.entries()) {
    for (const fuse of [true, false]) {
      for (const choice of choices(state, me)) {
        const command: GameCommand = { type: "useStolenAbility", playerId: me.id, slot, fuse, ...choice };
        if (accepted(state, command)) return command;
      }
    }
  }
  return null;
}

/** Auric in the Sunken Kingdom floods the tile just ahead of the leader. */
function floodTile(state: GameState, me: Player): GameCommand | null {
  const leader = leadingOpponent(state, me.id);
  if (!leader || me.ability !== "abyssalDominion") return null;
  for (let ahead = 1; ahead <= 6; ahead++) {
    const command: GameCommand = { type: "floodTile", playerId: me.id, tile: leader.position + ahead };
    if (accepted(state, command)) return command;
  }
  return null;
}

/** What each kit is for first, then the plainest choices, then tile picks. */
function choices(state: GameState, me: Player): Choice[] {
  const leader = leadingOpponent(state, me.id);
  const target: Choice = leader ? { targetId: leader.id } : {};
  return [
    ...preferredChoices(state, me),
    // Under her charm, a bet left to chance could still fall on her.
    ...(me.ability === "cardGamble" && me.charm ? [] : [{}]),
    target,
    { power: "armour" },
    { volley: "opponents" },
    { element: "fire" },
    { element: "wind" },
    { ...target, element: "water" },
    { ...target, power: "halt" },
    ...placements(state, me),
  ];
}

/** The plainest choice often passes but wastes the kit: the Archer needs a volley at people. */
function preferredChoices(state: GameState, me: Player): Choice[] {
  switch (me.ability) {
    case "beastCall":
      return beastCalls(state, me);
    case "crimsonBall":
      return [{ dance: botDance(state, me, BALL_REACH, charmedBy(state.players, me.id)) }];
    case "arrowRain":
      return [{ volley: "opponents" }];
    case "cardGamble":
      return [{ power: "fortune" }];
    case "ocularAwakening":
      return [{ power: "flames" }];
    case "fourElements": {
      // New elements first: all four in his orbit set off the Convergence.
      const fresh = ELEMENTS.filter((element) => !me.tenzai.orbit.includes(element));
      return [...fresh, ...ELEMENTS.filter((element) => !fresh.includes(element))].map((element) => ({ element }));
    }
    default:
      return [];
  }
}

/** Zarek sets down what the Void holds just ahead of the leader, where it will walk. */
function placeHeld(state: GameState, me: Player): GameCommand | null {
  if (me.ability !== "theVoid" || me.zarek.hold.length === 0) return null;
  const leader = leadingOpponent(state, me.id);
  if (!leader) return null;
  for (const [index, item] of me.zarek.hold.entries()) {
    const ground = (isHarm(item) ? harmGround(state) : spellGround(state)).filter((tile) => tile > leader.position);
    for (const tile of ground.sort((a, b) => a - b).slice(0, 6)) {
      const command: GameCommand = { type: "placeVoid", playerId: me.id, index, tile };
      if (accepted(state, command)) return command;
    }
  }
  return null;
}

/** Tile picks for the abilities that place things: just ahead of the opponents, where they'll walk. */
function placements(state: GameState, me: Player): Choice[] {
  const { board } = state;
  const opponents = rivalsOf(state.players, me.id).map((player) => player.position);
  const ahead = (tiles: readonly TileId[], count: number) => {
    const rear = Math.min(...opponents);
    const preferred = tiles.filter((tile) => tile > rear);
    return [...preferred, ...tiles.filter((tile) => tile <= rear)].slice(0, count);
  };
  const burning = [...state.blackFlames, ...state.scarletFlames].map((flame) => flame.tile);
  const frozen = frozenTiles(state.winter, board.startTile);
  const walls = wallableTiles(board, state.players, state.elementals);
  return [
    { power: "flames", flameTiles: ahead(flammableTiles(board, me.position, [...burning, ...frozen]), FLAME_TILES) },
    ...(walls.length > 0 ? [{ element: "earth" as const, wallTile: ahead(walls, 1)[0] }] : []),
  ];
}

/** The rules decide what's legal: a command that throws isn't. */
function accepted(state: GameState, command: GameCommand): boolean {
  try {
    applyCommand(state, command);
    return true;
  } catch {
    return false;
  }
}

/** Each dancer onto a harm within `reach` (the nearest), else as far back as it goes. */
function botDance(state: GameState, me: Player, reach: number, dancers: readonly Player[]): DanceStep[] {
  if (reach === 0) return [];
  const { board } = state;
  return dancers.map((dancer) => {
    const harmAt = (steps: number) => {
      const path =
        steps > 0
          ? walkPath(board, dancer.position, steps, dancer.realmEntry)
          : pushPath(board, dancer.position, -steps, dancer.realmEntry);
      const tile = path.at(-1);
      if (tile === undefined || path.length < Math.abs(steps)) return false;
      const { kind } = getTile(board, tile).effect;
      return kind === "trap" || kind === "curse" || kind === "skipTurn";
    };
    const offsets = Array.from({ length: reach }, (_, i) => [-(i + 1), i + 1]).flat();
    return { targetId: dancer.id, steps: offsets.find(harmAt) ?? -reach };
  });
}

/** Every rival not warded, plus those already under my charm: who a Grand Ball dances. */
function dancersOf(state: GameState, me: Player): Player[] {
  return rivalsOf(state.players, me.id).filter((player) => !aimWard(player) || player.charm?.by === me.id);
}

/** The opponent furthest ahead, but never the Enchantress I'm charmed by (an attack on her is lost). */
function leadingOpponent(state: GameState, playerId: PlayerId): Player | null {
  return opponentsByLead(state, playerId)[0] ?? null;
}

/** Who it can aim at, the furthest along first; those in another realm, out of reach, last. */
function opponentsByLead(state: GameState, playerId: PlayerId): Player[] {
  const { board } = state;
  const me = playerOf(state, playerId);
  const away = (player: Player) => (sameSpace(board, player.position, me.position) ? 0 : 1);
  return rivalsOf(state.players, playerId)
    .filter((player) => player.id !== me.charm?.by)
    .sort((a, b) => away(a) - away(b) || progress(board, b) - progress(board, a));
}

function progress(board: Board, { position, realmEntry }: Player): number {
  return pathReached(board, position, realmEntry);
}

function furthest(board: Board, players: readonly Player[]): Player | null {
  return [...players].sort((a, b) => progress(board, b) - progress(board, a))[0] ?? null;
}

function playerOf(state: GameState, playerId: PlayerId): Player {
  const player = state.players.find((candidate) => candidate.id === playerId);
  if (!player) throw new Error(`Unknown player ${playerId}`);
  return player;
}
