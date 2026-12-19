"""Hell's flames: simulates a small 3D fire and lays its frames out as a looping sheet: python fire-sheet.py <flames.webp> (numpy, scipy, Pillow).

Blender's own fire solver doesn't run in this machine's build, so the fluid is solved here.
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = sys.argv[1]
NX, NY, NZ = 80, 48, 168
WARM_UP, FRAMES, OVERLAP = 90, 32, 10
STEPS_PER_FRAME = 2
COLUMNS, CELL_W, CELL_H = 8, 128, 240
# The part of the box the fire fills.
LEFT, RIGHT, TOP = 8, 72, 120
DT = 1.0

random = np.random.default_rng(5)
grid = np.stack(np.meshgrid(np.arange(NX), np.arange(NY), np.arange(NZ), indexing="ij")).astype(np.float32)
kx, ky, kz = np.meshgrid(
    *(2 * np.pi * np.fft.fftfreq(n) for n in (NX, NY)), 2 * np.pi * np.fft.rfftfreq(NZ), indexing="ij"
)
k2 = kx**2 + ky**2 + kz**2
k2[0, 0, 0] = 1
waves = (kx, ky, kz)


def sample(field, at):
    return map_coordinates(field, at, order=1, mode="constant", cval=0.0)


def advect(field, velocity, sharp=True):
    back = sample(field, grid - DT * velocity)
    if not sharp:
        return back
    # MacCormack: measures what plain advection blurs and puts it back, within the neighbours' range.
    forth = sample(back, grid + DT * velocity)
    fixed = back + 0.5 * (field - forth)
    room = 0.25 * (np.abs(back) + 0.02)
    return np.clip(fixed, back - room, back + room)


def without_divergence(velocity):
    spectra = [np.fft.rfftn(part) for part in velocity]
    along = sum(k * part for k, part in zip(waves, spectra)) / k2
    return np.stack([np.fft.irfftn(part - k * along, s=(NX, NY, NZ), axes=(0, 1, 2)) for k, part in zip(waves, spectra)]).astype(np.float32)


def swirl(velocity, strength):
    """Vorticity confinement: spins the small eddies the grid would smooth away."""
    d = [np.gradient(part) for part in velocity]
    curl = np.stack([d[2][1] - d[1][2], d[0][2] - d[2][0], d[1][0] - d[0][1]])
    slope = np.stack(np.gradient(np.sqrt((curl**2).sum(0))))
    slope /= np.sqrt((slope**2).sum(0)) + 1e-5
    return strength * np.cross(slope, curl, axis=0)


def hearths(time):
    """Three uneven, wandering beds of fuel."""
    bed = np.zeros((NX, NY, NZ), np.float32)
    for index, (x, y, size) in enumerate([(0.33, 0.48, 7.5), (0.53, 0.55, 9.5), (0.7, 0.46, 6.0)]):
        cx = x * NX + 2.2 * np.sin(time * 0.11 + index * 2.1)
        cy = y * NY + 1.6 * np.cos(time * 0.09 + index * 1.3)
        reach = size * (1 + 0.22 * np.sin(time * 0.17 + index * 4.0))
        bed += np.exp(-(((grid[0] - cx) ** 2 + (grid[1] - cy) ** 2) / reach**2 + ((grid[2] - 8 - 2.5 * np.sin(grid[0] * 0.35 + time * 0.05)) / 4.5) ** 2) * 1.6)
    return np.clip(bed, 0, 1)


velocity = np.zeros((3, NX, NY, NZ), np.float32)
fuel = np.zeros((NX, NY, NZ), np.float32)
# Still air at the floor, the sides and the top, so nothing wraps round.
calm = np.clip((grid[2] - 2) / 5, 0, 1) * np.clip((NZ - 6 - grid[2]) / 22, 0, 1)
calm *= np.clip((np.minimum(grid[0], NX - 1 - grid[0]) + 1) / 8, 0, 1)

frames = []
for step in range((WARM_UP + OVERLAP + FRAMES) * STEPS_PER_FRAME):
    bed = hearths(step)
    ragged = gaussian_filter(random.standard_normal((NX, NY, NZ)).astype(np.float32), 3.2) * 16
    fuel = np.maximum(fuel, bed * np.clip(0.95 + ragged * 0.3, 0, 1.2))
    velocity[2] += DT * 0.1 * np.sqrt(np.clip(fuel, 0, 1))
    velocity += DT * swirl(velocity, 0.16)
    velocity[0] += 0.05 * ragged * (fuel > 0.05)
    velocity = without_divergence(velocity * calm)
    fuel = advect(fuel, velocity)
    # It burns away evenly, so the tongues end in points rather than fading.
    fuel = np.clip(fuel - DT * (0.0055 + 0.0065 * (1 - np.clip(fuel, 0, 1))), 0, 1.3)
    velocity = np.stack([advect(part, velocity) for part in velocity]) * 0.997
    if step % STEPS_PER_FRAME == 0 and step // STEPS_PER_FRAME >= WARM_UP:
        frames.append(fuel.copy())


def glow(fuel):
    """Light summed through the fire: dull red where it's nearly out, orange, then yellow in the thick of it."""
    heat = np.clip(fuel, 0, 1)
    # The front of the burning sheet shines; the raw fuel inside it less.
    sheet = heat**1.2 * (1 - 0.45 * np.clip((heat - 0.7) / 0.3, 0, 1))
    light = np.stack([sheet * 0.2, sheet * heat**1.8 * 0.075, sheet * heat**5 * 0.016], -1).sum(1)
    return 1 - np.exp(-light)


pictures = [glow(frame) for frame in frames]
looped = []
for index in range(FRAMES):
    picture = pictures[OVERLAP + index]
    # The end melts into what came before the start, so it comes round without a jump.
    share = max(0.0, (index - (FRAMES - OVERLAP) + 1) / (OVERLAP + 1))
    if share > 0:
        picture = picture * (1 - share) + pictures[index - (FRAMES - OVERLAP)] * share
    looped.append(picture)

rows = -(-FRAMES // COLUMNS)
sheet = Image.new("RGB", (COLUMNS * CELL_W, rows * CELL_H))
for index, picture in enumerate(looped):
    upright = np.clip(picture[LEFT:RIGHT, :TOP].transpose(1, 0, 2)[::-1], 0, 1) ** (1 / 2.2)
    cell = Image.fromarray((upright * 255).astype("uint8")).resize((CELL_W, CELL_H), Image.BICUBIC)
    pixels = np.asarray(cell).astype(np.float32)
    y, x = np.mgrid[0:CELL_H, 0:CELL_W]
    pixels *= np.clip(np.minimum.reduce([x, CELL_W - 1 - x, y, CELL_H - 1 - y]) / 8, 0, 1)[..., None]
    sheet.paste(Image.fromarray(pixels.astype("uint8")), ((index % COLUMNS) * CELL_W, (index // COLUMNS) * CELL_H))
sheet.save(OUT, quality=86)
