// Long hair Meshy's rig tied to the arms: handed back to the chest and head, so it stays put when the arms go up.
import sharp from "sharp";

/** Bones that carry an arm; hair weighted to them is what gets dragged along. */
const ARM_BONE = /(Left|Right)(Shoulder|Arm|ForeArm|Hand)/;
/** Rounds of averaging with the neighbours, so the hair parts from the arm without a hard crease. */
const SMOOTHING = 3;
const NO_LINK = 0.5;

/** Hue (0–360), saturation and lightness (0–1) of an sRGB colour given 0–255. */
export function hsl(red, green, blue) {
  const [r, g, b] = [red / 255, green / 255, blue / 255];
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [light, spread] = [(high + low) / 2, high - low];
  if (spread === 0) return { hue: 0, saturation: 0, light };
  const saturation = spread / (1 - Math.abs(2 * light - 1));
  const turn = high === r ? ((g - b) / spread + 6) % 6 : high === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return { hue: turn * 60, saturation, light };
}

/** Distance from `point` to the segment a–b. */
export function toSegment(point, a, b) {
  const way = b.map((value, axis) => value - a[axis]);
  const length = way.reduce((sum, value) => sum + value * value, 0) || 1;
  const along = way.reduce((sum, value, axis) => sum + value * (point[axis] - a[axis]), 0) / length;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(...point.map((value, axis) => value - a[axis] - way[axis] * t));
}

/**
 * `share` of every arm weight moved to `keeper` (a joint index per vertex); weights still add up to what they did.
 * `joints` and `weights` hold four per vertex and are changed in place.
 */
export function handOver({ joints, weights }, armJoints, share, keeper) {
  for (let vertex = 0; vertex < share.length; vertex++) {
    if (share[vertex] <= 0) continue;
    let moved = 0;
    let slot = -1;
    let lightest = 0;
    for (let index = 0; index < 4; index++) {
      const at = vertex * 4 + index;
      if (weights[at] > 0 && armJoints.has(joints[at])) {
        const taken = weights[at] * share[vertex];
        weights[at] -= taken;
        moved += taken;
      }
      if (weights[at] > 0 && joints[at] === keeper[vertex]) slot = index;
      if (weights[at] < weights[vertex * 4 + lightest]) lightest = index;
    }
    if (moved === 0) continue;
    if (slot < 0) {
      slot = lightest;
      moved += weights[vertex * 4 + slot];
      weights[vertex * 4 + slot] = 0;
    }
    joints[vertex * 4 + slot] = keeper[vertex];
    // Rounding may land a hair over 1, and the quantizer then leaves every weight uncompressed.
    weights[vertex * 4 + slot] = Math.min(1, weights[vertex * 4 + slot] + moved);
  }
}

/** `values` averaged with their neighbours over the triangles, `rounds` times; doubled corners share one value. */
export function smoothOver(values, indices, same, rounds) {
  let current = Float32Array.from(values);
  for (let round = 0; round < rounds; round++) {
    const sum = new Float32Array(values.length);
    const count = new Float32Array(values.length);
    for (let index = 0; index < indices.length; index += 3) {
      const corners = [same[indices[index]], same[indices[index + 1]], same[indices[index + 2]]];
      const total = corners.reduce((all, corner) => all + current[corner], 0);
      for (const corner of corners) {
        sum[corner] += total;
        count[corner] += 3;
      }
    }
    const next = new Float32Array(values.length);
    for (let vertex = 0; vertex < values.length; vertex++) {
      const corner = same[vertex];
      next[vertex] = count[corner] ? sum[corner] / count[corner] : current[corner];
    }
    current = next;
  }
  return current;
}

/** Vertices at the same place, by the first of them: exports double them along texture seams. */
export function weldedTo(positions) {
  const first = new Map();
  return Int32Array.from({ length: positions.length / 3 }, (_, vertex) => {
    const key = [0, 1, 2].map((axis) => positions[vertex * 3 + axis].toFixed(5)).join();
    if (!first.has(key)) first.set(key, vertex);
    return first.get(key);
  });
}

/** Pieces the cut left floating on their own, too small to be anything. */
const CRUMB_FACES = 250;

export function withoutCrumbs(indices, same, cut) {
  if (!cut) return indices;
  const parent = Int32Array.from(same);
  const top = (vertex) => {
    while (parent[vertex] !== vertex) vertex = parent[vertex] = parent[parent[vertex]];
    return vertex;
  };
  for (let index = 0; index < indices.length; index += 3)
    for (const other of [1, 2]) parent[top(indices[index + other])] = top(indices[index]);
  const faces = new Map();
  for (let index = 0; index < indices.length; index += 3) {
    const piece = top(indices[index]);
    faces.set(piece, (faces.get(piece) ?? 0) + 1);
  }
  return indices.filter((_, index) => faces.get(top(indices[index - (index % 3)])) >= CRUMB_FACES);
}

/** A joint's place in the bind pose, out of its inverse bind matrix. */
export function bindPlace(inverse, joint) {
  const m = inverse.slice(joint * 16, joint * 16 + 16);
  const scale = m[0] ** 2 + m[1] ** 2 + m[2] ** 2;
  return [0, 1, 2].map((row) => -(m[row * 4] * m[12] + m[row * 4 + 1] * m[13] + m[row * 4 + 2] * m[14]) / scale);
}

