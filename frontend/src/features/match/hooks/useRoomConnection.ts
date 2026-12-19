import { useEffect, useSyncExternalStore } from "react";
import type { ConnectionStatus, RoomConnection } from "../model/roomConnection";

/** Keeps a room link open while the screen is mounted, catching up when it's looked at again. */
export function useRoomConnection(connection: RoomConnection): ConnectionStatus {
  useEffect(() => {
    connection.start();
    return connection.dispose;
  }, [connection]);

  // A screen that slept or went to the background catches up as soon as it's looked at again.
  useEffect(() => {
    const wake = () => {
      if (document.visibilityState === "visible") connection.resync();
    };
    // BroadcastChannel can't tell a closed tab: leaving says so, and the others see who dropped.
    const leave = () => connection.dispose();
    // Back from the browser's page cache the link is gone; a reload rejoins the saved seat.
    const back = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", connection.retryNow);
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", back);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", connection.retryNow);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", back);
    };
  }, [connection]);

  return useSyncExternalStore(connection.subscribe, connection.getStatus, connection.getStatus);
}
