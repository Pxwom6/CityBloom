import { describe, expect, it } from 'vitest';
import { BEACH } from '../src/data/waterLife';
import { GRID_CELL, GRID_RES } from '../src/data/world';
import { ledgerLabel } from '../src/data/economy';
import { checkInvariants } from '../src/sim/invariants';
import type { Command } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { ferryLines, ferryPiers } from '../src/sim/systems/ferries';
import { monthlyRates } from '../src/sim/systems/economy';
import { beachCells, sandyCell, type WaterReport } from '../src/sim/systems/waterLeisure';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { sandyRun } from './lockstep/waterSection';
import { newSim } from './helpers';

/** Life on the water (City Life, feature 4): the foundation, that the feature's own tests join. */

function shoreTown(): { sim: Sim; shore: { x: number; z: number }[] } {
  const sim = newSim({ seed: 'port', preset: 'coast', disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  return { sim, shore: sandyRun(sim) };
}
const paint = (points: { x: number; z: number }[], on = true, radius = 20, stroke?: number): Command => ({
  type: 'paintBeach',
  on,
  area: { kind: 'brush', points, radius },
  ...(stroke !== undefined ? { stroke } : {}),
});

describe('the beach', () => {
  it('is painted on the sand the brush covers, paid for by the cell, and shown to the page', () => {
    const { sim, shore } = shoreTown();
    sim.collectFrame();
    const before = sim.state.treasury;
    const asked = sim.preview(paint(shore));
    expect('beach' in sim.state).toBe(false);
    const r = sim.dispatch(paint(shore));
    expect(r).toEqual(asked);
    const n = beachCells(sim.state.beach);
    expect(n).toBeGreaterThan(5);
    expect(r).toMatchObject({ ok: true, cost: n * BEACH.cost, info: { cells: n } });
    expect(sim.state.treasury).toBe(before - n * BEACH.cost);
    expect(sim.state.economy.month.beaches).toBe(-n * BEACH.cost);
    for (let k = 0; k < GRID_RES * GRID_RES; k++)
      if (sim.state.beach![k]) expect(sandyCell(sim, k)).toBe(true);
    checkInvariants(sim);
    const frame = sim.collectFrame();
    expect(frame.beach).toEqual(sim.state.beach);
    expect(frame.beach).not.toBe(sim.state.beach);
    expect(sim.collectFrame().beach).toBeUndefined();
    expect(sim.snapshot().beach).toEqual(sim.state.beach);
    expect(sim.dispatch(paint(shore))).toMatchObject({ ok: false, reason: 'Already a beach' });
    expect((sim.query({ type: 'water' }) as WaterReport).beach).toBe(n);
  });

  it('goes only where there is sand by the water, once the town is big enough, with the money for it', () => {
    const { sim, shore } = shoreTown();
    expect(sim.dispatch(paint([{ x: 300, z: 1000 }]))).toMatchObject({
      ok: false,
      reason: 'A beach needs low ground along the water',
    });
    for (const radius of [0, 5, 81, NaN])
      expect(sim.dispatch(paint(shore, true, radius))).toMatchObject({ ok: false, reason: 'Invalid brush' });
    expect(sim.dispatch(paint(shore, false))).toMatchObject({ ok: false, reason: 'No beach here' });
    const village = newSim({ seed: 'port', preset: 'coast' });
    expect(village.dispatch(paint(shore))).toMatchObject({ ok: false, reason: 'Unlocks at 800 residents' });
    sim.state.treasury = 10;
    sim.state.economy.monthStartTreasury = 10;
    sim.state.economy.month = {};
    expect(sim.dispatch(paint(shore))).toMatchObject({ ok: false, reason: 'Not enough money' });
    expect('beach' in sim.state).toBe(false);
  });

  it('is undone cell by cell, a drag in one step, down to no beach at all', () => {
    const { sim, shore } = shoreTown();
    const before = sim.hash();
    const [a, b] = shore as [{ x: number; z: number }, { x: number; z: number }];
    const mid = { x: a.x, z: (a.z + b.z) / 2 };
    expect(sim.dispatch(paint([a, mid], true, 20, 1)).ok).toBe(true);
    expect(sim.dispatch(paint([mid, b], true, 20, 1)).ok).toBe(true);
    const whole = sim.state.beach!.slice();
    expect(sim.history.undo).toHaveLength(1);
    expect(sim.stats().undoLabel).toBe('beach');
    sim.collectFrame();
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect('beach' in sim.state).toBe(false);
    expect(sim.hash()).toBe(before);
    expect(sim.collectFrame().beach).toBeNull();
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(sim.state.beach).toEqual(whole);
    // Taking up the last of it leaves no key either, and undoing that brings it back.
    expect(sim.dispatch(paint(shore, false, BEACH.brush.max)).ok).toBe(true);
    expect('beach' in sim.state).toBe(false);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.beach).toEqual(whole);
    checkInvariants(sim);
  });

  it('undoing one player’s strip leaves another’s sand alone', () => {
    const { sim, shore } = shoreTown();
    const [a, b] = shore as [{ x: number; z: number }, { x: number; z: number }];
    sim.dispatch(paint([a]), 1);
    const first = beachCells(sim.state.beach);
    sim.dispatch(paint([b]), 2);
    const both = beachCells(sim.state.beach);
    expect(sim.dispatch({ type: 'undo' }, 1).ok).toBe(true);
    expect(beachCells(sim.state.beach)).toBe(both - first);
    const at = Math.floor(b.z / GRID_CELL) * GRID_RES + Math.floor(b.x / GRID_CELL);
    expect(sim.state.beach![at]).toBe(1);
  });

  it('is kept up month by month at the parks’ funding', () => {
    const { sim, shore } = shoreTown();
    expect(monthlyRates(sim).beaches).toBeUndefined();
    sim.dispatch(paint(shore));
    const n = beachCells(sim.state.beach);
    expect(monthlyRates(sim).beaches).toBeCloseTo(-n * BEACH.upkeep * sim.upkeepScale(), 6);
    sim.dispatch({ type: 'setFunding', dept: 'parks', pct: 50 });
    expect(monthlyRates(sim).beaches).toBeCloseTo((-n * BEACH.upkeep * sim.upkeepScale()) / 2, 6);
    expect(ledgerLabel('beaches')).toBe('Beaches');
    sim.advance(TICKS_PER_MONTH);
    checkInvariants(sim);
  });
});

describe('ferries', () => {
  it('a city without piers has none, and asks nothing of its lines', () => {
    const { sim } = shoreTown();
    expect(ferryPiers(sim)).toEqual([]);
    expect(ferryLines(sim)).toEqual([]);
    expect(sim.query({ type: 'water' })).toEqual({
      piers: 0,
      lines: 0,
      riders: 0,
      beach: 0,
      marinas: 0,
      fishingPiers: 0,
    });
  });
});