/**
 * `hair.looks(hsl)` tells its colour apart; `hair.off` is how far from the arm's bones it starts, as a share of the
 * figure's height (0 trusts the colour alone); `above: "elbow"` leaves the forearms alone. Changes the document in place; returns how many vertices were freed.
 */
export async function freeHair(document, hair) {
  const root = document.getRoot();
  const skin = root.listSkins()[0];
  const primitive = root.listMeshes()[0].listPrimitives()[0];
  const read = (name) => primitive.getAttribute(name);
  const positions = read("POSITION").getArray();
  const indices = primitive.getIndices().getArray();
  const count = positions.length / 3;
  const names = skin.listJoints().map((joint) => joint.getName());
  const inverse = skin.getInverseBindMatrices().getArray();
  const place = (end) =>
    bindPlace(
      inverse,
      names.findIndex((name) => name.endsWith(end)),
    );
  const armJoints = new Set(names.flatMap((name, index) => (ARM_BONE.test(name) ? [index] : [])));

  const bounds = [Infinity, -Infinity];
  for (let vertex = 0; vertex < count; vertex++) {
    bounds[0] = Math.min(bounds[0], positions[vertex * 3 + 1]);
    bounds[1] = Math.max(bounds[1], positions[vertex * 3 + 1]);
  }
  const height = bounds[1] - bounds[0];
  const arms = ["Left", "Right"].flatMap((side) => {
    const [shoulder, elbow, wrist] = [place(`${side}Arm`), place(`${side}ForeArm`), place(`${side}Hand`)];
    const fingers = wrist.map((value, axis) => value + (value - elbow[axis]) * 0.7);
    return [
      [shoulder, elbow],
      [elbow, wrist],
      [wrist, fingers],
    ];
  });

  const picture = sharp(Buffer.from(primitive.getMaterial().getBaseColorTexture().getImage())).removeAlpha();
  const { data, info } = await picture.resize(1024, 1024).raw().toBuffer({ resolveWithObject: true });
  const uv = read("TEXCOORD_0");
  const same = weldedTo(positions);
  const share = new Float32Array(count);
  const wrap = (value) => value - Math.floor(value);
  for (let vertex = 0; vertex < count; vertex++) {
    const [u, v] = uv.getElement(vertex, []);
    const pixel = (Math.floor(wrap(v) * info.height) * info.width + Math.floor(wrap(u) * info.width)) * 3;
    if (!hair.looks(hsl(data[pixel], data[pixel + 1], data[pixel + 2]))) continue;
    const at = [positions[vertex * 3], positions[vertex * 3 + 1], positions[vertex * 3 + 2]];
    const off = Math.min(...arms.map(([a, b]) => toSegment(at, a, b))) / height;
    const start = hair.off ?? 0;
    share[vertex] = start === 0 ? 1 : Math.min(1, Math.max(0, (off - start) / (start * 0.35)));
  }
  if (hair.above === "elbow") {
    // Cuffs and gloves in the hair's colour stay on the arm: only what hangs from the shoulder is hair.
    const low = new Set(names.flatMap((name, index) => (/(ForeArm|Hand)/.test(name) ? [index] : [])));
    for (let vertex = 0; vertex < count; vertex++) {
      const [bones, held] = [read("JOINTS_0").getElement(vertex, []), read("WEIGHTS_0").getElement(vertex, [])];
      const lower = bones.reduce((sum, bone, index) => sum + (low.has(bone) ? held[index] : 0), 0);
      share[vertex] *= Math.max(0, 1 - lower * 2.5);
    }
  }
  const freed = smoothOver(share, indices, same, hair.smoothing ?? SMOOTHING);

  const [chest, head] = ["Spine2", "Head"].map((end) => names.findIndex((name) => name.endsWith(end)));
  const chin = bindPlace(inverse, head)[1];
  const keeper = Int32Array.from({ length: count }, (_, vertex) => (positions[vertex * 3 + 1] > chin ? head : chest));
  const joints = Uint16Array.from(read("JOINTS_0").getArray());
  const weights = new Float32Array(count * 4);
  for (let vertex = 0; vertex < count; vertex++) weights.set(read("WEIGHTS_0").getElement(vertex, []), vertex * 4);
  handOver({ joints, weights }, armJoints, freed, keeper);
  read("JOINTS_0").setArray(joints);
  read("WEIGHTS_0").setNormalized(false).setArray(weights);

  // Faces left joining a lock of hair to the arm would stretch between the two: the join is cut.
  const armShare = (vertex) =>
    [0, 1, 2, 3].reduce(
      (sum, index) => sum + (armJoints.has(joints[vertex * 4 + index]) ? weights[vertex * 4 + index] : 0),
      0,
    );
  const kept = [];
  for (let index = 0; index < indices.length; index += 3) {
    const corners = [indices[index], indices[index + 1], indices[index + 2]];
    const held = corners.map(armShare);
    const torn = Math.max(...held) - Math.min(...held) > NO_LINK && corners.some((corner) => freed[corner] > 0.3);
    if (!torn) kept.push(...corners);
  }
  primitive.getIndices().setArray(Uint32Array.from(withoutCrumbs(kept, same, kept.length < indices.length)));
  return freed.reduce((sum, value) => sum + (value > 0.5 ? 1 : 0), 0);
}
