# The Enchantress's "no": her forefinger wagged at a charmed rival whose attack is lost (docs/assets.md).
#   PYTHONPATH=~/.local/share/blender-py blender -b --python refusal.py -- <intro-kiss.glb> <out.glb>
import math
import os
import sys

from mathutils import Vector

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from enchantress_arm import animate, between  # noqa: E402

LAST = 66
UP_AT, DOWN_AT = 15, 50
WAGS = 3
# Her hand up beside her chin, on her right and out in front, so it never covers her face.
WRIST = Vector((-0.25, -0.17, -0.09))


def wag(frame):
    """-1 to 1, side to side: WAGS times between coming up and going down, eased in and out."""
    share = (frame - UP_AT + 3) / (DOWN_AT - UP_AT + 3)
    if not 0 < share < 1:
        return 0.0
    return math.sin(share * WAGS * 2 * math.pi) * min(1.0, 6 * share, 6 * (1 - share))


def body(frame):
    held = between(frame, 4, UP_AT) * (1 - between(frame, DOWN_AT, LAST - 3))
    # The head shakes a little after the finger, the other way, tilted: teasing, not stern.
    shake = wag(frame - 2)
    return (
        ("Neck", 0.0, 0.05 * held, 0.05 * shake),
        ("Head", 0.05 * held, 0.09 * held, 0.13 * shake),
    )


def gesture(frame, mouth):
    side = wag(frame)
    return {
        "raised": between(frame, 1, UP_AT) * (1 - between(frame, DOWN_AT, LAST - 3)),
        "wrist": mouth + WRIST + Vector((0.025 * side, 0.0, 0.0)),
        "fingers": Vector((0.45 * side, -0.12, 1.0)),
        "palm": Vector((0.15, -1.0, -0.1)),
        "elbow": Vector((-0.45, 0.0, -1.0)),
        # Only the forefinger up.
        "curl": {"Index": 0.04, "Middle": 1.3, "Ring": 1.35, "Pinky": 1.35},
    }


animate("refuse", LAST, gesture, body)
