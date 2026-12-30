import { model, type CharacterDefinition } from "../types";

export const morwen = {
  name: "Morwen",
  epithet: "A Bruxa Carmesim",
  color: "#ef4444",
  model: model("morwen"),
  chair: "crimsonThrone",
  ability: "beastCall",
  playable: true,
  holdsStaff: true,
  castImpactSeconds: 1.25,
  shieldColor: "#ef4444",
  stage: "morwenHollow",
} as const satisfies CharacterDefinition;
