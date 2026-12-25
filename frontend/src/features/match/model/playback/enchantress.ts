import { KISS, REFUSAL_SECONDS } from "@/features/characters/enchantress/kissTiming";
import type { PlayerId } from "@/game/domain/types";
import { withFx, withPlayer, type MatchView } from "../matchView";
import { nameIn, playerTileEffect } from "./helpers";
import type { PlaybackStep, StepHandlers } from "./types";

/** The blown kiss on screen (see BlownKisses): her gesture, the heart's flight and the hearts bursting off them. */

/** The camera on her as she kisses her hand, after the heart as it flies, then on them as the hearts burst. */
function kissSteps(shown: (view: MatchView) => MatchView, kisserId: PlayerId, targetId: PlayerId): PlaybackStep[] {
  const standingOn = (view: MatchView, id: PlayerId) => view.players.find((player) => player.id === id)?.position ?? 0;
  return [
    {
      apply: (view) => withFx(shown(view), { glance: { tile: standingOn(view, kisserId) } }),
      durationMs: KISS.release * 1000,
    },
    { apply: (view) => withFx(view, { glance: { tile: standingOn(view, targetId) } }), durationMs: KISS.flight * 1000 },
    { apply: (view) => view, durationMs: KISS.watched * 1000 },
    { apply: (view) => withFx(view, { glance: null }), durationMs: 0 },
  ];
}

export const enchantressSteps: StepHandlers<
  | "charmed"
  | "charmFaded"
  | "charmFed"
  | "loveRefused"
  | "loveShieldSet"
  | "loveShieldStruck"
  | "crimsonBallDanced"
  | "crimsonBallEnded"
  | "waltzForced"
  | "heartBorrowed"
> = {
  charmed: (event, timings) => {
    const shown = (view: MatchView): MatchView => ({
      ...withPlayer(view, event.playerId, (player) => ({
        charm: { by: event.by, rounds: event.rounds, dizzy: player.charm?.dizzy ?? false },
      })),
      effect: {
        ...playerTileEffect(view, event.playerId, "charmed"),
        count: event.rounds,
        love: { otherName: nameIn(view, event.by), kisserId: event.cause === "kiss" ? event.by : undefined },
      },
    });
    return event.cause === "kiss"
      ? kissSteps(shown, event.by, event.playerId)
      : [{ apply: shown, durationMs: timings.noticeMs }];
  },
  charmFaded: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, () => ({ charm: null })),
        effect: { ...playerTileEffect(view, event.playerId, "charmFaded"), love: { broken: event.broken } },
      }),
      durationMs: timings.noticeMs / 2,
    },
  ],
  charmFed: (event) => [
    {
      apply: (view) => withPlayer(view, event.playerId, (her) => ({ abilityCharge: her.abilityCharge + event.charge })),
      durationMs: 0,
    },
  ],
  // Filmed from the front as she wags her finger (see spotlightOf).
  loveRefused: (event) => [
    {
      apply: (view) => ({
        ...withFx(
          withPlayer(view, event.targetId, (her) => ({ energy: her.energy + event.energyGained })),
          { glance: { tile: view.players.find((player) => player.id === event.targetId)?.position ?? 0 } },
        ),
        effect: {
          ...playerTileEffect(view, event.targetId, "loveRefused"),
          count: event.energyGained,
          love: { cardId: event.cardId, ability: event.ability, otherName: nameIn(view, event.playerId) },
        },
      }),
      durationMs: REFUSAL_SECONDS * 1000,
    },
    { apply: (view) => withFx(view, { glance: null }), durationMs: 0 },
  ],
  // Face down: the view learns it from the sync (only she is shown it).
  loveShieldSet: () => [],
  loveShieldStruck: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(view, event.playerId, (her) => ({ enchantress: { ...her.enchantress, loveShield: null } })),
        effect: {
          ...playerTileEffect(view, event.playerId, "loveShieldStruck"),
          love: {
            otherName: event.redirectedTo ? nameIn(view, event.redirectedTo) : undefined,
            cardId: event.cardId,
            ability: event.ability,
          },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  // The camera follows each dancer in turn, as in Blind Justice.
  crimsonBallDanced: (event, timings) => [
    {
      apply: (view) => ({
        ...withFx(view, { march: { playerId: event.playerId } }),
        effect: {
          ...playerTileEffect(view, event.playerId, "crimsonBall"),
          count: event.dance.filter((step) => step.steps !== 0).length,
          love: { grand: event.grand },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  crimsonBallEnded: (event, timings) => [
    {
      apply: (view) => ({ ...withFx(view, { march: null }), movingPlayerId: event.playerId }),
      durationMs: timings.noticeMs / 2,
    },
  ],
  waltzForced: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...playerTileEffect(view, event.first, "waltz"), love: { otherName: nameIn(view, event.second) } },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  heartBorrowed: (event, timings) => [
    {
      apply: (view) => ({
        ...withPlayer(
          withPlayer(view, event.from, (donor) => ({ energy: donor.energy - event.energy })),
          event.playerId,
          (her) => ({ energy: her.energy + event.energy }),
        ),
        effect: {
          ...playerTileEffect(view, event.playerId, "heartBorrowed"),
          count: event.energy,
          love: { otherName: nameIn(view, event.from), donorId: event.from },
        },
      }),
      durationMs: timings.noticeMs,
    },
  ],
};
