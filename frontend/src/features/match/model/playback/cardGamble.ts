/** Card Jester: the gamble and its stolen cards. */
import type { PlayerId } from "@/game/domain/types";
import { throwOnPile } from "@/game/domain/cards/decks";
import { nextFxId, withFx, withPlayer, type MatchView, type TileEffectView } from "../matchView";
import type { PlaybackStep, StepHandlers } from "./types";

/** `effect` told over the tile `playerId` stands on. */
function shownOn(
  view: MatchView,
  playerId: PlayerId,
  effect: Omit<TileEffectView, "playerId" | "from" | "to">,
): MatchView {
  const tile = view.players.find((player) => player.id === playerId)?.position ?? 0;
  return { ...view, effect: { ...effect, playerId, from: tile, to: tile } };
}

export const cardGambleSteps: StepHandlers<
  | "gambleRolled"
  | "luckRigged"
  | "bluffPlanted"
  | "bluffCalled"
  | "rouletteSpun"
  | "coinTossed"
  | "gambleEnergy"
  | "cardsStolen"
  | "cardForged"
> = {
  gambleRolled: (event, timings) => {
    const { playerId, value, won, fortune, allIn, rigged } = event;
    const thrown = (shown: number): PlaybackStep => ({
      apply: (view) => ({
        ...view,
        isRolling: true,
        roll: { id: (view.roll?.id ?? 0) + 1, dice: [shown] },
        effect: null,
      }),
      durationMs: timings.diceRollMs,
    });
    const verdict: PlaybackStep = {
      apply: (view) => ({
        ...shownOn(view, playerId, { kind: "gamble", gamble: { value, won, fortune, allIn } }),
        isRolling: false,
      }),
      durationMs: timings.noticeMs,
    };
    if (rigged === undefined) return [thrown(value), verdict];
    // The losing die lands first, then the Marked Card turns it into the jackpot.
    const turned: PlaybackStep = {
      apply: (view) => ({ ...shownOn(view, playerId, { kind: "luckRigged", rigged }), isRolling: false }),
      durationMs: timings.noticeMs,
    };
    return [thrown(rigged), turned, thrown(value), verdict];
  },
  luckRigged: ({ playerId }, timings) => [
    { apply: (view) => shownOn(view, playerId, { kind: "luckRigged" }), durationMs: timings.noticeMs },
  ],
  // The one bluffing saw the card go; nobody else may learn of it.
  bluffPlanted: () => [],
  bluffCalled: ({ playerId, penalty, lost }, timings) => [
    {
      apply: (view) =>
        shownOn(
          withPlayer(view, playerId, (player) => ({ energy: player.energy - lost })),
          playerId,
          { kind: "bluffCalled", bluff: { penalty, lost } },
        ),
      durationMs: timings.noticeMs,
    },
  ],
  rouletteSpun: ({ playerId, colour, won }, timings) => [
    {
      apply: (view) => shownOn(view, playerId, { kind: "rouletteSpin", roulette: { colour, won } }),
      durationMs: timings.rouletteSpinMs,
    },
    {
      apply: (view) => shownOn(view, playerId, { kind: "rouletteLanded", roulette: { colour, won } }),
      durationMs: timings.noticeMs,
    },
  ],
  coinTossed: ({ playerId, heads, gained }, timings) => {
    const coin = { heads, gained };
    return [
      { apply: (view) => shownOn(view, playerId, { kind: "coinToss", coin }), durationMs: timings.coinTossMs },
      {
        apply: (view) =>
          shownOn(
            withPlayer(view, playerId, (player) => ({ energy: player.energy + gained })),
            playerId,
            { kind: "coinLanded", coin },
          ),
        durationMs: timings.noticeMs,
      },
    ];
  },
  gambleEnergy: (event, timings) => [
    {
      apply: (view) => {
        const tile = view.players.find((player) => player.id === event.playerId)?.position ?? 0;
        const { playerId, from, to, lost, gained } = event;
        const paid = from ? withPlayer(view, from, (player) => ({ energy: player.energy - lost })) : view;
        const won = to === playerId;
        return {
          ...(to ? withPlayer(paid, to, (player) => ({ energy: player.energy + gained })) : paid),
          effect: {
            kind: "gambleEnergy",
            playerId,
            from: tile,
            to: tile,
            gambleEnergy: { amount: from ? lost : gained, won },
          },
        };
      },
      durationMs: timings.noticeMs,
    },
  ],
  cardForged: (event, timings) => [
    {
      apply: (view) => {
        const tile = view.players.find((player) => player.id === event.playerId)?.position ?? 0;
        return {
          ...view,
          effect: { kind: "forged", playerId: event.playerId, from: tile, to: tile, forged: event.original },
        };
      },
      durationMs: timings.noticeMs,
    },
  ],
  cardsStolen: (event, timings) => {
    // Each card is shown as it's taken, then lands in the taker's hand (or discard pile, when full).
    return event.cards.flatMap((card) => {
      const kept = !event.discarded.some((discarded) => discarded.uid === card.uid);
      return [
        {
          apply: (view: MatchView) =>
            withFx(
              withPlayer(view, event.from, (player) => ({
                hand: player.hand.filter((held) => held.uid !== card.uid),
              })),
              {
                drawing: {
                  id: nextFxId(view.fx.drawing),
                  playerId: event.playerId,
                  card,
                  durationMs: timings.drawRevealMs,
                  takenFrom: view.players.find((player) => player.id === event.from)?.name,
                },
              },
            ),
          durationMs: timings.drawRevealMs,
        },
        {
          apply: (view: MatchView) => ({
            ...withFx(
              withPlayer(view, event.playerId, (player) =>
                kept ? { hand: [...player.hand, card] } : { discard: throwOnPile(player.discard, [card]) },
              ),
              { drawing: null },
            ),
            lastDrawnUid: kept ? card.uid : view.lastDrawnUid,
          }),
          durationMs: timings.drawMs,
        },
      ];
    });
  },
};
