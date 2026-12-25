import { useEffect, useState } from "react";
import { session } from "./session";

export interface WaysIn {
  /** Accounts are made with the Organizador; e-mail and password only let the old ones back in. */
  organizador: boolean;
}

/** How this server lets people in; null until it answers. Out of reach, it's the plain account form. */
export function useWaysIn(): WaysIn | null {
  const [ways, setWays] = useState<WaysIn | null>(null);
  useEffect(() => {
    let current = true;
    session.api
      .request<WaysIn>("GET", "/auth/ways")
      .catch(() => ({ organizador: false }))
      .then((answer) => {
        if (current) setWays(answer);
      });
    return () => {
      current = false;
    };
  }, []);
  return ways;
}
