import { useCallback, useEffect, useState } from "react";
import { errorText } from "@/features/account/errorText";

/** Loads something on mount (and every `everyMs`), keeping the last good answer through a failed refresh. */
export function useLoad<T>(load: () => Promise<T>, everyMs?: number) {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });
  const reload = useCallback(
    () =>
      load().then(
        (data) => setState({ data, error: null }),
        (error: unknown) => setState(({ data }) => ({ data, error: errorText(error) })),
      ),
    [load],
  );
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
