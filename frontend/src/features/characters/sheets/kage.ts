import { model, type CharacterDefinition } from "../types";

export const kage = {
  name: "Kage Rubra",
  epithet: "O olhar que queima",
  // Scarlet flame, apart from the crimsons and pinks of the other reds.
  color: "#ff4d2e",
  model: model("kage"),
  chair: "obsidianThrone",
  ability: "ocularAwakening",
  castBeatSeconds: 1.5,
  playable: true,
  stage: "burningShrine",
  shieldColor: "#ff4d2e",
  armourLook: "susanoo",
  sashKunai: { from: 0.8, to: 4.3 },
  introVoice: { src: "/audio/voices/kage/kage-intro.mp3", seconds: 0.6 },
} as const satisfies CharacterDefinition;
