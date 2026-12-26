import { BLESSING_TURNS } from "@/game/domain/board/blessings";
import { DIVINE_CARDS } from "@/game/domain/cards/catalog";
import { looseCards } from "@/game/domain/cards/hand";
import { raidPiles } from "@/game/domain/characters/alchemist/condenser";
import type { MatchStore } from "../../model/matchStore";
import type { MatchView, ViewerControls } from "../../model/matchView";
import { CardChoicePicker } from "../cards/CardChoicePicker";
import { DiscardPicker } from "../cards/DiscardPicker";
import { GracePrompt } from "../hud/GracePrompt";
import type { Board } from "@/game/domain/types";
import { OmenPrompt } from "../hud/OmenPrompt";
import { WardPrompt } from "../hud/WardPrompt";

interface PendingPromptsProps {
  store: MatchStore;
  view: MatchView;
  board: Board;
  /** A prompt aimed at another seat stays on that player's screen. */
  controls: ViewerControls;
  nameOf: (id: string | null) => string | null;
}

/** What the rules are waiting on someone to answer, once the animations have caught up. */
export function PendingPrompts({ store, view, board, controls, nameOf }: PendingPromptsProps) {
  const discardingPlayer = view.players.find((player) => player.id === view.pendingDiscard?.playerId);
  const wardingPlayer = view.players.find((player) => player.id === view.pendingWard?.playerId);
  const gracedPlayer = view.players.find((player) => player.id === view.pendingGrace?.playerId);
  return (
    <>
      {view.pendingGrace?.offer === "blessing" && gracedPlayer && controls.answers.grace && !view.isAnimating && (
        <GracePrompt turns={BLESSING_TURNS} onPick={(blessing) => store.chooseGrace({ blessing })} />
      )}
      {view.pendingGrace?.offer === "relic" && controls.answers.grace && !view.isAnimating && (
        <CardChoicePicker
          title="Relicário do Céu"
          subtitle="Escolha a relíquia que você leva."
          accent="amber"
          cards={DIVINE_CARDS.map((cardId) => ({ uid: cardId, cardId }))}
          max={1}
          required
          confirmLabel="Levar relíquia"
          onPick={([cardId]) => {
            const relic = DIVINE_CARDS.find((candidate) => candidate === cardId);
            if (relic) store.chooseGrace({ cardId: relic });
          }}
        />
      )}
      {view.pendingBluff && controls.answers.bluff && !view.isAnimating && (
        <CardChoicePicker
          title="Era blefe!"
          subtitle={`${nameOf(view.pendingBluff.playerId)}: escolha a carta que vai para ${nameOf(view.pendingBluff.by)}.`}
          accent="rose"
          cards={looseCards(view.players.find((player) => player.id === view.pendingBluff?.playerId)?.hand ?? [])}
          max={1}
          required
          confirmLabel="Entregar"
          onPick={([cardUid]) => cardUid && store.payBluff(cardUid)}
        />
      )}
      {view.pendingOmen && controls.answers.omen && !view.isAnimating && (
        <OmenPrompt view={view} board={board} onAnswer={store.answerOmen} />
      )}
      {view.pendingRaid && controls.answers.raid && !view.isAnimating && (
        <CardChoicePicker
          title={view.pendingRaid.own ? "Condensador de Cemitério" : "Cemitério"}
          subtitle={`${nameOf(view.pendingRaid.owner)}: escolha ${raidPicks(view)} ${raidPicks(view) === 1 ? "carta" : "cartas"} ${view.pendingRaid.own ? "do seu cemitério" : "de qualquer cemitério"} para a mão.`}
          accent="emerald"
          cards={raidPiles(view.players, view.pendingRaid)
            .offered.map(({ card }) => card)
            .reverse()}
          max={raidPicks(view)}
          required
          confirmLabel="Trazer de volta"
          onPick={store.raidGraveyard}
          onCancel={() => store.raidGraveyard([])}
          cancelLabel="Recusar"
        />
      )}
      {view.pendingWard && wardingPlayer?.ability && controls.answers.ward && !view.isAnimating && (
        <WardPrompt ability={wardingPlayer.ability} threat={view.pendingWard.threat} onAnswer={store.answerWard} />
      )}
      {view.pendingDiscard && discardingPlayer && controls.answers.discard && !view.isAnimating && (
        <DiscardPicker hand={discardingPlayer.hand} drawn={view.pendingDiscard.drawn} onDiscard={store.discardCard} />
      )}
    </>
  );
}

function raidPicks(view: MatchView): number {
  return view.pendingRaid ? raidPiles(view.players, view.pendingRaid).picks : 0;
}
