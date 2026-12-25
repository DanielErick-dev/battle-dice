import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/features/account/errorText";

/** Loads something on mount (and every `everyMs`), keeping the last good answer through a failed refresh. */
export function useLoad<T>(load: () => Promise<T>, everyMs?: number) {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });
  const asked = useRef(0);
  const answered = useRef(0);
  const reload = useCallback(() => {
    const request = ++asked.current;
    // An answer overtaken by a later one is old news.
    const fresh = () => {
      if (request < answered.current) return false;
      answered.current = request;
      return true;
    };
    return load().then(
      (data) => void (fresh() && setState({ data, error: null })),
      (error: unknown) => void (fresh() && setState(({ data }) => ({ data, error: errorText(error) }))),
    );
  }, [load]);
  useEffect(() => {
    void reload();
    if (!everyMs) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void reload();
    }, everyMs);
    return () => clearInterval(timer);
  }, [reload, everyMs]);
  return { ...state, reload };
}
