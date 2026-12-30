import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { SPECTER_TEXT } from "../placementText";
import { plural, type LogLines } from "./lines";

/** The Shadow Warden: shadow traps, the dark, stolen faces and his clone. */
export const wardenLines: LogLines<
  | "spectersSummoned"
  | "specterStruck"
  | "wardenFaded"
  | "pocketPicked"
  | "wardenRevealed"
  | "faceStolen"
  | "stolenUsed"
  | "mirrorArmed"
  | "eclipseFell"
  | "cloneWalked"
  | "cloneShattered"
> = {
  // Where they went stays his secret.
  spectersSummoned: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} armou ${plural(event.tiles.length, "armadilha", "armadilhas")} nas sombras`,
    ),
  specterStruck: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} caiu na ${SPECTER_TEXT[event.kind].name} de ${who(event.owner)}${event.energyTaken > 0 ? ` e perdeu ${event.energyTaken} de energia` : ""}`,
    ),
  wardenFaded: (event, { who, line }) =>
    line(
      event.playerId,
      event.clone !== undefined
        ? `${who(event.playerId)} deixou um Clone Oco e sumiu nas sombras`
        : `${who(event.playerId)} sumiu nas sombras`,
    ),
  pocketPicked: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.by)} passou sem ser visto e levou ${event.energy} de energia de ${who(event.playerId)}`,
    ),
  wardenRevealed: (event, { who, line }) => line(event.playerId, `${who(event.playerId)} saiu das sombras`),
  faceStolen: (event, { who, line }) =>
    line(event.playerId, `${who(event.playerId)} roubou ${ABILITY_TEXT[event.ability].name} de ${who(event.targetId)}`),
  stolenUsed: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} usou ${ABILITY_TEXT[event.ability].name} roubada${event.fused ? " em dobro (fusão)" : ""}${event.mirrored ? " e a manteve" : ""}`,
    ),
  mirrorArmed: (event, { who, line }) => line(event.playerId, `${who(event.playerId)} ergueu o Espelho Oco`),
  eclipseFell: (event, { who, line }) =>
    line(
      event.playerId,
      `${who(event.playerId)} trouxe o Eclipse do Sem Rosto sobre ${plural(event.victims.length, "rival", "rivais")}`,
    ),
  cloneWalked: () => null,
  cloneShattered: (event, { who, line }) =>
    line(
      event.playerId,
      event.by === event.playerId
        ? `O Clone Oco de ${who(event.playerId)} se desfez`
        : `${who(event.by)} acertou o Clone Oco de ${who(event.playerId)}: era fumaça`,
    ),
};
