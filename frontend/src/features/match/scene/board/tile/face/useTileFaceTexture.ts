import { useContext, useEffect, useMemo } from "react";
import { cellTexture, FaceAtlasContext, paintCell } from "./faceAtlas";
import { CanvasTexture, Color, SRGBColorSpace } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { CENTER, SIZE, UPRIGHT_MARKS, type TileFace } from "./canvas";
import { engrave, paintNumber } from "./carving";
import { runePath } from "./rune";
import { paintEmberCracks, paintShattered, paintStone } from "./stone";

/**
 * Paints a road slab's face (see TileMesh), laid along the way, into a texture so it lives in the 3D scene; none at
 * resolution 0 (a modelled walkway shows no face: ~200 unused textures otherwise).
 */
export function useTileFaceTexture({
  tileId,
  theme,
  accent,
  arrowAngle,
  resolution,
  bare,
  runeless,
  numberless,
  numberAbove,
  onPale,
  spread,
}: TileFace): CanvasTexture | null {
  const atlas = useContext(FaceAtlasContext);
  const texture = useMemo(() => {
    if (resolution === 0) return null;
    // On a board with an atlas, the face is painted into its cell and the tile gets a view of it.
    if (atlas?.slots.has(tileId)) {
      paintCell(atlas, tileId, SIZE, (ctx) =>
        paintFace(ctx, {
          tileId,
          theme,
          accent,
          arrowAngle,
          resolution,
          bare,
          runeless,
          numberless,
          numberAbove,
          onPale,
          spread,
        }),
      );
      return cellTexture(atlas, tileId);
    }
    const canvas = document.createElement("canvas");
    canvas.width = resolution;
    canvas.height = resolution;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(resolution / SIZE, resolution / SIZE);
      paintFace(ctx, {
        tileId,
        theme,
        accent,
        arrowAngle,
        resolution,
        bare,
        runeless,
        numberless,
        numberAbove,
        onPale,
        spread,
      });
    }

    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    result.anisotropy = 8;
    return result;
  }, [atlas, tileId, theme, accent, arrowAngle, resolution, bare, runeless, numberless, numberAbove, onPale, spread]);

  useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

/** Dark enough to read as inlaid in pale marble. */
function deepened(colour: string): string {
  const { h, s } = new Color(colour).getHSL({ h: 0, s: 0, l: 0 });
  return `#${new Color().setHSL(h, Math.min(1, s * 1.1), 0.19).getHexString()}`;
}

function paintFace(ctx: CanvasRenderingContext2D, face: TileFace): void {
  const { theme } = face;
  const random = seededRandom(face.tileId * 7919);
  const colour = theme.kind === "regular" ? face.accent : theme.glow;
  const glow = face.onPale ? deepened(colour) : colour;

  // Floated over a modelled slab there's no stone to crack: only the rune (if any) and the number.
  if (!face.bare) {
    paintStone(ctx, random, theme.kind === "regular" ? null : theme.glow);
    if (theme.kind === "trapZone") paintEmberCracks(ctx, random);
    if (theme.kind === "destroyed") paintShattered(ctx, theme.glow, random);
  }
  ctx.save();
  if (face.spread) {
    ctx.translate(CENTER, CENTER);
    ctx.scale(UPRIGHT_MARKS / face.spread, UPRIGHT_MARKS / face.spread);
    ctx.translate(-CENTER, -CENTER);
  }
  if (!face.runeless)
    engrave(ctx, glow, theme.kind === "regular" && !face.onPale ? 0.55 : 1, () => runePath(ctx, face));
  if (!face.numberless) paintNumber(ctx, theme.badge ?? String(face.tileId), glow, face.bare && !face.numberAbove);
  ctx.restore();
}
