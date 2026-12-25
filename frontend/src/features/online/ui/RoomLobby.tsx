"use client";

import { Bot, Check, Copy, Crown, Hourglass, LogOut, Play, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FORM } from "@/features/account/ui/formStyles";
import { CHARACTERS, MAX_LOCAL_PLAYERS, parseCharacterList } from "@/features/characters";
import { BoardAndMapPicker } from "@/features/menu/ui/BoardAndMapPicker";
import { CharacterGrid } from "@/features/menu/ui/CharacterGrid";
import { ColorDot, Toggle } from "@/features/menu/ui/SetupControls";
import { preferences } from "@/features/settings/preferences";
import { TURN_SECONDS } from "@/features/shared/config";
import { boardPresetFor } from "@/features/shared/presets/boards";
import { mapPresetFor } from "@/features/shared/presets/maps";
import { cn } from "@/lib/utils";
import { onlineApi, type Room, type RoomSeat } from "../api";
import { PrivacyToggle } from "./PrivacyToggle";
import { SeatStages } from "./SeatStages";

interface RoomLobbyProps {
  room: Room;
  busy: boolean;
  error: string | null;
  onChange: (request: () => Promise<Room | void>) => void;
  onPlaying: () => void;
}

/** The table before the match: who is in, with which character; the host also picks the board, bots and the start. */
export function RoomLobby({ room, busy, error, onChange, onPlaying }: RoomLobbyProps) {
  const router = useRouter();
  const { code, is_host: isHost, seats } = room;
  /** The seat the character grid fills: your own, or a bot's when you're the host. */
  const [pickedSeat, setPickedSeat] = useState<string | null>(null);
  /** Whose character stands beside yours. */
  const [watchedSeat, setWatchedSeat] = useState<string | null>(null);
  const mine = seats.find((seat) => seat.is_me);
  const picking = seats.find((seat) => seat.id === pickedSeat && isHost && seat.is_bot) ?? mine;
  const missing = seats.filter((seat) => !seat.ready).length;

  useEffect(() => {
    if (room.status === "playing") onPlaying();
  }, [room.status, onPlaying]);

  if (!mine || !picking) return null;
  const [character] = parseCharacterList(picking.character);
  const others = seats.filter((seat) => !seat.is_me);
  const rival = others.find((seat) => seat.id === watchedSeat) ?? others[0] ?? null;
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
        <ul className="grid gap-2 md:grid-cols-2">
          {seats.map((seat) => (
            <SeatRow
              key={seat.id}
              seat={seat}
              picking={seat.id === picking.id}
              canPick={seat.is_me || (isHost && seat.is_bot)}
              onOpen={() => {
                setPickedSeat(seat.id);
                if (!seat.is_me) setWatchedSeat(seat.id);
              }}
              onRemove={isHost && !seat.is_me ? () => onChange(() => onlineApi.removeSeat(code, seat.id)) : null}
            />
          ))}
        </ul>
        {isHost && seats.length < MAX_LOCAL_PLAYERS && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onChange(() => onlineApi.addBot(code, mine.character))}
            className={cn(FORM.secondary, "w-fit")}
          >
            <Plus className="size-4" /> Bot
          </button>
        )}
      </section>

      <SeatStages mine={mine} rival={rival} />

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
          <p className="flex-1 text-sm text-zinc-300">{statusLine(room, missing)}</p>
          {isHost ? (
            <button
              type="button"
              disabled={busy || missing > 0 || seats.length < 2}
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
          {picking.is_me ? "Seu personagem" : "Personagem do bot"}
        </h2>
        <CharacterGrid
          characterId={character}
          onPick={(id) =>
            onChange(() => {
              if (!picking.is_me) return onlineApi.updateBot(code, picking.id, id);
              rememberCharacter(id);
              return onlineApi.updateMe(code, { character: id });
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

function statusLine({ seats, is_host: isHost }: Room, missing: number): string {
  if (seats.length < 2) return "Mande o link para alguém ou adicione um bot.";
  if (missing > 0) return missing === 1 ? "Falta 1 jogador ficar pronto." : `Faltam ${missing} ficarem prontos.`;
  return isHost ? "Todos prontos!" : "Todos prontos. Esperando o anfitrião começar.";
}

/** Your pick becomes the first local player too, so the next room opens with it. */
function rememberCharacter(id: string): void {
  const [, ...others] = parseCharacterList(preferences.players.get());
  preferences.players.set([id, ...others].join(","));
}

interface SeatRowProps {
  seat: RoomSeat;
  picking: boolean;
  /** Yours to change: opening it points the character grid here. */
  canPick: boolean;
  /** Puts their character on the stage. */
  onOpen: () => void;
  onRemove: (() => void) | null;
}

function SeatRow({ seat, picking, canPick, onOpen, onRemove }: SeatRowProps) {
  const [id] = parseCharacterList(seat.character);
  const { name, color } = CHARACTERS[id];
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-2xl px-4 py-3 ring-1",
        seat.ready ? "bg-emerald-500/10 ring-emerald-400/40" : "bg-white/[0.04] ring-white/10",
        picking && "ring-2 ring-amber-300/80",
      )}
    >
      <ColorDot color={color} />
      <button
        type="button"
        onClick={onOpen}
        title={canPick ? "Trocar o personagem" : "Ver o personagem"}
        className="min-w-0 flex-1 text-left"
      >
        <span className="flex items-center gap-1.5 truncate text-base font-bold">
          {seat.is_bot && <Bot className="size-4 text-sky-300" />}
          {seat.name ?? "Computador"}
          {seat.is_host && <Crown aria-label="Anfitrião" className="size-4 text-amber-300" />}
          {seat.is_me && <span className="text-xs font-semibold text-zinc-400">(você)</span>}
        </span>
        <span className="block truncate text-xs tracking-wide text-zinc-300 uppercase">{name}</span>
      </button>
      <span className={cn("text-xs font-bold", seat.ready ? "text-emerald-300" : "text-zinc-400")}>
        {seat.ready ? "Pronto" : "Escolhendo…"}
      </span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Tirar ${seat.name ?? "o bot"} da sala`}
          className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" />
        </button>
      )}
    </li>
  );
}

function useCopy(promptTitle: string) {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard outside https and localhost: show it to copy by hand.
      window.prompt(promptTitle, text);
    }
  };
  return { copied, copy };
}

/** The code to type on "Entrar com código", large enough to read out loud. */
function CopyCode({ code }: { code: string }) {
  const { copied, copy } = useCopy("Copie o código da sala:");
  return (
    <button
      type="button"
      onClick={() => void copy(code)}
      title="Copiar o código da sala"
      className="flex items-center gap-2.5 rounded-lg bg-white/[0.06] px-3 py-1 ring-1 ring-white/20 hover:bg-white/10"
    >
      <span className="text-sm text-zinc-300">Código</span>
      <span className="font-mono text-xl font-black tracking-[0.2em] text-white">{code}</span>
      <Copy className="size-4 text-zinc-300" aria-hidden />
      <span role="status" className="text-sm font-bold text-emerald-300 empty:hidden">
        {copied ? "Copiado!" : ""}
      </span>
    </button>
  );
}

function CopyLink({ code }: { code: string }) {
  const { copied, copy } = useCopy("Copie o link da sala:");
  return (
    <button
      type="button"
      onClick={() => void copy(new URL(`/sala?codigo=${code}`, window.location.origin).href)}
      className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-bold text-amber-200 ring-1 ring-amber-300/40 hover:bg-amber-300/10"
    >
      <Copy className="size-4" /> {copied ? "Link copiado!" : "Copiar link da sala"}
    </button>
  );
}
