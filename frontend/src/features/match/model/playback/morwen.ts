/** Morwen's beasts, doll and shapes. Everyone a beast drags is moved here; the beasts themselves live on the view. */
import type { Beast, Frog, MorwenEvent } from "@/game/domain/characters/morwen/types";
import { FROG_ROUNDS, TADPOLE_ROUNDS } from "@/game/domain/characters/morwen/frog";
import { WEB_ROUNDS } from "@/game/domain/characters/morwen/spider";
import type { PlayerId, TileId } from "@/game/domain/types";
import { nextFxId, withFx, withPlayer, withPlayerAt, type BeastActView, type MatchView } from "../matchView";
import { BEAST_MS } from "@/features/characters/morwen/beastTiming";
import { dragSteps, nameIn, playerTileEffect, tileOf } from "./helpers";
import type { PlaybackStep, StepHandlers } from "./types";

type Banner = Omit<NonNullable<NonNullable<MatchView["effect"]>["beast"]>, "act">;

/** The banner over `playerId`, telling what `act` is about. */
function told(view: MatchView, playerId: PlayerId, act: MorwenEvent["type"], banner: Banner = {}): MatchView {
  return { ...view, effect: { ...playerTileEffect(view, playerId, "beast"), beast: { act, ...banner } } };
}

/** `beastId` does something the scene acts out. */
function acting(view: MatchView, beastId: string, act: BeastActView["act"], playerId?: PlayerId): MatchView {
  return withFx(view, { beast: { id: nextFxId(view.fx.beast), beastId, act, playerId } });
}

function patchBeast(view: MatchView, beastId: string, patch: (beast: Beast) => Beast): MatchView {
  return { ...view, beasts: view.beasts.map((beast) => (beast.id === beastId ? patch(beast) : beast)) };
}

function patchFrog(view: MatchView, beastId: string, patch: Partial<Frog>): MatchView {
  return patchBeast(view, beastId, (beast) => (beast.kind === "frog" ? { ...beast, ...patch } : beast));
}

const watch = (tile: TileId): PlaybackStep => ({
  apply: (view) => withFx(view, { glance: { tile } }),
  durationMs: BEAST_MS.look,
});
const stopWatching: PlaybackStep = { apply: (view) => withFx(view, { glance: null }), durationMs: 0 };

/** The camera on `playerId` for a beat before anything happens to them. */
const lookAt = (playerId: PlayerId): PlaybackStep => ({
  apply: (view) => ({ ...view, movingPlayerId: playerId }),
  durationMs: BEAST_MS.look,
});
const lookAway: PlaybackStep = { apply: (view) => ({ ...view, movingPlayerId: null }), durationMs: BEAST_MS.look };

