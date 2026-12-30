import { ArrowLeftRight, Bot, Crown, Plus, X } from "lucide-react";
import { FORM } from "@/features/account/ui/formStyles";
import { CHARACTERS, parseCharacterList } from "@/features/characters";
import { ColorDot } from "@/features/menu/ui/SetupControls";
import { teamLook } from "@/features/shared/teams";
import { cn } from "@/lib/utils";
import type { Room, RoomSeat } from "../api";
import { nextTeam, roomCapacity, shownTeams } from "../model/lobbyTeams";

interface SeatListProps {
  room: Room;
  busy: boolean;
  /** The seat the character grid fills. */
  picking: string;
  onOpen: (seat: string) => void;
  onMove: (seat: RoomSeat, team: number) => void;
  onRemove: (seat: RoomSeat) => void;
  onAddBot: () => void;
}

/** Who is in the room, team by team in a team match. The host also moves bots and takes people out; anyone does it for a friend on their screen. */
export function SeatList(props: SeatListProps) {
  const { room, busy, onMove, onAddBot } = props;
  const { seats, team_size: teamSize, is_host: isHost } = room;
  const me = seats.find((seat) => seat.is_me);
  const rows = (shown: readonly RoomSeat[]) => shown.map((seat) => <SeatRow key={seat.id} {...props} seat={seat} />);
  return (
    <>
      {teamSize === 0 ? (
        <ul className="grid gap-2 md:grid-cols-2">{rows(seats)}</ul>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {shownTeams(seats, teamSize).map((team) => {
            const look = teamLook(team);
            const members = seats.filter((seat) => seat.team === team);
            return (
              <section
                key={team}
                aria-label={look?.name}
                className="flex flex-col gap-2 rounded-2xl border-l-4 bg-white/[0.03] p-3"
                style={{ borderColor: look?.color }}
              >
                <h3 className="flex items-baseline gap-2 text-sm font-black" style={{ color: look?.color }}>
                  {look?.name}
                  <span className="text-xs font-semibold text-zinc-400">
                    {members.length}/{teamSize}
                  </span>
                </h3>
                <ul className="flex flex-col gap-2">{rows(members)}</ul>
                {me && me.team !== team && members.length < teamSize && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onMove(me, team)}
                    className="rounded-xl border border-dashed border-white/20 px-3 py-2 text-sm font-bold text-zinc-200 hover:bg-white/10"
                  >
                    Entrar neste time
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}
      {isHost && seats.length < roomCapacity(teamSize) && (
        <button type="button" disabled={busy} onClick={onAddBot} className={cn(FORM.secondary, "w-fit")}>
          <Plus className="size-4" /> Bot
        </button>
      )}
    </>
  );
}

function SeatRow({ seat, room, busy, picking, onOpen, onMove, onRemove }: SeatListProps & { seat: RoomSeat }) {
  const [id] = parseCharacterList(seat.character);
  const { name, color } = CHARACTERS[id];
  const { is_host: isHost, seats, team_size: teamSize } = room;
  const companion = seat.is_mine && !seat.is_me;
  const canPick = seat.is_mine || (isHost && seat.is_bot);
  const otherTeam = companion || (isHost && seat.is_bot) ? nextTeam(seats, seat, teamSize) : null;
  const text = (
    <>
      <span className="flex items-center gap-1.5 truncate text-base font-bold">
        {seat.is_bot && <Bot className="size-4 text-sky-300" />}
        {seat.name ?? "Computador"}
        {seat.is_host && <Crown aria-label="Anfitrião" className="size-4 text-amber-300" />}
        {seat.is_me && <span className="text-xs font-semibold text-zinc-400">(você)</span>}
        {seat.companion_of !== null && (
          <span className="truncate text-xs font-semibold text-zinc-400">
            ({companion ? "nesta tela" : `na tela de ${seat.companion_of}`})
          </span>
        )}
      </span>
      <span className="block truncate text-xs tracking-wide text-zinc-300 uppercase">{name}</span>
    </>
  );
  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-2xl px-4 py-3 ring-1",
        seat.ready ? "bg-emerald-500/10 ring-emerald-400/40" : "bg-white/[0.04] ring-white/10",
        seat.id === picking && "ring-2 ring-amber-300/80",
      )}
    >
      <ColorDot color={color} />
      {canPick ? (
        <button
          type="button"
          onClick={() => onOpen(seat.id)}
          title="Trocar o personagem"
          className="min-w-0 flex-1 text-left"
        >
          {text}
        </button>
      ) : (
        <div className="min-w-0 flex-1">{text}</div>
      )}
      <span className={cn("text-xs font-bold", seat.ready ? "text-emerald-300" : "text-zinc-400")}>
        {seat.ready ? "Pronto" : "Escolhendo…"}
      </span>
      {otherTeam !== null && (
        <button
          type="button"
          disabled={busy}
          onClick={() => onMove(seat, otherTeam)}
          aria-label={`Passar ${seat.name ?? "o bot"} para outro time`}
          title="Passar para outro time"
          className="grid size-8 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeftRight className="size-4" />
        </button>
      )}
      {(isHost || companion) && !seat.is_me && (
        <button
          type="button"
          onClick={() => onRemove(seat)}
          aria-label={`Tirar ${seat.name ?? "o bot"} da sala`}
          className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="size-4" />
        </button>
      )}
    </li>
  );
}
