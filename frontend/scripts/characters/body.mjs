// What every script that works on a body's mesh reads off it first, and how it hands the new weights back.
import { bindPlace } from "./hair.mjs";

/** The figure's one mesh, its skin and its measures; heights are shares of the figure's own. */
export function bodyOf(document) {
  const root = document.getRoot();
  const skin = root.listSkins()[0];
  const joints = skin.listJoints();
  const primitive = root.listMeshes()[0].listPrimitives()[0];
  const [position, bones, weights] = ["POSITION", "JOINTS_0", "WEIGHTS_0"].map((name) => primitive.getAttribute(name));
  const places = position.getArray();
  let tall = 0;
  for (let at = 1; at < places.length; at += 3) tall = Math.max(tall, places[at]);
  return {
    skin,
    joints,
    names: joints.map((joint) => joint.getName()),
    primitive,
    position,
    bones,
    weights,
    places,
    count: position.getCount(),
    indices: primitive.getIndices().getArray(),
    tall,
    height: (vertex) => places[vertex * 3 + 1] / tall,
    /** A vertex's [joint, weight] pairs. */
    heldBy: (vertex) => {
      const [held, shares] = [bones.getElement(vertex, []), weights.getElement(vertex, [])];
      return held.map((joint, slot) => [joint, shares[slot]]);
    },
  };
}

/** Which loose piece each vertex belongs to, joining only the triangles whose corners all pass `counts`. */
export function piecesOf(indices, same, counts) {
  const parent = Int32Array.from(same);
  const find = (vertex) => {
    while (parent[vertex] !== vertex) vertex = parent[vertex] = parent[parent[vertex]];
    return vertex;
  };
  for (let at = 0; at < indices.length; at += 3) {
    const corners = [indices[at], indices[at + 1], indices[at + 2]];
    if (!corners.every(counts)) continue;
    parent[find(corners[1])] = find(corners[0]);
    parent[find(corners[2])] = find(corners[0]);
  }
  return find;
}

/** The mesh's edges whose two ends pass `counts`. Each belongs to two faces: taken from the one that runs it upwards. */
export function edgesOf(indices, same, counts = () => true) {
  const edges = [];
  for (let at = 0; at < indices.length; at += 3)
    for (let corner = 0; corner < 3; corner++) {
      const [a, b] = [same[indices[at + corner]], same[indices[at + ((corner + 1) % 3)]]];
      if (a < b && counts(a) && counts(b)) edges.push([a, b]);
    }
  return edges;
}

/** New joints hung on `parent`, turned as it is and only moved: the same bind matrix, shifted. */
export class NewJoints {
  constructor(document, skin, parent) {
    this.document = document;
    this.skin = skin;
    this.inverse = skin.getInverseBindMatrices();
    this.matrices = this.inverse.getArray();
    this.parent = parent;
    this.bind = this.matrices.slice(parent * 16, parent * 16 + 16);
    this.added = [];
  }

  /** A place on the body in the parent's own frame: its bind matrix takes it there. */
  local([x, y, z]) {
    return [0, 1, 2].map((row) => {
      const m = (column) => this.bind[column * 4 + row];
      return m(0) * x + m(1) * y + m(2) * z + m(3);
    });
  }

  /** A joint at `local`, under `above` (itself at `from`). */
  add(name, above, local, from = [0, 0, 0]) {
    const node = this.document.createNode(name).setTranslation(local.map((value, axis) => value - from[axis]));
    above.addChild(node);
    this.skin.addJoint(node);
    const bind = this.bind.slice();
    for (const axis of [0, 1, 2]) bind[12 + axis] -= local[axis];
    this.added.push(...bind);
    return node;
  }

  /** Where the parent stands on the body. */
  place() {
    return bindPlace(this.matrices, this.parent);
  }

  done() {
    this.inverse.setArray(Float32Array.from([...this.matrices, ...this.added]));
  }
}

/** Every vertex's joints and weights anew, as `held` says them: up to four [joint, weight] pairs. */
export function holdAgain({ count, bones, weights }, held) {
  const nextJoints = new Uint16Array(count * 4);
  const nextWeights = new Float32Array(count * 4);
  for (let vertex = 0; vertex < count; vertex++)
    held(vertex).forEach(([joint, weight], slot) => {
      nextJoints[vertex * 4 + slot] = joint;
      // Rounding may land a hair over 1, and the quantizer then leaves every weight uncompressed.
      nextWeights[vertex * 4 + slot] = Math.min(1, weight);
    });
  bones.setArray(nextJoints);
  weights.setNormalized(false).setArray(nextWeights);
}
