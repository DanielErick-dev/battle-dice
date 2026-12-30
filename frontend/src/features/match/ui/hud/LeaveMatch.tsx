import Link from "next/link";
import { END_BUTTONS } from "./endButtons";

/** The way out of a finished match, on the podium and over the board: `onLeave` where a room has to be told. */
export function LeaveMatch({ onLeave }: { onLeave?: () => void }) {
  if (!onLeave) {
    return (
      <Link href="/" className={END_BUTTONS.secondary}>
        Sair para o menu
      </Link>
    );
  }
  return (
    <button type="button" onClick={onLeave} className={END_BUTTONS.secondary}>
      Sair da sala
    </button>
  );
}
