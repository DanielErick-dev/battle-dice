import { createPortal } from "react-dom";
import type { CardChoice } from "@/game/domain/cards/choice";
import { CARD_CATALOG } from "@/game/domain/cards/catalog";
import { HIDDEN } from "@/game/domain/core/hidden";
import type { Clause } from "@/game/domain/characters/scribe/types";
import type { CardTable } from "@/game/domain/cards/blocker";
import { BeastCardPicker } from "./BeastCardPicker";
import type { CardInstance, Player, PlayerId } from "@/game/domain/types";
import { CardChoicePicker } from "./CardChoicePicker";
import { ClausePicker } from "./ClausePicker";
import { BlessingPicker } from "./BlessingPicker";
import { cardText } from "./cardText";

/** A card waiting on a pick before it's played, its target already picked, if any. */
export type PendingCard = { card: CardInstance; targetId?: string };

interface HandPickersProps {
  hand: readonly CardInstance[];
  players: readonly Player[];
  /** A card that burns others to be played, waiting for the cards to burn. */
  burning: PendingCard | null;
  /** Seraph's Judgment waiting on the blessings it gives twice. */
  blessing: CardInstance | null;
  /** A Scribe's card waiting on the prophecy clauses it writes. */
  clausing: PendingCard | null;
  /** One of Morwen's waiting on the beast it stirs or the shape she takes. */
  stirring: CardInstance | null;
  table: CardTable;
  playerId: PlayerId;
  play: (card: CardInstance, choice?: CardChoice) => void;
  setBurning: (pending: null) => void;
  setBlessing: (pending: null) => void;
  setClausing: (pending: null) => void;
  setStirring: (pending: null) => void;
}

/** The full-screen pickers a card in hand may need before it's played. */
export function HandPickers({
  hand,
  players,
  burning,
  blessing,
  clausing,
  stirring,
  table,
  playerId,
  play,
  setBurning,
  setBlessing,
  setClausing,
  setStirring,
}: HandPickersProps) {
  return (
    <>
      {burning &&
        createPortal(
          <div className="fixed inset-0 z-50">
            <CardChoicePicker
              title={cardText(burning.card.cardId, burning.card.fused).name}
              subtitle={
                CARD_CATALOG[burning.card.cardId].sacrifices === 1
                  ? "Escolha a carta da mão que vai ser queimada para jogá-la."
                  : `Escolha as ${CARD_CATALOG[burning.card.cardId].sacrifices} cartas da mão que vão ser queimadas para jogá-la.`
              }
              accent="amber"
              cards={hand.filter((held) => held.uid !== burning.card.uid)}
              max={CARD_CATALOG[burning.card.cardId].sacrifices ?? 1}
              required
              confirmLabel="Queimar e jogar"
              onPick={(sacrificeUids) => play(burning.card, { targetId: burning.targetId, sacrificeUids })}
              onCancel={() => setBurning(null)}
            />
          </div>,
          document.body,
        )}

      {stirring &&
        createPortal(
          <div className="fixed inset-0 z-50">
            <BeastCardPicker
              card={stirring}
              table={table}
              playerId={playerId}
              onPick={(choice) => play(stirring, choice)}
              onCancel={() => setStirring(null)}
            />
          </div>,
          document.body,
        )}
      {blessing &&
        createPortal(
          <BlessingPicker
            title={cardText(blessing.cardId).name}
            count={CARD_CATALOG[blessing.cardId].blessingPicks ?? 2}
            onPick={(blessings) => play(blessing, { blessings })}
            onCancel={() => setBlessing(null)}
          />,
          document.body,
        )}
      {clausing &&
        createPortal(
          <ClausePicker
            title={cardText(clausing.card.cardId).name}
            subtitle="Escolha as cláusulas secretas da profecia."
            count={CARD_CATALOG[clausing.card.cardId].clauses ?? 2}
            taken={clausing.targetId ? clausesOn(players, clausing.targetId) : []}
            onPick={(clauses) => play(clausing.card, { targetId: clausing.targetId, clauses })}
            onCancel={() => setClausing(null)}
          />,
          document.body,
        )}
    </>
  );
}

/** The clauses already on `targetId`'s prophecy that this screen can read (its writer's). */
function clausesOn(players: readonly Player[], targetId: string): Clause[] {
  const prophecy = players.find((player) => player.id === targetId)?.prophecy;
  return (prophecy?.clauses ?? []).filter((clause): clause is Clause => clause !== HIDDEN);
}
