import { ArrowLeftRight, Minus, Plus, X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { CHARACTERS, MAX_LOCAL_PLAYERS } from "@/features/characters";
import { teamLook } from "@/features/shared/teams";
import { seatTeams, type TeamSize } from "@/game/domain/core/teams";
import { cn } from "@/lib/utils";
import { ColorDot } from "./SetupControls";
import type { SetupSeat } from "./seatSetup";

const GROUPS: readonly { size: TeamSize; label: string }[] = [
  { size: 0, label: "Cada um por si" },
  { size: 2, label: "Duplas" },
  { size: 3, label: "Trios" },
];
/** Arrows walk a radio group's options, picking each one on the way. */
function walkRadios(event: KeyboardEvent<HTMLElement>) {
  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  const radios = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
  const at = radios.indexOf(event.target as HTMLElement);
  if (!by || at < 0) return;
  event.preventDefault();
  const next = radios[(at + by + radios.length) % radios.length];
  next?.focus();
  next?.click();
}

const ADD =
  "flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-bold tracking-wide text-zinc-300 uppercase ring-1 ring-white/10 hover:bg-white/[0.08] hover:text-white";

/** Everyone for themselves, or in duos or trios. */
export function TeamSizePicker({ size, onPick }: { size: number; onPick: (size: TeamSize) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label="Times"
      onKeyDown={walkRadios}
      className="flex w-fit gap-1 rounded-xl bg-white/[0.04] p-1"
    >
      {GROUPS.map((group) => (
        <button
          key={group.size}
          type="button"
          role="radio"
          aria-checked={group.size === size}
          tabIndex={group.size === size ? 0 : -1}
          onClick={() => onPick(group.size)}
          className={cn(
            "rounded-lg px-4 py-2 text-sm font-bold transition",
            group.size === size ? "bg-orange-700 text-white" : "text-zinc-300 hover:bg-white/10 hover:text-white",
          )}
        >
          {group.label}
        </button>
      ))}
    </div>
  );
}

interface SeatPickerProps {
  seats: readonly SetupSeat[];
  /** Players per team, 0 when everyone plays alone. */
  teamSize: number;
  /** The seat the character grid fills. */
  picked: number;
  onPick: (seat: number) => void;
  onToggleBot: (seat: number) => void;
  onRemove: (seat: number) => void;
  onAdd: () => void;
  onTeams: (teams: number) => void;
  onChangeTeam: (seat: number) => void;
}

/** Who plays, in turn order; in a team match, team by team. */
export function SeatPicker(props: SeatPickerProps) {
  const { seats, teamSize, onAdd, onTeams } = props;
  if (teamSize === 0) {
    return (
      <div
        role="radiogroup"
        aria-labelledby="players-title"
        onKeyDown={walkRadios}
        className="flex flex-wrap items-center gap-2"
      >
        {seats.map((seat, index) => (
          <SeatChip key={index} {...props} seat={seat} index={index} />
        ))}
        {seats.length < MAX_LOCAL_PLAYERS && (
          <button type="button" onClick={onAdd} className={ADD}>
            <Plus className="size-4" /> Jogador
          </button>
        )}
      </div>
    );
  }
  const teams = seats.length / teamSize;
  const teamOf = seatTeams(seats.length, teamSize);
  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-labelledby="players-title"
        onKeyDown={walkRadios}
        className="grid gap-3 sm:grid-cols-2"
      >
        {Array.from({ length: teams }, (_, team) => {
          const look = teamLook(team);
          return (
            <div
              key={team}
              role="group"
              aria-label={look?.name}
              className="flex flex-col gap-2 rounded-2xl border-l-4 bg-white/[0.03] p-3"
              style={{ borderColor: look?.color }}
            >
              <h3 className="text-sm font-black" style={{ color: look?.color }}>
                {look?.name}
              </h3>
              {seats.map((seat, index) =>
                teamOf[index] === team ? <SeatChip key={index} {...props} seat={seat} index={index} /> : null,
              )}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {(teams + 1) * teamSize <= MAX_LOCAL_PLAYERS && (
          <button type="button" onClick={() => onTeams(teams + 1)} className={ADD}>
            <Plus className="size-4" /> Time
          </button>
        )}
        {teams > 2 && (
          <button type="button" onClick={() => onTeams(teams - 1)} className={ADD}>
            <Minus className="size-4" /> Time
          </button>
        )}
      </div>
    </div>
  );
}

function SeatChip({
  seat,
  index,
  seats,
  teamSize,
  picked,
  onPick,
  onToggleBot,
  onRemove,
  onChangeTeam,
}: SeatPickerProps & { seat: SetupSeat; index: number }) {
  const { name, color } = CHARACTERS[seat.character];
  const selected = index === picked;
  const inTeams = teamSize > 0;
  return (
    <div
      className={cn(
        "flex items-center rounded-xl ring-1 transition",
        selected ? "bg-white/10 ring-2 ring-amber-300/80" : "bg-white/[0.04] ring-white/10",
      )}
    >
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        tabIndex={selected ? 0 : -1}
        onClick={() => onPick(index)}
        className={cn("flex min-w-0 items-center gap-2 py-2 pr-2 pl-3 text-left", inTeams && "flex-1")}
      >
        <ColorDot color={color} />
        <span className="text-xs font-black tracking-widest text-zinc-400">J{index + 1}</span>
        <span className="truncate text-sm font-bold tracking-wide uppercase">{name}</span>
      </button>
      <button
        type="button"
        aria-pressed={seat.bot}
        title={seat.bot ? "O computador joga: clique para um humano" : "Deixar o computador jogar"}
        onClick={() => onToggleBot(index)}
        className={cn(
          "mr-1 grid h-7 place-items-center rounded-lg px-2 text-[10px] font-black tracking-wider uppercase",
          seat.bot ? "bg-sky-500/30 text-sky-200" : "text-zinc-500 hover:bg-white/10 hover:text-white",
        )}
      >
        Bot
      </button>
      {inTeams ? (
        <button
          type="button"
          aria-label={`Trocar o jogador ${index + 1} de time`}
          title="Trocar de time"
          onClick={() => onChangeTeam(index)}
          className="mr-1 grid size-7 place-items-center rounded-lg text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeftRight className="size-4" />
        </button>
      ) : (
        seats.length > 1 && (
          <button
            type="button"
            aria-label={`Remover jogador ${index + 1}`}
            title="Remover jogador"
            onClick={() => onRemove(index)}
            className="mr-1 grid size-7 place-items-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" />
          </button>
        )
      )}
    </div>
  );
}
