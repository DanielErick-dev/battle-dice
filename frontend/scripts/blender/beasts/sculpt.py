# Soft bodies as distance fields: ellipsoids and limbs melted together, meshed with surface nets.
import numpy as np


def ellipsoid(p, centre, radii):
    q = p - np.array(centre)
    k0 = np.linalg.norm(q / radii, axis=-1)
    k1 = np.linalg.norm(q / np.square(radii), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def limb(p, a, z, ra, rz):
    a, z = np.array(a, float), np.array(z, float)
    t = np.clip(((p - a) @ (z - a)) / np.dot(z - a, z - a), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * (z - a)), axis=-1) - (ra + (rz - ra) * t)


def melt(a, b, k):
    """The two as one, blended over `k`."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def carve(a, b, k):
    """`a` with `b` cut out of it."""
    return -melt(-a, b, k)


def surface(field, low, high, step):
    """The zero surface of `field` in a box as (points, quads)."""
    axes = [np.arange(l, h + step, step) for l, h in zip(low, high)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), axis=-1)
    f = field(grid)
    inside = f < 0
    shape = np.array(f.shape) - 1
    total, count = np.zeros((*shape, 3)), np.zeros(shape)
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]

    def corner(values, c):
        return values[c[0] : c[0] + shape[0], c[1] : c[1] + shape[1], c[2] : c[2] + shape[2]]

    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = tuple(v + (i == axis) for i, v in enumerate(a))
            fa, fb = corner(f, a), corner(f, b)
            crossed = corner(inside, a) != corner(inside, b)
            t = np.where(crossed, fa / np.where(crossed, fa - fb, 1), 0)
            place = np.array(a, float) + t[..., None] * np.eye(3)[axis]
            total += place * crossed[..., None]
            count += crossed
    used = count > 0
    index = np.full(shape, -1)
    index[used] = np.arange(used.sum())
    points = (np.argwhere(used) + total[used] / count[used][:, None]) * step + np.array([axis[0] for axis in axes])
    quads = []
    for axis in range(3):
        u, v = (axis + 1) % 3, (axis + 2) % 3
        ahead = np.eye(3, dtype=int)[axis]
        limit = [slice(1, -1)] * 3
        limit[axis] = slice(0, -1)
        first = inside[tuple(limit)]
        shifted = [slice(1, -1)] * 3
        shifted[axis] = slice(1, None)
        second = inside[tuple(shifted)]
        for flip in (False, True):
            at = np.argwhere(first & ~second if not flip else ~first & second)
            at = at + (np.ones(3, int) - ahead)
            ring = []
            for du, dv in ((0, 0), (1, 0), (1, 1), (0, 1)):
                cell = at.copy()
                cell[:, u] -= du
                cell[:, v] -= dv
                ring.append(index[cell[:, 0], cell[:, 1], cell[:, 2]])
            quad = np.stack(ring if not flip else ring[::-1], axis=1)
            quads.append(quad[(quad >= 0).all(axis=1)])
    return points, np.concatenate(quads)


def slope(field, points, step=0.01):
    """Which way is out, at each point."""
    out = np.stack(
        [field(points + np.eye(3)[axis] * step) - field(points - np.eye(3)[axis] * step) for axis in range(3)], axis=-1
    )
    return out / np.maximum(np.linalg.norm(out, axis=-1, keepdims=True), 1e-9)
