# Cronos's own clips: his entrance, turning time back like a clock's hand, and the wrench he gives it in a match.
#   cronos.py -- <idle.glb> <out.glb> <intro|cast>   (see gesture.py)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, clip

FREE = (0,) * 6
OUT, WIDE = (0.7, 0.3, -1), (1, 0.2, -0.4)
STOP = (0, 0.1, 1, 0, 1, 0)


def ticking(f, start, end, ticks):
    """How far round a wheel turned by `ticks` jerks is between two frames, 0 to 1: a quick turn, then a dead stop."""
    share = min(1.0, max(0.0, (f - start) / (end - start))) * ticks
    whole = math.floor(share)
    return min(1.0, (whole + min(1.0, (share - whole) / 0.55) ** 0.6) / ticks) if whole < ticks else 1.0


# Time runs back over these frames, tick by tick, and runs on from the last (REWIND_SECONDS in his menu scenery).
BACK, STOPPED = 10, 41


def intro():
    """One finger winds an unseen clock backwards, tick by tick; he halts it with his palm and touches his hat to you."""
    high, halt, brim = (0.06, 0.4, 0.2), (0.04, 0.5, 0.06), (0.02, 0.24, 0.24)

    def wind(f, now):
        if not BACK - 4 < f < STOPPED + 6:
            return
        firm = min(1.0, (f - BACK + 4) / 5, (STOPPED + 6 - f) / 6)
        angle = math.pi / 2 + ticking(f, BACK, STOPPED, 6) * 2 * math.pi
        # Seen from the front the hand goes round against the clock.
        ring = (0.1 + 0.17 * math.cos(angle), 0.42, 0.03 + 0.17 * math.sin(angle))
        now["R"] = tuple(a + (z - a) * firm for a, z in zip(now["R"], ring))
        now["head"] = tuple(a + b for a, b in zip(now["head"], (-0.1 * math.sin(angle) * firm, 0, -0.12 * math.cos(angle) * firm)))

    return act(
        120,
        extra=wind,
        living=True,
        R={8: high, 40: high, 48: halt, 58: halt, 74: brim, 90: brim, 96: (0.12, 0.36, 0.2)},
        RE={8: OUT, 48: OUT, 74: WIDE, 90: WIDE},
        RH={8: (0, 1, 0.5, -0.3, 0, -1), 40: (0, 1, 0.5, -0.3, 0, -1), 47: STOP, 59: STOP, 74: (-0.9, 0.2, 0.5, 0, -0.9, -0.3), 90: (-0.9, 0.2, 0.5, 0, -0.9, -0.3), 104: FREE},
        RF={7: 1.25, 40: 1.25, 46: 0.02, 60: 0.02, 72: 0.9, 92: 0.9},
        RI={7: 0.05, 40: 0.05, 46: 0.02, 60: 0.02, 72: 0.35, 92: 0.35},
        L={16: (0.1, -0.12, -0.34), 100: (0.1, -0.12, -0.34)},
        LE={16: (1, 0.7, 0), 100: (1, 0.7, 0)},
        LF={16: 1.1, 100: 1.1},
        spine={8: (0.05, 0, 0.12), 40: (0.05, 0, 0.12), 48: (0.12, 0, 0.16), 58: (0.1, 0, 0.14), 76: (0.16, 0, 0.02), 90: (0.16, 0, 0.02)},
        head={8: (-0.04, 0, -0.08), 48: (0.02, 0, -0.12), 58: (0, 0, -0.1), 76: (0.26, 0.04, 0), 90: (0.26, 0.04, 0), 104: (-0.05, 0, 0)},
        lift={48: -0.03, 58: -0.02, 76: -0.015, 90: -0.015},
        fR={34: None, 46: (0.03, -0.16, 0), 62: (0.03, -0.16, 0), 72: None},
    )


def cast():
    """Takes hold of an unseen great wheel with both hands and heaves it round, notch by notch, till it gives."""
    # The wheel stands before his chest: one hand at ten o'clock, the other at four.
    top, foot = (0.0, 0.4, 0.2), (0.0, 0.4, -0.28)
    turned = 0.24

    def heave(f, now):
        if not 8 < f < 62:
            return
        firm = min(1.0, (f - 8) / 6, (62 - f) / 8)
        round_ = ticking(f, 18, 46, 4) * math.radians(125)
        for side, start in (("R", math.radians(115)), ("L", math.radians(-65))):
            angle = start + round_
            across, up = -math.cos(angle) * turned, math.sin(angle) * turned
            goal = ((across if side == "R" else -across) - 0.14, 0.44, up - 0.04)
            now[side] = tuple(a + (z - a) * firm for a, z in zip(now[side], goal))

    return act(
        84,
        extra=heave,
        living=True,
        R={14: top, 46: foot, 56: foot},
        L={14: foot, 46: top, 56: top},
        RE={14: WIDE, 56: WIDE},
        LE={14: WIDE, 56: WIDE},
        RH={14: (-0.3, 1, 0.2, -0.2, 0.3, -1), 54: (-0.3, 1, 0.2, -0.2, 0.3, -1), 66: FREE},
        LH={14: (-0.3, 1, 0.2, -0.2, 0.3, -1), 54: (-0.3, 1, 0.2, -0.2, 0.3, -1), 66: FREE},
        RF={10: 0.2, 16: 1.1, 50: 1.1, 58: 0.1},
        LF={10: 0.2, 16: 1.1, 50: 1.1, 58: 0.1},
        hips={18: (0.05, 0, -0.14), 46: (0.05, 0, 0.18), 56: (0, 0, 0.1)},
        spine={18: (0.16, 0.08, -0.22), 46: (0.14, -0.12, 0.3), 56: (-0.12, 0, 0.12)},
        head={18: (0, 0, 0.2), 46: (0, 0, -0.26), 58: (-0.18, 0, 0)},
        lift={16: -0.08, 46: -0.1, 58: -0.01},
        fR={14: (0.1, 0.1, 0), 60: (0.1, 0.1, 0), 72: None},
        fL={12: (0.08, -0.1, 0), 58: (0.08, -0.1, 0), 68: None},
    )


bake(*{f.__name__: f for f in (intro, cast)}[clip]())
