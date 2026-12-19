import { useEffect, useMemo } from "react";
import { BufferAttribute, Color, MeshStandardMaterial, PlaneGeometry } from "three";
import { paintTexture, type Painter } from "@/features/shared/three/canvasTexture";
import { withLampGlow } from "../shared/lampGlow";
import { withGroundTextures } from "./groundTextures";
import { withPuddles } from "../shared/puddles";
import { groundAt, WATER_LEVEL, type Cover, type IslandShape } from "./terrain";
import { noise } from "./terrainNoise";
import { smoothstepBetween } from "@/features/characters/shared/easing";

/** Ground cover colours, a grim night: muddy, cold and desaturated; each vertex varies one a little. */
const COVER_COLORS: Record<Cover, string> = {
  earth: "#4d3d2c",
  grass: "#34402a",
  meadow: "#3d4a2b",
  paving: "#57565d",
  sand: "#6d6556",
  bank: "#3a3129",
  rock: "#35343d",
  snow: "#9ba4ae",
};
/** Patches the grass drifts into: deep moss in hollows, dry straw on the rises, bare stone on the steep. */
const MOSS = new Color("#2f4426");
const STRAW = new Color("#544d30");
/** Dark soil showing between the plants (see soilAt). */
const SOIL = new Color("#45372a");
const CLIFF = new Color("#3d3a3d");
/** Sand the waves wash over, darker and colder. */
const WET_SAND = new Color("#4a4842");

/** Even the barest patch keeps some green in it. */
const SOIL_MOST = 0.75;

/** Ground cells per world unit: enough for the hills. */
const CELLS_PER_UNIT = 1.6;
/** The detail texture darkens the ground by about this much on average: the colours are lifted to match. */
const DETAIL_LIFT = 1.25;

/** How bare the turf is at a point, 0 grown over to SOIL_MOST: small ragged patches of earth, more in the thin grass. */
export function soilAt(cover: Cover, x: number, z: number): number {
  if (cover !== "grass" && cover !== "meadow") return 0;
  const ragged = noise(x * 0.42 + 71, z * 0.42) * 0.65 + noise(x * 1.1 + 9, z * 1.1 + 33) * 0.35;
  const from = cover === "meadow" ? 0.56 : 0.46;
  return smoothstepBetween(from, from + 0.2, ragged) * SOIL_MOST;
}

/** One face's colour: its cover, drifting into moss, straw or bare stone by place and slope; wet by the sea. */
export function faceColor(
  cover: Cover,
  at: { x: number; z: number; height: number; upright: number },
  out: Color,
): Color {
  out.set(COVER_COLORS[cover]);
  const { x, z, height, upright } = at;
  if (cover === "grass" || cover === "meadow") {
    const patch = noise(x * 0.07 + 13, z * 0.07);
    out.lerp(MOSS, smoothstepBetween(0.55, 0.8, patch) * 0.8);
    out.lerp(STRAW, smoothstepBetween(0.35, 0.12, patch) * 0.6);
    out.lerp(SOIL, soilAt(cover, x, z));
  }
  // Steep slopes shed their grass or earth and show the stone under it.
  if (cover === "grass" || cover === "meadow" || cover === "earth" || cover === "bank")
    out.lerp(CLIFF, smoothstepBetween(0.9, 0.65, upright));
  if (cover === "sand") out.lerp(WET_SAND, smoothstepBetween(WATER_LEVEL + 0.25, WATER_LEVEL, height));
  return out.multiplyScalar((0.86 + noise(x * 2.3, z * 2.3) * 0.2) * DETAIL_LIFT);
}

