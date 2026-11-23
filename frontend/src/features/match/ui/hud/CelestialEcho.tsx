import { DIVINE_CARDS } from "@/game/domain/cards/catalog";
import type { Player, TimedBlessing } from "@/game/domain/types";
import { BLESSING_TEXT } from "../blessingText";
import { cardText } from "../cards/cardText";

interface CelestialEchoProps {
  player: Player;
  /** It's the player's moment to act. */
  canAct: boolean;
  onEcho: (pick: { cardUid?: string; blessing?: TimedBlessing }) => void;
}

/** Seraphiel's Celestial Echo, once awake: which of his blessings or heaven cards it doubles. */
export function CelestialEcho({ player, canAct, onEcho }: CelestialEchoProps) {
  if (player.ability !== "seraphielBlessing" || !player.seraph.echo) return null;
  const blessings = [...new Set(player.blessings.map((blessing) => blessing.kind))];
  const relics = player.hand.filter((card) => DIVINE_CARDS.includes(card.cardId));
  const button =
    "rounded-md bg-amber-500/80 px-1.5 py-0.5 text-[9px] font-bold text-black transition hover:bg-amber-400 disabled:opacity-40";
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-amber-950/40 px-2 py-1 ring-1 ring-amber-300/30">
      <span className="text-[9px] font-black tracking-widest text-amber-200 uppercase">Eco Celestial: duplique</span>
      <ul className="flex flex-wrap gap-1">
        {blessings.map((blessing) => (
          <li key={blessing}>
            <button type="button" disabled={!canAct} onClick={() => onEcho({ blessing })} className={button}>
              {BLESSING_TEXT[blessing].name}
            </button>
          </li>
        ))}
        {relics.map((card) => (
          <li key={card.uid}>
            <button type="button" disabled={!canAct} onClick={() => onEcho({ cardUid: card.uid })} className={button}>
              {cardText(card.cardId).name}
            </button>
          </li>
        ))}
        {blessings.length === 0 && relics.length === 0 && (
          <li className="text-[9px] text-amber-100/70">Sem bênção ativa nem carta do Céu na mão</li>
        )}
      </ul>
    </div>
  );
}
