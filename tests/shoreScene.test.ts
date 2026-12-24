import { describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { GRID_CELL, GRID_RES } from '../src/data/world';
import { layBeach, sandRun } from '../src/render/beachScene';
import { levelFor } from '../src/render/ferryRun';
import { beachFoul } from '../src/render/waterLife';
import { worldOf } from './drawn';
import { newSim } from './helpers';
import type { Sim } from '../src/sim/sim';

/** The shore as it is drawn (City Life): what a stranger looking at the islands would think odd. */

function painted(sim: Sim): ReturnType<typeof worldOf> {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  // (All along the main island's north shore.)
  for (let x = 200; x < 1800; x += 80) {
    let z = 1000;
    while (z > 300 && sim.terrain.heightAt(x, z) > 0.6) z -= 8;
    sim.dispatch({ type: 'paintBeach', on: true, area: { kind: 'brush', points: [{ x, z }], radius: 48 } });
  }
  return worldOf(sim);
}

describe('a beach on the islands', () => {
  const world = painted(newSim({ seed: 'sandy1', preset: 'islands' }));
  const cells = layBeach(world);
  const h = (x: number, z: number) => world.ground.h(x, z);

  it('fills its sand down to the sea, however far the flats run out', () => {
    expect(cells.length).toBeGreaterThan(30);
    // (The flats that lay dry below the shore line went on for 60 m; what is left runs a cell's width and more.)
    const wide = cells.filter((c) => sandRun(h, c.x, c.z) > 18);
    expect(wide.length).toBeGreaterThan(5);
    let near = 0;
    for (const c of wide) {
      const run = sandRun(h, c.x, c.z);
      const sand = c.things.filter((t) => t.kind !== 'swimmer' && t.kind !== 'ring');
      // Somebody is out in the seaward half, not all of them against the grass.
      if (sand.some((t) => Math.hypot(t.x - c.x, t.z - c.z) > run / 2)) near++;
    }
    expect(near / wide.length).toBeGreaterThan(0.7);
  });

  it('puts nobody on the sand in the sea, or above it', () => {
    for (const c of cells)
      for (const t of c.things) {
        if (t.kind === 'swimmer' || t.kind === 'ring') expect(h(t.x, t.z)).toBeLessThan(-0.5);
        else {
          expect(t.y).toBe(h(t.x, t.z));
          // (A towel or a child is a couple of metres from its parasol, which stands on dry sand.)
          expect(t.y).toBeGreaterThan(t.kind === 'parasol' || t.kind === 'hut' ? 0.16 : -0.1);
        }
      }
  });

  it('can be clicked on all of it, down to the sea', () => {
    let far = 0;
    for (const c of cells) {
      expect(world.beachAt(c.x, c.z)).not.toBeNull();
      for (const t of c.things) {
        if (t.kind !== 'parasol' || t.y <= 0 || t.y > 0.6) continue;
        expect(world.beachAt(t.x, t.z)).not.toBeNull();
        far++;
      }
    }
    expect(far).toBeGreaterThan(20);
    // Not the sea off it, nor sand nobody laid.
    const c = cells.find((o) => sandRun(h, o.x, o.z) > 0)!;
    let d = 0;
    while (h(c.x, c.z - d) > -1 && d < 400) d += 4;
    expect(world.beachAt(c.x, c.z - d)).toBeNull();
    expect(worldOf(newSim({ seed: 'sandy1', preset: 'islands' })).beachAt(c.x, c.z)).toBeNull();
  });

  it('has no hut inside another', () => {
    const huts = cells.flatMap((c) => c.things.filter((t) => t.kind === 'hut'));
    expect(huts.length).toBeGreaterThan(20);
    for (let i = 0; i < huts.length; i++)
      for (let j = 0; j < i; j++)
        expect(Math.hypot(huts[i]!.x - huts[j]!.x, huts[i]!.z - huts[j]!.z)).toBeGreaterThan(3.3);
  });
});

describe('a beach on a coast', () => {
  it('is a cell wide, as its sand is', () => {
    const sim = newSim({ seed: 'port', preset: 'coast' });
    const h = (x: number, z: number) => sim.terrain.heightAt(x, z);
    let shore = 0;
    for (let k = 0; k < GRID_RES * GRID_RES; k++) {
      const x = ((k % GRID_RES) + 0.5) * GRID_CELL;
      const z = (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL;
      const y = h(x, z);
      if (y < 0.6 || y > 2) continue;
      const run = sandRun(h, x, z);
      if (!run) continue;
      shore++;
      expect(run).toBeLessThan(26);
    }
    expect(shore).toBeGreaterThan(5);
  });
});

describe('dirty water', () => {
  it('empties the whole beach once half of it is closed, until no more than a fifth is', () => {
    const beach = (open: number, dirty: number, built = 0) =>
      Uint8Array.from([
        0,
        ...Array<number>(open).fill(1),
        ...Array<number>(dirty).fill(2),
        ...Array<number>(built).fill(3),
      ]);
    expect(beachFoul(null, false)).toBe(false);
    expect(beachFoul(beach(6, 4), false)).toBe(false);
    expect(beachFoul(beach(8, 20), false)).toBe(true);
    // (What is built over is neither.)
    expect(beachFoul(beach(5, 5, 9), false)).toBe(true);
    expect(beachFoul(beach(7, 3), true)).toBe(true);
    expect(beachFoul(beach(8, 2), true)).toBe(false);
  });
});

describe('a gangway', () => {
  /** Its planks' height `d` metres out. */
  const planks = (flat: number, y: number, to: number, long: number) => (d: number) =>
    d <= flat ? y : y + ((to - y) * (d - flat)) / (long - flat);

  it('slopes from the deck where the ground falls away at once', () => {
    expect(levelFor((d) => 2.5 - d * 0.4, 2.6, 0.74, 18)).toBe(0);
  });

  it('runs level over a bank before it goes down, and never through the ground', () => {
    // (Port Sandy's pier: 6 m of level ground behind its deck, then the beach.)
    const bank = (d: number) => (d < 6 ? 3 : Math.max(-4, 3 - (d - 6) * 0.36));
    const flat = levelFor(bank, 3.06, 0.74, 20);
    expect(flat).toBeGreaterThan(0);
    const y = planks(flat, 3.06, 0.74, 20);
    for (let d = 0; d <= 20; d += 0.5) expect(y(d)).toBeGreaterThan(bank(d));
  });

  it('still comes down to the stage where the bank runs all the way out', () => {
    expect(levelFor(() => 3, 3.06, 0.74, 20)).toBe(16);
    expect(CIVIC.has('ferrypier')).toBe(true);
  });
});
