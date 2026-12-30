// Clips each character's GLB is built from. Folder layout and naming: docs/assets.md.
// Ids match CHARACTERS in src/features/characters/index.ts and name the source folders.

export const REQUIRED_CLIPS = ["idle", "run"];
export const OPTIONAL_CLIPS = [
  "intro",
  "showcase",
  "cast",
  "float",
  "dash",
  "land",
  "shove",
  "knocked",
  "rest",
  "hop",
  "brake",
  "sit",
  "guard",
  "scoff",
  "strike",
  "fume",
  // Tenzai's four bendings, his Convergence (sitting down, then held) and the reactions everyone borrows from him.
  "quake",
  "tide",
  "flare",
  "gust",
  "meditate",
  "lotus",
  "vault",
  "punch",
  "ouch",
  "limp",
  // The Enchantress's Grand Ball (her Crimson Ball is her cast).
  "dance",
  // Her blown kiss, made in Blender (scripts/blender/blown-kiss.py).
  "kiss",
  // Her finger wagged "no" at a charmed attacker, also from Blender (refusal.py).
  "refuse",
  "signature",
  // On the podium: the champion's jump, their joy in a loop and the beaten's sorrow; then everyone's emotes. All Blender's
  // (scripts/blender/podium.py).
  "victory",
  "triumph",
  "defeat",
  "laugh",
  "wave",
  // Dragged into hell, arms up; and diving into a portal (match_clips.py, as are Tenzai's bendings and the Fairy's wand).
  "help",
  "leap",
  // Waiting round the camp's fire: warming their hands, talking to whoever is beside them (match_clips.py).
  "warm",
  "chat",
];

// Clips borrowed by everyone without their own (one fall and one way of sitting fit every body).
export const SHARED_CLIPS = {
  knocked: "zarek",
  rest: "auric",
  vault: "zephyr",
  punch: "zephyr",
  ouch: "zephyr",
  limp: "zephyr",
  victory: "zarek",
  triumph: "zarek",
  defeat: "zarek",
  laugh: "zarek",
  wave: "zarek",
  help: "zarek",
  leap: "zarek",
  warm: "zarek",
  chat: "zarek",
};

/** Clips played on one spot (menu stage, ability), so the figure never wanders off it. A `dance` steps round and back. */
export const IN_PLACE_CLIPS = [
  "intro",
  "showcase",
  "cast",
  "float",
  "land",
  "dash",
  "shove",
  "knocked",
  "rest",
  "hop",
  "brake",
  "sit",
  "guard",
  "scoff",
  "strike",
  "fume",
  // The token's own walk carries the figure over the wall: the export's run-up would fly it ahead, then snap back.
  "vault",
  "kiss",
  "refuse",
  "signature",
  "victory",
  "triumph",
  "defeat",
  "laugh",
  "wave",
  "help",
  "leap",
  "warm",
  "chat",
];
/** Share of travel an in-place clip keeps: a dash lunges forward a little yet stays on its tile. */
export const KEPT_TRAVEL = { dash: 0.4 };

