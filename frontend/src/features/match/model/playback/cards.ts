/** Drawing, playing, discarding and fusing cards. */
import { tranceSteps } from "./kage";
import { instanceCost } from "@/game/domain/cards/catalog";
import { isHiddenCard } from "@/game/domain/core/hidden";
import { throwOnPile } from "@/game/domain/cards/decks";
import type { CardInstance, Player, PlayerId } from "@/game/domain/types";
import type { PlaybackTimings } from "@/features/shared/config";
import { nextFxId, withFx, withPlayer, withPlayerAt, type MatchView } from "../matchView";
import type { PlaybackStep, StepHandlers } from "./types";

/** A card taken from the deck or the discard pile: shown in the middle of the screen, then dealt to the hand. */
function revealThenDeal(
  playerId: PlayerId,
  card: CardInstance,
  takeOut: (player: Player) => Partial<Player>,
  timings: PlaybackTimings,
): PlaybackStep[] {
  return [
    {
      apply: (view: MatchView) =>
        withFx(withPlayer(view, playerId, takeOut), {
          drawing: { id: nextFxId(view.fx.drawing), playerId, card, durationMs: timings.drawRevealMs },
        }),
      durationMs: timings.drawRevealMs,
    },
    {
      apply: (view: MatchView) => ({
        ...withFx(
          withPlayer(view, playerId, (player) => ({ hand: [...player.hand, card] })),
          { drawing: null },
        ),
        lastDrawnUid: card.uid,
      }),
      durationMs: timings.drawMs,
    },
  ];
}

export const cardsSteps: StepHandlers<
  | "cardDrawn"
  | "cardPlayed"
  | "cardDiscarded"
  | "discardRequired"
  | "deckReshuffled"
  | "cardsFused"
  | "cardTeleported"
  | "cardsResurrected"
  | "energySacrificed"
  | "cardGiven"
> = {
  energySacrificed: (event, timings) => [
    {
      apply: (view) => withPlayer(view, event.playerId, (player) => ({ energy: player.energy - event.energy })),
      durationMs: timings.drawMs,
    },
  ],
  cardGiven: ({ playerId, targetId, card, energy }, timings) => [
    {
      apply: (view) =>
        withFx(
          withPlayer(view, playerId, (player) => ({
            energy: player.energy - energy,
            hand: player.hand.filter((held) => held.uid !== card.uid),
          })),
          {
            drawing: {
              id: nextFxId(view.fx.drawing),
              playerId: targetId,
              card,
              durationMs: timings.drawRevealMs,
              givenBy: view.players.find((player) => player.id === playerId)?.name,
            },
          },
        ),
      durationMs: timings.drawRevealMs,
    },
    {
      apply: (view) => ({
        ...withFx(
          withPlayer(view, targetId, (ally) => ({ hand: [...ally.hand, card] })),
          { drawing: null },
        ),
        lastDrawnUid: card.uid,
      }),
      durationMs: timings.drawMs,
    },
  ],
  cardTeleported: (event, timings) => {
    if (event.path) return tranceSteps(event.playerId, event.from, event.path, timings);
    return [
      {
        apply: (view) => ({ ...view, effect: { kind: "teleport", ...event } }),
        durationMs: timings.gateOpenMs,
      },
      {
        apply: (view) => withPlayerAt(view, event.playerId, event.to),
        durationMs: timings.gateTravelMs,
      },
    ];
  },
  cardsResurrected: (event, timings) => {
    return event.cards.flatMap((card) =>
      revealThenDeal(
        event.playerId,
        card,
        (player) => ({ discard: player.discard.filter((discarded) => discarded.uid !== card.uid) }),
        timings,
      ),
    );
  },
  cardsFused: (event, timings) => {
    return [
      {
        apply: (view) =>
          withFx(
            withPlayer(view, event.playerId, (player) => ({
              hand: player.hand.filter((card) => !event.used.includes(card.uid)),
            })),
            { fusing: { id: nextFxId(view.fx.fusing), playerId: event.playerId, card: event.card } },
          ),
        durationMs: timings.fusionMs,
      },
      {
        apply: (view) => ({
          ...withFx(
            withPlayer(view, event.playerId, (player) => ({ hand: [...player.hand, event.card] })),
            { fusing: null },
          ),
          lastDrawnUid: event.card.uid,
        }),
        durationMs: timings.drawMs,
      },
    ];
  },
  cardDrawn: (event, timings) => {
    return revealThenDeal(
      event.playerId,
      event.card,
      (player) => ({ deck: player.deck.filter((card) => card.uid !== event.card.uid) }),
      timings,
    );
  },
  deckReshuffled: (event, timings) => {
    return [
      {
        apply: (view) => ({
          ...withPlayer(view, event.playerId, (player) => ({ deck: player.discard, discard: [], graveyard: [] })),
        }),
        durationMs: timings.drawMs,
      },
    ];
  },
  discardRequired: (event, timings) => {
    return [
      {
        apply: (view) =>
          withFx(view, {
            drawing: {
              id: nextFxId(view.fx.drawing),
              playerId: event.playerId,
              card: event.card,
              durationMs: timings.drawRevealMs,
            },
          }),
        durationMs: timings.drawRevealMs,
      },
      {
        apply: (view) => ({
          ...withFx(view, { drawing: null }),
          pendingDiscard: { playerId: event.playerId, drawn: event.card },
        }),
        durationMs: 0,
      },
    ];
  },
  cardDiscarded: (event, timings) => {
    return [
      {
        apply: (view) => ({
          ...withPlayer(view, event.playerId, (player) => ({
            hand: event.hand,
            discard: throwOnPile(player.discard, [event.card]),
          })),
          pendingDiscard: null,
        }),
        durationMs: timings.drawMs / 2,
      },
    ];
  },
  cardPlayed: (event, timings) => {
    return [
      {
        apply: (view) => ({
          ...withFx(
            withPlayer(view, event.playerId, (player) => ({
              hand: player.hand.filter((card) => card.uid !== event.card.uid),
              discard: throwOnPile(player.discard, [event.card]),
              graveyard: [...player.graveyard, event.card.uid],
              energy: player.energy - (event.free || isHiddenCard(event.card) ? 0 : instanceCost(event.card)),
            })),
            { cast: { id: nextFxId(view.fx.cast), ...event } },
          ),
          cardsPlayedThisTurn: view.cardsPlayedThisTurn + 1,
          effect: null,
        }),
        durationMs: timings.castMs,
      },
    ];
  },
};
