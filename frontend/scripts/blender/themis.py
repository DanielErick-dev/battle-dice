# Themis's own clips, on a rig with fingers, her right fist closed round the sword's hilt.
#   themis.py -- <idle.glb> <out.glb> <cast|intro|guard|scoff|signature>   (see gesture.py)
import math
import os
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake

OUT, WIDE, DOWN, BEHIND = (0.7, 0.4, -1), (1, 0.25, -0.35), (0.3, 0.3, -1), (0.45, 1, 0)
FREE = (0,) * 6
FIST = 1.25
# How far the blade leans from the thumb's side towards the fingers, in radians (SWORD_TILT in JusticeSword.tsx).
TILT = 0.6
# The left hand held out as a pan.
PAN = (0.8, 0.6, 0.05, 0, 0, 1)


def blade(way, palm):
    """How the right hand stands for its sword to point `way`, the palm facing `palm` (out to her right, ahead, up)."""
    d = Vector(way).normalized()
    p = Vector(palm)
    p = (p - d * p.dot(d)).normalized()
    return (*(d * math.sin(TILT) + p.cross(d) * math.cos(TILT)), *p)


CARRIED = blade((0.12, 0.8, -0.6), (-1, 0, 0))
SALUTE = blade((-0.05, 0.1, 1), (-0.75, -0.6, 0))


def armed(last, **tracks):
    """`act`, the sword held from its first frame to its last."""
    tracks["RF"] = {0: FIST, last: FIST, **tracks.get("RF", {})}
    tracks["RH"] = {0: CARRIED, last: CARRIED, **tracks["RH"]}
    return act(last, living=True, **tracks)


def cast():
    """Salutes the law with the blade before her face, then levels it at the one judged, her other hand a pan of the scale."""
    salute, levelled, pan = (-0.14, 0.27, -0.1), (0.0, 0.44, -0.16), (0.34, 0.24, -0.06)
    aimed = blade((-0.08, 1, 0.22), (-1, 0, 0))
    return armed(
        72,
        R={11: salute, 17: salute, 26: levelled, 52: levelled},
        RE={11: WIDE, 17: WIDE, 26: DOWN, 52: DOWN},
        RH={11: SALUTE, 17: SALUTE, 26: aimed, 52: aimed},
        L={12: (0.12, 0.08, -0.42), 28: pan, 52: pan},
        LE={12: BEHIND, 28: DOWN, 52: DOWN},
        LH={16: FREE, 28: PAN, 52: PAN, 64: FREE},
        LF={28: 0.15, 52: 0.15},
        spine={11: (-0.06, 0, 0), 17: (-0.08, 0, -0.08), 26: (0.08, 0, 0.3), 52: (0.06, 0, 0.28)},
        head={11: (0.12, 0, 0), 17: (0.1, 0, 0), 26: (-0.02, 0, -0.26), 52: (-0.02, 0, -0.26)},
        lift={17: 0.0, 26: -0.05, 52: -0.05},
        fR={18: (0, 0, 0), 22: (0.02, 0.14, 0.05), 26: (0.03, 0.24, 0), 54: (0.03, 0.24, 0), 59: (0.02, 0.12, 0.04), 65: (0, 0, 0)},
        fL={24: (0.04, -0.06, 0), 56: (0.04, -0.06, 0), 68: (0, 0, 0)},
    )


