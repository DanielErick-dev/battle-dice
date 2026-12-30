/** Cloth and hair hung on chains of bones (`Coat_<strip>_<joint>`, `Hair_<strand>_<joint>`), swung by springs. */
import { Quaternion, Vector3, type Object3D } from "three";

const TICK = 1 / 60;
const MAX_TICKS = 4;
const ROUNDS = 3;
/** Hair at rest already lies on the back: it may sink this far into where it rested, as a share of the distance. */
const SNUG = 0.78;
/** Share of the figure's own travel the strands take along: the rest is what makes them trail. */
const CARRIED = 0.88;
/** A jump longer than this (model units) is a teleport, not a swing. */
const TELEPORT = 0.6;
/** How far neighbouring strips of a coat may close up or spread, as shares of their distance at rest. */
const CLOSEST = 0.7;
const WIDEST = 1.25;

interface Feel {
  /** Pull towards the hanging shape per tick, at the root and at the tip. */
  stiffness: readonly [number, number];
  /** Speed kept per tick. */
  glide: number;
  /** How much wider than thick a limb counts: a coat's strips hang apart, and it would slip out between two of them. */
  breadth: number;
  /** Share by which each joint evens out between its neighbours: hair bends in a curve, never at one joint. */
  curve: number;
}

const FEELS: Readonly<Record<string, Feel>> = {
  Coat: { stiffness: [0.16, 0.05], glide: 0.9, breadth: 1.7, curve: 0 },
  Hair: { stiffness: [0.3, 0.07], glide: 0.9, breadth: 1, curve: 0.45 },
};

/**
 * What each kind may not pass through: limbs from one joint to the next, with their thickness in model units; `null` is
 * as thick as leaves the strands where they rest on it.
 */
const LIMBS: Readonly<Record<string, readonly (readonly [string, string, number | null])[]>> = {
  Coat: ["Left", "Right"].flatMap((side) => [
    [`${side}UpLeg`, `${side}Leg`, 0.1] as const,
    [`${side}Leg`, `${side}Foot`, 0.08] as const,
    [`${side}Foot`, `${side}ToeBase`, 0.07] as const,
  ]),
  Hair: [
    ["Hips", "Spine2", null],
    ["Spine2", "Neck", null],
    ["LeftArm", "LeftForeArm", 0.09],
    ["RightArm", "RightForeArm", 0.09],
  ],
};

export interface Limb {
  from: Vector3;
  to: Vector3;
  radius: number;
}

const nearest = new Vector3();
const away = new Vector3();

/** From a point to the middle of a limb. */
export function distanceTo(point: Vector3, { from, to }: Limb): number {
  const along = away.subVectors(to, from);
  const share = nearest.subVectors(point, from).dot(along) / (along.lengthSq() || 1);
  return nearest
    .copy(from)
    .addScaledVector(along, Math.min(1, Math.max(0, share)))
    .distanceTo(point);
}

/** Pushes a point `outward` (a unit vector) until the limb is on its inner side; it never comes out the other way. */
export function keepOutside(point: Vector3, outward: Vector3, { from, to, radius }: Limb, breadth = 1): void {
  const along = away.subVectors(to, from);
  const reach = along.lengthSq() || 1;
  const share = Math.min(1, Math.max(0, nearest.subVectors(point, from).dot(along) / reach));
  nearest.copy(from).addScaledVector(along, share);
  away.subVectors(point, nearest);
  const depth = away.dot(outward);
  const beside = away.lengthSq() - depth * depth;
  const wide = (radius * breadth) ** 2;
  if (beside >= wide) return;
  const needed = radius * Math.sqrt(1 - beside / wide);
  if (depth < needed) point.addScaledVector(outward, needed - depth);
}

interface Strand {
  kind: string;
  strip: number;
  feel: Feel;
  bones: Object3D[];
  rest: Quaternion[];
  /** From each joint to the next, in its own frame. */
  offsets: Vector3[];
  /** Away from the body at rest, in the parent's frame. */
  outward: Vector3;
  points: Vector3[];
  before: Vector3[];
}

const byName = (figure: Object3D, name: string) =>
  figure.getObjectByName(name) ??
  figure.getObjectByName(`mixamorig${name}`) ??
  figure.getObjectByName(`mixamorig:${name}`);

/** The figure's strands ready to swing, or null when it has none. */
export function strandsOf(figure: Object3D): Strands | null {
  const chains = new Map<string, Object3D[]>();
  figure.traverse((node) => {
    const [, chain, link] = /^((?:Coat|Hair)_\d+)_(\d+)$/.exec(node.name) ?? [];
    if (chain === undefined || link === undefined) return;
    const bones = chains.get(chain) ?? [];
    bones[Number(link)] = node;
    chains.set(chain, bones);
  });
  return chains.size > 0 ? new Strands(figure, chains) : null;
}

