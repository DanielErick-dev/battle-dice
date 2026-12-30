// Parting what a remesh fused: the thinnest bridges between two sides of a mesh are found, cut and capped.

/**
 * Which of `count` points stay with the sources once the fewest `links` ([a, b] pairs) are cut that part them from the
 * sinks: a unit-capacity maximum flow, one shortest path at a time.
 */
export function thinnestParting(count, links, isSource, isSink) {
  const first = new Int32Array(count + 1);
  for (const [a, b] of links) {
    first[a + 1]++;
    first[b + 1]++;
  }
  for (let at = 0; at < count; at++) first[at + 1] += first[at];
  const next = first.slice();
  const to = new Int32Array(links.length * 2);
  const back = new Int32Array(links.length * 2);
  for (const [a, b] of links) {
    const [there, here] = [next[a]++, next[b]++];
    [to[there], to[here], back[there], back[here]] = [b, a, here, there];
  }
  const room = new Int8Array(to.length).fill(1);
  const by = new Int32Array(count);
  const queue = new Int32Array(count);
  for (;;) {
    by.fill(-1);
    let end = 0;
    for (let point = 0; point < count; point++)
      if (isSource(point)) {
        by[point] = -2;
        queue[end++] = point;
      }
    let sink = -1;
    for (let at = 0; at < end && sink < 0; at++) {
      const point = queue[at];
      for (let link = first[point]; link < first[point + 1]; link++) {
        const other = to[link];
        if (room[link] === 0 || by[other] !== -1) continue;
        by[other] = link;
        queue[end++] = other;
        if (isSink(other)) {
          sink = other;
          break;
        }
      }
    }
    if (sink < 0) return by.map((link) => (link === -1 ? 0 : 1));
    for (let point = sink; by[point] !== -2; point = to[back[by[point]]]) {
      room[by[point]]--;
      room[back[by[point]]]++;
    }
  }
}

/**
 * Drops the faces running between the two sides and caps the holes left on each; faces with a corner that `stays` are
 * left alone, and holes of over `longest` edges open. `paint`: the vertex of a rim whose spot of paint its whole cap
 * takes, or the cap would join pieces of paint that lie apart. `same`: the first vertex at each place (see weldedTo);
 * `side`: 0 or 1 for each of those. Returns how many.
 */
export function cutApart(primitive, same, side, stays, longest = Infinity, paint = null) {
  const indices = primitive.getIndices().getArray();
  const kept = [];
  const rims = [];
  for (let at = 0; at < indices.length; at += 3) {
    const corners = [indices[at], indices[at + 1], indices[at + 2]];
    const sides = corners.map((vertex) => side[same[vertex]]);
    if (new Set(sides).size === 1 || corners.some(stays)) kept.push(...corners);
    else
      for (let corner = 0; corner < 3; corner++)
        if (sides[corner] === sides[(corner + 1) % 3]) rims.push([corners[corner], corners[(corner + 1) % 3]]);
  }
  const count = primitive.getAttribute("POSITION").getCount();
  const caps = capped(rims, same, count, longest);
  let painted = null;
  if (paint) {
    // The caps get corners of their own, painted flat.
    const own = caps.middles.map((around) => paint(around) ?? around[0]);
    painted = [...own];
    let group = -1;
    let last = -1;
    const copies = new Map();
    caps.faces.forEach((vertex, at) => {
      if (at % 3 === 0 && caps.faces[at + 2] !== last) {
        last = caps.faces[at + 2];
        group = last - count;
        copies.clear();
      }
      if (vertex >= count) return;
      if (!copies.has(vertex)) {
        copies.set(vertex, count + caps.middles.length);
        caps.middles.push([vertex]);
        painted.push(own[group]);
      }
      caps.faces[at] = copies.get(vertex);
    });
  }
  for (const name of primitive.listSemantics()) {
    const attribute = primitive.getAttribute(name);
    const size = attribute.getElementSize();
    const from = attribute.getArray();
    const grown = new from.constructor(from.length + caps.middles.length * size);
    grown.set(from);
    caps.middles.forEach((around, middle) => {
      for (let item = 0; item < size; item++) {
        const own = from[(painted && name === "TEXCOORD_0" ? painted[middle] : around[0]) * size + item];
        const mean = around.reduce((sum, vertex) => sum + from[vertex * size + item], 0) / around.length;
        grown[from.length + middle * size + item] = name === "POSITION" || name === "NORMAL" ? mean : own;
      }
    });
    attribute.setArray(grown);
  }
  primitive.getIndices().setArray(Uint32Array.from([...kept, ...caps.faces]));
  return (indices.length - kept.length) / 3;
}

/** A fan over each closed run of `rims` (directed edges): its faces, and the vertices each new middle one lies among. */
export function capped(rims, same, count, longest = Infinity) {
  const parent = new Map();
  const find = (place) => {
    let at = place;
    while (parent.has(at) && parent.get(at) !== at) at = parent.get(at);
    return at;
  };
  for (const [a, b] of rims) parent.set(find(same[a]), find(same[b]));
  const groups = new Map();
  for (const rim of rims) {
    const root = find(same[rim[0]]);
    groups.set(root, [...(groups.get(root) ?? []), rim]);
  }
  const faces = [];
  const middles = [];
  for (const group of groups.values()) {
    if (group.length < 3 || group.length > longest) continue;
    for (const [a, b] of group) faces.push(a, b, count + middles.length);
    middles.push(group.map(([a]) => a));
  }
  return { faces, middles };
}
