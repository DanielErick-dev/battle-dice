import { model, type CharacterDefinition } from "../types";

export const enchantress = {
  name: "Afrodite",
  epithet: "A Encantadora Carmesim",
  color: "#f43f5e",
  model: model("enchantress"),
  ability: "crimsonBall",
  playable: true,
  chair: "roseThrone",
  stage: "crimsonSanctuary",
  introBag: true,
  // From just inside the railing under the arches (WALKED, WALK and STEADY in enchantress.py); the blown kiss is on her spot.
  introWalk: { distance: 1.05, seconds: 76 / 24, steady: 0.68 },
  // Her hand comes off her lips 1.25 s into the kiss, which starts as the walk clip ends; the heart swells there first.
  introKiss: { seconds: 80 / 24 + 1.25 },
} as const satisfies CharacterDefinition;