/** Grit, soft blotches and tiny strokes of blades in greys, tiling, multiplied over the ground's colours. */
const paintDetail: Painter = (ctx, size, random) => {
  ctx.fillStyle = "rgb(236,236,236)";
  ctx.fillRect(0, 0, size, size);
  // Drawn at every wrapped offset so the texture repeats without a seam.
  const wrapped = (x: number, y: number, reach: number, draw: (x: number, y: number) => void) => {
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size])
        if (x + dx > -reach && x + dx < size + reach && y + dy > -reach && y + dy < size + reach) draw(x + dx, y + dy);
  };
  for (let index = 0; index < 260; index++) {
    const [x, y, radius] = [random() * size, random() * size, 6 + random() * 22];
    const shade = Math.round(190 + random() * 65);
    const gradient = (cx: number, cy: number) => {
      const fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      fill.addColorStop(0, `rgba(${shade},${shade},${shade},0.45)`);
      fill.addColorStop(1, `rgba(${shade},${shade},${shade},0)`);
      ctx.fillStyle = fill;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    };
    wrapped(x, y, radius, gradient);
  }
  ctx.lineCap = "round";
  for (let index = 0; index < 1600; index++) {
    const [x, y] = [random() * size, random() * size];
    const [length, angle] = [2 + random() * 5, -Math.PI / 2 + (random() - 0.5) * 1.2];
    const dark = random() < 0.7;
    ctx.strokeStyle = dark ? `rgba(70,70,70,${0.25 + random() * 0.25})` : `rgba(255,255,255,${0.2 + random() * 0.2})`;
    ctx.lineWidth = 0.8 + random() * 1.2;
    wrapped(x, y, length, (cx, cy) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * length, cy + Math.sin(angle) * length);
      ctx.stroke();
    });
  }
};

/** How much of each photographed surface (grass, sand, earth, rock, snow) lies on a cover, `soil` of the grass worn to earth; steep is rock. */
export function coverWeights(cover: Cover, upright: number, soil = 0): [number, number, number, number, number] {
  const kept = smoothstepBetween(0.65, 0.9, upright);
  if (cover === "grass" || cover === "meadow") return [kept * (1 - soil), 0, kept * soil, 1 - kept, 0];
  if (cover === "sand") return [0, 1, 0, 0, 0];
  if (cover === "earth" || cover === "bank") return [0, 0, kept, 1 - kept, 0];
  if (cover === "rock") return [0, 0, 0, 1, 0];
  if (cover === "snow") return [0, 0, 0, 1 - kept, kept];
  return [0, 0, 0, 0, 0];
}

export function useIslandGround(shape: IslandShape) {
  const result = useMemo(() => {
    const width = shape.halfWidth * 2.3;
    const depth = shape.halfDepth * 2.3;
    const geometry = new PlaneGeometry(
      width,
      depth,
      Math.ceil(width * CELLS_PER_UNIT),
      Math.ceil(depth * CELLS_PER_UNIT),
    );
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, 0, shape.centerZ);
    const position = geometry.getAttribute("position");
    for (let index = 0; index < position.count; index++) {
      position.setY(index, groundAt(shape, position.getX(index), position.getZ(index)).height);
    }
    // Smooth, not faceted: covers and colours blend from corner to corner, as real ground does.
    geometry.computeVertexNormals();
    const normals = geometry.getAttribute("normal");
    const colors = new Float32Array(position.count * 3);
    const covers = new Float32Array(position.count * 3);
    const highCovers = new Float32Array(position.count * 2);
    const color = new Color();
    for (let index = 0; index < position.count; index++) {
      const [x, height, z] = [position.getX(index), position.getY(index), position.getZ(index)];
      const { cover } = groundAt(shape, x, z);
      const upright = Math.abs(normals.getY(index));
      faceColor(cover, { x, z, height, upright }, color).toArray(colors, index * 3);
      const [grass, sand, earth, rock, snow] = coverWeights(cover, upright, soilAt(cover, x, z));
      covers.set([grass, sand, earth], index * 3);
      highCovers.set([rock, snow], index * 2);
    }
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    geometry.setAttribute("groundCover", new BufferAttribute(covers, 3));
    geometry.setAttribute("groundCoverHigh", new BufferAttribute(highCovers, 2));
    const detail = paintTexture({ size: 256, draw: paintDetail, seed: 23, tile: true });
    detail.anisotropy = 8;
    // Puddles pool on earth and grass, not on sand (it soaks in) or snow.
    const material = withLampGlow(
      withPuddles(
        withGroundTextures(new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), detail, DETAIL_LIFT),
        "vGroundCover.x * 0.6 + vGroundCover.z + vGroundCoverHigh.x * 0.3",
      ),
    );
    return { geometry, material, detail };
  }, [shape]);
  useEffect(
    () => () => {
      result.geometry.dispose();
      result.material.dispose();
      result.detail.dispose();
    },
    [result],
  );
  return result;
}
