import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { inSight } from '../src/render/sight';

describe('what a click on the map can reach', () => {
  // One building 24 m square at the origin; the camera 80 m off and 60 m up, looking at the street behind it.
  const world = {
    buildingAt: (x: number, z: number, margin = 0) =>
      Math.abs(x) <= 12 + margin && Math.abs(z) <= 12 + margin ? { id: 1, y: 0 } : null,
  } as unknown as ClientWorld;
  const camera = { x: 0, y: 60, z: 80 };
  const behind = { x: 0, y: 0, z: -20 };

  it('is not the street behind a tower', () => {
    expect(inSight(world, () => 95, camera, behind)).toBe(false);
  });

  it('is the street in front of it, beside it, and past a cottage or a tall one’s garden', () => {
    expect(inSight(world, () => 95, camera, { x: 0, y: 0, z: 20 })).toBe(true);
    expect(inSight(world, () => 95, camera, { x: 60, y: 0, z: -20 })).toBe(true);
    expect(inSight(world, () => 8, camera, behind)).toBe(true);
    // (Over the roof of something of middling height.)
    expect(inSight(world, () => 14, { ...camera, y: 140 }, { ...behind, z: -40 })).toBe(true);
  });
});
