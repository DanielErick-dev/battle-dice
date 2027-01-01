import { CONTAINED_DIE } from "@/game/domain/characters/themis/cards";
import { INNER_FLAME_MAX } from "@/game/domain/characters/akane/fire";
import { CONDENSER_CARDS, CONDENSER_RECOVERIES } from "@/game/domain/characters/alchemist/condenser";
import { isAlchemist } from "@/game/domain/characters/alchemist/inversion";
import type { Inversion } from "@/game/domain/characters/alchemist/types";
import {
  inBrownout,
  isAlva,
  isBlackedOut,
  OVERLOAD_BURN,
  OVERLOAD_HAND,
  OVERLOAD_ROUNDS,
} from "@/game/domain/characters/alva/systems";
import { isMorwen } from "@/game/domain/characters/morwen/beasts";
import { DOLL_RETURNS } from "@/game/domain/characters/morwen/doll";
import { websOn } from "@/game/domain/characters/morwen/spider";
import type { Beast } from "@/game/domain/characters/morwen/types";
import { wolvesAfter } from "@/game/domain/characters/morwen/wolf";
import type { Player, PlayerId } from "@/game/domain/types";
import { condenserLabel } from "./effectCopy/alchemist";
import { inversionRoundsLeft } from "./spellRounds";

/** A status tag on a player's row in the PlayersPanel. */
export interface PlayerBadge {
  id: string;
  label: string;
  /** Hover text explaining the effect. */
  title?: string;
  /** Tailwind background and text colour (static class names, so Tailwind keeps them). */
  tone: string;
}

/** ` ×n` only when there is more than one. */
const times = (count: number) => (count > 1 ? ` ×${count}` : "");

