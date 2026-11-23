import { createContext } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/** Every slab face of a board painted into one canvas: one texture on the GPU instead of one per tile. */
export interface FaceAtlas {
  ctx: CanvasRenderingContext2D;
  /** Shared by every tile's view of it (see cellTexture): uploaded once. */
  texture: CanvasTexture;
  cell: number;
  columns: number;
  rows: number;
  /** Each tile's cell, in board order. */
  slots: ReadonlyMap<number, number>;
}

/** Room for `tileIds`, each `cell` pixels square, in a grid as square as it can be. */
export function createFaceAtlas(tileIds: readonly number[], cell: number): FaceAtlas | null {
  const columns = Math.max(1, Math.ceil(Math.sqrt(tileIds.length)));
  const rows = Math.max(1, Math.ceil(tileIds.length / columns));
  const canvas = document.createElement("canvas");
  canvas.width = columns * cell;
  canvas.height = rows * cell;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return { ctx, texture, cell, columns, rows, slots: new Map(tileIds.map((id, index) => [id, index])) };
}

/** A view of the tile's own cell, sharing the atlas image. */
export function cellTexture(atlas: FaceAtlas, tileId: number): CanvasTexture | null {
  const slot = atlas.slots.get(tileId);
  if (slot === undefined) return null;
  const column = slot % atlas.columns;
  const row = Math.floor(slot / atlas.columns);
  const view = atlas.texture.clone();
  view.repeat.set(1 / atlas.columns, 1 / atlas.rows);
  view.offset.set(column / atlas.columns, 1 - (row + 1) / atlas.rows);
  return view;
}

/** Paints into the tile's cell, clipped to it, then flags the shared image for upload. */
export function paintCell(
  atlas: FaceAtlas,
  tileId: number,
  logicalSize: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): void {
  const slot = atlas.slots.get(tileId);
  if (slot === undefined) return;
  const { ctx, cell, columns } = atlas;
  const x = (slot % columns) * cell;
  const y = Math.floor(slot / columns) * cell;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, cell, cell);
  ctx.clip();
  ctx.clearRect(x, y, cell, cell);
  ctx.translate(x, y);
  ctx.scale(cell / logicalSize, cell / logicalSize);
  paint(ctx);
  ctx.restore();
  atlas.texture.needsUpdate = true;
}

export const FaceAtlasContext = createContext<FaceAtlas | null>(null);