def guard():
    """Sweeps the attack aside with the flat of the blade, her other arm back for balance."""
    low, met, swept = (-0.12, 0.3, -0.2), (0.02, 0.4, 0.0), (0.34, 0.3, 0.04)
    return armed(
        50,
        R={7: low, 13: met, 19: swept, 34: swept},
        RE={7: OUT, 13: OUT, 19: OUT, 34: OUT},
        RH={
            7: blade((-0.75, 0.35, 0.45), (-0.3, -1, 0)),
            13: blade((-0.1, 0.4, 1), (-0.6, -0.8, 0)),
            19: blade((0.35, 0.3, 1), (-0.7, 0.2, 0)),
            34: blade((0.35, 0.3, 1), (-0.7, 0.2, 0)),
        },
        L={10: (0.2, 0.02, -0.38), 19: (0.36, -0.14, -0.26), 34: (0.36, -0.14, -0.26)},
        LE={19: BEHIND, 34: BEHIND},
        LF={10: 0.3, 19: 0.15, 34: 0.15},
        spine={7: (0.1, 0, 0.34), 13: (0.02, 0, 0.05), 19: (-0.06, 0, -0.32), 34: (-0.05, 0, -0.3)},
        head={7: (0.05, 0, -0.26), 19: (0.02, 0, 0.3), 34: (0.0, 0, 0.28)},
        lift={7: -0.06, 13: -0.08, 19: -0.06, 34: -0.05},
        fL={3: (0.02, 0, 0.03), 8: (0.05, 0.14, 0), 38: (0.05, 0.14, 0), 42: (0.02, 0.06, 0.03), 46: (0, 0, 0)},
        fR={8: (0.05, -0.12, 0), 38: (0.05, -0.12, 0), 48: (0, 0, 0)},
    )


def scoff():
    """Turns her blindfolded face from the one judged and waves them off."""
    lifted, waved = (0.08, 0.32, -0.02), (0.36, 0.26, -0.1)
    return armed(
        56,
        R={12: (0.14, 0.02, -0.45), 44: (0.14, 0.02, -0.45)},
        RH={12: CARRIED, 44: CARRIED},
        L={12: lifted, 20: waved, 26: lifted, 34: waved, 40: waved},
        LE={12: DOWN, 40: DOWN},
        LH={12: (-0.5, 0.2, 0.7, 0, -1, 0.2), 20: (0.8, 0.5, 0.3, -0.2, -0.6, 0.6), 26: (-0.5, 0.2, 0.7, 0, -1, 0.2), 34: (0.8, 0.5, 0.3, -0.2, -0.6, 0.6), 40: (0.8, 0.5, 0.3, -0.2, -0.6, 0.6), 50: FREE},
        LF={12: 0.5, 20: 0.15, 26: 0.45, 34: 0.15, 40: 0.2},
        spine={12: (-0.04, 0, -0.06), 22: (-0.08, 0, -0.18), 42: (-0.08, 0, -0.18)},
        head={10: (0, 0, 0.1), 20: (-0.2, 0.05, -0.5), 42: (-0.2, 0.05, -0.5)},
        shoulder={12: 0, 22: 0.05, 42: 0.05},
        fR={10: (0.04, -0.04, 0), 46: (0.04, -0.04, 0)},
    )


# When the sword is driven into the ground, called back, torn out and caught, in frames (introSword in her sheet).
PLANTED, RISEN, CAUGHT = 32, 78, 90


