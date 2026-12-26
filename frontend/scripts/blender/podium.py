# Moods made on Zarek's body and shared by everyone (docs/assets.md). On the podium: `victory`, the champion's jump for
# joy, once, then `triumph` in a loop; `defeat`, the beaten hanging their head, in a loop. Emotes: `laugh` and `wave`.
#   podium.py -- <idle.glb> <out.glb> victory|triumph|defeat|laugh|wave   (see gesture.py)
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gesture import HANGING, HUNG, SIDES, STANDING, Vector, bake, clip, key


def victory(f):
    """Crouch, a jump with both fists thrown up, the landing, and two pumps of the fists before the next."""
    lift = key({0: 0, 7: -0.17, 12: 0.06, 17: 0.27, 22: 0.05, 27: -0.15, 33: -0.01, 39: -0.07, 45: 0, 51: -0.07, 57: 0, 62: 0}, f)
    # Off the floor from frame 11 to 23: the feet follow the hips up and tuck in behind.
    air = key({10: 0, 17: 1, 24: 0}, f)
    bow = key({0: 0.02, 7: 0.42, 14: -0.14, 19: -0.12, 27: 0.3, 34: -0.06, 39: 0.05, 45: -0.08, 51: 0.05, 57: -0.04, 62: 0.02}, f)
    sway = key({30: 0, 39: 0.06, 51: -0.06, 60: 0}, f)
    # Wrists from the shoulder: out to the side, forwards, up.
    down, back, high, pumped = (0.2, 0.1, -0.44), (0.2, -0.3, -0.38), (0.2, 0.06, 0.52), (0.26, 0.16, 0.24)
    wrist = key({0: down, 7: back, 11: (0.36, 0.3, 0.12), 15: high, 23: high, 30: high, 39: pumped, 45: high, 51: pumped, 55: high, 59: (0.4, 0.22, -0.05), 62: down}, f)
    raised = key({7: 0, 15: 1, 56: 1, 62: 0}, f)
    fist = key({0: 0.5, 7: 0.9, 13: 1.35, 57: 1.35, 62: 0.5}, f)
    return {
        "lift": lift,
        "hips": (0.35 * bow, 0, 0),
        "spine": (0.65 * bow, sway, 0),
        "head": (-0.55 * bow - 0.16 * raised, 0.6 * sway, 0),
        "feet": {s: (0.03, -0.16 * air if s == "Left" else -0.26 * air, max(0.0, lift) * 0.95 + 0.1 * air) for s in SIDES},
        "toes": 0.75 * air,
        "wrist": {s: wrist for s in SIDES},
        "elbow": {s: HANGING.lerp(Vector((1, 0.25, -0.65)), raised) for s in SIDES},
        "shoulder": 0.32 * raised,
        "fist": fist,
    }


def triumph(f):
    """Feet on the floor: both fists shaken high, then one held up while the other rests at the chest, and back."""
    high, pumped, guard = (0.2, 0.06, 0.52), (0.27, 0.16, 0.26), (0.13, 0.27, -0.14)
    pumps = {0: high, 9: pumped, 18: high, 27: pumped, 36: high}
    dip = key({0: 0, 9: 1, 18: 0, 27: 1, 36: 0, 76: 0, 85: 0.8, 94: 0, 144: 0}, f)
    lone = key({40: 0, 60: 1, 116: 1, 138: 0}, f)
    breath = math.sin(2 * math.pi * f / 48)
    return {
        **STANDING,
        "lift": -0.01 - 0.045 * dip + 0.004 * breath,
        "hips": (0.05 * dip, 0.05 * lone, 0),
        "spine": (-0.07 + 0.1 * dip - 0.02 * breath, -0.07 * lone, 0.12 * lone),
        "head": (-0.16 + 0.08 * dip, 0.05 * lone, -0.1 * lone),
        "wrist": {
            "Right": key({**pumps, 76: (0.22, 0.08, 0.5), 85: pumped, 94: (0.22, 0.08, 0.5), 144: high}, f),
            "Left": key({**pumps, 48: (0.36, 0.24, 0.1), 62: guard, 114: guard, 130: (0.36, 0.24, 0.1), 144: high}, f),
        },
        "elbow": {
            "Right": Vector((1, 0.25, -0.65)),
            "Left": Vector((1, 0.25, -0.65)).lerp(Vector((0.8, 0.5, -0.8)), lone),
        },
        "shoulder": 0.32 - 0.14 * lone,
        "fist": 1.35,
    }


