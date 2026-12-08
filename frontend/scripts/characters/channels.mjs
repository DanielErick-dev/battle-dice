// Keyframe channels as plain arrays ({ bone, path, interpolation, times, values, size }): trim, join, borrow.

/** Gap between two parts of a sequence, for the pose to blend. */
export const SEQUENCE_BLEND_SECONDS = 0.3;

/** One part of a sequence, `file@from-to*speed:mode` (syntax: docs/assets.md). */
export function parsePart(part) {
  const match = part.match(/^([^@:*]+)(?:@([\d.]+)(?:-([\d.]+))?)?(?:\*([\d.]+))?(?::(\w+))?$/);
  if (!match) throw new Error(`Unreadable sequence part "${part}"`);
  const [, file, from, to, speed, mode] = match;
  return {
    file,
    from: from === undefined ? undefined : Number(from),
    to: to === undefined ? undefined : Number(to),
    speed: speed === undefined ? undefined : Number(speed),
    mode,
  };
}

/** Every keyframe time divided by `speed`. */
export function speedUp(channels, speed) {
  return channels.map((channel) => ({ ...channel, times: channel.times.map((t) => t / speed) }));
}

export function channelsOf(animation) {
  return animation.listChannels().map((channel) => {
    const sampler = channel.getSampler();
    return {
      bone: channel.getTargetNode().getName(),
      path: channel.getTargetPath(),
      interpolation: sampler.getInterpolation(),
      times: Array.from(sampler.getInput().getArray()),
      values: Array.from(sampler.getOutput().getArray()),
      size: sampler.getOutput().getElementSize(),
    };
  });
}

/** Rotations only (translations carry the lender's bone lengths); with `hipsScale`, also the scaled hips. */
export function borrowed(channels, { hipsScale }) {
  return channels
    .filter(
      (channel) =>
        channel.path === "rotation" ||
        (hipsScale !== null && channel.bone.endsWith("Hips") && channel.path === "translation"),
    )
    .map((channel) =>
      channel.path === "translation"
        ? { ...channel, values: channel.values.map((value) => value * hipsScale) }
        : channel,
    );
}

/** The clip's first pose held still (two keyframes a second apart, so it still loops). */
export function stillPose(channels) {
  return channels.map((channel) => ({
    ...channel,
    times: [0, 1],
    values: [...channel.values.slice(0, channel.size), ...channel.values.slice(0, channel.size)],
  }));
}

/** Channels keyed by `bone/path`. */
export function channelMap(channels) {
  return new Map(channels.map((channel) => [`${channel.bone}/${channel.path}`, channel]));
}

/** A channel's value at `time`, linear between keyframes. */
export function sampleChannel(channel, time) {
  const { times, values, size } = channel;
  const next = times.findIndex((t) => t >= time);
  if (next <= 0) return values.slice(next < 0 ? (times.length - 1) * size : 0, (next < 0 ? times.length : 1) * size);
  const share = (time - times[next - 1]) / (times[next] - times[next - 1]);
  return Array.from({ length: size }, (_, axis) => {
    const from = values[(next - 1) * size + axis];
    return from + (values[next * size + axis] - from) * share;
  });
}

/** From `from` seconds on, shifted to 0; hips moved back over the start spot so it doesn't begin steps away. */
export function trimStart(channels, from) {
  return channels.map((channel) => {
    const first = Math.max(0, channel.times.findIndex((time) => time >= from) - 1);
    const values = channel.values.slice(first * channel.size);
    if (channel.bone.endsWith("Hips") && channel.path === "translation") {
      const [dx, , dz] = [0, 1, 2].map((axis) => values[axis] - channel.values[axis]);
      for (let index = 0; index < values.length; index += 3) {
        values[index] -= dx;
        values[index + 2] -= dz;
      }
    }
    return { ...channel, times: channel.times.slice(first).map((time) => Math.max(0, time - from)), values };
  });
}

/** Up to `to` seconds, keeping one keyframe past it. */
export function trimEnd(channels, to) {
  return channels.map((channel) => {
    const index = channel.times.findIndex((time) => time >= to);
    const kept = index < 0 ? channel.times.length : index + 1;
    return { ...channel, times: channel.times.slice(0, kept), values: channel.values.slice(0, kept * channel.size) };
  });
}

/** Parts back to back, `blend` seconds apart; all must animate the same bones linearly (so they can reverse). */
export function joinParts(parts, name, blend = SEQUENCE_BLEND_SECONDS) {
  const key = (channel) => `${channel.bone}/${channel.path}`;
  const [first] = parts;
  for (const part of parts) {
    if (part.channels.some((channel) => channel.interpolation !== "LINEAR"))
      throw new Error(`Sequence "${name}": every part must have linear keyframes`);
    if (part.channels.length !== first.channels.length)
      throw new Error(`Sequence "${name}": its parts animate different bones`);
  }
  const lengthOf = (part) => Math.max(...part.channels.map((channel) => channel.times.at(-1)));
  const joined = new Map(first.channels.map((channel) => [key(channel), { ...channel, times: [], values: [] }]));
  let start = 0;
  for (const part of parts) {
    const length = lengthOf(part);
    for (const channel of part.channels) {
      const target = joined.get(key(channel));
      if (!target) throw new Error(`Sequence "${name}": its parts animate different bones`);
      const frames = channel.times.map((time, index) => ({
        time: part.reverse ? length - time : time,
        value: channel.values.slice(index * channel.size, (index + 1) * channel.size),
      }));
      if (part.reverse) frames.reverse();
      for (const { time, value } of frames) {
        target.times.push(start + time);
        target.values.push(...value);
      }
    }
    start += length + blend;
  }
  return [...joined.values()];
}

/** Pins the hips over their first-frame spot (but for `kept` of the travel), else a lunge snaps back into the idle. */
export function pinHorizontally(positions, kept) {
  const [x, , z] = positions;
  for (let index = 0; index < positions.length; index += 3) {
    positions[index] = x + (positions[index] - x) * kept;
    positions[index + 2] = z + (positions[index + 2] - z) * kept;
  }
}
