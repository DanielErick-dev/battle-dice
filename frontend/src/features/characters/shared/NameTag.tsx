"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from "three";
import { context2d } from "@/features/shared/three/canvasTexture";

/** The tag's height as a share of the screen's; it keeps that size however far the camera is. */
const SCREEN_HEIGHT = 0.012;
const CANVAS_HEIGHT = 48;
/** Gap between stacked tags, in tag heights. */
const STACK_STEP = 1.15;

interface PlacedTag {
  x: number;
  /** Bottom of the tag as drawn, in NDC. */
  y: number;
  halfWidth: number;
}
/** Last frame's placed tags per stack group, by rank: a tag reads the ones below it. */
const placedTags = new Map<string, Map<number, PlacedTag>>();
const anchor = new Vector3();
const worldScale = new Vector3();

/** Drawn on top at a fixed screen size; dimmer when not `active` (not the player whose turn it is). */
export function NameTag({
  text,
  color,
  team,
  active = true,
  y,
  size = 1,
  stack = 0,
  group,
}: {
  text: string;
  color: string;
  /** Their team's colour, in a dot before the name. */
  team?: string;
  active?: boolean;
  y: number;
  /** Multiplies the tag's size, to make up for a parent's scale (the token's effects are scaled up). */
  size?: number;
  /** Rank among tags of figures sharing a tile: it sits above every lower-ranked tag it would cover on screen. */
  stack?: number;
  /** Which tags stack together (one key per tile); without one the tag simply rises `stack` tag heights. */
  group?: string;
}) {
  const sprite = useRef<Sprite>(null);
  const { texture, aspect } = useMemo(() => drawTag(text, color, team), [text, color, team]);
  const material = useMemo(
    () =>
      new SpriteMaterial({
        map: texture,
        opacity: active ? 1 : 0.7,
        sizeAttenuation: false,
        depthTest: false,
        transparent: true,
      }),
    [texture, active],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => {
    if (group === undefined) return;
    return () => {
      const placed = placedTags.get(group);
      placed?.delete(stack);
      if (placed?.size === 0) placedTags.delete(group);
    };
  }, [group, stack]);

  // Figures on one tile stand at different depths, so a fixed rise per rank can still overlap once projected.
  useFrame(({ camera }) => {
    const node = sprite.current;
    if (!node || group === undefined) return;
    anchor.setFromMatrixPosition(node.matrixWorld).project(camera);
    node.getWorldScale(worldScale);
    const height = worldScale.y * camera.projectionMatrix.elements[5];
    const halfWidth = (worldScale.x * camera.projectionMatrix.elements[0]) / 2;
    const placed = placedTags.get(group) ?? new Map<number, PlacedTag>();
    placedTags.set(group, placed);
    let bottom = anchor.y;
    for (const [rank, below] of placed) {
      if (rank < stack && Math.abs(below.x - anchor.x) < below.halfWidth + halfWidth) {
        bottom = Math.max(bottom, below.y + height * STACK_STEP);
      }
    }
    placed.set(stack, { x: anchor.x, y: bottom, halfWidth });
    node.center.y = height > 0 ? -(bottom - anchor.y) / height : 0;
  });

  return (
    <sprite
      ref={sprite}
      material={material}
      position-y={y}
      scale={[SCREEN_HEIGHT * size * aspect, SCREEN_HEIGHT * size, 1]}
      center-y={group === undefined ? -stack * STACK_STEP : 0}
      renderOrder={20}
    />
  );
}

function drawTag(text: string, color: string, team?: string) {
  const font = `900 ${Math.round(CANVAS_HEIGHT * 0.46)}px system-ui, sans-serif`;
  const measure = context2d(document.createElement("canvas"));
  measure.font = font;
  const label = text.toUpperCase();
  const dot = team ? CANVAS_HEIGHT * 0.55 : 0;
  const width = Math.ceil(measure.measureText(label).width + CANVAS_HEIGHT * 0.9 + dot);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = CANVAS_HEIGHT;
  const context = context2d(canvas);
  const radius = CANVAS_HEIGHT / 2 - 2;
  context.beginPath();
  context.roundRect(2, 2, width - 4, CANVAS_HEIGHT - 4, radius);
  context.fillStyle = "rgba(0,0,0,0.7)";
  context.fill();
  context.lineWidth = 3;
  context.strokeStyle = color;
  context.stroke();
  if (team) {
    context.beginPath();
    context.arc(CANVAS_HEIGHT * 0.52, CANVAS_HEIGHT / 2, CANVAS_HEIGHT * 0.2, 0, Math.PI * 2);
    context.fillStyle = team;
    context.fill();
  }
  context.font = font;
  context.fillStyle = "white";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label, (width + dot) / 2, CANVAS_HEIGHT / 2 + 1);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return { texture, aspect: width / CANVAS_HEIGHT };
}