export const morwenSteps: StepHandlers<MorwenEvent["type"]> = {
  wolfSummoned: (event) => [
    {
      apply: (view) => {
        const wolf: Beast = {
          id: event.beastId,
          kind: "wolf",
          owner: event.playerId,
          form: event.form,
          prey: event.preyId,
          rounds: {},
          fed: false,
          roundsLeft: null,
        };
        const out = acting({ ...view, beasts: [...view.beasts, wolf] }, event.beastId, "arrive");
        // The twin is torn out of its elder, sat by the prey, not out of a portal.
        const prey = view.players.find(({ id }) => id === event.preyId);
        const tile = event.form === "twin" && prey ? prey.position : event.tile;
        return told(withFx(out, { glance: { tile } }), event.playerId, event.type, {
          form: event.form,
          otherName: event.preyId ? nameIn(view, event.preyId) : undefined,
        });
      },
      durationMs: BEAST_MS.wolfArrive,
    },
    { apply: (view) => withFx(view, { glance: null }), durationMs: 0 },
  ],
  wolfTurned: (event) => [
    {
      apply: (view) =>
        patchBeast(view, event.beastId, (beast) => ({ ...beast, prey: event.preyId, fed: false }) as Beast),
      durationMs: 0,
    },
  ],
  wolfBit: (event) => [
    lookAt(event.playerId),
    { apply: (view) => acting(view, event.beastId, "attack", event.playerId), durationMs: BEAST_MS.lunge },
    // Told as the teeth close, not while it's still running in.
    {
      apply: (view) => told(view, event.playerId, event.type, { count: event.path.length, round: event.round }),
      durationMs: 0,
    },
    ...dragSteps([{ playerId: event.playerId, path: event.path }], BEAST_MS.haulStep),
    // Watched until they are on their feet again.
    { apply: (view) => view, durationMs: BEAST_MS.rise },
    { ...lookAway, durationMs: 0 },
  ],
  wolfRepelled: (event, timings) => {
    const { ward } = event;
    if (ward !== "susanoo")
      return [
        lookAt(event.playerId),
        {
          apply: (view) =>
            told(acting(view, event.beastId, "recoil", event.playerId), event.playerId, event.type, { ward }),
          durationMs: timings.noticeMs,
        },
        lookAway,
      ];
    return [
      lookAt(event.playerId),
      {
        apply: (view) => acting(view, event.beastId, "punched", event.playerId),
        durationMs: BEAST_MS.runUp + BEAST_MS.lunge,
      },
      // Told as the fist lands.
      { apply: (view) => told(view, event.playerId, event.type, { ward }), durationMs: BEAST_MS.thrown },
      { ...lookAway, durationMs: 0 },
    ];
  },
  wolfSated: (event, timings) => [
    lookAt(event.playerId),
    {
      apply: (view) => told(acting(view, event.beastId, "love", event.playerId), event.playerId, event.type),
      durationMs: timings.noticeMs,
    },
    lookAway,
  ],
  beastFed: (event, timings) => [
    {
      apply: (view) => {
        const paid = withPlayer(view, event.playerId, (player) => ({ energy: player.energy - event.energy }));
        const fed =
          event.beast === "wolf"
            ? patchBeast(paid, event.beastId, (beast) => ({ ...beast, fed: true }) as Beast)
            : paid;
        return told(acting(fed, event.beastId, "love", event.playerId), event.playerId, event.type, {
          beast: event.beast,
          count: event.energy,
        });
      },
      durationMs: timings.noticeMs,
    },
  ],
  spiderSummoned: (event) => [
    {
      apply: (view) => {
        const spider: Beast = {
          id: event.beastId,
          kind: "spider",
          owner: event.playerId,
          targets: event.targetIds,
          roundsLeft: WEB_ROUNDS,
          calm: 0,
          stirred: false,
          yanked: false,
          spots: {},
          cub: null,
        };
        const out = acting({ ...view, beasts: [...view.beasts, spider] }, event.beastId, "arrive");
        const [first, second] = event.targetIds;
        // Between the two of them, where it comes down.
        const spots = event.targetIds.map((id) => {
          const dragged = event.dragged.find(({ playerId }) => playerId === id)?.path.at(-1);
          return dragged ?? view.players.find((player) => player.id === id)?.position ?? 1;
        });
        const tile = Math.round(spots.reduce((sum, spot) => sum + spot, 0) / Math.max(1, spots.length));
        return told(withFx(out, { glance: { tile } }), event.playerId, event.type, {
          name: first && nameIn(view, first),
          otherName: second && nameIn(view, second),
        });
      },
      durationMs: BEAST_MS.arrive,
    },
    ...dragSteps(event.dragged, BEAST_MS.dragStep),
    { apply: (view) => withFx(view, { glance: null }), durationMs: 0 },
  ],
  spiderlingTied: (event) => [
    lookAt(event.targetId),
    {
      apply: (view) =>
        told(
          patchBeast(view, event.beastId, (beast) =>
            beast.kind === "spider"
              ? {
                  ...beast,
                  targets: [...beast.targets, event.targetId],
                  cub: { target: event.targetId, roundsLeft: 2 },
                }
              : beast,
          ),
          event.targetId,
          event.type,
        ),
      durationMs: BEAST_MS.arrive,
    },
    ...dragSteps(event.dragged, BEAST_MS.dragStep),
    lookAway,
  ],
  spiderlingLeft: (event) => [
    {
      apply: (view) =>
        patchBeast(view, event.beastId, (beast) =>
          beast.kind === "spider"
            ? { ...beast, targets: beast.targets.filter((id) => id !== event.targetId), cub: null }
            : beast,
        ),
      durationMs: 0,
    },
  ],
  webTugged: (event) => [
    {
      apply: (view) =>
        told({ ...acting(view, event.beastId, "pull"), movingPlayerId: event.playerId }, event.playerId, event.type, {
          otherName: nameIn(view, event.by),
        }),
      durationMs: BEAST_MS.look,
    },
    ...dragSteps([event], BEAST_MS.dragStep),
    lookAway,
  ],
  webYanked: (event) => [
    {
      apply: (view) => {
        const first = event.dragged[0]?.playerId;
        return told(
          { ...acting(view, event.beastId, "attack"), movingPlayerId: first ?? view.movingPlayerId },
          first ?? event.owner,
          event.type,
          { count: event.tiles },
        );
      },
      durationMs: BEAST_MS.lunge,
    },
    ...dragSteps(event.dragged, BEAST_MS.dragStep),
    lookAway,
  ],
  frogsSummoned: (event) => [
    ...event.frogs.map(({ beastId, tile, cub }): PlaybackStep => ({
      apply: (view) => {
        const frog: Beast = {
          id: beastId,
          kind: "frog",
          owner: event.playerId,
          form: cub ? "cub" : "grown",
          tile,
          roundsLeft: cub ? TADPOLE_ROUNDS : FROG_ROUNDS,
          eaten: [],
          alight: null,
        };
        const out = acting({ ...view, beasts: [...view.beasts, frog] }, beastId, "arrive");
        return told(withFx(out, { glance: { tile } }), event.playerId, event.type, { tile, cub });
      },
      durationMs: BEAST_MS.arrive,
    })),
    { apply: (view) => withFx(view, { glance: null }), durationMs: 0 },
  ],
  frogSwallowed: (event) => {
    const pulled = event.path;
    return [
      ...(pulled
        ? [
            lookAt(event.playerId),
            {
              apply: (view: MatchView) => acting(view, event.beastId, "tongue", event.playerId),
              durationMs: BEAST_MS.tongue,
            },
            ...dragSteps([{ playerId: event.playerId, path: pulled }], BEAST_MS.tongueStep),
          ]
        : []),
      {
        apply: (view) =>
          told(acting(view, event.beastId, "attack", event.playerId), event.playerId, event.type, {
            otherName: nameIn(view, event.owner),
          }),
        durationMs: BEAST_MS.gulp,
      },
      {
        apply: (view) =>
          patchBeast(
            withPlayer(view, event.playerId, (player) => ({
              position: event.tile,
              swallowed: { beastId: event.beastId, back: 0 },
              skipTurns: player.skipTurns + 1,
            })),
            event.beastId,
            (beast) => (beast.kind === "frog" ? { ...beast, eaten: [...beast.eaten, event.playerId] } : beast),
          ),
        durationMs: BEAST_MS.digest,
      },
      lookAway,
    ];
  },
  frogSpat: (event) => [
    lookAt(event.playerId),
    { apply: (view) => acting(view, event.beastId, "spit", event.playerId), durationMs: BEAST_MS.spit },
    {
      apply: (view) =>
        told(
          withPlayer(view, event.playerId, () => ({ swallowed: null })),
          event.playerId,
          event.type,
          { count: event.path.length },
        ),
      durationMs: 0,
    },
    // Out in one long arc, not tile by tile.
    {
      apply: (view) => withPlayerAt(view, event.playerId, event.path.at(-1) ?? event.path[0] ?? 1),
      durationMs: Math.max(900, event.path.length * BEAST_MS.spitStep),
    },
    lookAway,
  ],
  frogIgnited: (event) => [
    watch(event.tile),
    {
      apply: (view) =>
        told(
          patchFrog(acting(view, event.beastId, "ignite"), event.beastId, {
            alight: { fire: event.fire, doomed: false },
          }),
          event.owner,
          event.type,
          { tile: event.tile },
        ),
      durationMs: BEAST_MS.ignite,
    },
    stopWatching,
  ],
  frogFled: (event) => [
    watch(event.from),
    {
      apply: (view) => patchFrog(acting(view, event.beastId, "flee"), event.beastId, { tile: event.to }),
      durationMs: BEAST_MS.bolt,
    },
    // The camera lets it bolt first, then gets to the other tile along with it.
    {
      apply: (view) => withFx(view, { glance: { tile: event.to } }),
      durationMs: BEAST_MS.flee - BEAST_MS.bolt,
    },
    stopWatching,
  ],
  frogsDoused: (event) => [
    {
      apply: (view) =>
        told(
          withFx(
            {
              ...withPlayer(view, event.playerId, (her) => ({ energy: her.energy - event.energy })),
              movingPlayerId: event.playerId,
            },
            { conjuring: { id: nextFxId(view.fx.conjuring), playerId: event.playerId, clip: "cast" } },
          ),
          event.playerId,
          event.type,
        ),
      durationMs: BEAST_MS.spell,
    },
    ...event.beastIds.map((beastId): PlaybackStep => ({
      apply: (view) => {
        const frog = view.beasts.find((beast) => beast.id === beastId);
        const tile = frog?.kind === "frog" ? frog.tile : null;
        const doused = patchFrog(acting(view, beastId, "douse", event.playerId), beastId, { alight: null });
        return withFx({ ...doused, movingPlayerId: null }, { glance: tile === null ? null : { tile } });
      },
      durationMs: BEAST_MS.douse,
    })),
    { apply: (view) => withFx(view, { glance: null, conjuring: null }), durationMs: 0 },
  ],
  beastLeft: (event) => [
    {
      apply: (view) => {
        const going = acting(view, event.beastId, event.burnt ? "ash" : "leave");
        const beast = view.beasts.find(({ id }) => id === event.beastId);
        if (!event.burnt || beast?.kind !== "frog") return going;
        return told(withFx(going, { glance: { tile: beast.tile } }), event.owner, event.type, { beast: "frog" });
      },
      durationMs: event.burnt ? BEAST_MS.ash : BEAST_MS.leave,
    },
    {
      apply: (view) =>
        withFx({ ...view, beasts: view.beasts.filter(({ id }) => id !== event.beastId) }, { glance: null }),
      durationMs: 0,
    },
  ],
  // The question itself comes up with the final sync, once the board is still.
  omenAsked: () => [],
  dollStruck: (event, timings) => [
    {
      apply: (view) =>
        withFx(told(view, event.playerId, event.type, { otherName: nameIn(view, event.targetId), harm: event.harm }), {
          doll: { id: nextFxId(view.fx.doll), playerId: event.playerId, targetId: event.targetId, failed: false },
        }),
      durationMs: BEAST_MS.pins,
    },
    { ...lookAt(event.targetId), durationMs: timings.pushFocusMs },
  ],
  dollFailed: (event) => [
    {
      apply: (view) =>
        withFx(told(view, event.playerId, event.type, { otherName: nameIn(view, event.targetId), harm: event.harm }), {
          doll: { id: nextFxId(view.fx.doll), playerId: event.playerId, targetId: event.targetId, failed: true },
        }),
      durationMs: BEAST_MS.pins,
    },
  ],
  dollReturned: (event, timings) => [
    { apply: (view) => told(view, event.playerId, event.type), durationMs: timings.noticeMs / 2 },
  ],
  portalBarred: (event, timings) => [
    {
      apply: (view) => ({
        ...view,
        effect: { ...tileOf(event), kind: "beast", beast: { act: event.type, beast: event.beast } },
      }),
      durationMs: timings.noticeMs,
    },
  ],
  beastWhistled: (event, timings) => [
    {
      apply: (view) => told(acting(view, event.beastId, "howl"), event.playerId, event.type, { beast: event.beast }),
      durationMs: timings.noticeMs,
    },
  ],
  morwenShifted: (event) => [
    {
      apply: (view) =>
        withFx(told({ ...view, movingPlayerId: event.playerId }, event.playerId, event.type, { beast: event.form }), {
          shift: { id: nextFxId(view.fx.shift), playerId: event.playerId, form: event.form },
        }),
      durationMs: BEAST_MS.shift,
    },
  ],
  morwenLeapt: (event) => [
    { apply: (view) => ({ ...view, movingPlayerId: event.playerId }), durationMs: BEAST_MS.look },
    { apply: (view) => withPlayerAt(view, event.playerId, event.to), durationMs: BEAST_MS.leap },
  ],
  morwenClung: (event) => [
    {
      apply: (view) =>
        told(
          withPlayer(view, event.playerId, (her) => ({
            morwen: { ...her.morwen, cling: { target: event.targetId, rounds: event.rounds } },
          })),
          event.playerId,
          event.type,
          { otherName: nameIn(view, event.targetId), count: event.rounds },
        ),
      durationMs: BEAST_MS.arrive,
    },
  ],
  morwenTowed: (event) => dragSteps([event], BEAST_MS.dragStep),
  clingEnded: (event) => [
    {
      apply: (view) => withPlayer(view, event.playerId, (her) => ({ morwen: { ...her.morwen, cling: null } })),
      durationMs: 0,
    },
  ],
  crimsonMoonRose: (event) => [
    {
      apply: (view) =>
        told(
          withPlayer(view, event.playerId, (her) => ({ morwen: { ...her.morwen, moon: event.rounds } })),
          event.playerId,
          event.type,
          { count: event.rounds },
        ),
      durationMs: BEAST_MS.moon,
    },
  ],
  crimsonMoonSet: (event, timings) => [
    {
      apply: (view) =>
        told(
          withPlayer(view, event.playerId, (her) => ({ morwen: { ...her.morwen, moon: 0 } })),
          event.playerId,
          event.type,
        ),
      durationMs: timings.noticeMs / 2,
    },
  ],
};
