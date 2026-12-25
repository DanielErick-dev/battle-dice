import { TEAM_SIZES } from "@/game/domain/core/teams";

/** `times=2`: players per team; 0 (everyone alone) for anything else. */
export function parseTeamSize(query = ""): number {
  return TEAM_SIZES.find((size) => String(size) === query) ?? 0;
}
