"use client";

import { Check, Hourglass, LogOut, Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FORM } from "@/features/account/ui/formStyles";
import { parseCharacterList } from "@/features/characters";
import { BoardAndMapPicker } from "@/features/menu/ui/BoardAndMapPicker";
import { CharacterGrid } from "@/features/menu/ui/CharacterGrid";
import { TeamSizePicker } from "@/features/menu/ui/SeatPicker";
import { Toggle } from "@/features/menu/ui/SetupControls";
import { preferences } from "@/features/settings/preferences";
import { TURN_SECONDS } from "@/features/shared/config";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { mapPresetFor } from "@/features/shared/presets/maps";
import { LookPicker } from "@/features/wardrobe/LookPicker";
import { wornLook } from "@/features/wardrobe/wardrobe";
import { onlineApi, type Room, type RoomSeat } from "../api";
import { evenTeams, roomCapacity, splitScreen } from "../model/lobbyTeams";
import { InviteFriends } from "../friends/InviteFriends";
import { CompanionForm } from "./CompanionForm";
import { EmoteBar } from "./EmoteBar";
import { PrivacyToggle } from "./PrivacyToggle";
import { CopyCode, CopyLink } from "./RoomCode";
import { SeatList } from "./SeatList";
import { SeatStages } from "./SeatStages";

interface RoomLobbyProps {
  room: Room;
  busy: boolean;
  error: string | null;
  onChange: (request: () => Promise<Room | void>) => void;
  onPlaying: () => void;
}

