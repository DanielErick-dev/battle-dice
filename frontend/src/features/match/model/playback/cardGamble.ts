/** Card Jester: the gamble and its stolen cards. */
import { throwOnPile } from "@/game/domain/cards/decks";
import { nextFxId, withFx, withPlayer, type MatchView } from "../matchView";
import type { StepHandlers } from "./types";

export const cardGambleSteps: StepHandlers<"gambleRolled" | "gambleEnergy" | "cardsStolen" | "cardForged"> = {
  gambleRolled: (event, timings) => {
    // The die of fortune is thrown like a move's, then the verdict shows over the player.
    return [
      {
        apply: (view) => ({
          ...view,
          isRolling: true,
          roll: { id: (view.roll?.id ?? 0) + 1, dice: [event.value] },
          effect: null,
        }),
        durationMs: timings.diceRollMs,
      },
      {
        apply: (view) => {
          const tile = view.players.find((player) => player.id === event.playerId)?.position ?? 0;
          const gamble = {
            value: event.value,
            won: event.won,
            fortune: event.fortune,
          };
          return {
            ...view,
            isRolling: false,
            effect: { kind: "gamble", playerId: event.playerId, from: tile, to: tile, gamble },
          };
        },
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
