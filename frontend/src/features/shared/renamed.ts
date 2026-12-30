/** Morwen's id was "witch" until 2026-12-30: what browsers stored before then, and old links, still say so. */
export const withCurrentIds = (stored: string) => stored.replace(/\bwitch\b/g, "morwen");
