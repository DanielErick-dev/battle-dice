import {
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { noise } from "@/features/characters/shared/hash";
import { joined } from "./turned";

/** The way a bird flies: off its perch, twice round `about`, and back. */
export function flightOf(perch: Vector3, about: Vector3, index: number): CatmullRomCurve3 {
  const way = index % 2 ? -1 : 1;
  const start = Math.atan2(perch.y - about.y, perch.x - about.x);
  const round = Array.from({ length: 11 }, (_, step) => {
    const angle = start + way * ((step + 1) / 12) * Math.PI * 4;
    const out = 0.62 + 0.42 * noise(index * 13 + step);
    return new Vector3(
      about.x + Math.cos(angle) * out * 1.25,
      about.y + Math.sin(angle) * out * 0.62,
      perch.z + 0.25 + Math.sin(angle * 0.5 + index) * 0.3,
    );
  });
  return new CatmullRomCurve3([perch, ...round, perch.clone()]);
}

/** A bird facing +Z, about 16 cm from beak to tail against a figure's 1.7. */
export function birdParts(colour: string) {
  const wing = new BufferGeometry();
  // From the shoulder out along the leading edge, then back in over the feathers' fingers.
  const outline = [
    [0, 0.035],
    [0.07, 0.05],
    [0.17, 0.02],
    [0.2, -0.02],
    [0.165, -0.022],
    [0.17, -0.05],
    [0.13, -0.045],
    [0.125, -0.07],
    [0.08, -0.06],
    [0, -0.045],
  ] as const;
  const points = outline.slice(1, -1).flatMap(([x, z], at) => {
    const [nextX, nextZ] = outline[at + 2]!;
    return [0, 0, 0, x, 0, z, nextX, 0, nextZ];
  });
  wing.setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0, 0, 0.035, 0.07, 0, 0.05, ...points], 3));
  wing.computeVertexNormals();
  return {
    wing,
    body: joined([
      new SphereGeometry(0.03, 12, 8).scale(0.85, 0.85, 2),
      new SphereGeometry(0.021, 10, 8).translate(0, 0.028, 0.058),
      new ConeGeometry(0.008, 0.034, 6).rotateX(Math.PI / 2).translate(0, 0.026, 0.09),
      new ConeGeometry(0.026, 0.07, 4)
        .scale(1, 1, 0.3)
        .rotateX(Math.PI / 2 + 0.25)
        .translate(0, -0.004, -0.075),
    ]),
    material: new MeshStandardMaterial({ color: colour, roughness: 1, side: DoubleSide }),
  };
}
