"use client";

import { useFrame } from "@react-three/fiber";
import { memo, use, useEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial } from "three";
import type { Tile } from "@/game/domain/types";
import { TILE_HEIGHT, type BoardLayout, type Vec3 } from "@/features/shared/board/boardLayout";
import { SQUARE_SLAB } from "@/features/shared/board/slab";
import { pickCursor, type PickCursor } from "../pickCursor";
import { UPRIGHT_SPREAD } from "./face/canvas";
import { useTileFaceTexture } from "./face/useTileFaceTexture";
import { FinishBeacon } from "./ornaments/FinishBeacon";
import { TileOrnaments } from "./ornaments/TileOrnaments";
import { themeFor } from "./theme/tileTheme";
import { TileTag } from "./TileTag";
import { useSlabGeometry } from "./useSlabGeometry";
import { CragSlab } from "./CragSlab";
import { MarbleSlab } from "./MarbleSlab";
import { PathSlab } from "./PathSlab";
import { PickRim } from "./PickRim";
import { SlabMaskContext } from "./slabMask";

const HIGHLIGHT_FALLBACK = "#f97316";

interface TileMeshProps {
  tile: Tile;
  position: Vec3;
  /** Its slab of the road (see BoardLayout.slab); a square slab without one (rifts). */
  slab?: ReturnType<BoardLayout["slab"]>;
  /** Its face stays upright to the camera however the slab lies (realm tracks run towards it, not across). */
  upright?: boolean;
  /** Path colour at this tile (see pathColor). */
  accent: string;
  /** Direction to the next tile on the face texture, or null on the last tile. */
  arrowAngle: number | null;
  /** Portal/trap in action: flashes the tile. */
  highlighted: boolean;
  /** Within reach of the active player's next roll: breathes softly. */
  reachable: boolean;
  /** Face texture size in pixels. */
  textureSize: number;
  /** Part of a stretch hiding traps. */
  inTrapZone?: boolean;
  /** Its harm was smashed or swallowed by the Void: drawn as a wreck. */
  destroyed?: boolean;
  /** Buried under a spell (the fairy's snow, black fire): what stands on the tile is hidden. */
  covered?: boolean;
  /** Floating ornaments make way instead of turning inside the figure, and the finish trophy rises over its head. */
  occupied?: boolean;
  /** Can be picked for an ability (seals, apparitions, black fire): breathes, and a click picks it. */
  onPick?: (tile: number) => void;
  /** The pointer over it while it can be picked (an enchanted hand; the plain pointer without one). */
  pickCursor?: PickCursor;
  /** The island's mossy walkway (see PathSlab) instead of a carved stone slab; road slabs only. */
  mossy?: boolean;
  /** A slab of broken basalt (hell's way, see CragSlab) or polished marble (heaven's, see MarbleSlab); road slabs only. */
  hewn?: "basalt" | "marble";
  /** A shortcut portal comes out here (see WARP_REACH). */
  warpExit?: boolean;
}

/** Pixels the pointer may move between press and release for it to still count as a click, not a drag. */
const CLICK_SLOP = 6;

/** The side of the slab, a weathered grey; the face carries the colour (see useTileFaceTexture). */
const STONE_SIDE = "#5a554f";

