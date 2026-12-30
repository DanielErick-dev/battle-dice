# Each character's own gesture (the `signature` emote), made on their own body: something only they would do.
#   signature.py -- <idle.glb> <out.glb> signature <character id>   (see gesture.py)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import act, bake, beat

who = sys.argv[-1]

# Wrists are measured from the shoulder on Zarek's arms (gesture.py scales them): out to their side, ahead, up.
# Hands: where the fingers run, then where the palm faces, in the same terms.
PALM_UP, PALM_DOWN, STOP = (0, 1, 0.1, 0, 0, 1), (0, 1, 0, 0, 0, -1), (0, 0.1, 1, 0, 1, 0)
FREE = (0,) * 6
OUT, WIDE, DOWN = (0.7, 0.3, -1), (1, 0.2, -0.4), (0.3, 0.6, -1)


def zarek():
    """Weighs something on his open hand, then turns it over and presses it down into the ground, looking on."""
    held, over, pressed = (0.04, 0.32, 0.0), (0.06, 0.4, 0.02), (0.08, 0.36, -0.3)
    return act(
        100,
        R={18: held, 38: held, 50: over, 64: pressed, 80: pressed},
        RE={18: OUT, 80: OUT},
        RH={18: PALM_UP, 38: PALM_UP, 50: PALM_DOWN, 80: PALM_DOWN},
        RF={18: 0.15, 38: 0.2, 64: 0.1, 80: 0.1},
        head={18: (0.05, 0, -0.2), 38: (0.1, 0.06, -0.2), 64: (0.2, 0, -0.1), 80: (-0.1, 0, 0)},
        spine={18: (-0.05, 0, 0.12), 50: (-0.08, 0, 0.12), 64: (0.14, 0, 0.1), 80: (0.06, 0, 0)},
        lift={50: 0, 64: -0.04, 80: -0.03},
        extra=beat(64, 80, 4, R=(0.004, 0, 0.008)),
    )


def morwen():
    """A hand to the brim of her hat and a low bow, the other arm swept out behind."""
    brim, swept = (-0.04, 0.24, 0.26), (0.42, -0.2, -0.2)
    return act(
        84,
        R={14: brim, 30: brim, 44: brim, 62: brim},
        RE={14: (1, 0.1, -0.2), 62: (1, 0.1, -0.2)},
        RF={14: 0.7, 62: 0.7},
        L={16: (0.3, 0.1, -0.35), 34: swept, 54: swept},
        LE={34: (0.4, 0.5, -1), 54: (0.4, 0.5, -1)},
        LF={34: 0.1, 54: 0.1},
        spine={16: (0, 0, 0), 38: (0.62, 0.05, 0), 52: (0.62, 0.05, 0), 68: (-0.04, 0, 0)},
        hips={38: (0.22, 0, 0), 52: (0.22, 0, 0)},
        head={16: (-0.05, 0.1, 0), 38: (0.1, 0, 0), 52: (-0.3, 0, 0), 68: (-0.08, 0.1, 0)},
        lift={38: -0.06, 52: -0.06},
    )


def alchemist():
    """Shakes a vial by the ear, listens, and startles back from it."""
    ear, off = (0.12, 0.2, 0.14), (0.3, 0.5, 0.06)
    return act(
        92,
        R={14: ear, 50: ear, 56: off, 72: off},
        RE={14: WIDE, 72: OUT},
        RF={12: 0.9, 72: 0.9},
        L={56: (0.24, 0.3, 0), 72: (0.2, 0.28, -0.1)},
        LE={56: OUT, 72: OUT},
        LF={56: 0.05, 72: 0.1},
        head={14: (0.02, -0.2, -0.1), 50: (0.04, -0.28, -0.12), 56: (-0.2, 0.12, 0.05), 72: (0.05, 0.05, -0.15)},
        spine={14: (0.05, -0.05, 0), 50: (0.06, -0.06, 0), 56: (-0.24, 0.08, 0), 72: (-0.1, 0.02, 0)},
        lift={50: 0, 56: -0.05, 66: -0.01},
        extra=beat(18, 42, 5, R=(0.03, 0, 0.07)),
    )


