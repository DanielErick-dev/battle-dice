import type { Color, Mesh } from "three";
import { Puffs } from "../shared/puffs";

/** One puff let go: where from, how it moves (units a second), and how it grows and fades. */
export interface Puff {
  at: readonly [number, number, number];
  velocity: readonly [number, number, number];
  seconds: number;
  /** Size as it is born and as it dies. */
  size: readonly [number, number];
  alpha: number;
  /** Turns a second it goes round the vertical through `round`. */
  swirl?: number;
  round?: readonly [number, number];
  /** Pulled along this way, harder and harder (units a second squared). */
  pull?: readonly [number, number, number];
}

interface Live extends Puff {
  age: number;
}

/** Puffs let go one by one and left to the air, oldest making way for the newest. */
export class Drift {
  readonly mesh: Mesh;
  private readonly puffs: Puffs;
  private readonly live: (Live | null)[];
  private next = 0;

  constructor(count: number, lit: Color, dark: Color) {
    this.puffs = new Puffs(count, lit, dark);
    this.mesh = this.puffs.mesh;
    this.live = Array.from({ length: count }, () => null);
  }

  let(puff: Puff): void {
    this.live[this.next] = { ...puff, age: 0 };
    this.next = (this.next + 1) % this.live.length;
  }

  /** Moves every puff on; the mesh hides once none is left. */
  step(delta: number, now: number): void {
    let any = false;
    this.live.forEach((puff, index) => {
      if (!puff) return this.puffs.set(index, 0, 0, 0, 0, 0);
      puff.age += delta;
      const life = puff.age / puff.seconds;
      if (life >= 1) {
        this.live[index] = null;
        return this.puffs.set(index, 0, 0, 0, 0, 0);
      }
      any = true;
      const { at, velocity, pull = [0, 0, 0], swirl = 0, round = [at[0], at[2]], age } = puff;
      // The air slows it down as it goes.
      const gone = age * (1 - life * 0.35);
      const bend = (age * age) / 2;
      const turn = swirl * age * Math.PI * 2;
      const [dx, dz] = [at[0] - round[0], at[2] - round[1]];
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      this.puffs.set(
        index,
        round[0] + dx * cos - dz * sin + velocity[0] * gone + pull[0] * bend,
        at[1] + velocity[1] * gone + pull[1] * bend,
        round[1] + dx * sin + dz * cos + velocity[2] * gone + pull[2] * bend,
        puff.size[0] + (puff.size[1] - puff.size[0]) * Math.sqrt(life),
        puff.alpha * Math.min(1, life * 8) * (1 - life) ** 1.3,
      );
    });
    this.mesh.visible = any;
    if (any) this.puffs.commit(now);
  }

  dispose(): void {
    this.puffs.dispose();
  }
}
