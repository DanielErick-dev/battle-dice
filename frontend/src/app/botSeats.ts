/** `bots=2,3` from the setup screen (1-based) as 0-based seats, dropping anything that isn't a seat. */
export function parseBotSeats(query: string, seatCount: number): number[] {
  return query
    .split(",")
    .map((seatNumber) => Number(seatNumber) - 1)
    .filter((index) => Number.isInteger(index) && index >= 0 && index < seatCount);
}
