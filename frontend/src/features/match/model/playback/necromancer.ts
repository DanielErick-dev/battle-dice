/** The Necromancer's souls, skeletons, plague and cards; the dead themselves live on the view. */
import type { NecromancerEvent, Undead } from "@/game/domain/characters/necromancer/types";
import type { PlayerId, TileId } from "@/game/domain/types";
import { DEAD_MS } from "@/features/characters/necromancer/deadTiming";
import { nextFxId, withFx, withPlayer, type DeadActView, type MatchView } from "../matchView";
import { dragSteps, nameIn, playerTileEffect } from "./helpers";
import type { PlaybackStep, StepHandlers } from "./types";

type Banner = Omit<NonNullable<NonNullable<MatchView["effect"]>["undead"]>, "act">;

/** The banner over `playerId`, telling what `act` is about. */
function told(view: MatchView, playerId: PlayerId, act: NecromancerEvent["type"], banner: Banner = {}): MatchView {
  return { ...view, effect: { ...playerTileEffect(view, playerId, "undead"), undead: { act, ...banner } } };
}

/** Skeletons do something the scene acts out. */
function acting(view: MatchView, act: Omit<DeadActView, "id">): MatchView {
  return withFx(view, { dead: { id: nextFxId(view.fx.dead), ...act } });
}

const without = (dead: readonly Undead[], ids: readonly string[]) => dead.filter(({ id }) => !ids.includes(id));

const lookAt = (playerId: PlayerId, durationMs: number = DEAD_MS.look): PlaybackStep => ({
  apply: (view) => ({ ...view, movingPlayerId: playerId }),
  durationMs,
});
const lookAway: PlaybackStep = {
  apply: (view) => withFx({ ...view, movingPlayerId: null }, { glance: null }),
  durationMs: 0,
};

/** Souls turned into `dead`, which climb out where each one hung. */
function risen(view: MatchView, dead: readonly Undead[]): MatchView {
  const tiles = new Set(dead.map(({ tile }) => tile));
  const souls = view.souls.filter(({ tile }) => !tiles.has(tile));
  return acting({ ...view, souls, dead: [...view.dead, ...dead] }, { act: "rise", ids: dead.map(({ id }) => id) });
}

/** One body falls apart at `from`, and he gets up out of the ground at `to`. */
function newBody(playerId: PlayerId, from: TileId, to: TileId, wake: (view: MatchView) => MatchView): PlaybackStep[] {
  const phase = (view: MatchView, now: "fall" | "rise") =>
    withFx(
      { ...view, movingPlayerId: playerId },
      {
        rebirth: {
          id: now === "fall" ? nextFxId(view.fx.rebirth) : (view.fx.rebirth?.id ?? 1),
          playerId,
          phase: now,
          from,
          to,
        },
      },
    );
  return [
    { apply: (view) => phase(view, "fall"), durationMs: DEAD_MS.fall },
    {
      apply: (view) =>
        wake(
          withPlayer(phase(view, "rise"), playerId, () => ({
            position: to,
            realmEntry: null,
          })),
        ),
      durationMs: DEAD_MS.wake,
    },
  ];
}

