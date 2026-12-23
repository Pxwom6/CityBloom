import { describe, expect, it } from 'vitest';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { desertTown, seasideTown } from './seasideTown';

/**
 * The towns City Life's playthrough is played in (`e2e/life-finale.spec.ts`, ten minutes and by hand): if a change
 * to the sim or the maps leaves either unfit for it, this says so in ten seconds.
 */
describe('the playthrough’s towns', () => {
  it('a bay with a beach, a ground, a ferry, and thousands of people on both sides of the water', () => {
    const t = seasideTown();
    for (const def of ['plaza', 'stadium', 'marina', 'fishingpier'])
      expect(
        t.laid.later.some((c) => c.type === 'placeBuilding' && c.def === def),
        def,
      ).toBe(true);
    expect(t.over).toBeGreaterThan(150);
    const beach = t.sim.dispatch({
      type: 'paintBeach',
      on: true,
      area: { kind: 'brush', points: t.sand, radius: 24 },
    });
    expect(beach.ok && (beach.info as { cells: number }).cells).toBeGreaterThan(20);
    t.sim.advance(6 * TICKS_PER_MONTH);
    expect(t.sim.state.totals.population).toBeGreaterThan(6_000);
    expect(t.figures().pop).toBeGreaterThan(1_500);
  });

  it('a desert town big enough for a flood to be told of, in three months', () => {
    const { sim } = desertTown();
    sim.advance(3 * TICKS_PER_MONTH);
    expect(sim.state.totals.population).toBeGreaterThan(1_500);
  });
});