const target = new Vector3();
const moved = new Vector3();
const middle = new Vector3();
const outward = new Vector3();
const turn = new Quaternion();
const hung = new Quaternion();
const world = new Quaternion();
const placeOf = new Vector3();
const scaleOf = new Vector3();

export class Strands {
  private readonly strands: Strand[] = [];
  private readonly limbs: { kind: string; from: Object3D; to: Object3D; thickness: number; limb: Limb }[] = [];
  /** Distance at rest between a coat strip's joints and the next strip's, in model units. */
  private readonly gaps: { a: Strand; b: Strand; rest: number[] }[] = [];
  private owed = 0;
  private settled = false;

  constructor(
    private readonly figure: Object3D,
    chains: ReadonlyMap<string, Object3D[]>,
  ) {
    figure.updateWorldMatrix(true, true);
    const unit = this.unit();
    for (const [name, bones] of chains) {
      const kind = name.split("_")[0]!;
      const root = bones[0]!;
      const parent = root.parent!;
      const places = bones.map((bone) => bone.getWorldPosition(new Vector3()));
      const out =
        kind === "Coat" ? places[0]!.clone().sub(parent.getWorldPosition(new Vector3())) : new Vector3(0, 0, -1);
      const upright = figure.getWorldQuaternion(new Quaternion());
      if (kind === "Hair") out.applyQuaternion(upright);
      out.applyQuaternion(upright.clone().invert()).setY(0).normalize().applyQuaternion(upright);
      out.applyQuaternion(parent.getWorldQuaternion(new Quaternion()).invert());
      this.strands.push({
        kind,
        strip: Number(name.split("_")[1]),
        feel: FEELS[kind]!,
        bones,
        rest: bones.map((bone) => bone.quaternion.clone()),
        offsets: bones.slice(1).map((bone) => bone.position.clone()),
        outward: out,
        points: places,
        before: places.map((place) => place.clone()),
      });
    }
    const coat = this.strands.filter((strand) => strand.kind === "Coat").sort((a, b) => a.strip - b.strip);
    coat.slice(1).forEach((b, index) => {
      const a = coat[index]!;
      this.gaps.push({ a, b, rest: a.points.map((point, joint) => point.distanceTo(b.points[joint]!) / unit) });
    });
    for (const kind of new Set(this.strands.map((strand) => strand.kind))) {
      for (const [from, to, thickness] of LIMBS[kind]!) {
        const [start, end] = [byName(figure, from), byName(figure, to)];
        if (!start || !end) continue;
        const limb = {
          from: start.getWorldPosition(new Vector3()),
          to: end.getWorldPosition(new Vector3()),
          radius: 0,
        };
        const near = this.strands
          .filter((strand) => strand.kind === kind)
          .flatMap((strand) => strand.points.slice(1).map((point) => distanceTo(point, limb) / unit));
        this.limbs.push({ kind, from: start, to: end, thickness: thickness ?? Math.min(...near) * SNUG, limb });
      }
    }
  }

  /** World length of one model unit. */
  private unit(): number {
    return scaleOf.setFromMatrixScale(this.figure.matrixWorld).x || 1;
  }

  /** Call after the mixer: swings every strand by `delta` seconds and turns its bones to match. */
  step(delta: number): void {
    this.owed = Math.min(this.owed + delta, TICK * MAX_TICKS);
    const ticks = Math.floor(this.owed / TICK);
    this.owed -= ticks * TICK;
    this.figure.updateWorldMatrix(true, false);
    const unit = this.unit();
    for (const { from, to, thickness, limb } of this.limbs) {
      from.updateWorldMatrix(true, false);
      to.updateWorldMatrix(true, false);
      limb.from.setFromMatrixPosition(from.matrixWorld);
      limb.to.setFromMatrixPosition(to.matrixWorld);
      limb.radius = thickness * unit;
    }
    for (const strand of this.strands) this.follow(strand, unit);
    for (let tick = 0; tick < ticks; tick++) {
      for (const strand of this.strands) this.swing(strand, unit);
      for (let round = 0; round < ROUNDS; round++) {
        for (const gap of this.gaps) this.holdGap(gap, unit);
        for (const strand of this.strands) {
          this.collide(strand, unit);
          if (strand.feel.curve > 0) this.even(strand, unit);
        }
      }
    }
    for (const strand of this.strands) this.pose(strand);
    this.settled = true;
  }

