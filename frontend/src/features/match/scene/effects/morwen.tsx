/** Morwen: her beasts on the board, the shapes she takes, her doll and her Crimson Moon. */
import { useMemo } from "react";
import type { Vector3 } from "three";
import type { Player } from "@/game/domain/types";
import { CrimsonPresence } from "@/features/characters/morwen/CrimsonPresence";
import { CrimsonMoon } from "@/features/characters/morwen/CrimsonMoon";
import { Frog } from "@/features/characters/morwen/Frog";
import { Shape } from "@/features/characters/morwen/Shape";
import { Spider } from "@/features/characters/morwen/Spider";
import { VoodooDoll } from "@/features/characters/morwen/VoodooDoll";
import { Wolf } from "@/features/characters/morwen/Wolf";
import { ShadowSmoke } from "@/features/characters/warden/ShadowSmoke";
import { TILE_HEIGHT, type Vec3 } from "@/features/shared/board/boardLayout";
import { beastShape, type BeastActView } from "../../model/matchView";
import { figurePositions } from "../token/figureTrack";
import { headingAlong, pathDirection, tokenPosition } from "../token/tokenPlacement";
import { MysticPortal } from "../vfx/MysticPortal";
import { frogSpot, solidStand, spiderStand, webbed, wolfSeat } from "./morwenPlaces";
import type { BoardFx, TokenFx } from "./types";

const TOP = TILE_HEIGHT / 2;

function BloodPortal(props: { crossedAt: number; closesAt: number }) {
  return <MysticPortal {...props} tint="#ff2a1a" />;
}

export function Beasts({ fx: { view, board, layout, footing } }: { fx: BoardFx }) {
  /** Where every wolf stands, for a twin to be torn out of its elder. */
  const wolves = useMemo(() => new Map<string, Vector3>(), []);
  const { beasts, players } = view;
  const actOf = (id: string): BeastActView | null => (view.fx.beast?.beastId === id ? view.fx.beast : null);
  const held = (list: readonly Player[]) =>
    list.map((player) => ({ id: player.id, tile: onTile(layout.position(player.position)) }));
  return beasts.map((beast) => {
    switch (beast.kind) {
      case "wolf": {
        const prey = players.find((player) => player.id === beast.prey);
        const home = players.find((player) => player.id === beast.owner)?.position ?? 1;
        const gate = view.fx.glance?.tile ?? home;
        const [bx, by, bz] = prey ? pathDirection(board, layout, prey.position) : [0, 0, 1];
        const elder = beasts.find((other) => other.kind === "wolf" && other.owner === beast.owner && other !== beast);
        return (
          <Wolf
            key={beast.id}
            id={beast.id}
            seat={wolfSeat(board, layout, footing, prey, beasts, beast.id)}
            preyId={beast.prey}
            preyTile={onTile(layout.position(prey?.position ?? home))}
            back={[-bx, -by, -bz]}
            figures={figurePositions}
            act={actOf(beast.id)}
            portal={onTile(layout.position(gate))}
            portalHeading={headingAlong(pathDirection(board, layout, gate))}
            fed={beast.fed}
            form={beast.form}
            elder={elder?.id ?? null}
            wolves={wolves}
            crossing={footing.crossing}
            ground={footing.height}
            Portal={BloodPortal}
          />
        );
      }
      case "spider": {
        const cub = beast.cub && players.find((player) => player.id === beast.cub?.target);
        return [
          <Spider
            key={beast.id}
            stand={spiderStand(board, layout, footing, beast, players, beasts)}
            held={held(webbed(beast, players))}
            figures={figurePositions}
            act={actOf(beast.id)}
            crossing={footing.crossing}
          />,
          cub && (
            <Spider
              key={`${beast.id}:cub`}
              cub
              stand={solidStand(board, layout, footing, cub.position, 1.7)}
              held={held([cub])}
              figures={figurePositions}
              act={actOf(beast.id)}
              crossing={footing.crossing}
            />
          ),
        ];
      }
      case "frog": {
        const { at, heading } = frogSpot(board, layout, beast);
        return (
          <Frog
            key={beast.id}
            at={at}
            heading={heading}
            figures={figurePositions}
            act={actOf(beast.id)}
            cub={beast.form === "cub"}
            fire={beast.alight?.fire ?? null}
            ownerId={beast.owner}
            ground={footing.height}
          />
        );
      }
    }
  });
}

/** Her figure is hidden meanwhile (see PlayerTokens); smoke covers the change both ways. */
export function Shapes({ fx: { view, board, layout } }: { fx: BoardFx }) {
  return view.players.map((player) => {
    const kind = beastShape(view, player);
    if (!kind) return null;
    return (
      <group key={`${player.id}:${kind}`}>
        <Shape
          kind={kind}
          playerId={player.id}
          figures={figurePositions}
          heading={headingAlong(pathDirection(board, layout, player.position))}
          clungTo={player.morwen.cling?.target ?? null}
        />
        {view.fx.shift?.playerId === player.id && (
          <ShadowSmoke
            key={view.fx.shift.id}
            position={tokenPosition(view, board, layout, player.id)}
            seed={view.fx.shift.id}
            tint="#7a1220"
          />
        )}
      </group>
    );
  });
}

export function Doll({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const doll = view.fx.doll;
  if (!doll) return null;
  return (
    <VoodooDoll
      key={`doll${doll.id}`}
      ownerId={doll.playerId}
      ownerTile={onTile(tokenPosition(view, board, layout, doll.playerId))}
      targetId={doll.targetId}
      targetTile={onTile(tokenPosition(view, board, layout, doll.targetId))}
      failed={doll.failed}
      figures={figurePositions}
    />
  );
}

export function Presence({ token }: { token: TokenFx }) {
  return (
    token.player.ability === "beastCall" && (
      <CrimsonPresence active={token.isActive} call={token.abilityCast} shown={token.live.shown} />
    )
  );
}

export function Moon({ token }: { token: TokenFx }) {
  return token.player.morwen.moon > 0 && <CrimsonMoon />;
}

function onTile([x, y, z]: Vec3): Vec3 {
  return [x, y + TOP, z];
}
