import type { RoomSeat } from "../api";
import { LazyCamp } from "../camp/LazyCamp";

/** Everyone in the room, round the campfire while they wait. */
export function SeatStages({ seats }: { seats: readonly RoomSeat[] }) {
  return (
    <div className="h-80 overflow-hidden rounded-2xl ring-1 ring-white/10 sm:h-96 xl:h-[30rem]">
      <LazyCamp seats={seats} />
    </div>
  );
}
