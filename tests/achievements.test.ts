import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../src/data/achievements';
import { challengeFor, challengeOptions, LANDS_WEEK } from '../src/data/challenges';
import { CHALLENGE_TOWN } from '../src/sim/runReplay';
import { Sim } from '../src/sim/sim';
import { progressHour } from '../src/sim/systems/progress';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { BState } from '../src/sim/world/buildings';
import type { Civic } from '../src/sim/world/civic';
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
});

describe('what counts towards one', () => {
  const inWeek = (week: number) => Sim.create(challengeOptions(challengeFor(week), CHALLENGE_TOWN));
  /** Does a city of 2,500 with these buildings win it (a star: one still being built)? */
  function wins(id: string, defs: string[], sim = newSim({ disasters: false })): boolean {
    defs.forEach((name, k) => {
      const building = name.endsWith('*') ? { build: { stage: 0, months: 0, waiting: false } } : {};
      const c = { id: 9_000 + k, def: name.replace('*', ''), ...building };
      sim.state.civics.set(c.id, c as Civic);
    });
    sim.state.totals.population = 2_500;
    progressHour(sim);
    return sim.state.progress.achievements[id] !== undefined;
  }

  it('the solar tower is sun, and a plant that is still being built powers nobody yet', () => {
    expect(wins('greenGrid', ['wind', 'solar'])).toBe(true);
    expect(wins('greenGrid', ['wind', 'helioarray'])).toBe(true);
    expect(wins('greenGrid', ['wind', 'helioarray*'])).toBe(true);
    expect(wins('greenGrid', ['helioarray*'])).toBe(false);
    expect(wins('greenGrid', ['wind', 'coal'])).toBe(false);
    // (The runs of a challenge from before City Life are played again by the rule they were played to.)
    expect(wins('greenGrid', ['wind', 'helioarray'], inWeek(LANDS_WEEK - 1))).toBe(false);
    expect(wins('greenGrid', ['wind', 'helioarray'], inWeek(LANDS_WEEK))).toBe(true);
  });

  it('a big project is a landmark once it is finished', () => {
    const marks = ['clocktower', 'convention', 'gardenexpo'];
    expect(wins('skyline', marks)).toBe(true);
    const begun = ['clocktower', 'convention*', 'gardenexpo*'];
    expect(wins('skyline', begun)).toBe(false);
    expect(wins('skyline', begun, inWeek(LANDS_WEEK - 1))).toBe(true);
  });
});
