import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { inSight } from '../src/render/sight';

describe('what a click on the map can reach', () => {
  // One building 24 m square at the origin; the camera 80 m off and 60 m up, looking at the street behind it.
  const world = {
    buildingAt: (x: number, z: number, margin = 0) =>
      Math.abs(x) <= 12 + margin && Math.abs(z) <= 12 + margin ? { id: 1, y: 0 } : null,
    civicAt: () => null,
  } as unknown as ClientWorld;
  const tall = (m: number) => ({ buildings: new Map([[1, m]]), civics: new Map([[2, m]]) });
  const camera = { x: 0, y: 60, z: 80 };
  const behind = { x: 0, y: 0, z: -20 };

  it('is not the street behind a tower', () => {
    expect(inSight(world, tall(95), camera, behind)).toBe(false);
  });

  it('is the street in front of it, beside it, and past a cottage or a tall one’s garden', () => {
    expect(inSight(world, tall(95), camera, { x: 0, y: 0, z: 20 })).toBe(true);
    expect(inSight(world, tall(95), camera, { x: 60, y: 0, z: -20 })).toBe(true);
    expect(inSight(world, tall(8), camera, behind)).toBe(true);
    // (Over the roof of something of middling height.)
    expect(inSight(world, tall(14), { ...camera, y: 140 }, { ...behind, z: -40 })).toBe(true);
  });

  it('is not the street behind a stadium, but is the square round a clock tower', () => {
    const civic = {
      buildingAt: () => null,
      civicAt: (x: number, z: number, share = 1) =>
        Math.abs(x) <= 12 * share && Math.abs(z) <= 12 * share ? { id: 2, y: 0 } : null,
    } as unknown as ClientWorld;
    expect(inSight(civic, tall(40), camera, behind)).toBe(false);
    expect(inSight(civic, tall(40), { x: 80, y: 60, z: -11 }, { x: 0, y: 0, z: -11 })).toBe(true);
  });
});
