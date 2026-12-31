import { BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, Vector3, type Camera, type Object3D } from "three";

/** Pixels tall on screen under which the coarser triangles can't be told from the whole body, and back over it. */
const FAR_UNDER = 260;
const NEAR_OVER = 300;

/** Whether a figure `pixels` tall shows its coarser body, given which one it shows now. */
export function showsFar(pixels: number, far: boolean): boolean {
  return pixels < (far ? NEAR_OVER : FAR_UNDER);
}

/** How tall `height` world units stand on a screen of `screen` pixels, `distance` away from a camera of `fov` degrees. */
export function pixelsTall(height: number, distance: number, fov: number, screen: number): number {
  return (height * screen) / (2 * Math.max(distance, 0.01) * Math.tan((fov * Math.PI) / 360));
}

/** `/models/characters/kage.glb` → `/models/characters/far/kage.bin` (written by scripts/characters/far-bodies.mjs). */
export function farUrl(url: string): string {
  return url.replace(/([^/]+)\.glb$/, "far/$1.bin");
}

const TRIANGLES = new Map<string, Promise<Uint16Array | null>>();

/** The model's coarser triangles, or null when it has none: the whole body does then. */
export function farTriangles(url: string): Promise<Uint16Array | null> {
  let found = TRIANGLES.get(url);
  if (!found) {
    found = fetch(farUrl(url))
      .then(async (answer) => (answer.ok ? new Uint16Array(await answer.arrayBuffer()) : null))
      .catch(() => null);
    TRIANGLES.set(url, found);
  }
  return found;
}

/** The coarser body of each whole one, shared by every figure wearing it and kept like the model file itself. */
const COARSE = new WeakMap<BufferGeometry, BufferGeometry>();

/** The same vertices joined by the coarser triangles. */
export function coarser(whole: BufferGeometry, triangles: Uint16Array): BufferGeometry {
  let coarse = COARSE.get(whole);
  if (!coarse) {
    coarse = new BufferGeometry();
    for (const [name, attribute] of Object.entries(whole.attributes)) coarse.setAttribute(name, attribute);
    coarse.setIndex(new BufferAttribute(triangles, 1));
    coarse.boundingSphere = whole.boundingSphere;
    coarse.boundingBox = whole.boundingBox;
    COARSE.set(whole, coarse);
  }
  return coarse;
}

const eye = new Vector3();
const place = new Vector3();

/** One figure's body, whole up close and coarser from afar. */
export class FarBody {
  private readonly mesh: Mesh;
  private readonly whole: BufferGeometry;
  private far = false;

  /** `mesh` is the figure's body (see bodyOf). */
  constructor(
    mesh: Mesh,
    private readonly triangles: Uint16Array,
  ) {
    this.mesh = mesh;
    this.whole = mesh.geometry;
  }

  /** `height`: the figure's, in world units; `screen`: the picture's, in pixels. */
  step(figure: Object3D, height: number, camera: Camera, screen: number): void {
    if (!(camera instanceof PerspectiveCamera)) return;
    const distance = eye
      .setFromMatrixPosition(camera.matrixWorld)
      .distanceTo(place.setFromMatrixPosition(figure.matrixWorld));
    const far = showsFar(pixelsTall(height, distance, camera.fov, screen), this.far);
    if (far === this.far) return;
    this.far = far;
    this.mesh.geometry = far ? coarser(this.whole, this.triangles) : this.whole;
  }
}

/** The figure's only mesh, or null when it has more: the coarser triangles are a single body's. */
export function bodyOf(figure: Object3D): Mesh | null {
  const meshes: Mesh[] = [];
  figure.traverse((node) => void (node instanceof Mesh && meshes.push(node)));
  return meshes.length === 1 ? meshes[0]! : null;
}
