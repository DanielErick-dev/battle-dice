/** Seats (0-based) the computer takes when everyone plays on one screen: all but the first. */
export function soloBots(seatCount: number): number[] {
  return Array.from({ length: Math.max(0, seatCount - 1) }, (_, index) => index + 1);
}

/** The bot seats that still exist after seats were removed. */
export function seatedBots(bots: readonly number[], seatCount: number): number[] {
  return bots.filter((seat) => seat < seatCount);
}

export function toggleBot(bots: readonly number[], seat: number): number[] {
  return bots.includes(seat) ? bots.filter((other) => other !== seat) : [...bots, seat];
}

/** The bot seats once `removed` leaves the table: the seats after it move up one. */
export function botsWithoutSeat(bots: readonly number[], removed: number): number[] {
  return bots.flatMap((seat) => (seat === removed ? [] : [seat > removed ? seat - 1 : seat]));
}

export interface SetupLink {
  party: boolean;
  boardId: string;
  mapId: string;
  seats: readonly string[];
  bots: readonly number[];
  hourglass: boolean;
  chargedAbilities: boolean;
}

/** Where "Start" goes: the TV room (/mesa) in party mode, otherwise the match; bots travel 1-based. */
export function setupHref({ party, boardId, mapId, seats, bots, hourglass, chargedAbilities }: SetupLink): string {
  const botQuery = bots.length > 0 ? `&bots=${bots.map((seat) => seat + 1).join(",")}` : "";
  const setupQuery =
    `tabuleiro=${encodeURIComponent(boardId)}&mapa=${encodeURIComponent(mapId)}` +
    `&jogadores=${encodeURIComponent(seats.join(","))}` +
    (chargedAbilities ? "&carregadas=1" : "");
  return party
    ? `/mesa?${setupQuery}${botQuery}`
    : `/partida?${setupQuery}${hourglass ? "" : "&ampulheta=0"}${botQuery}`;
}