def monk():
    """Palms together at the chest and a slow, deep bow."""
    joined = (-0.15, 0.25, -0.12)
    return act(
        100,
        R={18: joined, 78: joined},
        L={18: joined, 78: joined},
        RE={18: (1, 0.1, -0.5), 78: (1, 0.1, -0.5)},
        LE={18: (1, 0.1, -0.5), 78: (1, 0.1, -0.5)},
        RH={18: (-0.15, 0.3, 1, -1, 0, 0), 78: (-0.15, 0.3, 1, -1, 0, 0)},
        LH={18: (-0.15, 0.3, 1, -1, 0, 0), 78: (-0.15, 0.3, 1, -1, 0, 0)},
        RF={16: 0.02, 80: 0.02},
        LF={16: 0.02, 80: 0.02},
        spine={20: (0, 0, 0), 44: (0.5, 0, 0), 58: (0.5, 0, 0), 76: (0, 0, 0)},
        hips={20: (0, 0, 0), 44: (0.2, 0, 0), 58: (0.2, 0, 0), 76: (0, 0, 0)},
        head={18: (0.1, 0, 0), 44: (0.3, 0, 0), 58: (0.3, 0, 0), 76: (0.05, 0, 0)},
    )


def archer():
    """Draws a bow that isn't there at whoever is watching, holds the aim, lets go and lowers it with a nod."""
    bow, nocked, drawn, loosed = (0.02, 0.56, 0.0), (-0.12, 0.44, 0.0), (0.12, 0.08, 0.05), (0.3, -0.1, 0.02)
    return act(
        92,
        L={14: bow, 62: bow},
        LE={14: (1, 0.2, -0.3), 62: (1, 0.2, -0.3)},
        LF={14: 1.2, 62: 1.2},
        R={14: nocked, 32: drawn, 50: drawn, 53: loosed, 62: loosed},
        RE={14: WIDE, 32: (1, 0.8, 0.1), 62: (1, 0.8, 0.1)},
        RF={14: 0.8, 50: 0.95, 53: 0.05, 62: 0.1},
        spine={14: (0, 0, 0.1), 32: (-0.04, 0, -0.35), 53: (-0.04, 0, -0.4), 62: (0, 0, -0.35)},
        head={14: (0, 0, -0.05), 32: (0.04, 0.06, 0.32), 62: (0.04, 0.06, 0.32), 74: (0.2, 0, 0), 82: (-0.05, 0, 0)},
    )


def jester():
    """Juggles, looking up after the balls, then takes a bow with an arm rolled out."""
    left, right = (0.1, 0.32, -0.22), (0.1, 0.32, -0.22)
    rolled = (0.5, 0.25, -0.05)
    return act(
        124,
        R={10: right, 66: right, 82: (-0.05, 0.3, -0.28), 100: (-0.05, 0.3, -0.28)},
        L={10: left, 66: left, 82: rolled, 100: rolled},
        RE={10: DOWN, 100: DOWN},
        LE={10: DOWN, 66: DOWN, 82: WIDE, 100: WIDE},
        RH={10: PALM_UP, 66: PALM_UP, 78: FREE},
        LH={10: PALM_UP, 66: PALM_UP, 82: (1, 0.4, 0.1, 0, 0.3, 1), 100: (1, 0.4, 0.1, 0, 0.3, 1)},
        RF={10: 0.25, 66: 0.25},
        LF={10: 0.25, 66: 0.25, 82: 0.05},
        head={12: (-0.35, 0, 0), 62: (-0.35, 0, 0), 86: (0.2, 0.2, 0), 100: (0.1, 0.2, 0)},
        spine={12: (-0.08, 0, 0), 62: (-0.08, 0, 0), 86: (0.6, 0.1, 0), 98: (0.6, 0.1, 0)},
        hips={66: (0, 0, 0), 86: (0.2, 0, 0), 98: (0.2, 0, 0)},
        lift={66: 0, 86: -0.07, 98: -0.07},
        extra=beat(12, 64, 4, R=(0.03, 0, 0.1), L=(-0.03, 0, -0.1), head=(0, 0.1, 0.06), lift=0.012),
    )


