import { describe, expect, it } from "vitest";
import { Vector3, type BufferGeometry } from "three";
import { TRACK_LENGTH } from "@/game/domain/board/realms";
import { tileSlab, TILE_PITCH } from "@/features/shared/board/boardLayout";
import { REALM_SLAB_HALF_WIDTH, realmPath } from "@/features/shared/board/realmPath";
import { UPRIGHT_MARKS, UPRIGHT_SPREAD } from "../../board/tile/face/canvas";
import { centreLine, hidesTile, nearestPoint } from "./centreLine";
import { heavenArches, heavenClouds, heavenIslets, WALK_HALF_WIDTH } from "./heavenPlan";
import { archShapes, balusterShape, isletShapes, templeShapes } from "./heavenShapes";
import { firelight, hellFires } from "./hellFires";
import { hellHeight, hellLand, hellSpires, lavaLake } from "./hellLand";
import { sweep } from "./ribbon";
import { hellRibs, ribGeometry } from "./ribs";

const hell = realmPath("infernal", TRACK_LENGTH);
const heaven = realmPath("celestial", TRACK_LENGTH);
const hellLine = centreLine(hell, 2.4);
const heavenLine = centreLine(heaven, 3.2);

function finite(geometry: BufferGeometry): boolean {
  return Array.from(geometry.getAttribute("position").array).every(Number.isFinite);
}

describe("the floor's middle line", () => {
  it("passes under every tile, just below its slab", () => {
    for (const [x, y, z] of heaven) {
      const { point, distance } = nearestPoint(heavenLine, x, z);
      expect(distance).toBeLessThan(0.3);
      expect(y - point.y).toBeGreaterThan(0.1);
      expect(y - point.y).toBeLessThan(0.35);
    }
  });
});

describe("hell's land", () => {
  it("is level under the whole width of the slabs and falls into the lava past its edge", () => {
    for (const point of hellLine.slice(8, -8)) {
      for (const across of [-1.4, 0, 1.4]) {
        const height = hellHeight(hellLine, point.x + point.wayZ * across, point.z - point.wayX * across);
        expect(Math.abs(height - point.y)).toBeLessThan(0.16);
      }
    }
    const farLeft = Math.min(...hellLine.map(({ x }) => x)) - 8;
    expect(hellHeight(hellLine, farLeft, 0)).toBeCloseTo(-1.9);
  });

  it("makes a sound mesh facing up", () => {
    const land = hellLand(hellLine);
    expect(finite(land)).toBe(true);
    const normal = land.getAttribute("normal");
    const used = [...new Set(land.index!.array)];
    expect(used.filter((index) => normal.getY(index) > 0).length / used.length).toBeGreaterThan(0.95);
  });

  it("stands its spikes clear of the track and never between the camera and a tile", () => {
    const spires = hellSpires(hellLine, hell);
    expect(spires.length).toBeGreaterThan(25);
    for (const { x, y, z, height, radius } of spires) {
      expect(nearestPoint(hellLine, x, z).distance).toBeGreaterThan(1.8);
      expect(hidesTile(hell, { x, z, top: y + height, radius })).toBe(false);
    }
  });

  it("arches ribs over the way", () => {
    expect(hellRibs(hellLine, hell).length).toBeGreaterThanOrEqual(5);
  });
});

describe("hell's fires", () => {
  const fires = hellFires(hellLine, hell);

  it("burn off the tiles, on the land, and stay low where they'd hide one", () => {
    expect(fires.length).toBeGreaterThan(14);
    for (const { x, y, z, size } of fires) {
      expect(Math.min(...hell.map(([tx, , tz]) => Math.hypot(tx - x, tz - z)))).toBeGreaterThan(1.9);
      expect(y).toBeGreaterThan(-0.6);
      if (hidesTile(hell, { x, z, top: y + size, radius: 0.1 })) expect(size).toBeLessThan(1.5);
    }
    expect(fires.some(({ size }) => size > 2)).toBe(true);
  });

  it("light the rock round them and nothing far off", () => {
    const tall = fires.find(({ size }) => size > 2)!;
    expect(firelight(fires, tall.x, tall.z)).toBeGreaterThan(0.9);
    expect(firelight(fires, 99, 99)).toBe(0);
  });
});

