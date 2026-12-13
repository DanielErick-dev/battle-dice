import { model, type CharacterDefinition } from "../types";

export const enchantress = {
  name: "Encantadora Carmesim",
  epithet: "Feiticeira de sangue",
  color: "#f43f5e",
  model: model("enchantress"),
  ability: "crimsonBall",
  playable: true,
  chair: "roseThrone",
  stage: "crimsonSanctuary",
  introBag: true,
  // From just inside the railing under the arches (the handbag walk lasts 3.67 s); the blown kiss is on her spot.
  introWalk: { distance: 1.05, seconds: 3.67 },
} as const satisfies CharacterDefinition;
