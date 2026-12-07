import { useEffect, useMemo } from "react";

interface Disposable {
  dispose(): void;
}

type Entry<T> = { value: T; users: number };
const caches = new Map<string, WeakMap<object, Entry<unknown>>>();

/** Built once per `source` for all the components using it under `kind`; `free` runs when the last one unmounts. */
export function useSharedDerived<S extends object, T>(
  kind: string,
  source: S,
  build: (source: S) => T,
  free: (value: T) => void,
): T {
  const cache = caches.get(kind) ?? caches.set(kind, new WeakMap()).get(kind)!;
  const entry = useMemo(() => {
    const known = cache.get(source) as Entry<T> | undefined;
    if (known) return known;
    const made: Entry<T> = { value: build(source), users: 0 };
    cache.set(source, made);
    return made;
    // `build` is a stable recipe for this kind; only the source decides what it makes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, source]);
  useEffect(() => {
    acquire(entry);
    return () => {
      if (release(entry) > 0) return;
      free(entry.value);
      if (cache.get(source) === entry) cache.delete(source);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `free` is a stable recipe, like `build`
  }, [cache, entry, source]);
  return entry.value;
}

function acquire(entry: Entry<unknown>): void {
  entry.users += 1;
}

function release(entry: Entry<unknown>): number {
  entry.users -= 1;
  return entry.users;
}

/** Frees every disposable among a derived value's fields. */
export function disposeFields(value: object): void {
  for (const field of Object.values(value)) {
    if (field && typeof (field as Partial<Disposable>).dispose === "function") (field as Disposable).dispose();
  }
}
