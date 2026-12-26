import {
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  TorusGeometry,
  Vector3,
} from "three";
import { jitter } from "../shared/hash";

const SEGMENTS = 9;
const UP = new Vector3(0, 1, 0);
const from = new Vector3();
const to = new Vector3();
const middle = new Vector3();
const size = new Vector3();
const along = new Vector3();
const across = new Vector3();
const turn = new Quaternion();
const pose = new Matrix4();
const tilt = new Quaternion();

export interface Strand {
  /** How far the middle hangs under the straight line. */
  sag: number;
  /** Threads side by side, tied to each other by rungs. */
  threads: number;
  /** How far apart they run at the middle. */
  spread: number;
  thickness: number;
}

/** Spider silk between moving ends, all of it in two draw calls: rewritten every frame between `begin` and `end`. */
export class Silk {
  readonly lines: InstancedMesh;
  readonly loops: InstancedMesh;
  private line = 0;
  private loop = 0;
  private readonly material: MeshStandardMaterial;

  constructor(color = "#d9d4cc", glow = 0.16) {
    this.material = new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.5 });
    this.lines = new InstancedMesh(new CylinderGeometry(1, 1, 1, 5, 1, true), this.material, 420);
    this.loops = new InstancedMesh(new TorusGeometry(1, 0.035, 5, 28), this.material, 40);
    // Rewritten all over the board every frame: bounds would only ever be stale.
    this.lines.frustumCulled = this.loops.frustumCulled = false;
    this.lines.count = this.loops.count = 0;
  }

  begin(): void {
    this.line = this.loop = 0;
  }

  private stick(a: Vector3, b: Vector3, thickness: number): void {
    if (this.line >= this.lines.instanceMatrix.count) return;
    along.subVectors(b, a);
    const length = along.length();
    if (length < 1e-4) return;
    turn.setFromUnitVectors(UP, along.divideScalar(length));
    pose.compose(middle.lerpVectors(a, b, 0.5), turn, size.set(thickness, length, thickness));
    this.lines.setMatrixAt(this.line++, pose);
  }

  /** `reach` (0–1) draws only the part spun so far. */
  thread(a: Vector3, b: Vector3, { sag, threads, spread, thickness }: Strand, time: number, reach = 1): void {
    across.subVectors(b, a).cross(UP);
    if (across.lengthSq() < 1e-6) across.set(1, 0, 0);
    across.normalize();
    const place = (out: Vector3, share: number, thread: number) => {
      const belly = 4 * share * (1 - share);
      const side = threads === 1 ? 0 : thread / (threads - 1) - 0.5;
      const sway = Math.sin(time * 1.6 + share * 5 + thread * 2.1) * 0.03 * belly;
      return out
        .lerpVectors(a, b, share)
        .addScaledVector(across, side * spread * belly + sway)
        .addScaledVector(UP, -sag * belly * (1 + 0.35 * jitter(thread, 3)) + side * spread * 0.5 * belly);
    };
    const count = Math.max(1, Math.round(SEGMENTS * reach));
    for (let thread = 0; thread < threads; thread++) {
      for (let index = 0; index < count; index++) {
        this.stick(place(from, index / SEGMENTS, thread), place(to, (index + 1) / SEGMENTS, thread), thickness);
        if (thread > 0 && index > 0)
          this.stick(place(from, index / SEGMENTS, thread - 1), place(to, index / SEGMENTS, thread), thickness * 0.7);
      }
    }
  }

  /** Wound round a figure standing at `feet`, from the knees to the chest. */
  wrap(feet: Vector3, height: number, seed: number, amount: number): void {
    const rings = Math.round(7 * amount);
    for (let ring = 0; ring < rings && this.loop < this.loops.instanceMatrix.count; ring++) {
      const share = ring / 6;
      along.set((jitter(ring, seed) - 0.5) * 0.7, (jitter(ring, seed + 1) - 0.5) * 0.7, 1).normalize();
      turn.setFromUnitVectors(across.set(0, 0, 1), UP);
      tilt.setFromUnitVectors(UP, along.set(along.x * 0.6, 1, along.y * 0.6).normalize());
      const radius = height * (0.12 + 0.045 * Math.sin(share * Math.PI));
      pose.compose(
        middle.copy(feet).addScaledVector(UP, height * (0.2 + share * 0.4)),
        turn.premultiply(tilt),
        size.setScalar(radius),
      );
      this.loops.setMatrixAt(this.loop++, pose);
    }
  }

  end(): void {
    this.lines.count = this.line;
    this.loops.count = this.loop;
    this.lines.instanceMatrix.needsUpdate = this.loops.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.lines.geometry.dispose();
    this.loops.geometry.dispose();
    this.material.dispose();
    this.lines.dispose();
    this.loops.dispose();
  }
}