describe("the carved pieces", () => {
  // One NaN corner is a black square the bloom then spreads over the screen.
  it("have sound corners and normals", () => {
    const { rock, lawn, orb, cypress, ruin } = isletShapes();
    const shapes = [archShapes(), templeShapes(), orb, cypress, ruin].flatMap((pieces) => Object.values(pieces));
    for (const shape of [...shapes, rock, lawn, balusterShape(0.5), ribGeometry(), lavaLake(hellLine)]) {
      expect(finite(shape)).toBe(true);
      const normal = shape.getAttribute("normal");
      if (normal) expect(Array.from(normal.array).every(Number.isFinite)).toBe(true);
    }
  });
});

describe("heaven's promenade", () => {
  it("never folds over itself on the inside of a bend", () => {
    heavenLine.slice(1).forEach((point, index) => {
      const before = heavenLine[index]!;
      for (const across of [-WALK_HALF_WIDTH, WALK_HALF_WIDTH]) {
        const step = new Vector3(
          point.x + point.wayZ * across - before.x - before.wayZ * across,
          0,
          point.z - point.wayX * across - before.z + before.wayX * across,
        );
        expect(step.dot(new Vector3(before.wayX, 0, before.wayZ))).toBeGreaterThan(0);
      }
    });
  });

  it("sweeps a floor that faces up", () => {
    const floor = sweep(heavenLine, [
      [1, 0],
      [-1, 0],
    ]);
    const normal = floor.getAttribute("normal");
    for (let index = 0; index < normal.count; index++) expect(normal.getY(index)).toBeGreaterThan(0.9);
  });

  it("raises its arches between tiles, and floats islets off the way", () => {
    const arches = heavenArches(heavenLine, heaven);
    expect(arches.length).toBeGreaterThanOrEqual(4);
    for (const arch of arches)
      expect(Math.min(...heaven.map(([x, , z]) => Math.hypot(x - arch.x, z - arch.z)))).toBeGreaterThan(1);
    const islets = heavenIslets(heavenLine, heaven);
    expect(islets.length).toBeGreaterThanOrEqual(4);
    for (const { x, z } of islets) expect(nearestPoint(heavenLine, x, z).distance).toBeGreaterThan(WALK_HALF_WIDTH);
  });

  it("keeps the clouds under the floor", () => {
    for (const { x, y, z, size } of heavenClouds(heavenLine))
      expect(y + size * 0.2).toBeLessThan(nearestPoint(heavenLine, x, z).point.y);
  });
});

describe("the faces of the realms' tiles", () => {
  it("cover every corner of the slab, the number well inside it, however it lies", () => {
    for (const [path, halfWidth] of [
      [hell, REALM_SLAB_HALF_WIDTH.infernal],
      [heaven, REALM_SLAB_HALF_WIDTH.celestial],
    ] as const) {
      path.forEach((_, index) => {
        const { outline } = tileSlab(path, index, { halfWidth, plaza: 0 })!;
        for (const corner of outline)
          for (const reach of corner) expect(Math.abs(reach)).toBeLessThan((TILE_PITCH * UPRIGHT_SPREAD) / 2);
        // The number's medallion: 182 px above the middle, 43 px round, on a 512 px face.
        const [up, round] = [182, 43].map((px) => (px / 512) * TILE_PITCH * UPRIGHT_MARKS) as [number, number];
        outline.forEach(([x, z], at) => {
          const [nx, nz] = outline[(at + 1) % outline.length]!;
          // Signed distance to the edge's line, positive on the slab's middle side.
          const side = (px: number, pz: number) => (nx - x) * (pz - z) - (nz - z) * (px - x);
          const inside = (side(0, -up) * Math.sign(side(0, 0))) / Math.hypot(nx - x, nz - z);
          expect(inside).toBeGreaterThan(round);
        });
      });
    }
  });
});