/** Everything on a player right now, in the panel's order. */
export function playerBadges(
  player: Player,
  inversion: Inversion | null,
  activePlayerId: PlayerId,
  beasts: readonly Beast[] = [],
): PlayerBadge[] {
  const badges: PlayerBadge[] = [];
  const add = (condition: unknown, badge: PlayerBadge) => {
    if (condition) badges.push(badge);
  };
  add(player.skipTurns > 0, {
    id: "skip",
    label: `Perde a vez${times(player.skipTurns)}`,
    tone: "bg-slate-200/15 text-slate-200",
  });
  add(player.reversedRolls > 0, {
    id: "reversed",
    label: `Tempo invertido${times(player.reversedRolls)}`,
    tone: "bg-amber-500/20 text-amber-300",
  });
  add(player.justiceMarks > 0, {
    id: "justice",
    label: `⚖ Marcado${times(player.justiceMarks)}`,
    title: "Marca da Justiça: o próximo ataque dele pode ir para o Veredito da Têmis",
    tone: "bg-amber-400/20 text-amber-200",
  });
  add(player.luckRigged, {
    id: "rigged",
    label: "🃏 Carta Marcada",
    title: "O próximo dado da sorte não perde: 1 ou 2 vira 6",
    tone: "bg-fuchsia-500/20 text-fuchsia-200",
  });
  add(player.charm, {
    id: "charm",
    label: `🌹 Encantado ×${player.charm?.rounds ?? 0}${player.charm?.dizzy ? " · tonto" : ""}`,
    title: "Encantado: atacar a Afrodite perde o ataque e dá energia a ela; cada rolagem carrega o Baile dela",
    tone: "bg-rose-500/25 text-rose-200",
  });
  add(player.swallowed, {
    id: "swallowed",
    label: "🐸 Engolido",
    title: "Dentro do sapo: perde a próxima vez e é cuspido para trás na seguinte",
    tone: "bg-lime-500/25 text-lime-200",
  });
  add(wolvesAfter(beasts, player.id).length > 0, {
    id: "hunted",
    label: `🐺 Caçado${times(wolvesAfter(beasts, player.id).length)}`,
    title: "O lobo ataca no fim do turno dele, a não ser que seja alimentado. Não entra no céu nem no inferno",
    tone: "bg-red-500/25 text-red-200",
  });
  add(websOn(beasts, player.id).length > 0, {
    id: "webbed",
    label: "🕸️ Na teia",
    title: "Preso na teia da aranha: não entra em portais, e quem anda puxa o outro",
    tone: "bg-stone-300/20 text-stone-100",
  });
  add(player.morwen.moon > 0, {
    id: "moon",
    label: `🌕 Lua ×${player.morwen.moon}`,
    title: "Lua Carmesim: nada a atinge, e ela escolhe entre dois dados",
    tone: "bg-red-600/30 text-red-100",
  });
  add(player.plague, {
    id: "plague",
    label: `🤢 Praga ×${player.plague?.rounds ?? 0}`,
    title: "Com a Praga: cada casa em que para ganha uma alma. Passa para o próximo rival por quem ele passar",
    tone: "bg-lime-600/25 text-lime-200",
  });
  add(player.necromancer.colossus > 0, {
    id: "colossus",
    label: `🦴 Colosso ×${player.necromancer.colossus}`,
    title: "No ombro do Colosso de Ossos: nenhuma casa ruim toca nele",
    tone: "bg-teal-500/20 text-teal-200",
  });
  add(player.necromancer.night > 0, {
    id: "night",
    label: `🌑 Noite ×${player.necromancer.night}`,
    title: "Noite dos Mortos: os esqueletos dele correm. No fim, renasce no que estiver mais à frente",
    tone: "bg-teal-600/30 text-teal-100",
  });
  add(player.morwen.cling, {
    id: "cling",
    label: `🕷️ Grudada ×${player.morwen.cling?.rounds ?? 0}`,
    title: "Vai junto com o rival em que se grudou",
    tone: "bg-red-500/20 text-red-200",
  });
  if (isMorwen(player))
    badges.push({
      id: "doll",
      label: player.morwen.doll === 0 ? "🪡 Boneco pronto" : `🪡 Boneco em ${player.morwen.doll}`,
      title: `Boneco de Vodu: numa casa ruim, outro sofre no lugar dela. Volta depois de ${DOLL_RETURNS} usos da habilidade`,
      tone: "bg-red-500/15 text-red-200",
    });
  add(player.prophecy, {
    id: "prophecy",
    label: "Profecia",
    title: "Sob uma Profecia Sanguínea: cláusulas secretas valem para o próximo turno",
    tone: "bg-rose-500/25 text-rose-200",
  });
  add(player.soulMark, {
    id: "soul",
    label: `🔥 Alma marcada ×${player.soulMark?.wounds.length ?? 0}`,
    title: "Dívida do Inferno: no fim de cada turno paga um castigo, e nenhuma proteção segura",
    tone: "bg-orange-600/25 text-orange-300",
  });
  add(player.moveDebt > 0, {
    id: "debt",
    label: `Gelo −${player.moveDebt}`,
    title: "Peso Glacial: os próximos dados pagam esse débito antes de andar",
    tone: "bg-sky-500/25 text-sky-200",
  });
  add(player.soakedBy, {
    id: "soaked",
    label: "Encharcado",
    title: "Encharcado: o próximo dado sai pela metade",
    tone: "bg-cyan-500/25 text-cyan-200",
  });
  add(player.burning > 0, {
    id: "burning",
    label: `🔥 Queimando ×${player.burning}`,
    title: "Pegando fogo: o dado anda a metade (para baixo) e não ganha energia",
    tone: "bg-orange-500/25 text-orange-300",
  });
  add(inversion?.owner === player.id, {
    id: "inversion",
    label: `⚗️ Inversão ×${inversionRoundsLeft(inversion, activePlayerId)}`,
    title: "Grande Inversão: casas boas ferem os oponentes, casas ruins a favorecem",
    tone: "bg-emerald-500/25 text-emerald-200",
  });
  if (isAlchemist(player))
    badges.push({
      id: "condenser",
      label: condenserLabel(player.alchemist),
      title: `Condensador: a cada ${CONDENSER_CARDS} cartas em qualquer cemitério, ela recupera uma carta que jogou (${CONDENSER_RECOVERIES} vezes por partida)`,
      tone: "bg-emerald-500/15 text-emerald-200",
    });
  if (isAlva(player))
    badges.push({
      id: "overload",
      label: `Sobrecarga ${player.alva.overload}/${OVERLOAD_ROUNDS}`,
      title: `Sobrecarga de Memória: a cada ${OVERLOAD_ROUNDS} rodadas, quem tiver mais de ${OVERLOAD_HAND} cartas perde ${OVERLOAD_BURN}`,
      tone: "bg-sky-500/15 text-sky-200",
    });
  add(player.corrupted > 0, {
    id: "corrupted",
    label: `Corrompidas ×${player.corrupted}`,
    title: "Cartas Corrompidas: contam na mão para a Unidade Alva e deixam ela ver as cartas",
    tone: "bg-lime-500/20 text-lime-300",
  });
  if (player.voidBound)
    badges.push({
      id: "void",
      label: `No Vazio ×${player.voidBound.turns}`,
      title: "Dentro do Vazio: o dado move o Zarek",
      tone: "bg-violet-500/25 text-violet-200",
    });
  add(isBlackedOut(player), {
    id: "blackout",
    label: "⚡ Apagão",
    title: "Apagão do PEM: sem cartas e sem habilidade",
    tone: "bg-sky-400/25 text-sky-200",
  });
  add(inBrownout(player), {
    id: "brownout",
    label: "⚡ Subtensão",
    title: "Subtensão: cartas de movimento valem a metade",
    tone: "bg-sky-400/15 text-sky-300",
  });
  add(player.akane.innerFlame > 0, {
    id: "flame",
    label: `Chama ${player.akane.innerFlame}/${INNER_FLAME_MAX}`,
    title: `Chama Interna: com ${INNER_FLAME_MAX}, a próxima rolagem libera o Ímpeto Brilhante`,
    tone: "bg-amber-500/20 text-amber-200",
  });
  add(player.akane.impetusRolls > 0, {
    id: "impetus",
    label: `Ímpeto ×${player.akane.impetusRolls}`,
    title: "Ímpeto Brilhante: rolagens com bônus, queimando quem estiver no caminho",
    tone: "bg-yellow-400/25 text-yellow-200",
  });
  add(player.containedRolls > 0, {
    id: "contained",
    label: `Dado ≤${CONTAINED_DIE} ×${player.containedRolls}`,
    title: `Decreto de Contenção: o dado não passa de ${CONTAINED_DIE}`,
    tone: "bg-stone-400/20 text-stone-200",
  });
  return badges;
}
