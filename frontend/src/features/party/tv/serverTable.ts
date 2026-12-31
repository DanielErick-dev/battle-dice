import type { RoomOut } from "@/lib/api/rest";
import { session } from "@/features/account/session";
import { joinRoom } from "@/features/shared/party/joinRoom";
import type { ServerTable } from "./serverRoom";

export interface TableSetup {
  code: string;
  boardId: string;
  mapId: string;
  characters: readonly string[];
  bots: readonly number[];
  teamSize: number;
  chargedAbilities: boolean;
}

/** A table on the FastAPI server, hosted by whoever is logged in on the TV (a guest, if nobody is). */
export function serverTable({
  code,
  boardId,
  mapId,
  characters,
  bots,
  teamSize,
  chargedAbilities,
}: TableSetup): ServerTable {
  const { api } = session;
  return {
    open: async () => {
      await session.restore();
      if (session.getState().kind !== "in") await session.playAsGuest("TV");
      const room = await api.request<RoomOut>("POST", "/parties", {
        code,
        board: boardId,
        map: mapId,
        characters,
        bots,
        team_size: teamSize,
        charged_abilities: chargedAbilities,
      });
      return room.code;
    },
    watch: (room) => joinRoom(room, { clientId: "tv-lobby", role: "spectator", name: "TV" }),
    start: (room) => api.request("POST", `/parties/${room}/start`),
    restart: (room) => api.request("POST", `/parties/${room}/restart`),
    setComputer: (room, playerId, bot) =>
      api.request("PUT", `/parties/${room}/seats/${encodeURIComponent(playerId)}`, { bot }),
  };
}