def necromancer():
    """Both hands clawed at the ground, dragged up trembling, raising the dead."""
    low, high = (0.18, 0.4, -0.42), (0.3, 0.34, 0.28)
    return act(
        104,
        R={16: low, 24: low, 58: high, 78: high},
        L={16: low, 24: low, 58: high, 78: high},
        RE={16: OUT, 78: WIDE},
        LE={16: OUT, 78: WIDE},
        RH={16: (0, 1, -0.4, 0, -0.3, -1), 24: (0, 1, -0.4, 0, -0.3, -1), 54: (-0.1, 0.5, 1, 0, -1, 0.5), 78: (-0.1, 0.5, 1, 0, -1, 0.5)},
        LH={16: (0, 1, -0.4, 0, -0.3, -1), 24: (0, 1, -0.4, 0, -0.3, -1), 54: (-0.1, 0.5, 1, 0, -1, 0.5), 78: (-0.1, 0.5, 1, 0, -1, 0.5)},
        RF={16: 0.55, 78: 0.65},
        LF={16: 0.55, 78: 0.65},
        spine={16: (0.42, 0, 0), 24: (0.42, 0, 0), 60: (-0.24, 0, 0), 78: (-0.24, 0, 0)},
        head={16: (0.15, 0, 0), 24: (0.1, 0, 0), 60: (-0.35, 0, 0), 78: (-0.3, 0, 0)},
        lift={16: -0.08, 24: -0.08, 58: 0},
        extra=beat(24, 78, 14, R=(0.006, 0, 0.012), L=(-0.006, 0, 0.012)),
    )


def scribe():
    """Writes a line in the air, stabs the full stop, and turns the pen on whoever is reading."""
    start, end, stop = (0.18, 0.4, 0.06), (-0.22, 0.42, 0.02), (-0.24, 0.5, -0.02)
    return act(
        96,
        R={12: start, 44: end, 48: (-0.22, 0.32, 0.08), 52: stop, 58: stop, 66: (0.0, 0.55, 0.02), 80: (0.0, 0.55, 0.02)},
        RE={12: OUT, 80: OUT},
        RF={10: 1.0, 80: 1.0},
        L={12: (-0.06, 0.26, -0.26), 80: (-0.06, 0.26, -0.26)},
        LE={12: OUT, 80: OUT},
        head={12: (0.05, 0, -0.25), 44: (0.05, 0, 0.2), 58: (0.1, 0, 0.18), 66: (0.12, -0.14, -0.02), 80: (0.12, -0.14, -0.02)},
        spine={12: (0.04, 0, -0.1), 44: (0.04, 0, 0.12), 66: (0.1, 0, 0.05), 80: (0.1, 0, 0.05)},
        extra=beat(12, 44, 6, R=(0, 0, 0.03)),
    )


def warden():
    """A hand thrown up: no one goes past here. A slow shake of the head, and it comes down."""
    barred = (0.04, 0.46, 0.1)
    return act(
        100,
        R={14: barred, 74: barred},
        RE={14: OUT, 74: OUT},
        RH={14: STOP, 74: STOP},
        RF={14: 0.05, 74: 0.05},
        L={14: (0.26, -0.06, -0.38), 74: (0.26, -0.06, -0.38)},
        head={14: (0.08, 0, 0), 28: (0.1, 0, 0.42), 44: (0.1, 0, -0.42), 58: (0.1, 0, 0.3), 70: (0.14, 0, 0)},
        spine={14: (0.08, 0, 0.18), 74: (0.08, 0, 0.18)},
        fL={8: (0, 0, 0), 16: (0.06, 0.1, 0), 76: (0.06, 0.1, 0), 86: (0, 0, 0)},
        lift={14: -0.05, 74: -0.05},
    )


