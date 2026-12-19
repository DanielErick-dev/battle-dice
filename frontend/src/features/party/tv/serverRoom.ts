import type { Presence, RemoteGameClient } from "@/game/application/party";
import type { PlayerId } from "@/game/domain/core/ids";
import { SeatTracker, type PartyRoomSnapshot, type TvHost } from "./partyRoom";

/** What the TV asks of the server (see serverTable): split out so tests need no network. */
export interface ServerTable {
  /** Opens the table, or finds the one this TV already had; returns its code. */
  open(): Promise<string>;
  watch(code: string): RemoteGameClient;
  start(code: string): Promise<unknown>;
  restart(code: string): Promise<unknown>;
  setComputer(code: string, playerId: PlayerId, computer: boolean): Promise<unknown>;
}

const RETRY_MS = 2000;

const CLOSED: PartyRoomSnapshot = { host: null, seats: [], code: null, error: null };

/** The party room when the FastAPI server runs the match: the TV only sets it up and watches. */
export class ServerPartyRoom {
  private snapshot = CLOSED;
  private readonly listeners = new Set<() => void>();
  private readonly seats = new SeatTracker();
  private client: RemoteGameClient | null = null;
  /** Bumped on open and close, so an answer to an earlier one is ignored (React mounts twice in development). */
  private session = 0;

  constructor(private readonly table: ServerTable) {}

  open = (): void => {
    this.close();
    const session = this.session;
    const current = () => session === this.session;
    this.connect(current).catch((error: unknown) => {
      if (current()) this.set({ ...CLOSED, error });
    });
  };

  close = (): void => {
    this.session += 1;
    this.client?.close();
    this.client = null;
    if (this.snapshot !== CLOSED) this.set(CLOSED);
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): PartyRoomSnapshot => this.snapshot;

  private async connect(current: () => boolean): Promise<void> {
    const code = await this.table.open();
    if (!current()) return;
    const client = this.table.watch(code);
    this.client = client;
    const host: TvHost = {
      get computerSeats() {
        return (client.presence?.seats ?? []).filter(({ computer }) => computer).map(({ playerId }) => playerId);
      },
      setComputer: (playerId, computer) => this.ask(this.table.setComputer(code, playerId, computer)),
      begin: () => this.ask(this.table.start(code)),
      restart: () => this.ask(this.table.restart(code)),
      drive: null,
    };
    const refresh = ({ seats }: Presence) => {
      if (current()) this.set({ host, code, error: null, seats: this.seats.track(seats) });
    };
    client.subscribePresence(refresh);
    client.onLost(() => this.retry(current));
    await client.connect();
  }

  /** The server went down or the Wi-Fi blinked: looks for the table again, with the old one still on screen. */
  private retry(current: () => boolean): void {
    setTimeout(() => {
      if (current()) this.connect(current).catch(() => this.retry(current));
    }, RETRY_MS);
  }

  private ask(request: Promise<unknown>): void {
    request.catch((error: unknown) => this.set({ ...this.snapshot, error }));
  }

  private set(snapshot: PartyRoomSnapshot): void {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }
}
