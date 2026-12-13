"use client";

import { useContext, useMemo } from "react";
import { LowDetailContext } from "../shared/detail";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { Instances, type Placed } from "../shared/Instances";
import { useWind } from "../shared/wind";
import { noise } from "./terrainNoise";
import { smoothstepBetween } from "@/features/characters/shared/easing";

/** A blade: a thin strip tapering to a point, its segments climbing to a height of 1 (scaled per blade). */
const SEGMENTS = 4;
const BLADE_WIDTH = 0.07;
/** Blades per tuft spot (fewer on low quality), how far they spread, and how tall they stand (a few shoot up). */
const BLADES = 14;
const BLADES_LOW = 3;
const SPREAD = 0.3;
const HEIGHT = { least: 0.18, more: 0.24, tall: 0.22 };
const TALL_SHARE = 0.12;
/** Dark at the root, lit at the tip: the root colour and the tip colours a meadow mixes between. */
const ROOT = new Color("#1f2b1b");
const TIPS = [new Color("#5d7a4a"), new Color("#7d8a4c"), new Color("#4c6a42")];
/** Dry straw in whole patches of the meadow, and a dead blade here and there in any tuft. */
const STRAW = [new Color("#8c7f4e"), new Color("#a3915a")];
const DEAD = new Color("#5b4a33");
const DEAD_SHARE = 0.1;
/** Tall grass at the green's edges: blades per clump (fewer on low), how tall, and its paler, drier tips. */
const TALL_BLADES = 6;
const TALL_BLADES_LOW = 2;
const TALL_HEIGHT = { least: 0.42, more: 0.3 };
const TALL_TIPS = [new Color("#7b7a4a"), new Color("#5d6b40"), new Color("#8a7d52")];

function bladeGeometry(segments: number): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let step = 0; step <= segments; step++) {
    const share = step / segments;
    const half = (BLADE_WIDTH / 2) * (1 - share);
    // Curved forward a little, more towards the tip.
    const lean = share * share * 0.16;
    positions.push(-half, share, lean, half, share, lean);
    // Darker low in the clump, where the blades shade each other, not black: real turf is lit through.
    const shade = 0.55 + share * 0.45;
    colors.push(shade, shade, shade, shade, shade, shade);
    if (step < segments) {
      const row = step * 2;
      indices.push(row, row + 1, row + 2, row + 1, row + 3, row + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const blade = bladeGeometry(SEGMENTS);
/** Far from the camera a blade is a single tapering triangle pair (see useChunkLod). */
const farBlade = bladeGeometry(1);
const bladeMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide });

/** Each tuft spot grown into a clump of blades swaying in the wind and parting where figures walk. */
export function GrassTufts({ tufts, edges }: { tufts: readonly Placed[]; edges: readonly Placed[] }) {
  const low = useContext(LowDetailContext);
  const material = useWind(bladeMaterial, { sway: 0.3, height: 1, trodden: true, thinFar: true });
  const blades = useMemo(() => {
    const random = seededRandom(97);
    const tint = new Color();
    const tall = edges.flatMap((edge) =>
      Array.from({ length: low ? TALL_BLADES_LOW : TALL_BLADES }, (): Placed => {
        const angle = random() * Math.PI * 2;
        const reach = Math.sqrt(random()) * SPREAD * 1.3 * edge.size;
        tint.copy(ROOT).lerp(TALL_TIPS[Math.floor(random() * TALL_TIPS.length)]!, 0.8 + random() * 0.2);
        return {
          x: edge.x + Math.cos(angle) * reach,
          y: edge.y,
          z: edge.z + Math.sin(angle) * reach,
          size: (TALL_HEIGHT.least + random() * TALL_HEIGHT.more) * Math.max(1, edge.size),
          turn: random() * Math.PI * 2,
          tilt: (random() - 0.5) * 0.45,
          color: `#${tint.getHexString()}`,
        };
      }),
    );
    const short = tufts.flatMap((tuft) => {
      // Fuller tufts (the meadows') grow more blades.
      const perTuft = Math.max(1, Math.round((low ? BLADES_LOW : BLADES) * tuft.size));
      // How much of this tuft has dried out: none in most of the meadow, most of it in its straw patches.
      const dry = smoothstepBetween(0.58, 0.75, noise(tuft.x * 0.11 + 31, tuft.z * 0.11)) * 0.85;
      return Array.from({ length: perTuft }, (): Placed => {
        const angle = random() * Math.PI * 2;
        const reach = Math.sqrt(random()) * SPREAD * tuft.size;
        const pick = random();
        const tip =
          pick < DEAD_SHARE
            ? DEAD
            : random() < dry
              ? STRAW[pick < 0.55 ? 0 : 1]!
              : TIPS[pick < 0.6 ? 0 : pick < 0.85 ? 1 : 2]!;
        tint.copy(ROOT).lerp(tip, 0.75 + random() * 0.25);
        const tall = random() < TALL_SHARE ? HEIGHT.tall : 0;
        return {
          x: tuft.x + Math.cos(angle) * reach,
          y: tuft.y,
          z: tuft.z + Math.sin(angle) * reach,
          size: (HEIGHT.least + random() * HEIGHT.more + tall) * tuft.size,
          turn: random() * Math.PI * 2,
          tilt: (random() - 0.5) * 0.3,
          color: `#${tint.getHexString()}`,
        };
      });
    });
    return [...short, ...tall];
  }, [tufts, edges, low]);
  return <Instances name="grama" geometry={blade} low={farBlade} material={material} items={blades} />;
}
