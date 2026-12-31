# Vinicius's entrance: he takes up his hoe, brings it down twice and wipes his brow.
#   vinicius.py -- <idle.glb> <out.glb> intro   (see gesture.py)
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake

# The hoe runs from the right hand (its butt) through the left one: PlayedHoe.tsx draws it between them.
STOOD = (0.17, 0.1, -0.44)
# Both blows bite here, in frames (introHoe in his sheet, and his garden's STRIKE_SECONDS).
BLOWS = (36, 64)
OUT, WIDE = (0.7, 0.3, -1), (1, 0.2, -0.4)
FREE = (0,) * 6


def intro():
    up_r, up_l = (-0.12, 0.22, 0.1), (-0.13, 0.12, 0.33)
    down_r, down_l = (-0.13, 0.1, -0.2), (-0.14, 0.2, -0.34)
    brow, across, flick = (0.02, 0.2, 0.2), (-0.24, 0.2, 0.2), (0.44, 0.3, -0.24)
    first, second = BLOWS
    lean, bow = (-0.2, 0, 0), (0.86, 0, 0)
    ready, bitten = first - 9, first + 8
    raised, done = second - 9, second + 9
    return act(
        138,
        R={7: STOOD, ready: up_r, first: down_r, bitten: down_r, raised: up_r, second: down_r, done: down_r, 90: STOOD, 124: STOOD},
        RE={7: OUT, ready: WIDE, first: OUT, raised: WIDE, second: OUT, 90: OUT, 124: OUT},
        RF={5: 1.25, 124: 1.25},
        L={7: None, 17: (-0.18, 0.32, -0.1), ready: up_l, first: down_l, bitten: down_l, raised: up_l, second: down_l, done: down_l, 96: brow, 108: across, 114: brow, 121: flick},
        LE={17: OUT, ready: WIDE, first: OUT, raised: WIDE, second: OUT, 96: WIDE, 114: WIDE, 121: OUT},
        LF={15: 1.25, done: 1.25, 96: 0.3, 114: 0.8, 121: 0.05},
        spine={7: (0.05, 0, -0.1), ready: lean, first: bow, bitten: (0.82, 0, 0), raised: lean, second: bow, done: (0.82, 0, 0), 96: (0.1, 0, 0), 121: (-0.06, 0, 0.12)},
        hips={ready: (-0.03, 0, 0), first: (0.3, 0, 0), bitten: (0.28, 0, 0), raised: (-0.03, 0, 0), second: (0.3, 0, 0), done: (0.28, 0, 0), 94: (0, 0, 0)},
        head={7: (0.2, 0, -0.25), ready: (0.12, 0, 0), first: (-0.24, 0, 0), bitten: (-0.2, 0, 0), raised: (0.12, 0, 0), second: (-0.24, 0, 0), done: (-0.2, 0, 0), 96: (0.14, 0, 0), 108: (0.14, 0, 0.1), 121: (-0.1, 0.06, 0.2)},
        lift={ready: 0.0, first: -0.17, bitten: -0.16, raised: 0.0, second: -0.18, done: -0.16, 92: 0.0},
        fL={12: (0, 0, 0), 20: (0.03, 0.06, 0.06), ready: (0.04, 0.13, 0), done: (0.04, 0.13, 0), 86: (0.02, 0.06, 0.05), 94: (0, 0, 0)},
        fR={ready: (0.03, -0.06, 0), done: (0.03, -0.06, 0), 94: (0, 0, 0)},
    )


bake(*intro())
