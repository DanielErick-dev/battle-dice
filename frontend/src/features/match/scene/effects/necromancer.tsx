/** The Necromancer: souls and skeletons on the road, the Plague, his bodies, the Colossus and the Night of the Dead. */
import { useMemo } from "react";
import type { Vector3 } from "three";
import { Colossus } from "@/features/characters/necromancer/Colossus";
import { GraveBurst } from "@/features/characters/necromancer/GraveBurst";
import { GraveHands } from "@/features/characters/necromancer/GraveHands";
import { NewBody } from "@/features/characters/necromancer/NewBody";
import { NightOfTheDead } from "@/features/characters/necromancer/NightOfTheDead";
import { PlagueBreath, PlagueFumes } from "@/features/characters/necromancer/Plague";
import { Skeleton } from "@/features/characters/necromancer/Skeleton";
import { Soul } from "@/features/characters/necromancer/Soul";
import { playerColor } from "@/features/characters";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";
import { DuelDice } from "../board/DuelDice";
import { figureMounts, figurePositions } from "../token/figureTrack";
import { headingAlong, pathDirection, tokenPosition } from "../token/tokenPlacement";
import { deadStand, soulStand, watchedBy } from "./deadPlaces";
import type { BoardFx, TokenFx } from "./types";

const TOP = TILE_HEIGHT / 2;
const ORIGIN: Vec3 = [0, 0, 0];
/** A tile of mist every so many along the road. */
const MIST_EVERY = 4;

export function LostSouls({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const { effect, fx, souls } = view;
  const torn = effect?.undead?.act === "soulReleased" ? effect.playerId : null;
  const rising = fx.dead?.act === "rise" ? fx.dead : null;
  return (
    <>
      {souls.map((soul) => {
        const body = torn === soul.of && soul === souls.at(-1) ? tokenPosition(view, board, layout, soul.of) : null;
        return (
          <Soul
            key={`soul${soul.tile}:${soul.of}`}
            at={soulStand(board, layout, soul)}
            from={body && onTile(body)}
            color={playerColor(soul.of)}
            seed={soul.tile}
          />
        );
      })}
      {/* Each one dives into the ground its skeleton climbs out of. */}
      {view.dead
        .filter(({ id }) => rising?.ids.includes(id))
        .map(({ id, tile, of }) => (
          <Soul
            key={`dive${rising?.id}:${id}`}
            at={soulStand(board, layout, { tile, of })}
            from={null}
            color={playerColor(of)}
            seed={tile}
            diving
          />
        ))}
    </>
  );
}

export function Dead({ fx: { view, board, layout } }: { fx: BoardFx }) {
  /** Where every skeleton stands, for the dice over their heads. */
  const standing = useMemo(() => new Map<string, Vector3>(), []);
  const { rebirth, dead: act } = view.fx;
  return (
    <>
      {view.dead.map((undead) => {
        const owner = view.players.find(({ id }) => id === undead.owner);
        return (
          <Skeleton
            key={undead.id}
            id={undead.id}
            spot={deadStand(board, layout, undead, view.dead)}
            heading={headingAlong(pathDirection(board, layout, undead.tile))}
            watches={watchedBy(undead, view.players)}
            figures={figurePositions}
            standing={standing}
            act={act}
            wild={(owner?.necromancer.night ?? 0) > 0}
            called={rebirth?.phase === "fall" && rebirth.playerId === undead.owner && rebirth.to === undead.tile}
          />
        );
      })}
      {act?.act === "duel" && act.playerId && act.dice && (
        <DuelDice
          key={act.id}
          dice={act.dice}
          won={act.won ?? false}
          rivalId={act.playerId}
          deadId={act.ids[0] ?? ""}
          figures={figurePositions}
          standing={standing}
        />
      )}
    </>
  );
}

export function GraveGrip({ fx: { view } }: { fx: BoardFx }) {
  const hands = view.fx.graveHands;
  return hands?.playerIds.map((id) => <GraveHands key={`${hands.id}:${id}`} playerId={id} figures={figurePositions} />);
}

export function PlagueCloud({ fx: { view } }: { fx: BoardFx }) {
  const plague = view.fx.plague;
  return plague && <PlagueBreath key={plague.id} from={plague.from} to={plague.to} figures={figurePositions} />;
}

export function Rebirth({ fx: { view, layout } }: { fx: BoardFx }) {
  const rebirth = view.fx.rebirth;
  if (!rebirth) return null;
  return (
    <NewBody
      key={rebirth.id}
      playerId={rebirth.playerId}
      figures={figurePositions}
      phase={rebirth.phase}
      from={onTile(layout.position(rebirth.from))}
      to={onTile(layout.position(rebirth.to))}
    />
  );
}

export function Colossi({ fx: { view, board, layout } }: { fx: BoardFx }) {
  return view.players.map((player) => {
    const act = view.effect?.playerId === player.id ? view.effect.undead?.act : undefined;
    const falling = act === "colossusFell";
    if (player.necromancer.colossus <= 0 && !falling) return null;
    return (
      <Colossus
        key={`colossus${player.id}`}
        playerId={player.id}
        figures={figurePositions}
        mounts={figureMounts}
        heading={headingAlong(pathDirection(board, layout, player.position))}
        rising={act === "colossusRose"}
        falling={falling}
      />
    );
  });
}

/** Mounted for the whole match once he is in it: the dark falls and lifts without compiling anything. */
export function DeadOfNight({ fx: { view, layout } }: { fx: BoardFx }) {
  const along = useMemo(() => layout.trail.filter((_, index) => index % MIST_EVERY === 0), [layout]);
  if (!view.players.some(({ ability }) => ability === "raiseDead")) return null;
  const caller = view.players.find(({ necromancer }) => necromancer.night > 0);
  return <NightOfTheDead callerId={caller?.id ?? null} figures={figurePositions} along={along} />;
}

export function Sickness({ token }: { token: TokenFx }) {
  return token.player.plague !== null && <PlagueFumes />;
}

/** The ground splitting round him as his claws tear free of it. */
export function GraveCall({ token }: { token: TokenFx }) {
  if (token.player.ability !== "raiseDead" || token.abilityCast === null) return null;
  return (
    <GraveBurst
      key={token.abilityCast}
      at={ORIGIN}
      size={0.9}
      bones={6}
      delay={token.character?.castImpactSeconds ?? 0}
    />
  );
}

function onTile([x, y, z]: Vec3): Vec3 {
  return [x, y + TOP, z];
}