def defeat(f):
    """Head and shoulders fallen; a deep sigh, then a slow shake of the head."""
    sigh = key({0: 0, 22: 1, 52: -0.35, 80: 0, 120: 0}, f)
    shake = key({52: 0, 64: 1, 80: -1, 94: 0.7, 108: 0}, f)
    weight = math.sin(2 * math.pi * f / CLIPS["defeat"][1])
    return {
        "lift": -0.03 + 0.006 * sigh,
        "hips": (0.03, 0.02 * weight, 0),
        "spine": (0.36 - 0.18 * sigh, 0.025 * weight, 0),
        "head": (0.56 - 0.14 * sigh, 0.03 * weight, 0.24 * shake),
        **STANDING,
        "wrist": {s: (0.1, 0.12, -0.5) for s in SIDES},
        "elbow": {s: HANGING for s in SIDES},
        "shoulder": -0.12 + 0.16 * sigh,
        "fist": 0.45,
    }


def laugh(f):
    """Points at a rival and laughs, thrown back, the whole trunk shaking; the other hand holds the belly."""
    held = key({0: 0, 14: 1, 66: 1, 82: 0}, f)
    shaking = key({12: 0, 18: 1, 58: 1, 68: 0}, f) * math.sin(f * 2 * math.pi / 6)
    doubled = key({24: 0, 34: 1, 42: 0.75, 52: 0}, f)
    fist = 0.4 + 0.9 * held
    return {
        **STANDING,
        "lift": -0.02 * held - 0.05 * doubled + 0.015 * shaking,
        "hips": (-0.04 * held + 0.18 * doubled, 0, 0),
        "spine": (-0.22 * held + 0.75 * doubled + 0.09 * shaking, 0, 0.12 * held),
        "head": (-0.34 * held + 0.45 * doubled + 0.1 * shaking, 0.05 * held, -0.12 * held),
        "wrist": {
            "Right": key({0: HUNG, 9: (0.22, 0.34, -0.2), 16: (0.06, 0.52, 0.06), 66: (0.06, 0.52, 0.06), 82: HUNG}, f),
            "Left": key({0: HUNG, 14: (-0.02, 0.34, -0.3), 66: (-0.02, 0.34, -0.3), 82: HUNG}, f),
        },
        "elbow": {
            "Right": HANGING.lerp(Vector((0.7, 0.2, -1)), held),
            "Left": HANGING.lerp(Vector((1, 0.35, -0.2)), held),
        },
        "fist": 0.4,
        "fingers": {"Right": {"Index": 0.4 - 0.36 * held, "Middle": fist, "Ring": fist, "Pinky": fist}},
    }


def wave(f):
    """The right hand up beside the head, swung side to side, the head tilted towards it."""
    held = key({0: 0, 14: 1, 54: 1, 70: 0}, f)
    swing = key({10: 0, 18: 1, 50: 1, 58: 0}, f) * math.sin((f - 12) * 2 * math.pi / 13)
    up, out_to = (0.25, 0.17, 0.17), (0.36, 0.26, -0.18)
    side = key({0: HUNG, 7: out_to, 14: up, 54: up, 62: out_to, 70: HUNG}, f)
    return {
        **STANDING,
        "lift": 0.0,
        "hips": (0, -0.02 * held, 0),
        "spine": (0, 0.06 * held + 0.02 * swing, 0),
        "head": (-0.05 * held, -0.12 * held, 0),
        "wrist": {"Right": (side[0] + 0.12 * swing * held, side[1], side[2]), "Left": HUNG},
        "elbow": {"Right": HANGING.lerp(Vector((0.7, 0.1, -1)), held), "Left": HANGING},
        "fist": 0.35,
        "fingers": {"Right": dict.fromkeys(("Index", "Middle", "Ring", "Pinky"), 0.35 - 0.3 * held)},
    }


CLIPS = {"victory": (victory, 62), "triumph": (triumph, 144), "defeat": (defeat, 120), "laugh": (laugh, 82), "wave": (wave, 70)}
bake(*CLIPS[clip])