def kage():
    """The bow of the warriors, a hand already on the hilt, then half a step into the draw."""
    hilt = (-0.2, 0.24, -0.4)
    return act(
        108,
        R={16: hilt, 58: hilt, 64: (0.34, 0.42, -0.08), 84: (0.36, 0.36, -0.2)},
        RE={16: (0.7, 0.2, -0.6), 58: (0.7, 0.2, -0.6), 64: OUT, 84: OUT},
        RF={14: 1.2, 86: 1.2},
        L={16: (-0.02, 0.12, -0.44), 84: (-0.02, 0.12, -0.44)},
        LE={16: (0.8, 0.8, 0), 84: (0.8, 0.8, 0)},
        LF={14: 1.1, 86: 1.1},
        spine={16: (0, 0, 0), 30: (0.45, 0, 0), 42: (0.45, 0, 0), 56: (0.16, 0, 0.35), 64: (0.12, 0, -0.4), 84: (0.08, 0, -0.3)},
        hips={30: (0.2, 0, 0), 42: (0.2, 0, 0), 56: (0.05, 0, 0)},
        head={30: (0.15, 0, 0), 42: (0.1, 0, 0), 56: (-0.08, 0, -0.3), 64: (-0.05, 0, 0.35), 84: (0, 0, 0.25)},
        lift={42: 0, 56: -0.11, 64: -0.09, 84: -0.07},
    )


def fairy():
    """A curtsy: the skirt held out on both sides, one foot behind, and a tilt of the head."""
    skirt = (0.3, 0.12, -0.36)
    return act(
        84,
        R={14: skirt, 62: skirt},
        L={14: skirt, 62: skirt},
        RE={14: (1, 0.4, -0.2), 62: (1, 0.4, -0.2)},
        LE={14: (1, 0.4, -0.2), 62: (1, 0.4, -0.2)},
        RF={14: 0.8, 62: 0.8},
        LF={14: 0.8, 62: 0.8},
        fR={14: (0.0, 0.0, 0.0), 26: (-0.16, 0.2, 0.03), 54: (-0.16, 0.2, 0.03), 66: (0, 0, 0)},
        lift={16: 0, 34: -0.13, 46: -0.13, 62: 0},
        spine={34: (0.24, 0, 0), 46: (0.24, 0, 0), 64: (0, 0, 0)},
        head={18: (0, 0, 0), 34: (0.22, 0.05, 0), 46: (0.16, 0.05, 0), 62: (-0.08, 0.22, 0), 72: (-0.05, 0.2, 0)},
    )


