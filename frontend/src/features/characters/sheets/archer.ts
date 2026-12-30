import { model, type CharacterDefinition } from "../types";

export const archer = {
  name: "Arqueira Élfica",
  epithet: "Flechas que caem do céu",
  // Leaf green, lighter and yellower than the Alchemist's emerald.
  color: "#84cc16",
  model: model("archer"),
  chair: "elderwoodThrone",
  ability: "arrowRain",
  // The beats of each shot made in scripts/blender/archery.py (24 frames a second).
  bow: {
    intro: { takeSeconds: 0.57, nockSeconds: 1.5, releaseSeconds: 3.16, lowerSeconds: 3.98 },
    cast: { takeSeconds: 0.42, nockSeconds: 1.25, releaseSeconds: 2.5, lowerSeconds: 3.25 },
    signature: { takeSeconds: 0.42, nockSeconds: 1.25, releaseSeconds: 2.58, lowerSeconds: 3.6 },
  },
  castImpactSeconds: 2.5,
  playable: true,
  shieldColor: "#84cc16",
  stage: "glade",
} as const satisfies CharacterDefinition;
