"""Joins the four renders of clouds.py into one sheet: python clouds-sheet.py <folder> <clouds.webp> (numpy, Pillow)."""
import sys

import numpy as np
from PIL import Image, ImageFilter

FOLDER, OUT = sys.argv[1:3]
W, H = 512, 320
sheet = np.zeros((H * 2, W * 2, 4), np.float32)


def blurred(pixels):
    return np.asarray(Image.fromarray((pixels * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(9))) / 255


for index in range(4):
    cloud = np.asarray(Image.open(f"{FOLDER}/c{index}.png").convert("RGBA")).astype(np.float32) / 255
    alpha = cloud[..., 3].copy()
    # The colour grows past the edge, so filtering never pulls in black.
    grown = blurred(cloud[..., :3] * alpha[..., None]) / np.maximum(blurred(alpha), 0.004)[..., None]
    cloud[..., :3] = np.where(alpha[..., None] > 0.35, cloud[..., :3], np.clip(grown, 0, 1))
    y, x = np.mgrid[0:H, 0:W]
    cloud[..., 3] = alpha * np.clip(np.minimum.reduce([x, W - 1 - x, y, H - 1 - y]) / 22, 0, 1)
    row, column = index // 2, index % 2
    sheet[row * H : (row + 1) * H, column * W : (column + 1) * W] = cloud
Image.fromarray((sheet * 255).astype("uint8"), "RGBA").save(OUT, quality=82, alpha_quality=90, exact=True)
