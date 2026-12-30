"use client";

import { sharesSecrets } from "@/game/domain/core/teams";
import { Suspense } from "react";
import type { Vector3 } from "three";
import { isUnseen } from "@/game/domain/characters/warden/shadow";
import type { Board, PlayerId } from "@/game/domain/types";
import { teamLook } from "@/features/shared/teams";
import { characterFor, playerColor } from "@/features/characters";
import type { BoardLayout } from "@/features/shared/board/boardLayout";
import type { MatchView } from "../../model/matchView";
import { PlayerToken } from "./PlayerToken";
import { fireStatus, facingCue, gulpCue, maulCue, nameTagText, tileSeat } from "./tokenCues";
import { pathDirection, tokenTarget } from "./tokenPlacement";
import { crowdChairScale } from "@/features/shared/board/boardLayout";
import { tokenSignals } from "./tokenSignals";
import { beastShape } from "../../model/matchView";

interface PlayerTokensProps {
  view: MatchView;
  board: Board;
  layout: BoardLayout;
  /** Whose hidden things this screen shows (see secrecy.ts). */
  seerId: PlayerId | null;
  /** Unseen Wardens with no clone in their place: drawn nowhere on this screen. */
  hiddenIds: ReadonlySet<PlayerId>;
  /** Where each figure's wand tip is, written by the figure and read by the effects. */
  wandTips: ReadonlyMap<PlayerId, Vector3>;
  /** A running figure's foot landing (see PlayerToken). */
  onFootfall?: () => void;
}

/** Every player's figure, and the Warden's Hollow Clone on his own screen. */
export function PlayerTokens({ view, board, layout, seerId, hiddenIds, wandTips, onFootfall }: PlayerTokensProps) {
  return (
    <>
      {/* Each token apart: a chair or prop loading the first time it's needed hides only that figure. */}
      {view.players.map((player, seat) => (
        <Suspense key={player.id} fallback={null}>
          {/* Kept mounted while unseen, so it walks on from where it is once it shows again. */}
          <group visible={!hiddenIds.has(player.id) && !player.swallowed && beastShape(view, player) === null}>
            <PlayerToken
              player={player}
              character={characterFor(player.id)}
              nameTag={
                view.players.length > 1
                  ? {
                      text: nameTagText(
                        seat,
                        player.name,
                        fireStatus(player),
                        isUnseen(player) && sharesSecrets(view.players, seerId, player.id),
                      ),
                      seat: tileSeat(view.players, seat),
                      group: `tile:${player.position}`,
                    }
                  : undefined
              }
              color={playerColor(player.id)}
              teamColor={teamLook(player.team)?.color}
              target={tokenTarget(player, view, board, layout)}
              chairScale={crowdChairScale(player, view.players)}
              pathDirection={pathDirection(board, layout, player.position)}
              signals={tokenSignals(view, player)}
              wandTip={wandTips.get(player.id)}
              faceToward={facingCue(view, layout, player.id)}
              gulp={gulpCue(view, board, layout, player)}
              maul={maulCue(view, board, layout, player)}
              // An unseen Warden's steps would give him away.
              onFootfall={hiddenIds.has(player.id) ? undefined : onFootfall}
            />
          </group>
        </Suspense>
      ))}
      {/* The Warden's own side sees his Hollow Clone apart; to the rest it stands as him (see maskView). */}
      {view.players.map((player) => {
        if (player.warden.clone === null) return null;
        const decoy = { ...player, id: `${player.id}:clone`, position: player.warden.clone, skipTurns: 0 };
        return (
          <Suspense key={decoy.id} fallback={null}>
            <PlayerToken
              player={decoy}
              character={characterFor(player.id)}
              nameTag={{ text: "Clone Oco", seat: 0 }}
              color={playerColor(player.id)}
              teamColor={teamLook(player.team)?.color}
              target={tokenTarget(decoy, view, board, layout)}
              pathDirection={pathDirection(board, layout, decoy.position)}
              signals={tokenSignals(view, decoy)}
              onFootfall={onFootfall}
            />
          </Suspense>
        );
      })}
    </>
  );
}
