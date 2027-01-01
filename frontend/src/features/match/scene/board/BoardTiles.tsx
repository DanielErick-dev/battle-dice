"use client";

import { useEffect, useMemo } from "react";
import { frozenTiles } from "@/game/domain/characters/fairy/winter";
import type { Board, TileId } from "@/game/domain/types";
import type { BoardLayout } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB } from "@/features/shared/board/slab";
import type { MapId } from "@/features/shared/presets/maps";
import { PickedTileMark } from "@/features/characters/shared/PickedTileMark";
import type { MatchView } from "../../model/matchView";
import { RealmTrackView } from "../realm/RealmTrackView";
import { directionBetween } from "./boardState";
import type { BoardPicking } from "./pickCursor";
import { TileLinks } from "./TileLinks";
import { TileMesh } from "./tile/TileMesh";
import { PathSlabs } from "./tile/PathSlabs";
import { createSlabMask, SlabMaskContext } from "./tile/slabMask";
import { createFaceAtlas, FaceAtlasContext } from "./tile/face/faceAtlas";
import { pathColor } from "./tile/theme/pathColor";
import { themeFor } from "./tile/theme/tileTheme";
import { showsRune, TileNumbers } from "./tile/TileNumber";

/** Zarek's violet, on the rifts his Void opens. */
const RIFT_ACCENT = "#8b5cf6";
/** A face's cell in the shared atlas: the whole face fits a 256 px square without visible loss at play distance. */
const ATLAS_CELL = 256;
/** Above this many tiles, face textures drop to half resolution to save GPU memory. */
const HIGH_RES_TILE_LIMIT = 50;

interface BoardTilesProps {
  board: Board;
  layout: BoardLayout;
  view: MatchView;
  mapId: MapId;
  picking: BoardPicking | null;
  /** Flashed: a portal or trap in action. */
  highlighted: ReadonlySet<TileId>;
  /** Within reach of the active player's roll. */
  reachable: ReadonlySet<TileId>;
  /** Someone has stopped on it. */
  occupied: ReadonlySet<TileId>;
  /** Realm tracks whose portal is open (see openTrackPortals). */
  openTracks: ReadonlySet<number>;
}

