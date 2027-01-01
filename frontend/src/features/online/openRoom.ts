import { parseCharacterList } from "@/features/characters";
import { preferences } from "@/features/settings/preferences";
import { openSeats } from "@/features/unlocks/unlocks";
import { wornLook } from "@/features/wardrobe/wardrobe";
import { onlineApi, type Room } from "./api";

export const roomHref = (code: string) => `/sala?codigo=${encodeURIComponent(code)}`;

/** A new room with the board, the map and the character last chosen on this browser. */
export function openRoom(isPublic = false): Promise<Room> {
  const [character] = openSeats(parseCharacterList(preferences.players.get()), preferences.level.get());
  return onlineApi.create({
    board: preferences.board.get(),
    map: preferences.map.get(),
    character,
    look: wornLook(character),
    is_public: isPublic,
  });
}
