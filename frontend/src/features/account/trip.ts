const KEY = "battle-dice:login-from";
const HOME = "/online";

/** Leaves for the Organizador, remembering the page (a friend's room, say) to come back to. */
export function leaveFor(url: string): void {
  window.sessionStorage.setItem(KEY, window.location.pathname + window.location.search);
  window.location.assign(url);
}

/** The page the login was started from. */
export function cameFrom(): string {
  return window.sessionStorage.getItem(KEY) ?? HOME;
}
