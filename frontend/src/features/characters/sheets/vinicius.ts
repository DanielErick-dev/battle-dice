import { model, type CharacterDefinition } from "../types";

// The user's cousin, put in for a laugh: a farm hand who hoes out any trap he stops on.
export const vinicius = {
  name: "Vinicius",
  epithet: "Capina tudo",
  // Earthy amber, the colour of turned soil.
  color: "#b45309",
  model: model("vinicius"),
  ability: "weeding",
  playable: true,
  holdsHoe: true,
  introHoe: { from: 0.38, to: 3.7, blows: [1.5, 2.667] },
  shieldColor: "#b45309",
  stage: "farmPlot",
} as const satisfies CharacterDefinition;
