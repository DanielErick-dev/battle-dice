import { sharesSecrets } from "@/game/domain/core/teams";
import { Layers, Sparkles } from "lucide-react";
import { abilityCycle, isAbilityReady } from "@/game/domain/abilities/charge";
import { inHeaven } from "@/game/domain/board/blessings";
import { getTile, trackOf } from "@/game/domain/board/board";
import { spiesOn } from "@/game/domain/characters/alva/systems";
import type { Inversion } from "@/game/domain/characters/alchemist/types";
import { MAX_ENERGY } from "@/game/domain/core/energy";
import type { Board, Player, PlayerId } from "@/game/domain/types";
import { cn } from "@/lib/utils";
import { playerColor } from "@/features/characters";
import { teamLook } from "@/features/shared/teams";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { cardText } from "../cards/cardText";
import { EnergyOrbs, useShownEnergy } from "../cards/EnergyMeter";
import { BlessingBadges } from "./BlessingBadges";
import { playerBadges } from "./playerBadges";

interface PlayersPanelProps {
  players: readonly Player[];
  /** The Alchemist's Great Inversion, shown on her row while it lasts. */
  inversion?: Inversion | null;
  activePlayerId: PlayerId;
  /** Whose screen this is (see viewerControls): the active player in hot-seat. */
  viewerId: PlayerId | null;
  board: Board;
}

const REALM_NAMES = { infernal: "Inferno", celestial: "Céu" } as const;
const REALM_TONES = { infernal: "text-orange-400", celestial: "text-amber-200" } as const;

/** Two short lines per player so four fit beside the board. */
export function PlayersPanel({ players, activePlayerId, viewerId, board, inversion = null }: PlayersPanelProps) {
  const { finishTile } = board;
  const viewer = players.find((player) => player.id === viewerId);
  return (
    <section aria-label="Jogadores" className="hud-panel w-60 p-1.5">
      <ul className="flex flex-col gap-1">
        {players.map((player, seat) => {
          const isActive = player.id === activePlayerId;
          const track = getTile(board, player.position).track;
          const trackLength = trackOf(board, player.position)?.tiles.length ?? 0;
          // On a track, progress stays at its portal until the player comes out.
          const progress = (((track?.portal ?? player.position) - 1) / (finishTile - 1)) * 100;
          const color = playerColor(player.id);
          const ready = isAbilityReady(player);
          // The Silent Verdict's charge is hers to know: a pinned seat gets 0 for it, so only her screen shows it.
          const secret = player.ability === "silentVerdict" && !sharesSecrets(players, viewerId, player.id);
          const team = teamLook(player.team);
          const badges = playerBadges(player, inversion, activePlayerId);

          return (
            <li
              key={player.id}
              className={cn(
                "rounded-lg px-2 py-1.5 transition-colors",
                isActive ? "bg-white/10 ring-1 ring-white/15" : "bg-transparent",
                team && "border-l-4",
              )}
              style={team ? { borderColor: team.color } : undefined}
              title={team?.name}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
                />
                {/* The seat, which tells apart players of the same character when the names are cut short. */}
                <span className="text-[10px] font-black text-zinc-500">J{seat + 1}</span>
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-zinc-100" title={player.name}>
                  {player.name}
                </span>
                {track ? (
                  <span className={cn("text-[10px] font-bold whitespace-nowrap", REALM_TONES[track.realm])}>
                    {REALM_NAMES[track.realm]} {track.index + 1}/{trackLength}
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-zinc-400">
                    {player.position}/{finishTile}
                  </span>
                )}
              </div>
              {badges.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1 pl-3.5">
                  {badges.map((badge) => (
                    <span
                      key={badge.id}
                      title={badge.title}
                      className={cn(
                        "rounded-full px-1.5 text-[9px] leading-4 font-bold whitespace-nowrap uppercase",
                        badge.tone,
                      )}
                    >
                      {badge.label}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-1 flex items-center gap-2.5 pl-3.5">
                <MiniEnergy energy={player.energy} />
                <span
                  className="flex items-center gap-0.5 text-[10px] font-semibold text-zinc-400"
                  title="Cartas na mão"
                >
                  <Layers className="size-3" />
                  {player.hand.length}
                </span>
                {player.ability && (
                  <span
                    className="ml-auto flex items-center gap-1"
                    title={`${ABILITY_TEXT[player.ability].name}: ${ABILITY_TEXT[player.ability].description}`}
                  >
                    <Sparkles className={cn("size-3", ready && !secret ? "text-violet-200" : "text-zinc-500")} />
                    {secret ? (
                      <span className="text-[10px] font-black text-zinc-500" title="Carga secreta">
                        ?
                      </span>
                    ) : ready ? (
                      <span className="text-[9px] font-black tracking-wider text-violet-200 uppercase">Pronta</span>
                    ) : (
                      <span className="flex gap-0.5">
                        {Array.from({ length: abilityCycle(player.ability) }, (_, i) => (
                          <span
                            key={i}
                            className={cn(
                              "size-1.5 rounded-full",
                              i < player.abilityCharge ? "bg-violet-300" : "bg-white/15",
                            )}
                          />
                        ))}
                      </span>
                    )}
                  </span>
                )}
              </div>
              {spiesOn(viewer, player) && (
                <p className="mt-1 pl-3.5 text-[9px] leading-tight text-lime-300" title="Espionagem da Unidade Alva">
                  📡 {player.hand.map((card) => cardText(card.cardId, card.fused).name).join(" · ") || "mão vazia"}
                </p>
              )}
              {player.blessings.length > 0 && (
                <div className="mt-1 pl-3.5">
                  <BlessingBadges player={player} waiting={inHeaven(board, player.position)} compact />
                </div>
              )}
              <div className="mt-1 h-0.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{ width: `${progress}%`, backgroundColor: color }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A player's energy in miniature, filling up one orb at a time like the hand's EnergyMeter. */
function MiniEnergy({ energy }: { energy: number }) {
  const shown = useShownEnergy(energy);
  return (
    <span title={`Energia: ${energy} de ${MAX_ENERGY}`}>
      <EnergyOrbs shown={shown} className="gap-0.5" orbClassName="size-1.5" />
    </span>
  );
}
