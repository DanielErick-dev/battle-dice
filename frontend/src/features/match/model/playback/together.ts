/** Runs of the same thing happening to several players, played on one beat instead of one player after another. */
import { isUnseen } from "@/game/domain/characters/warden/shadow";
import type { GameEvent } from "@/game/domain/core/events";
import type { PlayerId } from "@/game/domain/types";
import type { PlaybackTimings } from "@/features/shared/config";
import { nextFxId, withFx, withPlayer, withPlayerAt, type MatchView } from "../matchView";
import { playerTileEffect } from "./helpers";
import type { EventOf, PlaybackStep } from "./types";

/** The run starting at `index` and how many events it takes; null when that event plays on its own. */
export function playedTogether(
  events: readonly GameEvent[],
  index: number,
  timings: PlaybackTimings,
): { count: number; steps: PlaybackStep[] } | null {
  const pushes = pushedTogether(events, index);
  if (pushes.length > 1) return { count: pushes.length, steps: pushSteps(pushes, timings) };
  const benched = benchedTogether(events, index);
  if (benched.length > 1) return { count: benched.length, steps: benchSteps(benched, timings) };
  const drawn = drawnTogether(events, index);
  if (drawn.filter(isPull).length > 1) return { count: drawn.length, steps: pullSteps(drawn, timings) };
  return null;
}

type PushedEvent = EventOf<"playerPushed">;

/** The run of pushes by one player starting at `index` (an Arrow Rain's volley), knocked back side by side. */
function pushedTogether(events: readonly GameEvent[], index: number): PushedEvent[] {
  const first = events[index];
  if (first?.type !== "playerPushed") return [];
  const run: PushedEvent[] = [first];
  for (let next = index + 1; next < events.length; next++) {
    const event = events[next];
    if (event?.type !== "playerPushed" || event.by !== first.by || run.some((push) => push.playerId === event.playerId))
      break;
    run.push(event);
  }
  return run;
}

/** Every pushed player takes their next tile on the same beat, instead of one after another. */
function pushSteps(pushes: readonly PushedEvent[], timings: PlaybackTimings): PlaybackStep[] {
  const longest = Math.max(...pushes.map((push) => push.path.length));
  return Array.from({ length: longest }, (_, step) => ({
    apply: (view: MatchView) =>
      pushes.reduce((next, push) => {
        const tile = push.path[step];
        return tile === undefined ? next : withPlayerAt(next, push.playerId, tile);
      }, view),
    durationMs: timings.pushStepMs,
  }));
}

type BenchedEvent = EventOf<"skipTurnGained">;

/** The run of turns one player takes from several others (the Sea Dragon's leap). */
function benchedTogether(events: readonly GameEvent[], index: number): BenchedEvent[] {
  const run: BenchedEvent[] = [];
  for (const event of events.slice(index)) {
    if (event.type !== "skipTurnGained" || !event.by || event.by !== (run[0] ?? event).by) break;
    if (run.some((other) => other.playerId === event.playerId)) break;
    run.push(event);
  }
  return run;
}

/** They all sit down at once, the camera on the first one everybody can see. */
function benchSteps(benched: readonly BenchedEvent[], timings: PlaybackTimings): PlaybackStep[] {
  return [
    {
      apply: (view) => {
        const seated = benched.reduce(
          (next, { playerId, turns = 1 }) =>
            withPlayer(next, playerId, (player) => ({ skipTurns: player.skipTurns + turns })),
          view,
        );
        const unseen = (id: PlayerId) => view.players.some((player) => player.id === id && isUnseen(player));
        const shown = benched.find(({ playerId }) => !unseen(playerId)) ?? benched[0];
        if (!shown) return seated;
        const { playerId, tile } = shown;
        return {
          ...seated,
          effect: { kind: "skipTurn", playerId, from: tile, to: tile, aimed: true, count: benched.length },
        };
      },
      durationMs: Math.max(timings.noticeMs, timings.sitDownMs),
    },
    { apply: (view) => ({ ...view, effect: null }), durationMs: 0 },
  ];
}

type PulledEvent = EventOf<"whirlpoolPulled">;
type DrawnEvent = PulledEvent | EventOf<"playerSoaked">;

const isPull = (event: DrawnEvent): event is PulledEvent => event.type === "whirlpoolPulled";

/** The run of whirlpools one Auric opens (his Deluge), with whoever they soak. */
function drawnTogether(events: readonly GameEvent[], index: number): DrawnEvent[] {
  const first = events[index];
  if (first?.type !== "whirlpoolPulled") return [];
  const run: DrawnEvent[] = [];
  for (const event of events.slice(index)) {
    if (event.type !== "whirlpoolPulled" && event.type !== "playerSoaked") break;
    if (isPull(event) && event.playerId !== first.playerId) break;
    run.push(event);
  }
  return run;
}

/** Every whirlpool opens, then everyone is dragged in, then the soaked are told so in one notice. */
function pullSteps(drawn: readonly DrawnEvent[], timings: PlaybackTimings): PlaybackStep[] {
  const pulls = drawn.filter(isPull);
  const soaks = drawn.filter((event) => !isPull(event));
  const auric = pulls[0]?.playerId ?? "";
  const pulled = pulls.flatMap((pull) => pull.pulled);
  const steps: PlaybackStep[] = [
    {
      apply: (view) =>
        withFx(view, {
          whirlpool: {
            id: nextFxId(view.fx.whirlpool),
            playerId: auric,
            tiles: [...new Set(pulls.map((pull) => pull.tile))],
          },
        }),
      durationMs: timings.noticeMs,
    },
    {
      apply: (view) => ({
        ...pulls.reduce(
          (next, pull) =>
            pull.pulled.reduce((dragged, id) => withPlayer(dragged, id, () => ({ position: pull.tile })), next),
          view,
        ),
        effect: { ...playerTileEffect(view, auric, "whirlpool"), count: pulled.length },
      }),
      durationMs: timings.noticeMs,
    },
  ];
  if (soaks.length === 0) return steps;
  return [
    ...steps,
    {
      apply: (view) => ({
        ...soaks.reduce((next, soak) => withPlayer(next, soak.playerId, () => ({ soakedBy: soak.owner })), view),
        effect: { ...playerTileEffect(view, soaks[0]?.playerId ?? "", "soaked"), count: soaks.length },
      }),
      durationMs: timings.noticeMs,
    },
  ];
}
