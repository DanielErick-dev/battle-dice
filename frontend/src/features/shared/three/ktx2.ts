import { useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { WebGLRenderer } from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";

/** An empty glTF: loading it is only a way to reach drei's shared loader, never cached under a real model's key. */
const PROBE = 'data:model/gltf+json,{"asset":{"version":"2.0"}}';

let ktx2: KTX2Loader | null = null;

/** drei's GLTF loader is one instance shared by every useGLTF, so handing it the KTX2 transcoder once covers all GLBs. */
export function enableKtx2(gl: WebGLRenderer): void {
  if (ktx2) return;
  const loader = new KTX2Loader().setTranscoderPath("/basis/").detectSupport(gl);
  ktx2 = loader;
  // Typed against three-stdlib's own KTX2Loader; three's is the same at runtime.
  useGLTF.preload(PROBE, false, false, (gltf) =>
    gltf.setKTX2Loader(loader as unknown as Parameters<typeof gltf.setKTX2Loader>[0]),
  );
}

/** First child of a canvas that loads KTX2 GLBs: runs while rendering, before any sibling starts loading. */
export function Ktx2Support() {
  const gl = useThree((state) => state.gl);
  enableKtx2(gl);
  return null;
}
