"use client";

import { useContext, useMemo } from "react";
import { LowDetailContext } from "../shared/detail";
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from "three";
import { seededRandom } from "@/game/domain/core/random";
import { Instances, type Placed } from "../shared/Instances";
import { useWind } from "../shared/wind";

/** A blade: a thin strip tapering to a point, its segments climbing to a height of 1 (scaled per blade). */
const SEGMENTS = 4;
const BLADE_WIDTH = 0.045;
/** Blades per tuft spot (fewer on low quality), how far they spread, and how tall they stand. */
const BLADES = 7;
const BLADES_LOW = 3;
const SPREAD = 0.28;
const HEIGHT = { least: 0.22, more: 0.26 };
/** Dark at the root, lit at the tip: the root colour and the two tip colours a meadow mixes between. */
const ROOT = new Color("#121a14");
const TIPS = [new Color("#4d6b45"), new Color("#6b7a44")];

function bladeGeometry(segments: number): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let step = 0; step <= segments; step++) {
    const share = step / segments;
    const half = (BLADE_WIDTH / 2) * (1 - share);
    // Curved forward a little, more towards the tip.
    const lean = share * share * 0.12;
    positions.push(-half, share, lean, half, share, lean);
    const shade = 0.25 + share * 0.75;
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
export function GrassTufts({ tufts }: { tufts: readonly Placed[] }) {
  const low = useContext(LowDetailContext);
  const material = useWind(bladeMaterial, { sway: 0.3, height: 1, trodden: true });
  const blades = useMemo(() => {
    const random = seededRandom(97);
    const perTuft = low ? BLADES_LOW : BLADES;
    const tint = new Color();
    return tufts.flatMap((tuft) =>
      Array.from({ length: perTuft }, (): Placed => {
        const angle = random() * Math.PI * 2;
        const reach = Math.sqrt(random()) * SPREAD * tuft.size;
        tint.copy(ROOT).lerp(TIPS[random() < 0.7 ? 0 : 1] ?? ROOT, 0.75 + random() * 0.25);
        return {
          x: tuft.x + Math.cos(angle) * reach,
          y: tuft.y,
          z: tuft.z + Math.sin(angle) * reach,
          size: (HEIGHT.least + random() * HEIGHT.more) * tuft.size,
          turn: random() * Math.PI * 2,
          tilt: (random() - 0.5) * 0.3,
          color: `#${tint.getHexString()}`,
        };
      }),
    );
  }, [tufts, low]);
  return <Instances name="grama" geometry={blade} low={farBlade} material={material} items={blades} />;
}
