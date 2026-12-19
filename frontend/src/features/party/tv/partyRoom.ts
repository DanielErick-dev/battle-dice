import type { MatchHost, SeatPresence } from "@/game/application/party";
import type { PlayerId } from "@/game/domain/core/ids";

export interface TvSeat extends SeatPresence {
  /** The name the seat's phone last joined with; kept after it drops, for "<nome> desconectou". */
  lastController: string | null;
  /** The computer plays it (TvHost.setComputer). */
  computer: boolean;
}

/** What the TV can ask of whoever runs the match: this tab (MatchHost) or the server. */
export interface TvHost {
  readonly computerSeats: readonly PlayerId[];
  setComputer(playerId: PlayerId, computer: boolean): void;
  /** The lobby is over: from here on the computer plays its seats. */
  begin(): void;
  restart(): void;
  /** The match itself when this tab runs it, and so must move the computer's seats; null on the server. */
  readonly drive: MatchHost | null;
}

export interface PartyRoomSnapshot {
  /** Null while closed (before the effect opens it, or after unmount). */
  host: TvHost | null;
  seats: readonly TvSeat[];
  /** The code the server gave, when it isn't the one asked for; null = the code in the address. */
  code: string | null;
  /** Why the server couldn't open the room, or refused the last request. */
  error: unknown;
}

const CLOSED: PartyRoomSnapshot = { host: null, seats: [], code: null, error: null };

/** Remembers who last held each seat, so a dropped phone is still called by name. */
export class SeatTracker {
  private readonly lastController = new Map<PlayerId, string>();

  track(seats: readonly SeatPresence[]): TvSeat[] {
    return seats.map((seat) => {
      const computer = seat.computer ?? false;
      if (seat.controllerName !== null && !computer) this.lastController.set(seat.playerId, seat.controllerName);
      return { ...seat, computer, lastController: this.lastController.get(seat.playerId) ?? null };
    });
  }
}

function localHost(host: MatchHost): TvHost {
  return {
    get computerSeats() {
      return host.computerSeats;
    },
    setComputer: (playerId, computer) => host.setComputer(playerId, computer),
    begin: () => {},
    restart: () => void host.restart(),
    drive: host,
  };
}

export const everySeatTaken = (seats: readonly TvSeat[]): boolean =>
  seats.length > 0 && seats.every((seat) => seat.controllerName !== null);

/** The screen's effect opens and closes the host, so React's dev double mount never leaves a second one answering. */
export class PartyRoom {
  private snapshot: PartyRoomSnapshot = CLOSED;
  private readonly tracker = new SeatTracker();
  private readonly listeners = new Set<() => void>();
  private stop: (() => void) | null = null;

  constructor(private readonly createHost: () => MatchHost) {}

  open = (): void => {
    this.close();
    const host = this.createHost();
    const unsubscribe = host.subscribe(() => this.refresh(host));
    this.stop = () => {
      unsubscribe();
      host.close();
    };
    this.refresh(host);
  };

  close = (): void => {
    this.stop?.();
    this.stop = null;
    if (this.snapshot === CLOSED) return;
    this.snapshot = CLOSED;
    this.notify();
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): PartyRoomSnapshot => this.snapshot;

  private refresh(host: MatchHost): void {
    this.snapshot = { ...CLOSED, host: localHost(host), seats: this.tracker.track(host.seats()) };
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}