def zephyr():
    """Turns a ball of air between his hands, sinking into the stance, and pushes it out with one palm."""
    top, under = (-0.12, 0.34, -0.06), (-0.12, 0.34, -0.34)
    pushed = (0.02, 0.58, -0.02)
    return act(
        116,
        R={16: top, 36: under, 56: top, 66: (0.1, 0.14, -0.12), 74: pushed, 90: pushed},
        L={16: under, 36: top, 56: under, 66: (0.05, 0.3, -0.3), 74: (0.12, 0.06, -0.34), 90: (0.12, 0.06, -0.34)},
        RE={16: OUT, 90: OUT},
        LE={16: OUT, 90: (0.8, 0.8, -0.2)},
        RH={16: (-1, 0.5, 0, 0, 0, -1), 36: (-1, 0.5, 0, 0, 0, 1), 56: (-1, 0.5, 0, 0, 0, -1), 66: STOP, 90: STOP},
        LH={16: (-1, 0.5, 0, 0, 0, 1), 36: (-1, 0.5, 0, 0, 0, -1), 56: (-1, 0.5, 0, 0, 0, 1), 72: FREE},
        RF={16: 0.3, 66: 0.3, 74: 0.0, 90: 0.0},
        LF={16: 0.3, 66: 0.3, 74: 1.1, 90: 1.1},
        lift={16: -0.06, 36: -0.1, 56: -0.08, 66: -0.12, 74: -0.1, 90: -0.1},
        fL={12: (0, 0, 0), 22: (0.08, 0, 0), 96: (0.08, 0, 0), 106: (0, 0, 0)},
        fR={12: (0, 0, 0), 22: (0.08, 0, 0), 96: (0.08, 0, 0), 106: (0, 0, 0)},
        spine={16: (0.05, 0, 0.12), 36: (0.05, 0, -0.12), 56: (0.05, 0, 0.12), 66: (0.05, 0, -0.35), 74: (0.08, 0, 0.3), 90: (0.08, 0, 0.3)},
        head={16: (0.1, 0, 0), 56: (0.1, 0, 0), 66: (0, 0, 0.25), 74: (0, 0, -0.22), 90: (0, 0, -0.22)},
    )


def themis():
    """Her arms are the scale: one pan sinks, the other, and they come level."""
    level, up, low = (0.46, 0.2, -0.02), (0.44, 0.2, 0.18), (0.42, 0.2, -0.24)
    return act(
        116,
        R={16: level, 34: low, 54: up, 74: level, 94: level},
        L={16: level, 34: up, 54: low, 74: level, 94: level},
        RE={16: DOWN, 94: DOWN},
        LE={16: DOWN, 94: DOWN},
        RH={16: (1, 0.4, 0, 0, 0, 1), 94: (1, 0.4, 0, 0, 0, 1)},
        LH={16: (1, 0.4, 0, 0, 0, 1), 94: (1, 0.4, 0, 0, 0, 1)},
        RF={16: 0.2, 94: 0.2},
        LF={16: 0.2, 94: 0.2},
        spine={34: (0, -0.1, 0), 54: (0, 0.1, 0), 74: (0, 0, 0)},
        head={16: (-0.05, 0, 0), 34: (0.05, -0.14, 0), 54: (0.05, 0.14, 0), 76: (-0.08, 0, 0), 94: (0.05, 0, 0)},
    )


def akane():
    """A fist driven into his palm, twice, then a hand held out: come on, then."""
    palm, cocked, called = (-0.1, 0.32, -0.14), (0.22, 0.16, -0.08), (0.1, 0.48, -0.1)
    return act(
        108,
        L={12: (-0.14, 0.34, -0.16), 48: (-0.14, 0.34, -0.16), 62: None},
        LE={12: OUT, 48: OUT},
        LF={12: 0.25, 48: 0.25},
        R={12: cocked, 18: palm, 26: cocked, 32: palm, 44: palm, 58: called, 88: called},
        RE={12: WIDE, 44: WIDE, 58: DOWN, 88: DOWN},
        RH={48: FREE, 58: PALM_UP, 88: PALM_UP},
        RF={10: 1.5, 44: 1.5, 58: 0.15, 64: 0.15, 70: 1.2, 76: 0.15, 82: 1.2, 88: 0.2},
        spine={12: (0.05, 0, -0.2), 18: (0.14, 0, 0.1), 26: (0.06, 0, -0.18), 32: (0.16, 0, 0.1), 58: (0.06, 0, 0.1), 88: (0.06, 0, 0.1)},
        head={18: (0.16, 0, 0), 32: (0.18, 0, 0), 58: (-0.14, 0.1, 0), 88: (-0.14, 0.1, 0)},
        lift={12: 0, 18: -0.03, 26: 0, 32: -0.04, 58: -0.02, 88: -0.02},
    )