// `sequences` build a clip from files in parts/, played back to back (syntax: docs/assets.md).
const MODELS = {
  zarek: {
    sequences: { knocked: ["fall@0-1.3:grounded", "stand-up@1.5-6.4*1.4:grounded"] },
  },
  // Enchantress: her intro walks on with her handbag and ends on the blown kiss made in Blender, the same as in game.
  // Both dances are made in Blender (ball.py), in place of Meshy's pop routines (cast.glb and dance.glb, kept).
  enchantress: {
    sequences: {
      intro: ["handbag-walk", "blown-kiss"],
      kiss: ["blown-kiss"],
      cast: ["ball-cast"],
      dance: ["ball-dance"],
    },
  },
  morwen: { vertices: 16_000, liftShadows: 1 },
  alchemist: {},
  monk: {
    sequences: { intro: ["sway", "spin"], dash: ["lunge@0.4"], land: ["landing@0.85"] },
  },
  // Ends on the arrow's follow-through: the export's last half second slumps into a stiff wide-legged rest pose.
  // Her cast is the same shot, bent over so the arrow goes up into the sky (the volley rains down from it).
  // The shot was made on her first body.
  archer: {
    sequences: { intro: ["shoot@0-3.05"], cast: ["shoot@0-3.05:skyward"] },
    retargetParts: true,
    vertices: 21_000,
    liftShadows: 1,
  },
  jester: {},
  // His entrance is made in Blender (casts.py, "raising"); the export he had stays in his folder as intro.glb.
  necromancer: { sequences: { intro: ["raising"] } },
  scribe: { sequences: { intro: ["write@0-3.85", "arms-up"] } },
  warden: {},
  kage: {},
  // Her intro and cast hold the wand (made in Blender); the exports she had stay in her folder as intro.glb and cast.glb.
  fairy: { sequences: { intro: ["wand-intro"], cast: ["wand-point"] } },
  // Tenzai: he sits down into the lotus, then breathes in it (lotus) while he floats in his Convergence.
  zephyr: {
    // The Runebound Acolyte body (body.glb); every clip was made on his first body, so all of them live in parts/.
    body: "body",
    retargetParts: true,
    // His menu intro (his own export) hands over to the lotus, held floating (float); the bendings are match clips.
    sequences: {
      idle: ["idle"],
      run: ["run"],
      punch: ["punch"],
      ouch: ["ouch"],
      limp: ["limp"],
      intro: ["intro"],
      float: ["lotus-breath"],
      quake: ["quake*1.15"],
      // Made in Blender; the exports they replaced (tide, flare, gust, meditate) stay in parts/.
      tide: ["water-push"],
      flare: ["fire-strikes"],
      gust: ["air-spiral"],
      meditate: ["lotus-sit"],
      lotus: ["lotus-breath"],
      // From take-off to landing, quick enough to clear the wall at the tile's start within one step; its forward
      // travel is pinned (IN_PLACE_CLIPS), the walk carries him over.
      vault: ["vault@0.25-1.5*1.6"],
    },
  },
  // Themis: her intro plants the sword in the ground, kneeling, then rises and gestures (the scale appears in
  // her hand, see ThemisIntro); her verdict sweeps the attack aside with her arm. She sits and falls with the
  // shared clips.
  themis: {
    // Her parts were made on the Blindfolded Oracle body; her idle and run are the Lady Justice one's.
    retargetParts: true,
    // The sweep runs 0.4–2.1 s; the rest of the export just stands.
    sequences: { intro: ["sword-plant"], guard: ["negation@0.3-2.4"] },
  },
  // Akane: his intro gets up off his chair (the export sits still until 1.4 s and is up by 3.1) and snaps his fingers
  // (the flick at 0.65 s; cut as the hand comes down, for idle to take over).
  akane: { sequences: { intro: ["stand-up@1.4-3.1", "snap@0.1-1.35"] } },
  // Only the first thrust: the export walks on into a second push.
  bjorn: { sequences: { shove: ["shove@0.05-0.55"] } },
  auric: {},
  seraphiel: {},
  // Seraphiel after the Fall (CharacterDefinition.fallenModel), not a playable character.
  seraphielFallen: {},
  cronos: {},
  // Unidade Alva: switched off, head bowed. Only the bowed stretch of the export (it bows from 0 to 0.87 s and lifts
  // back after 2.1), slowed into a ~1.5 s hold; the intro's crossfade then lifts the neck straight into the idle.
  alva: { sequences: { intro: ["power-on@0.9-1.7*0.45"] } },
  vinicius: {},
};

export const CHARACTER_MODELS = Object.fromEntries(Object.entries(MODELS).map(([id, model]) => [id, { id, ...model }]));

/** Long hair Meshy rigged to the arms, by its colour and how far from them it hangs (see hair.mjs). */
export const HAIR = {
  enchantress: {
    looks: ({ hue, saturation, light }) => (hue < 14 || hue > 345) && saturation > 0.4 && light > 0.06,
    off: 0.012,
    above: "elbow",
  },
  kage: { looks: ({ light }) => light < 0.22, off: 0.045 },
  // Hair and bodice share their blue: only the distance tells them apart.
  fairy: { looks: () => true, off: 0.05 },
  archer: { looks: ({ saturation, light }) => light > 0.45 && saturation < 0.2, off: 0.03, above: "elbow" },
};

/** Long cloth hanging between the legs, by how far from their bones it starts (see skirt.mjs). */
export const SKIRTS = {
  archer: { off: 0.04 },
};
