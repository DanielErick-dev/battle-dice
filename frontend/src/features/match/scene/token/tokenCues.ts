import type { Board, Player } from "@/game/domain/types";
import { INNER_FLAME_MAX } from "@/game/domain/characters/akane/fire";
import type { BoardLayout, Vec3 } from "@/features/shared/board/boardLayout";
import type { MatchView } from "../../model/matchView";
import { frogMouth } from "../effects/morwenPlaces";
import type { GulpSignal } from "./gulp";
import type { MaulSignal } from "./maul";
import { pathDirection } from "./tokenPlacement";

/** Only figures sharing a tile lift their tags apart; one alone keeps its tag right over its head. */
export function tileSeat(players: readonly Player[], seat: number): number {
  const position = players[seat]?.position;
  if (position === undefined) return 0;
  return players.slice(0, seat).filter((other) => other.position === position).length;
}

/** Where whoever Themis's verdict judges stands, for her to point at; null for anyone else. */
function judgedBy(view: MatchView, layout: BoardLayout, playerId: string): Vec3 | null {
  const verdict = view.fx.verdict;
  if (verdict?.judgeId !== playerId) return null;
  const attacker = view.players.find((player) => player.id === verdict.attackerId);
  return attacker ? layout.position(attacker.position) : null;
}

/** Who the Enchantress `playerId` is blowing a kiss at right now, if she is. */
export function kissTarget(view: MatchView, playerId: string): string | null {
  const effect = view.effect;
  return effect?.love?.kisserId === playerId ? effect.playerId : null;
}

/** Where a figure turns to face: the attacker Themis judges, or whoever the Enchantress blows a kiss at. */
export function facingCue(view: MatchView, layout: BoardLayout, playerId: string): Vec3 | null {
  const judged = judgedBy(view, layout, playerId);
  if (judged) return judged;
  const kissed = view.players.find((player) => player.id === kissTarget(view, playerId));
  return kissed ? layout.position(kissed.position) : null;
}

/** The frog's mouth this player is going into, or held behind; null out of any. */
export function gulpCue(view: MatchView, board: Board, layout: BoardLayout, player: Player): GulpSignal | null {
  const { beast: act } = view.fx;
  const bitten = act?.act === "attack" && act.playerId === player.id ? act.beastId : null;
  const frogId = player.swallowed?.beastId ?? bitten;
  const frog = view.beasts.find((beast) => beast.id === frogId);
  if (frog?.kind !== "frog") return null;
  return { phase: player.swallowed ? "held" : "in", mouth: frogMouth(board, layout, frog) };
}

/** The wolf's teeth on this player: which bite, and which way it drags them; null out of its jaws. */
export function maulCue(view: MatchView, board: Board, layout: BoardLayout, player: Player): MaulSignal | null {
  const { beast: act } = view.fx;
  if (act?.act !== "attack" || act.playerId !== player.id) return null;
  if (view.beasts.find((beast) => beast.id === act.beastId)?.kind !== "wolf") return null;
  const [x, , z] = pathDirection(board, layout, player.position);
  const length = Math.hypot(x, z) || 1;
  return { id: act.id, way: [-x / length, 0, -z / length] };
}

/** Fire worth seeing at a glance over a figure: rounds left on fire, or Akane's Inner Flame. */
export function fireStatus({ burning, akane: { innerFlame, impetusRolls } }: Player): string {
  if (burning > 0) return ` · 🔥${burning}`;
  if (impetusRolls > 0) return ` · ÍMPETO ${impetusRolls}`;
  if (innerFlame > 0) return ` · CHAMA ${innerFlame}/${INNER_FLAME_MAX}`;
  return "";
}

/** The tag over a figure: seat and first name, fire, and "in the shadows" for an unseen Warden on his own screen. */
export function nameTagText(seat: number, name: string, fire: string, inShadows: boolean): string {
  return `J${seat + 1} ${name.split(" ")[0]}${fire}${inShadows ? " · nas sombras" : ""}`;
}
