# The Elven Archer's shots, one for each clip (casts.py, signature.py): an arrow off her back, nocked, drawn to her jaw
# and loosed. The bow and the arrow are the game's (DrawnBow.tsx), strung between her two hands.
import math

from gesture import act, key

# Her knuckles to the front of a closed grip, fingers across the string.
WIDE, HIGH = (1, 0.2, -0.4), (0.8, -0.2, 0.9)
HOOKED = (-0.62, 0.78, 0, -0.78, -0.62, 0)


def shot(nock, drawn, loosed, held, last, rise=0.0, nod=False):
    """Frames of each beat, and how far up she aims (radians). `held`: until when she keeps the follow-through."""
    side_on, lean, roll = -0.6, -0.4 * rise, -0.06 * rise
    ahead, up = math.cos(rise), math.sin(rise)
    jaw = (-0.075, 0.03 + 0.03 * ahead, 0.0)
    low = 0.35 * rise

    def before(frames):
        """Ahead of the nock: written for a take of 18 frames, stretched to this one's."""
        return nock - round(frames * nock / 18)

    def between(f, now):
        """Both hands on the arrow's line, so it points where she looks all the way through the draw."""
        firm = key({0: 0.0, before(5): 0.0, nock: 1.0, held: 1.0, last - 5: 0.0}, f)
        if firm <= 0:
            return
        aim = key({nock: low, drawn - 4: rise}, f)
        gap = key({nock: 0.17, drawn: 0.6, loosed: 0.62}, f)
        # The string hand comes back to the jaw while the bow arm stays out: the hands part along the line.
        back = key({nock: 0.36, drawn: 0.0, loosed: 0.0, loosed + 4: -0.12, held: -0.1}, f)
        line = (0.0, math.cos(aim), math.sin(aim))
        string = tuple(p + d * back for p, d in zip(jaw, line))
        reach = 0.6 if f >= drawn else back + gap
        now["held"] = {
            "Right": (firm, *string),
            "Left": (firm, *(p + d * reach for p, d in zip(jaw, line))),
        }

    tail = {held: (0, 0, 0.7), held + 5: (0.22, 0, 0.0), held + 10: (-0.03, 0, 0)} if nod else {}
    return act(
        last,
        L={before(8): (0.1, 0.34, -0.16), nock: (0.06, 0.4, -0.06)},
        LE={before(8): WIDE, held: WIDE},
        LF={before(14): 1.15, held + 6: 1.15},
        R={before(9): (0.05, -0.05, 0.2), before(7): (0.05, -0.05, 0.2), nock: (0.0, 0.36, 0.0)},
        RE={before(9): HIGH, before(7): HIGH, nock: WIDE, drawn: (0.7, 0.8, 0.35 - 0.5 * rise), held: (0.7, 0.8, 0.35 - 0.5 * rise)},
        # Palm in, so the bow stands across it; the other's fingers hook the string from beside her jaw.
        LH={before(14): (0,) * 6, before(8): (0, 1, 0, -1, 0, 0), nock: (0, ahead, up, -1, 0, 0), held + 4: (0, ahead, up, -1, 0, 0), held + 12: (0,) * 6},
        RH={before(5): (0,) * 6, nock: HOOKED, loosed: HOOKED, loosed + 3: (-0.3, 0.9, 0.3, -0.9, -0.3, 0), held: (-0.3, 0.9, 0.3, -0.9, -0.3, 0), held + 10: (0,) * 6},
        RF={before(10): 0.2, before(7): 1.0, loosed: 1.0, loosed + 2: 0.1, held: 0.2},
        hips={nock: (0, 0, side_on * 0.5), drawn: (lean * 0.3, 0, side_on), held: (lean * 0.3, 0, side_on)},
        spine={before(8): (0, 0, 0.12), nock: (0, 0, side_on * 0.4), drawn: (lean, roll, side_on), loosed + 3: (lean * 1.12, roll, side_on * 1.05), held: (lean, roll, side_on)},
        head={
            before(8): (0.05, 0, -0.1),
            nock: (-low * 0.5, 0, 0.45),
            drawn: (-0.42 * rise, 0, 1.05),
            held: (-0.42 * rise, 0, 1.05),
            **tail,
        },
        fL={before(6): (0, 0, 0), nock + 2: (0.0, 0.13, 0), held + 4: (0.0, 0.13, 0), last - 4: (0, 0, 0)},
        fR={before(6): (0, 0, 0), nock + 2: (0.05, -0.12, 0), held + 4: (0.05, -0.12, 0), last - 4: (0, 0, 0)},
        lift={nock: -0.02, drawn: -0.035, held: -0.035},
        extra=between,
    )
