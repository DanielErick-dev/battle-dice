import type { GameEvent } from "@/game/domain/core/events";
import type { Board, Player, PlayerId } from "@/game/domain/types";
import { tileName } from "../tileName";
import { turnLines } from "./turn";
import { tilesLines } from "./tiles";
import { cardsLines } from "./cards";
import { alliesLines } from "./allies";
import { hellDebtLines } from "./hellDebt";
import { abilitiesLines } from "./abilities";
import { bjornLines } from "./bjorn";
import { kageLines } from "./kage";
import { fairyLines } from "./fairy";
import { seraphielLines } from "./seraphiel";
import { wardenLines } from "./warden";
import { auricLines } from "./auric";
import { seraphCardsLines } from "./seraphCards";
import { scribeLines } from "./scribe";
import { arrowRainLines } from "./arrowRain";
import { cardGambleLines } from "./cardGamble";
import { voidLines } from "./void";
import { verdictLines } from "./verdict";
import { akaneLines } from "./akane";
import { viniciusLines } from "./vinicius";
import { tenzaiLines } from "./tenzai";
import { alchemistLines } from "./alchemist";
import { alvaLines } from "./alva";
import { silentLines } from "./silent";
import { enchantressLines } from "./enchantress";
import { morwenLines } from "./morwen";
import { necromancerLines } from "./necromancer";
import type { LogLine, LogLines, LogTools } from "./lines";

export type { LogLine } from "./lines";

const LINES: LogLines<GameEvent["type"]> = {
  ...turnLines,
  ...tilesLines,
  ...cardsLines,
  ...alliesLines,
  ...hellDebtLines,
  ...abilitiesLines,
  ...bjornLines,
  ...kageLines,
  ...fairyLines,
  ...seraphielLines,
  ...wardenLines,
  ...auricLines,
  ...seraphCardsLines,
  ...scribeLines,
  ...arrowRainLines,
  ...cardGambleLines,
  ...voidLines,
  ...verdictLines,
  ...akaneLines,
  ...viniciusLines,
  ...tenzaiLines,
  ...alchemistLines,
  ...alvaLines,
  ...silentLines,
  ...enchantressLines,
  ...morwenLines,
  ...necromancerLines,
};

/** What `event` reads like in the log, or null for those it leaves out (walks, draws, prompts). */
export function battleLogLine(
  event: GameEvent,
  players: readonly Player[],
  board: Board | null = null,
): LogLine | null {
  const who = (id: PlayerId): string => {
    const seat = players.findIndex((player) => player.id === id);
    const player = players[seat];
    return player ? `J${seat + 1} (${player.name})` : "?";
  };
  const line = (actor: PlayerId, text: string): LogLine => ({ actor, text });
  const write = LINES[event.type] as (event: GameEvent, tools: LogTools) => LogLine | null;
  return write(event, { who, line, tile: (id) => tileName(board, id) });
}
