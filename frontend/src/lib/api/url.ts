/** Port the FastAPI server listens on when NEXT_PUBLIC_API_URL is "auto". */
const API_PORT = 8000;

/** The server's base URL, or null when the game runs without one (everything offline still works). */
export function apiUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (!configured) return null;
  if (configured !== "auto") return configured.replace(/\/$/, "");
  // On the machine the page came from, so a phone that opened the game by IP finds the server too.
  if (typeof window === "undefined") return null;
  // A public link (scripts/share.sh) carries the page and the server on one https address.
  if (window.location.protocol === "https:") return window.location.origin;
  return `${window.location.protocol}//${window.location.hostname}:${API_PORT}`;
}

/** Whether a server is configured at all; the same on the server render and in the browser. */
export const HAS_SERVER = Boolean(process.env.NEXT_PUBLIC_API_URL);

/** A room's WebSocket address, or null without a server. */
export function roomSocketUrl(code: string): string | null {
  const base = apiUrl();
  return base ? `${base.replace(/^http/, "ws")}/ws/salas/${encodeURIComponent(code.trim().toUpperCase())}` : null;
}
