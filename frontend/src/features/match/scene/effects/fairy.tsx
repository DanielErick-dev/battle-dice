/** Crystal Fairy: her wand and snow, the tiles she enchants and the Eternal Winter. */

import { useMemo } from "react";
import { Vector3, type Object3D } from "three";
import { HELL_ICE_ROUNDS, frozenTiles } from "@/game/domain/characters/fairy/winter";
import type { PlayerId } from "@/game/domain/types";
import { playerColor } from "@/features/characters";
import type { MatchView } from "../../model/matchView";
import type { BoardLayout } from "@/features/shared/board/boardLayout";
import { FIGURE_HEIGHT } from "@/features/characters/core/figure";
import { FrostStream } from "@/features/characters/fairy/FrostStream";
import { FrostWand } from "@/features/characters/fairy/FrostWand";
import { SnowBind } from "@/features/characters/fairy/SnowBind";
import { SnowHopBurst } from "@/features/characters/fairy/SnowHopBurst";
import { EnchantedSnow } from "@/features/characters/fairy/EnchantedSnow";
import { SQUARE_SLAB } from "@/features/shared/board/slab";
import { WinterIce } from "@/features/characters/fairy/WinterIce";
import { Delayed } from "../vfx/TrapSmash";
import type { BoardFx, TokenFx } from "./types";

/** Anyone stuck in her snow: it wraps them, then just their legs. */
export function Snowbound({ token }: { token: TokenFx }) {
  return <SnowBind rounds={token.player.snowbound?.rounds ?? 0} />;
}

export function SnowHop({ token }: { token: TokenFx }) {
  return (
    token.hopBurst !== null && (
      <Delayed key={`hop${token.hopBurst}`} seconds={token.character?.hopTakeoffSeconds ?? 0}>
        <SnowHopBurst />
      </Delayed>
    )
  );
}

export function FrostWandProp({ token, figure }: { token: TokenFx; figure: Object3D }) {
  return token.character?.wand && <FrostWand figure={figure} active={token.live.wandOut} tip={token.wandTip} />;
}

export function EnchantedTiles({ fx: { view, layout, shown } }: { fx: BoardFx }) {
  const showing = view.enchantedTiles.filter(({ tile }) => shown(tile));
  return [...new Set(showing.map(({ owner }) => owner))].map((owner) => (
    <EnchantedSnow
      key={`enchanted${owner}`}
      tiles={showing
        .filter((snow) => snow.owner === owner)
        .map(({ tile }) => ({
          tile,
          position: layout.position(tile),
          outline: layout.slab(tile)?.outline ?? SQUARE_SLAB,
        }))}
      color={playerColor(owner)}
      // Snow Zarek's Void took over turns violet, so nobody mistakes it for the fairy's.
      look={view.players.find((player) => player.id === owner)?.ability === "theVoid" ? "void" : "fairy"}
    />
  ));
}

/** Snow on every frozen tile, like her enchanted ones; snowed and burning tiles keep their own look. */
export function EternalWinter({ fx: { view, board, layout } }: { fx: BoardFx }) {
  const tiles = useMemo(() => {
    const covered = new Set([...view.enchantedTiles, ...view.blackFlames].map(({ tile }) => tile));
    // Hell's fire eats its ice round by round (see HELL_ICE_ROUNDS): it sinks as it melts.
    const melting = new Map((view.winter?.melting ?? []).map(({ tile, rounds }) => [tile, rounds / HELL_ICE_ROUNDS]));
    return frozenTiles(view.winter, board.startTile)
      .filter((tile) => !covered.has(tile))
      .map((tile) => ({
        tile,
        position: layout.position(tile),
        outline: layout.slab(tile)?.outline ?? SQUARE_SLAB,
        melt: melting.get(tile) ?? 0,
      }));
  }, [view.winter, view.enchantedTiles, view.blackFlames, board, layout]);
  return (
    <WinterIce
      tiles={tiles}
      color={view.winter ? playerColor(view.winter.owner) : "#7dd3fc"}
      capacity={board.tiles.length}
    />
  );
}

export function SnowStream({ fx: { view, layout, wandTips } }: { fx: BoardFx }) {
  const stream = view.fx.frostStream;
  return (
    stream && (
      <FrostStream
        key={`frost${stream.id}`}
        from={streamStart(view, layout, wandTips.get(stream.playerId), stream.playerId)}
        to={layout.position(stream.tile)}
      />
    )
  );
}

/** Her wand's tip, or above her head if it's never been seen. */
function streamStart(view: MatchView, layout: BoardLayout, tip: Vector3 | undefined, playerId: PlayerId): Vector3 {
  if (tip && tip.lengthSq() > 0) return tip;
  const tile = view.players.find((player) => player.id === playerId)?.position ?? 0;
  const [x, y, z] = layout.position(tile);
  return new Vector3(x, y + FIGURE_HEIGHT * 0.8, z);
}