def bjorn():
    """Beats his chest, one fist and the other, then roars with his arms thrown wide."""
    chest, back, wide = (-0.1, 0.24, -0.12), (0.18, 0.34, -0.08), (0.46, 0.16, -0.12)
    return act(
        112,
        R={10: back, 16: chest, 22: back, 28: chest, 34: back, 40: chest, 46: back, 58: wide, 86: wide},
        L={10: chest, 16: back, 22: chest, 28: back, 34: chest, 40: back, 46: back, 58: wide, 86: wide},
        RE={10: WIDE, 86: WIDE},
        LE={10: WIDE, 86: WIDE},
        RF={10: 1.5, 50: 1.5, 60: 0.6, 86: 0.6},
        LF={10: 1.5, 50: 1.5, 60: 0.6, 86: 0.6},
        spine={12: (0.1, 0, 0), 46: (0.24, 0, 0), 58: (-0.3, 0, 0), 86: (-0.26, 0, 0)},
        head={12: (0.05, 0, 0), 46: (0.16, 0, 0), 58: (-0.4, 0, 0), 86: (-0.36, 0, 0)},
        lift={12: -0.04, 46: -0.12, 58: -0.03, 86: -0.03},
        fL={6: (0, 0, 0), 14: (0.08, 0, 0), 92: (0.08, 0, 0), 102: (0, 0, 0)},
        fR={6: (0, 0, 0), 14: (0.08, 0, 0), 92: (0.08, 0, 0), 102: (0, 0, 0)},
        extra=beat(60, 86, 7, head=(0.05, 0.03, 0), spine=(0.02, 0, 0)),
    )


def auric():
    """Lifts a hand to the tide, then brings it down: on your knees."""
    risen, lowered = (0.2, 0.36, 0.34), (0.16, 0.5, -0.24)
    return act(
        96,
        R={20: risen, 38: risen, 52: lowered, 74: lowered},
        RE={20: OUT, 74: OUT},
        RH={20: (0, 0.5, 1, 0, -1, 0.5), 38: (0, 0.5, 1, 0, -1, 0.5), 52: PALM_DOWN, 74: PALM_DOWN},
        RF={20: 0.15, 74: 0.1},
        L={20: (0.06, -0.16, -0.38), 74: (0.06, -0.16, -0.38)},
        LE={20: (1, 0.6, 0), 74: (1, 0.6, 0)},
        spine={20: (-0.12, 0, -0.1), 38: (-0.12, 0, -0.1), 52: (0.05, 0, 0.1), 74: (0.05, 0, 0.1)},
        head={20: (-0.2, 0, 0), 38: (-0.2, 0, 0), 52: (0.08, 0, 0), 74: (0.08, 0.05, 0)},
    )


def seraphiel():
    """Arms opened to the sky, face to the light, then both hands brought to the heart."""
    open_, heart = (0.42, 0.14, 0.26), (-0.13, 0.17, -0.14)
    return act(
        112,
        R={24: open_, 50: open_, 72: heart, 92: heart},
        L={24: open_, 50: open_, 72: heart, 92: heart},
        RE={24: DOWN, 50: DOWN, 72: OUT, 92: OUT},
        LE={24: DOWN, 50: DOWN, 72: OUT, 92: OUT},
        RH={24: (0.6, 0.3, 1, 0, 0.5, 1), 50: (0.6, 0.3, 1, 0, 0.5, 1), 72: (-1, 0, 0.4, 0, -1, 0), 92: (-1, 0, 0.4, 0, -1, 0)},
        LH={24: (0.6, 0.3, 1, 0, 0.5, 1), 50: (0.6, 0.3, 1, 0, 0.5, 1), 72: (-1, 0, 0.4, 0, -1, 0), 92: (-1, 0, 0.4, 0, -1, 0)},
        RF={24: 0.08, 92: 0.12},
        LF={24: 0.08, 92: 0.12},
        spine={24: (-0.2, 0, 0), 50: (-0.22, 0, 0), 72: (0.1, 0, 0), 92: (0.1, 0, 0)},
        head={24: (-0.32, 0, 0), 50: (-0.36, 0, 0), 72: (0.28, 0, 0), 92: (0.28, 0, 0)},
    )


