import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/data/achievements';
import type { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { BState } from '../src/sim/world/buildings';
import { buildTown, newSim } from './helpers';

describe('achievements', () => {
  it('has unique ids', () => {
    const ids = ACHIEVEMENTS.map((a) => a.id);
    expect(ACHIEVEMENTS.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every achievement a name and a blurb', () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.name.trim(), a.id).not.toBe('');
      expect(a.blurb.trim(), a.id).not.toBe('');
    }
  });

  it('checks every achievement in progress.ts', () => {
    const source = readFileSync('src/sim/systems/progress.ts', 'utf8');
    for (const a of ACHIEVEMENTS) {
      expect(source, a.id).toMatch(new RegExp(`^\\s*${a.id}: \\(sim\\) =>`, 'm'));
    }
  });
});

/** Time passes as it does with a page looking on: it takes the city's events with every tick. */
function watched(sim: Sim, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    sim.step();
    sim.collectFrame();
  }
}

describe('what happened between two hours', () => {
  function flattened(look: (sim: Sim, ticks: number) => void): Sim {
    const sim = newSim({ seed: 'citybloom' });
    buildTown(sim);
    look(sim, 3 * TICKS_PER_MONTH);
    const homes = [...sim.state.buildings.values()];
    const at = {
      x: homes.reduce((n, b) => n + b.x, 0) / homes.length,
      z: homes.reduce((n, b) => n + b.z, 0) / homes.length,
    };
    const r = sim.dispatch({ type: 'disaster', kind: 'earthquake', at, size: 7.5 });
    expect(r.ok).toBe(true);
    look(sim, 2 * TICKS_PER_HOUR);
    expect(homes.filter((b) => b.state === BState.Rubble).length).toBeGreaterThanOrEqual(10);
    return sim;
  }

  it('sets a comeback to make after a disaster, whether or not a page is watching', () => {
    const alone = flattened((sim, ticks) => sim.advance(ticks));
    const seen = flattened(watched);
    expect(alone.state.progress.recoverTo).toBeGreaterThan(0);
    expect(seen.state.progress.recoverTo).toBe(alone.state.progress.recoverTo);
    expect(seen.hash()).toBe(alone.hash());
  });

  it('wins Debt free for a loan the player pays off early', () => {
    const sim = newSim({ seed: 'citybloom' });
    sim.advance(100);
    expect(sim.dispatch({ type: 'takeLoan', amount: 25_000 }).ok).toBe(true);
    const id = sim.state.economy.loans[0]!.id;
    watched(sim, 2 * TICKS_PER_HOUR);
    expect(sim.state.progress.achievements.debtFree).toBeUndefined();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000 });
    expect(sim.dispatch({ type: 'repayLoan', id }).ok).toBe(true);
    expect(sim.state.progress.achievements.debtFree).toBe(sim.tick);
  });
});