/** The trail itself: every tile, its number plaques and links, picked marks, and the realm tracks. */
export function BoardTiles({
  board,
  layout,
  view,
  mapId,
  picking,
  highlighted,
  reachable,
  occupied,
  openTracks,
}: BoardTilesProps) {
  const mainTiles = useMemo(() => board.tiles.filter((tile) => !tile.track), [board]);
  const trapZoneTiles = useMemo(() => new Set(board.trapZones.flatMap((zone) => zone.tiles)), [board]);
  // Shortcut portals (no realm) come out on these tiles.
  const warpExits = useMemo(
    () => new Set(board.tiles.flatMap(({ effect }) => (effect.kind === "portal" && !effect.realm ? [effect.to] : []))),
    [board],
  );
  // Snowed-over, frozen and burning tiles (black fire, Akane's scarlet flames) hide what stands on them.
  const coveredTiles = useMemo(
    () =>
      new Set([
        ...[...view.enchantedTiles, ...view.blackFlames, ...view.scarletFlames].map(({ tile }) => tile),
        ...frozenTiles(view.winter, board.startTile),
      ]),
    [view.enchantedTiles, view.blackFlames, view.scarletFlames, view.winter, board.startTile],
  );
  const textureSize = board.finishTile > HIGH_RES_TILE_LIMIT ? 256 : 512;
  // Off the island every slab paints a face: all of them share one atlas texture (the island draws none).
  const mainTileKey = mainTiles.map((tile) => tile.id).join(",");
  const faceAtlas = useMemo(
    () =>
      mapId === "island"
        ? null
        : createFaceAtlas(mainTileKey.split(",").map(Number), Math.min(textureSize, ATLAS_CELL)),
    [mapId, mainTileKey, textureSize],
  );
  useEffect(() => () => faceAtlas?.texture.dispose(), [faceAtlas]);
  // The island's tiles show their numbers on plaques by the road, all drawn at once (see TileNumbers).
  const destroyedKey = view.destroyedTraps.join(",");
  const numberPlaques = useMemo(
    () =>
      mainTiles.map((tile) => {
        const accent = tile.rift ? RIFT_ACCENT : pathColor((tile.id - 1) / (board.finishTile - 1));
        const theme = themeFor(tile, {
          inTrapZone: trapZoneTiles.has(tile.id),
          destroyed: destroyedKey.split(",").includes(String(tile.id)),
        });
        return {
          text: theme.badge ?? String(tile.id),
          rune: showsRune(tile, theme) ? theme : undefined,
          accent: theme.kind === "regular" ? accent : theme.glow,
          position: layout.position(tile.id),
          outline: layout.slab(tile.id)?.outline ?? SQUARE_SLAB,
        };
      }),
    [mainTiles, board.finishTile, trapZoneTiles, destroyedKey, layout],
  );
  const lastTile = board.finishTile;
  // The island draws its walkway slabs merged into one mesh: ~200 draws down to one.
  const island = mapId === "island";
  const maxTileId = useMemo(() => Math.max(0, ...board.tiles.map((tile) => tile.id)), [board]);
  const slabMask = useMemo(() => (island ? createSlabMask(maxTileId + 1) : null), [island, maxTileId]);
  useEffect(() => () => slabMask?.texture.dispose(), [slabMask]);
  const roadSlabs = useMemo(
    () =>
      island
        ? mainTiles.flatMap((tile) => {
            const outline = layout.slab(tile.id)?.outline;
            return outline ? [{ tile: tile.id, position: layout.position(tile.id), outline }] : [];
          })
        : [],
    [island, mainTiles, layout],
  );

  return (
    <>
      {slabMask && <PathSlabs slabs={roadSlabs} mask={slabMask} />}
      <SlabMaskContext value={slabMask}>
        <FaceAtlasContext value={faceAtlas}>
          {mainTiles.map((tile) => (
            <TileMesh
              key={tile.id}
              tile={tile}
              position={layout.position(tile.id)}
              slab={layout.slab(tile.id)}
              accent={tile.rift ? RIFT_ACCENT : pathColor((tile.id - 1) / (lastTile - 1))}
              arrowAngle={tile.next !== null ? directionBetween(layout, tile.id, tile.next) : null}
              highlighted={highlighted.has(tile.id)}
              reachable={reachable.has(tile.id)}
              textureSize={textureSize}
              inTrapZone={trapZoneTiles.has(tile.id)}
              destroyed={view.destroyedTraps.includes(tile.id)}
              covered={coveredTiles.has(tile.id)}
              occupied={occupied.has(tile.id)}
              onPick={picking?.tiles.has(tile.id) ? picking.onPick : undefined}
              pickCursor={picking?.cursor}
              mossy={mapId === "island"}
              warpExit={warpExits.has(tile.id)}
            />
          ))}
        </FaceAtlasContext>
      </SlabMaskContext>
      {mapId === "island" && <TileNumbers plaques={numberPlaques} />}
      {picking?.picked.map(({ tile, tag, color }, pick) => (
        // The same tile can be picked twice.
        <PickedTileMark key={`${pick}:${tile}`} position={layout.position(tile)} tag={tag} color={color} />
      ))}
      <TileLinks board={board} layout={layout} activeFrom={view.effect?.from ?? null} />
      {board.tracks.map((track) => (
        <RealmTrackView
          key={track.portal}
          track={track}
          board={board}
          layout={layout}
          open={openTracks.has(track.portal)}
          highlighted={highlighted}
          reachable={reachable}
          occupied={occupied}
          textureSize={textureSize}
          picking={picking}
        />
      ))}
    </>
  );
}
