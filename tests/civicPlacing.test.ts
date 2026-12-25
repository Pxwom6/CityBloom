import { describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { SHORE_HEIGHT } from '../src/data/world';
import type { Sim } from '../src/sim/sim';
import { connectPoint, newSim, road, roadsidePose } from './helpers';

/** Where a civic building may stand, and which road it faces (`checkPlacement`, `findAccess`). */

const open = (seed: string): Sim => {
  const sim = newSim({ seed, preset: 'river', sandbox: true, disasters: false });
  sim.testMode = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  return sim;
};

describe('an airport by a river', () => {
  it('stands on dry land all over, not only at its corners', () => {
    const sim = open('a');
    const [seg] = road(sim, [
      { x: 1323, z: 434 },
      { x: 1172, z: 438 },
    ]).created!;
    const { w, d } = CIVIC.get('airport')!;
    const wet = (p: { x: number; z: number; angle: number }, u: number, v: number) => {
      const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)];
      const [x, z] = [u * w * 0.5, v * d * 0.5];
      return sim.terrain.heightAt(p.x + x * c - z * s, p.z + x * s + z * c) < SHORE_HEIGHT;
    };
    const share = (n: number) => Array.from({ length: 2 * n + 1 }, (_, k) => k / n - 1);
    const all = (p: { x: number; z: number; angle: number }, across: number[], back: number[]) =>
      across.some((u) => back.some((v) => wet(p, u, v)));
    const seen = { astride: 0, dry: 0 };
    for (let s = 0; s <= 150; s += 5)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim, seg!, s, side, d);
        const r = sim.preview({ type: 'placeBuilding', def: 'airport', ...pose });
        if (r.ok) {
          expect(all(pose, share(15), share(6)), `${s} ${side}`).toBe(false);
          seen.dry++;
        } else if (!all(pose, [-1, 0, 1], [-1, 0, 1]) && all(pose, share(15), share(6))) {
          // The river runs in on one side of it and out on the other, between its corners and its middle.
          expect(r.reason).toBe("Can't build on water");
          seen.astride++;
        }
      }
    expect(seen.astride).toBeGreaterThan(0);
  });

  it('is still built on the meadow', () => {
    const sim = open('a');
    const c = connectPoint(sim);
    const [seg] = road(sim, [c, { x: c.x + 700, z: c.z }], 'avenue').created!;
    const { d } = CIVIC.get('airport')!;
    const poses = [...Array(20).keys()].flatMap((k) =>
      ([1, -1] as const).map((side) => roadsidePose(sim, seg!, 160 + k * 20, side, d)),
    );
    expect(poses.some((pose) => sim.preview({ type: 'placeBuilding', def: 'airport', ...pose }).ok)).toBe(
      true,
    );
  });
});