/** The table before the match: who is in, on which team, with which character. It starts by itself once everyone is ready. */
export function RoomLobby({ room, busy, error, onChange, onPlaying }: RoomLobbyProps) {
  const router = useRouter();
  const { code, is_host: isHost, seats } = room;
  /** The seat the character grid fills: your own, a friend's on this screen, or a bot's when you're the host. */
  const [pickedSeat, setPickedSeat] = useState<string | null>(null);
  const mine = seats.find((seat) => seat.is_me);
  const picking = seats.find((seat) => seat.id === pickedSeat && (seat.is_mine || (isHost && seat.is_bot))) ?? mine;

  useEffect(() => {
    if (room.status === "playing") onPlaying();
  }, [room.status, onPlaying]);

  if (!mine || !picking) return null;
  const [character] = parseCharacterList(picking.character);
  const [mineCharacter] = parseCharacterList(mine.character);
  // Everyone said "ready" before the table was complete: someone still has to start it.
  const stuck = isHost && blockedBy(room) === null && seats.every((seat) => seat.ready);
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="seats-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="seats-title" className={FORM.heading}>
            Jogadores
          </h2>
          <CopyCode code={code} />
          <CopyLink code={code} />
        </div>
        {isHost && (
          <TeamSizePicker
            size={room.team_size}
            onPick={(team_size) => onChange(() => onlineApi.update(code, { team_size }))}
          />
        )}
        <SeatList
          room={room}
          busy={busy}
          picking={picking.id}
          onOpen={setPickedSeat}
          onMove={(seat, team) =>
            onChange(() => (seat.is_me ? onlineApi.updateMe(code, { team }) : updateOther(code, seat, { team })))
          }
          onRemove={(seat) => onChange(() => onlineApi.removeSeat(code, seat.id))}
          onAddBot={() => onChange(() => onlineApi.addBot(code, mine.character))}
        />
        <InviteFriends code={code} seats={seats} full={seats.length >= roomCapacity(room.team_size)} />
        {seats.length < roomCapacity(room.team_size) && (
          <CompanionForm
            busy={busy}
            onAdd={(name) =>
              onChange(() => onlineApi.addCompanion(code, name, mine.character, wornLook(mineCharacter)))
            }
          />
        )}
        {splitScreen(seats) && (
          <p className="text-sm text-amber-200">
            Vocês dividem esta tela e um vê as cartas do outro. É melhor ficarem no mesmo time.
          </p>
        )}
      </section>

      <section aria-label="Acampamento" className="flex flex-col gap-3">
        <SeatStages seats={seats} />
        <EmoteBar
          characterId={mineCharacter}
          disabled={busy}
          onEmote={(emote) => onChange(() => onlineApi.updateMe(code, { emote }))}
        />
      </section>

      {/* Kept in reach while the character list scrolls by. */}
      <section
        aria-label="Começar"
        className="sticky bottom-3 z-30 order-last flex flex-col gap-3 rounded-2xl bg-[#0d0b1e]/95 p-3 ring-1 ring-white/15 backdrop-blur"
      >
        {error && (
          <p role="alert" className={FORM.error}>
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              onChange(async () => {
                await onlineApi.leave(code);
                router.push("/online");
              })
            }
            className={FORM.secondary}
          >
            <LogOut className="size-4" /> Sair
          </button>
          <p className="flex-1 text-sm text-zinc-300">{statusLine(room)}</p>
          {stuck ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onChange(() => onlineApi.start(code))}
              className={FORM.primary}
            >
              <Play className="size-4 fill-current" /> Começar
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              aria-pressed={mine.ready}
              onClick={() => onChange(() => onlineApi.updateMe(code, { ready: !mine.ready }))}
              className={mine.ready ? FORM.secondary : FORM.primary}
            >
              <Check className="size-4" /> {mine.ready ? "Não estou pronto" : "Estou pronto"}
            </button>
          )}
        </div>
      </section>

      <section aria-labelledby="character-title" className="flex flex-col gap-3">
        <h2 id="character-title" className={FORM.heading}>
          {picking.is_me ? "Seu personagem" : `Personagem ${picking.is_bot ? "do bot" : `de ${picking.name}`}`}
        </h2>
        {!picking.is_bot && (
          <LookPicker
            characterId={character}
            onWear={(look) =>
              onChange(() =>
                picking.is_me
                  ? onlineApi.updateMe(code, { character, look })
                  : updateOther(code, picking, { character, look }),
              )
            }
          />
        )}
        <CharacterGrid
          characterId={character}
          onPick={(id) =>
            onChange(() => {
              if (!picking.is_me)
                return updateOther(code, picking, { character: id, look: picking.is_bot ? null : wornLook(id) });
              rememberCharacter(id);
              return onlineApi.updateMe(code, { character: id, look: wornLook(id) });
            })
          }
        />
      </section>

      {isHost ? (
        <>
          <BoardAndMapPicker
            boardId={room.board}
            mapId={room.map}
            onBoard={(board) => onChange(() => onlineApi.update(code, { board }))}
            onMap={(map) => onChange(() => onlineApi.update(code, { map }))}
          />
          <div className="flex flex-wrap gap-3">
            <Toggle
              on={room.hourglass}
              onChange={(hourglass) => onChange(() => onlineApi.update(code, { hourglass }))}
              icon={<Hourglass className="size-3.5 text-amber-300" />}
              label="Ampulheta"
              hint={`${TURN_SECONDS} segundos para pensar a cada vez.`}
            />
            <PrivacyToggle
              isPublic={room.is_public}
              onChange={(is_public) => onChange(() => onlineApi.update(code, { is_public }))}
            />
          </div>
        </>
      ) : (
        <p className="text-sm text-zinc-300">
          {boardPresetFor(room.board).name} · {mapPresetFor(room.map).name} ·{" "}
          {room.hourglass ? `${TURN_SECONDS} s por vez` : "sem limite de tempo"}
        </p>
      )}
    </div>
  );
}

/** A change to a seat of mine that isn't me: a friend's on this screen, or a bot's. */
function updateOther(
  code: string,
  seat: RoomSeat,
  patch: { character?: string; look?: string | null; team?: number },
): Promise<Room> {
  return seat.is_bot ? onlineApi.updateBot(code, seat.id, patch) : onlineApi.updateCompanion(code, seat.id, patch);
}

/** What the table still lacks, whoever is ready. */
function blockedBy({ seats, team_size: teamSize }: Room): string | null {
  if (seats.length < 2) return "Mande o link para alguém ou adicione um bot.";
  if (!evenTeams(seats, teamSize)) return `Falta completar os times: ${teamSize} jogadores em cada um.`;
  return null;
}

function statusLine(room: Room): string {
  const blocked = blockedBy(room);
  if (blocked) return blocked;
  const missing = room.seats.filter((seat) => !seat.ready && seat.companion_of === null).length;
  if (missing === 0) return room.is_host ? "Todos prontos!" : "Todos prontos. Esperando o anfitrião começar.";
  const who = missing === 1 ? "Falta 1 jogador ficar pronto." : `Faltam ${missing} jogadores ficarem prontos.`;
  return `${who} A partida começa sozinha.`;
}

/** Your pick becomes the first local player too, so the next room opens with it. */
function rememberCharacter(id: string): void {
  const [, ...others] = parseCharacterList(preferences.players.get());
  preferences.players.set([id, ...others].join(","));
}
