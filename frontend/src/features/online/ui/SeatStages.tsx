import { CHARACTERS, parseCharacterList } from "@/features/characters";
import { LazyCharacterStage } from "@/features/menu/stage/LazyCharacterStage";
import type { RoomSeat } from "../api";

/** Your character and another player's, face to face. Two at most: each stage is its own 3D canvas. */
export function SeatStages({ mine, rival }: { mine: RoomSeat; rival: RoomSeat | null }) {
  return (
    <section
      aria-label="Personagens na sala"
      // Clipped: the stages draw past their boxes and would reach over the buttons around them.
      className="grid grid-cols-2 items-end justify-items-center overflow-hidden rounded-2xl bg-white/[0.02] px-2 pt-14 pb-5"
    >
      <SeatStage seat={mine} />
      {rival ? (
        <SeatStage key={rival.id} seat={rival} silent />
      ) : (
        <p className="self-center text-center text-sm text-zinc-400">Esperando alguém entrar…</p>
      )}
    </section>
  );
}

function SeatStage({ seat, silent = false }: { seat: RoomSeat; silent?: boolean }) {
  const [id] = parseCharacterList(seat.character);
  return (
    <div className="flex min-w-0 flex-col items-center">
      <LazyCharacterStage
        characterId={id}
        silent={silent}
        className="h-48 w-40 sm:h-72 sm:w-60 xl:h-[24rem] xl:w-[20rem]"
      />
      <p className="relative z-10 mt-12 max-w-full truncate text-lg font-black sm:mt-16">
        {seat.is_me ? "Você" : (seat.name ?? "Computador")}
      </p>
      <p className="relative z-10 text-sm text-zinc-300">{CHARACTERS[id].name}</p>
    </div>
  );
}