  /** Moves a strand's root to where the body has it, taking the rest most of the way along. */
  private follow(strand: Strand, unit: number): void {
    const { points, before, bones } = strand;
    const parent = bones[0]!.parent!;
    parent.updateWorldMatrix(true, false);
    placeOf.copy(bones[0]!.position).applyMatrix4(parent.matrixWorld);
    moved.subVectors(placeOf, points[0]!);
    if (!this.settled || moved.length() > TELEPORT * unit) {
      points[0]!.copy(placeOf);
      for (let joint = 1; joint < points.length; joint++) {
        this.hang(strand, joint, unit, points[joint]!);
        before[joint]!.copy(points[joint]!);
      }
      return;
    }
    points[0]!.copy(placeOf);
    for (let joint = 1; joint < points.length; joint++) {
      points[joint]!.addScaledVector(moved, CARRIED);
      before[joint]!.addScaledVector(moved, CARRIED);
    }
  }

  /** Where `joint` would hang from the one above it, were nothing moving. */
  private hang(strand: Strand, joint: number, unit: number, into: Vector3): void {
    strand.bones[0]!.parent!.getWorldQuaternion(hung);
    for (let above = 0; above < joint; above++) hung.multiply(strand.rest[above]!);
    into
      .copy(strand.offsets[joint - 1]!)
      .applyQuaternion(hung)
      .normalize();
    into.multiplyScalar(this.length(strand, joint, unit)).add(strand.points[joint - 1]!);
  }

  /** The bones' own frames may be scaled (Meshy rigs in centimetres), so lengths come from the parent's world scale. */
  private length(strand: Strand, joint: number, unit: number): number {
    const scale = scaleOf.setFromMatrixScale(strand.bones[0]!.parent!.matrixWorld).x || unit;
    return strand.offsets[joint - 1]!.length() * scale;
  }

  private swing(strand: Strand, unit: number): void {
    const { points, before, feel } = strand;
    const last = points.length - 1;
    for (let joint = 1; joint <= last; joint++) {
      const point = points[joint]!;
      moved.subVectors(point, before[joint]!).multiplyScalar(feel.glide);
      before[joint]!.copy(point);
      point.add(moved);
      this.hang(strand, joint, unit, target);
      const down = last === 1 ? 1 : (joint - 1) / (last - 1);
      point.lerp(target, feel.stiffness[0] + (feel.stiffness[1] - feel.stiffness[0]) * down);
      this.keepLength(strand, joint, unit);
    }
  }

  private keepLength(strand: Strand, joint: number, unit: number): void {
    const above = strand.points[joint - 1]!;
    const point = strand.points[joint]!;
    point
      .sub(above)
      .setLength(this.length(strand, joint, unit))
      .add(above);
  }

  private holdGap({ a, b, rest }: { a: Strand; b: Strand; rest: number[] }, unit: number): void {
    for (let joint = 1; joint < rest.length; joint++) {
      const [one, other] = [a.points[joint]!, b.points[joint]!];
      const apart = moved.subVectors(other, one).length() || 1e-6;
      const wanted = Math.min(Math.max(apart, rest[joint]! * unit * CLOSEST), rest[joint]! * unit * WIDEST);
      const share = (apart - wanted) / apart / 2;
      one.addScaledVector(moved, share);
      other.addScaledVector(moved, -share);
    }
  }

  private collide(strand: Strand, unit: number): void {
    outward.copy(strand.outward).applyQuaternion(strand.bones[0]!.parent!.getWorldQuaternion(turn));
    for (let joint = 1; joint < strand.points.length; joint++) {
      const point = strand.points[joint]!;
      const above = strand.points[joint - 1]!;
      for (const { kind, limb } of this.limbs) {
        if (kind !== strand.kind) continue;
        keepOutside(point, outward, limb, strand.feel.breadth);
        // Halfway up to the joint above too, or a knee pokes through between them.
        middle.addVectors(point, above).multiplyScalar(0.5);
        moved.copy(middle);
        keepOutside(middle, outward, limb, strand.feel.breadth);
        point.addScaledVector(middle.sub(moved), 1.5);
      }
      this.keepLength(strand, joint, unit);
    }
  }

  private even(strand: Strand, unit: number): void {
    const { points, feel } = strand;
    for (let joint = 1; joint < points.length - 1; joint++) {
      middle.addVectors(points[joint - 1]!, points[joint + 1]!).multiplyScalar(0.5);
      points[joint]!.lerp(middle, feel.curve);
      this.keepLength(strand, joint, unit);
    }
    this.keepLength(strand, points.length - 1, unit);
  }

  /** Turns the bones so that each points at the next joint's place. */
  private pose({ bones, rest, offsets, points }: Strand): void {
    bones[0]!.parent!.getWorldQuaternion(world);
    for (let joint = 0; joint < offsets.length; joint++) {
      hung.copy(world).multiply(rest[joint]!);
      target.copy(offsets[joint]!).applyQuaternion(hung).normalize();
      moved.subVectors(points[joint + 1]!, points[joint]!).normalize();
      hung.premultiply(turn.setFromUnitVectors(target, moved));
      bones[joint]!.quaternion.copy(world.invert()).multiply(hung);
      world.copy(hung);
    }
  }
}