// Memoized: the ~200 tiles re-render only when their own props change, not on every playback step.
export const TileMesh = memo(function TileMesh({
  tile,
  position,
  slab,
  upright = false,
  accent,
  arrowAngle,
  highlighted,
  reachable,
  textureSize,
  inTrapZone = false,
  destroyed = false,
  covered = false,
  occupied = false,
  onPick,
  pickCursor: cursor,
  mossy = false,
  hewn,
  warpExit = false,
}: TileMeshProps) {
  /** The pointer is over it while it can be picked: it rises and lights up. */
  const [hovered, setHovered] = useState(false);
  if (hovered && !onPick) setHovered(false);
  /** The pointer is over it at all: what the stone does shows in a tag above it. */
  const [peeking, setPeeking] = useState(false);
  const { outline, heading: way } = slab ?? { outline: SQUARE_SLAB, heading: 0 };
  // Laid along the way, but never upside down to the camera: on rows running right to left it turns round.
  const heading = upright ? 0 : Math.cos(way) < 0 ? way + Math.PI : way;
  const spread = upright ? UPRIGHT_SPREAD : undefined;
  const shapes = useSlabGeometry(outline, heading, spread);
  const hovering = hovered && onPick !== undefined;
  // Picked (or the picking over) under the pointer: the pointer goes back to normal.
  useEffect(() => {
    if (!hovering) return;
    document.body.style.cursor = cursor ? pickCursor(cursor) : "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovering, cursor]);
  const theme = useMemo(() => themeFor(tile, { inTrapZone, destroyed }), [tile, inTrapZone, destroyed]);
  const emissive = theme.glowIntensity > 0 ? theme.glow : HIGHLIGHT_FALLBACK;
  const glowColor = theme.kind === "regular" ? accent : theme.glow;
  const bared = slab ? hewn : undefined;
  const walkway = mossy && slab ? slab.outline : null;
  // Over a modelled walkway the face isn't drawn (its number and rune are on plaques, see TileNumbers): no texture.
  const faceTexture = useTileFaceTexture({
    tileId: tile.id,
    theme,
    accent,
    // The face is laid along the way: its arrows point relative to that.
    arrowAngle: arrowAngle === null ? null : arrowAngle - heading,
    resolution: walkway ? 0 : textureSize,
    bare: walkway !== null || bared !== undefined,
    runeless: walkway !== null,
    numberless: walkway !== null,
    numberAbove: bared !== undefined,
    onPale: bared === "marble",
    spread,
  });
  const bodyMaterial = useRef<MeshStandardMaterial>(null);
  const underglow = useRef<MeshBasicMaterial>(null);
  const underglowMesh = useRef<Mesh>(null);
  const underglowTint = useRef<string | null>(null);
  const lift = useRef<Group>(null);
  // On the island the merged road draws this slab until it's raised or lit (see PathSlabs).
  const slabMask = use(SlabMaskContext);
  const ownSlab = useRef<Mesh>(null);
  useEffect(() => () => slabMask?.set(tile.id, false), [slabMask, tile.id]);

  // Idle tiles (most of ~200) skip their frame once settled: nothing about them changes until something lights them up.
  const animated = (highlighted && !walkway) || hovering || reachable || onPick !== undefined;
  const settled = useRef(false);
  useEffect(() => {
    settled.current = false;
  }, [animated, glowColor, walkway]);

  useFrame(({ clock }, delta) => {
    if (!animated && settled.current) return;
    const time = clock.elapsedTime;
    let moving = false;
    if (bodyMaterial.current) {
      // A flash lit the whole mossy slab in the trail's orange: a modelled walkway lights up only under the pointer.
      const flashed = highlighted && !walkway;
      const pulse = flashed ? 1.2 + Math.sin(time * 10) * 0.6 : hovering ? 0.9 + Math.sin(time * 8) * 0.25 : 0;
      bodyMaterial.current.emissiveIntensity = (walkway ? 0 : theme.glowIntensity * 0.35) + pulse;
    }
    if (underglow.current) {
      // A modelled walkway only glows under the pointer while it can be picked: otherwise its own stones show.
      const breathe = hovering
        ? walkway
          ? 0.5
          : 1
        : walkway
          ? 0
          : reachable || onPick
            ? 0.75 + Math.sin(time * 4 - tile.id * 0.6) * 0.2
            : bared === "marble"
              ? 0
              : bared
                ? 0.1
                : 0.38;
      underglow.current.opacity += (breathe - underglow.current.opacity) * Math.min(1, delta * 8);
      moving ||= Math.abs(breathe - underglow.current.opacity) > 0.005;
      // Unlit, it isn't drawn at all: 200 invisible see-through draws a frame add up.
      if (underglowMesh.current) underglowMesh.current.visible = underglow.current.opacity > 0.01;
      const tint = hovering ? "#ffffff" : glowColor;
      // Parsed only when it changes: 200 tiles re-parsing a colour string every frame adds up.
      if (underglowTint.current !== tint) {
        underglowTint.current = tint;
        underglow.current.color.set(tint);
      }
    }
    if (lift.current) {
      const target = hovering ? 0.32 : reachable || onPick ? 0.06 : 0;
      lift.current.position.y += (target - lift.current.position.y) * Math.min(1, delta * 8);
      moving ||= Math.abs(target - lift.current.position.y) > 0.001;
      if (walkway && slabMask && ownSlab.current) {
        const apart = target > 0 || lift.current.position.y > 0.0005;
        ownSlab.current.visible = apart;
        slabMask.set(tile.id, apart);
      }
    }
    settled.current = !moving;
  });

  return (
    <group name="casas do tabuleiro" position={position}>
      {/* Over a modelled walkway the glow lies on top of it (beneath, its stones poke through and flicker). */}
      <mesh
        ref={underglowMesh}
        visible={!walkway}
        geometry={shapes.glow}
        position-y={walkway ? TILE_HEIGHT / 2 + 0.05 : -TILE_HEIGHT / 2 + 0.03}
        scale={walkway ? [0.92, 1, 0.92] : [1.12, 1, 1.12]}
        renderOrder={walkway ? 2 : 0}
      >
        <meshBasicMaterial
          ref={underglow}
          color={glowColor}
          transparent
          opacity={walkway ? 0 : 0.38}
          depthWrite={false}
          polygonOffset={walkway !== null}
          polygonOffsetFactor={-4}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <group ref={lift}>
        {/*
          Only the slab itself takes the pick: what stands on a tile (a floating card, an hourglass)
          can reach over the tile behind it on screen, and must not steal its click.
        */}
        <group
          onClick={
            onPick &&
            ((event) => {
              // A drag across the board (to look around) isn't a pick.
              if (event.delta > CLICK_SLOP) return;
              event.stopPropagation();
              onPick(tile.id);
            })
          }
          onPointerOver={(event) => {
            // Only the tile nearest the pointer lights up, not the ones behind it.
            event.stopPropagation();
            setPeeking(true);
            if (onPick) setHovered(true);
          }}
          onPointerOut={() => {
            setPeeking(false);
            setHovered(false);
          }}
        >
          {walkway ? (
            <>
              <PathSlab
                outline={walkway}
                materialRef={bodyMaterial}
                emissive={emissive}
                meshRef={ownSlab}
                merged={slabMask !== null}
              />
              {onPick && <PickRim outline={walkway} seed={tile.id} />}
            </>
          ) : (
            <>
              {bared === "basalt" ? (
                <CragSlab outline={outline} seed={tile.id} materialRef={bodyMaterial} emissive={emissive} />
              ) : bared === "marble" ? (
                <MarbleSlab outline={outline} materialRef={bodyMaterial} emissive={emissive} />
              ) : (
                <mesh geometry={shapes.body} castShadow receiveShadow>
                  <meshStandardMaterial
                    ref={bodyMaterial}
                    color={STONE_SIDE}
                    emissive={emissive}
                    roughness={0.9}
                    flatShading
                  />
                </mesh>
              )}
              <mesh geometry={shapes.face} position-y={TILE_HEIGHT / 2 + 0.004} receiveShadow>
                <meshStandardMaterial
                  map={faceTexture}
                  roughness={0.85}
                  transparent={bared !== undefined}
                  depthWrite={!bared}
                />
              </mesh>
            </>
          )}
        </group>
        {peeking && theme.label && <TileTag theme={theme} />}

        {!covered && (
          <TileOrnaments
            tile={tile}
            theme={theme}
            highlighted={highlighted}
            arrowAngle={arrowAngle}
            heading={heading}
            occupied={occupied}
            mossy={walkway !== null}
            warpExit={warpExit}
          />
        )}

        {tile.role === "finish" && <FinishBeacon color={theme.glow} occupied={occupied} />}
      </group>
    </group>
  );
});