def cronos():
    """Looks at his watch, taps the glass, and shakes his head: too late."""
    watch, tap, clear = (-0.1, 0.32, -0.12), (-0.14, 0.33, -0.08), (-0.02, 0.32, -0.02)
    return act(
        108,
        L={16: watch, 84: watch},
        LE={16: (1, 0.1, -0.4), 84: (1, 0.1, -0.4)},
        LF={16: 1.0, 84: 1.0},
        R={24: clear, 30: tap, 36: clear, 42: tap, 48: clear, 60: None},
        RE={24: WIDE, 48: WIDE},
        RF={22: 1.2, 50: 1.2},
        RI={22: 0.1, 50: 0.1},
        head={16: (0.36, 0, 0.1), 52: (0.36, 0, 0.1), 62: (0, 0, 0), 68: (0.02, 0, 0.3), 75: (0.02, 0, -0.3), 82: (0.02, 0, 0.24), 90: (0, 0, 0)},
        spine={16: (0.12, 0, 0.05), 52: (0.12, 0, 0.05), 62: (0, 0, 0)},
    )


def alva():
    """A salute in three stiff moves, the head scanning from one side to the other."""
    brow, half = (0.06, 0.2, 0.19), (0.34, 0.24, 0.0)
    return act(
        96,
        R={10: None, 14: half, 20: half, 24: brow, 66: brow, 70: half, 76: half, 82: None},
        RE={14: WIDE, 76: WIDE},
        RF={14: 0.02, 76: 0.02},
        LF={14: 0.1, 76: 0.1},
        head={26: (0, 0, 0), 32: (0, 0, 0.55), 42: (0, 0, 0.55), 50: (0, 0, -0.55), 58: (0, 0, -0.55), 64: (0, 0, 0)},
        spine={10: (0, 0, 0), 16: (-0.06, 0, 0), 78: (-0.06, 0, 0), 84: (0, 0, 0)},
    )


def vinicius():
    """Wipes the sweat off his brow, flicks it away, and rests a hand on his hip, pleased with the work."""
    brow, across, flick, hip = (0.02, 0.2, 0.2), (-0.24, 0.2, 0.2), (0.44, 0.3, -0.24), (0.14, -0.02, -0.36)
    return act(
        108,
        L={14: brow, 32: across, 40: brow, 46: flick, 60: hip, 92: hip},
        LE={14: WIDE, 40: WIDE, 46: OUT, 60: (1, 0.7, 0), 92: (1, 0.7, 0)},
        LF={14: 0.3, 40: 0.9, 46: 0.02, 60: 0.9, 92: 0.9},
        head={14: (0.16, 0, 0), 32: (0.16, 0, 0.1), 46: (0.05, 0, 0.25), 60: (-0.12, 0.08, 0), 76: (-0.12, 0.08, -0.25), 92: (-0.1, 0.05, 0.1)},
        spine={14: (0.14, 0, 0), 32: (0.14, 0, 0), 46: (0.06, 0, 0.12), 60: (-0.14, 0.05, 0), 92: (-0.14, 0.05, 0)},
        shoulder={60: 0, 66: 0.12, 74: -0.06, 92: 0},
    )


GESTURES = {f.__name__: f for f in (
    zarek, morwen, alchemist, monk, archer, jester, necromancer, scribe, warden, kage, fairy, zephyr, themis, akane, bjorn,
    auric, seraphiel, cronos, alva, vinicius,
)}
GESTURES["seraphielFallen"] = seraphiel
bake(*GESTURES[who]())