def intro():
    """Lifts the sword to heaven and drives it into the ground; rises, opens her arms, and calls it back to her fist."""
    high, driven, over = (0.1, 0.12, 0.44), (-0.12, 0.36, -0.36), (-0.12, 0.38, -0.29)
    calling, caught = (0.4, 0.26, 0.0), (0.26, 0.24, 0.24)
    down, up = blade((0, 0.03, -1), (1, -0.5, 0)), blade((0.08, 0.05, 1), (-0.9, 0.2, 0))
    open_palm = (0.45, 0.5, 0.75, -0.1, 0.85, 0.35)
    return armed(
        122,
        R={13: high, 20: high, PLANTED: driven, 46: driven, 60: calling, RISEN: calling, 84: (0.36, 0.3, 0.1), CAUGHT: caught, 104: caught},
        RE={13: OUT, 20: OUT, PLANTED: WIDE, 46: WIDE, 60: DOWN, CAUGHT: OUT, 104: OUT},
        RH={13: up, 20: up, PLANTED: down, 46: down, 60: open_palm, 84: open_palm, CAUGHT: up, 104: up},
        RF={46: FIST, 52: 0.15, 85: 0.1, CAUGHT: FIST},
        L={14: (0.2, 0.1, -0.4), 22: (0.0, 0.3, -0.1), PLANTED: over, 46: over, 62: (0.42, 0.22, -0.04), 84: (0.42, 0.22, -0.04), 96: (0.22, 0.06, -0.42), 104: (0.22, 0.06, -0.42)},
        LE={22: WIDE, PLANTED: WIDE, 46: WIDE, 62: DOWN, 84: DOWN, 96: BEHIND},
        LH={20: FREE, PLANTED: (-0.6, 0.7, 0, -0.1, -0.1, -1), 46: (-0.6, 0.7, 0, -0.1, -0.1, -1), 62: PAN, 84: PAN, 98: FREE},
        LF={PLANTED: 0.9, 46: 0.9, 60: 0.12, 84: 0.12},
        spine={13: (-0.16, 0, 0), 20: (-0.2, 0, 0), PLANTED: (0.4, 0, 0), 46: (0.36, 0, 0), 62: (-0.06, 0, 0), RISEN: (-0.1, 0, 0), CAUGHT: (-0.08, 0, -0.14), 104: (-0.08, 0, -0.12)},
        head={13: (-0.26, 0, 0), 20: (-0.26, 0, 0), PLANTED: (0.16, 0, 0), 46: (0.2, 0, 0), 62: (-0.06, 0, 0), RISEN: (-0.1, 0, 0), CAUGHT: (-0.12, 0, -0.1), 104: (-0.06, 0, 0)},
        shoulder={8: 0, 13: 0.1, 20: 0.1, PLANTED: 0},
        lift={13: 0.0, 20: 0.0, PLANTED: -0.24, 36: -0.26, 46: -0.25, 62: 0.0},
        fR={20: (0, 0, 0), PLANTED: (0.06, -0.2, 0), 50: (0.06, -0.2, 0), 62: (0.04, -0.06, 0), 106: (0.04, -0.06, 0)},
        fL={20: (0, 0, 0), 26: (0.02, 0.14, 0.05), PLANTED: (0.05, 0.2, 0), 50: (0.05, 0.2, 0), 57: (0.04, 0.12, 0.04), 63: (0.03, 0.04, 0), 106: (0.03, 0.04, 0)},
    )


def signature():
    """Justice herself: the blade upright in one hand, the scale lifted in the other until its pans come level."""
    upright, lifted = (0.2, 0.22, -0.16), (0.24, 0.36, 0.12)
    held = blade((0.1, 0.06, 1), (-1, 0.1, 0))
    hung = (0.1, 1, 0.05, -0.1, 0, -1)
    return armed(
        124,
        R={16: upright, 104: upright},
        RE={16: OUT, 104: OUT},
        RH={16: held, 104: held},
        L={12: (0.1, 0.3, -0.2), 26: lifted, 100: lifted},
        LE={12: DOWN, 26: DOWN, 100: DOWN},
        LH={12: hung, 100: hung, 114: FREE},
        LF={12: 1.3, 102: 1.3},
        spine={26: (-0.05, 0, 0.08), 60: (-0.05, 0.03, 0.08), 100: (-0.05, 0, 0.06)},
        head={12: (0.12, 0, 0), 26: (0.02, 0.12, 0.2), 48: (0.02, -0.1, 0.16), 70: (0.0, 0.02, 0.1), 82: (0.18, 0, 0.04), 100: (0.02, 0, 0)},
        shoulder={12: 0, 26: 0.04, 100: 0.04},
        fL={18: (0.03, 0.05, 0), 106: (0.03, 0.05, 0)},
        fR={18: (0.05, -0.04, 0), 106: (0.05, -0.04, 0)},
    )


bake(*{f.__name__: f for f in (cast, guard, scoff, intro, signature)}[sys.argv[-1]]())