export const necromancerSteps: StepHandlers<NecromancerEvent["type"]> = {
  soulReleased: (event) => [
    {
      apply: (view) =>
        told({ ...view, souls: [...view.souls, { tile: event.tile, of: event.playerId }] }, event.playerId, event.type),
      durationMs: DEAD_MS.soul,
    },
  ],
  deadRaised: ({ playerId, dead, type }) => {
    const own = dead.filter(({ of }) => of === playerId);
    const others = dead.filter(({ of }) => of !== playerId);
    const ahead = others.reduce((best, { tile }) => Math.max(best, tile), 0);
    return [
      ...(own.length > 0
        ? [
            {
              apply: (view: MatchView) => told(risen(view, own), playerId, type, { count: dead.length }),
              durationMs: DEAD_MS.rise,
            },
          ]
        : []),
      ...(others.length > 0
        ? [
            {
              apply: (view: MatchView) =>
                withFx(told(risen(view, others), playerId, type, { count: dead.length }), { glance: { tile: ahead } }),
              durationMs: DEAD_MS.riseAfar,
            },
            lookAway,
          ]
        : []),
    ];
  },
  deadCrumbled: ({ ids }) => [
    { apply: (view) => acting(view, { act: "crumble", ids }), durationMs: DEAD_MS.crumble },
    { apply: (view) => ({ ...view, dead: without(view.dead, ids) }), durationMs: 0 },
  ],
  deadMarched: ({ marches }) => {
    const longest = Math.max(0, ...marches.map(({ path }) => path.length));
    return Array.from({ length: longest }, (_, step) => ({
      apply: (view: MatchView) => ({
        ...view,
        dead: view.dead.map((undead) => {
          const tile = marches.find(({ id }) => id === undead.id)?.path[step];
          return tile === undefined ? undead : { ...undead, tile };
        }),
      }),
      durationMs: longest > 4 ? DEAD_MS.rush : DEAD_MS.step,
    }));
  },
  deadDuel: ({ playerId, deadId, dice, won, type }) => [
    lookAt(playerId),
    {
      apply: (view) =>
        told(acting(view, { act: "duel", ids: [deadId], playerId, dice, won }), playerId, type, { dice }),
      durationMs: DEAD_MS.duel,
    },
    { apply: (view) => told(view, playerId, type, { dice, won }), durationMs: DEAD_MS.blow },
    // Beaten, the skeleton goes on falling apart into its own event.
    ...(won ? [] : [{ apply: (view: MatchView) => withFx(view, { dead: null }), durationMs: 0 }]),
  ],
  plagueCaught: ({ playerId, by, rounds, from, type }) => [
    lookAt(playerId),
    {
      apply: (view) => {
        const giver = from ?? by;
        const sick = withPlayer(from ? withPlayer(view, from, () => ({ plague: null })) : view, playerId, () => ({
          plague: { by, rounds },
        }));
        return withFx(told(sick, playerId, type, { count: rounds, otherName: from ? nameIn(view, from) : undefined }), {
          plague: { id: nextFxId(view.fx.plague), from: giver, to: playerId },
        });
      },
      durationMs: DEAD_MS.plague,
    },
    lookAway,
  ],
  plagueEnded: ({ playerId }) => [
    { apply: (view) => withPlayer(view, playerId, () => ({ plague: null })), durationMs: 0 },
  ],
  necromancerReborn: ({ playerId, deadId, from, to, type }) => [
    ...newBody(playerId, from, to, (view) => told({ ...view, dead: without(view.dead, [deadId]) }, playerId, type)),
    lookAway,
  ],
  bodySwapped: ({ playerId, deadId, from, to, type }) => [
    ...newBody(playerId, from, to, (view) =>
      told(
        {
          ...view,
          dead: view.dead.map((undead) => (undead.id === deadId ? { ...undead, tile: from, of: playerId } : undead)),
        },
        playerId,
        type,
      ),
    ),
    lookAway,
  ],
  graveHandsRose: ({ playerId, dragged, type }) => {
    const longest = Math.max(1, ...dragged.map(({ path }) => path.length));
    const held = dragged.map((one) => one.playerId);
    return [
      {
        apply: (view) =>
          withFx(told({ ...view, movingPlayerId: held[0] ?? playerId }, playerId, type, { count: held.length }), {
            graveHands: { id: nextFxId(view.fx.graveHands), playerIds: held },
          }),
        durationMs: DEAD_MS.hands,
      },
      ...dragSteps(dragged, Math.min(DEAD_MS.dragStep, DEAD_MS.drag / longest)),
      // The hands sink back before they are gone.
      { apply: (view) => view, durationMs: DEAD_MS.look },
      { apply: (view) => withFx({ ...view, movingPlayerId: null }, { graveHands: null }), durationMs: 0 },
    ];
  },
  colossusRose: ({ playerId, ids, rounds, type }) => [
    { apply: (view) => acting(view, { act: "merge", ids, playerId }), durationMs: DEAD_MS.merge },
    {
      apply: (view) =>
        told(
          withPlayer({ ...view, dead: without(view.dead, ids), movingPlayerId: playerId }, playerId, (player) => ({
            necromancer: { ...player.necromancer, colossus: rounds },
          })),
          playerId,
          type,
          { count: rounds },
        ),
      durationMs: DEAD_MS.colossus,
    },
    lookAway,
  ],
  // Both end as his turn comes round, with the camera still on whoever played before him.
  colossusFell: ({ playerId, type }) => [
    lookAt(playerId),
    {
      apply: (view) =>
        told(
          withPlayer(view, playerId, (player) => ({ necromancer: { ...player.necromancer, colossus: 0 } })),
          playerId,
          type,
        ),
      durationMs: DEAD_MS.colossusFall,
    },
    lookAway,
  ],
  nightOfDeadFell: ({ playerId, rounds, type }) => [
    {
      apply: (view) =>
        told(
          withPlayer(view, playerId, (player) => ({ necromancer: { ...player.necromancer, night: rounds } })),
          playerId,
          type,
          { count: rounds },
        ),
      durationMs: DEAD_MS.night,
    },
  ],
  nightOfDeadEnded: ({ playerId, type }) => [
    lookAt(playerId),
    {
      apply: (view) =>
        told(
          withPlayer(view, playerId, (player) => ({ necromancer: { ...player.necromancer, night: 0 } })),
          playerId,
          type,
        ),
      durationMs: DEAD_MS.dawn,
    },
    lookAway,
  ],
};
