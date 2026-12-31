import { model, type CharacterDefinition } from "../types";

export const auric = {
  name: "Auric",
  epithet: "Senhor das marés douradas",
  color: "#f59e0b",
  model: model("auric"),
  chair: "tideThrone",
  ability: "abyssalDominion",
  castBeatSeconds: 1.5,
  gesture: {
    kind: "coin",
    readySeconds: 0.5,
    flickSeconds: 27 / 24,
    catchSeconds: 50 / 24,
    showSeconds: 2.85,
    hideSeconds: 3.85,
  },
  playable: true,
  shieldColor: "#f59e0b",
  stage: "sunkenTemple",
} as const satisfies CharacterDefinition;
