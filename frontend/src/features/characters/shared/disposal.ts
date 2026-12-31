import { useEffect } from "react";

/** Anything holding GPU memory: geometries, materials, textures, instanced meshes. */
export interface Disposable {
  dispose(): void;
}

/** A disposable, or arrays and records of them nested any way. */
type DisposableTree = Disposable | readonly DisposableTree[] | { readonly [key: string]: DisposableTree };

/** Frees a memoized GPU resource when it's replaced or the component unmounts; returns it for chaining. */
export function useDisposable<T extends Disposable>(resource: T): T {
  useEffect(() => () => resource.dispose(), [resource]);
  return resource;
}

/** Frees everything in a memoized `tree` when it's replaced or the component unmounts. */
export function useDisposables(tree: DisposableTree): void {
  useEffect(() => () => disposeAll(tree), [tree]);
}

export function disposeAll(tree: DisposableTree): void {
  if (isDisposable(tree)) tree.dispose();
  else for (const branch of Object.values(tree) as DisposableTree[]) disposeAll(branch);
}

function isDisposable(tree: DisposableTree): tree is Disposable {
  return typeof (tree as Partial<Disposable>).dispose === "function";
}
