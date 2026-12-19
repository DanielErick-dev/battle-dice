import { afterEach, describe, expect, it, vi } from "vitest";
import { MatchHost, RemoteGameClient } from "@/game/application/party";
import { MemoryRoom, type MemoryControllerTransport } from "@/game/application/party/memoryTransport";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { ServerPartyRoom, type ServerTable } from "./serverRoom";

const PLAYERS = [
  { id: "p1", name: "Aria" },
  { id: "p2", name: "Bran" },
];

/** A server played by a MatchHost in memory. */
function setup(open: () => Promise<string> = async () => "KPRW") {
  const memory = new MemoryRoom();
  const host = new MatchHost(createGame(CLASSIC_BOARD, PLAYERS, { seed: 1 }), memory.host);
  let link: MemoryControllerTransport | null = null;
  const connect = () => (link = memory.connect());
  const table = {
    open: vi.fn(open),
    watch: () => new RemoteGameClient(connect, { clientId: "tv-lobby", role: "spectator" }),
    start: vi.fn(async () => {}),
    restart: vi.fn(async () => {}),
    setComputer: vi.fn(async (_code: string, id: string, on: boolean) => host.setComputer(id, on)),
  } satisfies ServerTable;
  return { table, memory, room: new ServerPartyRoom(table), dropLink: () => link?.drop() };
}

const settled = () => vi.waitFor(() => Promise.resolve());

afterEach(() => void vi.useRealTimers());

describe("ServerPartyRoom", () => {
  it("shows the server's code and who sits where", async () => {
    const { room, memory, table } = setup();
    room.open();
    await vi.waitFor(() => expect(room.getSnapshot().code).toBe("KPRW"));
    await new RemoteGameClient(() => memory.connect(), { clientId: "a", role: "player", name: "Ana" }).connect();
    expect(room.getSnapshot().seats.map(({ controllerName }) => controllerName)).toEqual(["Ana", null]);

    room.getSnapshot().host?.setComputer("p2", true);
    await vi.waitFor(() => expect(room.getSnapshot().host?.computerSeats).toEqual(["p2"]));
    room.getSnapshot().host?.begin();
    expect(table.start).toHaveBeenCalledWith("KPRW");
  });

  it("says why the room didn't open, and opens on a new try", async () => {
    const error = new Error("offline");
    const { room, table } = setup();
    table.open.mockRejectedValueOnce(error);
    room.open();
    await vi.waitFor(() => expect(room.getSnapshot().error).toBe(error));
    room.open();
    await vi.waitFor(() => expect(room.getSnapshot().host).not.toBeNull());
    expect(room.getSnapshot().error).toBeNull();
  });

  it("ignores an answer that comes after closing", async () => {
    const { room } = setup();
    room.open();
    room.close();
    await settled();
    expect(room.getSnapshot().host).toBeNull();
  });

  it("keeps the table on screen while it looks for the server again", async () => {
    const { room, table, dropLink } = setup();
    room.open();
    await vi.waitFor(() => expect(room.getSnapshot().host).not.toBeNull());
    vi.useFakeTimers();
    dropLink();
    expect(room.getSnapshot().host).not.toBeNull();
    await vi.advanceTimersByTimeAsync(2500);
    expect(table.open).toHaveBeenCalledTimes(2);
  });
});
