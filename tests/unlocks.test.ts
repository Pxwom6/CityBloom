import { describe, expect, it } from 'vitest';
import { unlocksAt } from '../src/data/unlocks';
import { DENSITY_UNLOCK_POPULATION } from '../src/data/buildings';
import { ROAD_TYPES } from '../src/data/roads';
import { LOAN_OPTIONS } from '../src/data/economy';
import { POLICIES } from '../src/data/policies';
import { CIVIC } from '../src/data/civic';
import { MATCH } from '../src/data/match';
import { isOpen, opensAt } from '../src/client/opensAt';
import { ClientWorld } from '../src/client/world';
import { Sim } from '../src/sim/sim';
import { civicTip } from '../src/ui/choice';

/** What the denser buildings are called: they grow by themselves, there is no zone of theirs to pick. */
const MEDIUM = 'Bigger buildings along streets and avenues';
const TALL = 'Tall buildings along avenues and boulevards';

describe('unlocksAt', () => {
  it('lists only zero-population modules and policies at population 0', () => {
    const list = unlocksAt(0);
    expect(list).not.toContain(MEDIUM);
    expect(list).not.toContain(TALL);
    for (const label of list) expect(label).toMatch(/ \((module|policy)\)$/);
    expect(list).toContain('Extra truck (module)');
  });

  it('unlocks medium density at its population', () => {
    const list = unlocksAt(DENSITY_UNLOCK_POPULATION[1]);
    expect(list).toContain(MEDIUM);
    expect(list).not.toContain(TALL);
  });

  it('unlocks high density at its population', () => {
    const list = unlocksAt(DENSITY_UNLOCK_POPULATION[2]);
    expect(list).toContain(TALL);
    expect(list).not.toContain(MEDIUM);
  });

  it('promises no zone the zone tool does not have, and the roads it names do allow the buildings', () => {
    for (const n of Object.values(DENSITY_UNLOCK_POPULATION))
      for (const label of unlocksAt(n)) expect(label).not.toMatch(/zones$/);
    for (const id of ['street', 'avenue'] as const)
      expect(ROAD_TYPES[id].maxDensity, id).toBeGreaterThanOrEqual(1);
    for (const id of ['avenue', 'boulevard'] as const) expect(ROAD_TYPES[id].maxDensity, id).toBe(2);
    expect(ROAD_TYPES.street.maxDensity).toBe(1);
  });

  it('unlocks nothing between milestones', () => {
    expect(unlocksAt(1234)).toEqual([]);
    expect(unlocksAt(DENSITY_UNLOCK_POPULATION[1] + 1)).toEqual([]);
  });
});

/** In a quick match (M43) everything opens at half its population, and the page kept its padlocks to the full one. */
describe('what the page keeps locked', () => {
  const needs = [
    ...LOAN_OPTIONS.map((o) => o.unlockPopulation),
    ...POLICIES.map((p) => p.unlockPopulation),
    ...['library', 'plaza', 'busdepot'].map((id) => CIVIC.get(id)!.unlockPopulation),
  ];
  /** A new city on the page, once it has had `peak` residents. */
  const city = (options: Parameters<typeof Sim.create>[0], peak: number) => {
    const sim = Sim.create({ seed: 'half', preset: 'river', ...options });
    sim.state.progress.peak = peak;
    return { sim, world: new ClientWorld(structuredClone(sim.snapshot())) };
  };

  it.each([
    ['an ordinary city', {}],
    ['a quick match', { match: { ...MATCH.fastStart } }],
    ['a sandbox', { sandbox: true }],
  ])('is what the sim would refuse, in %s', (_, options) => {
    for (const peak of [0, 399, 400, 799, 800, 5_000]) {
      const { sim, world } = city(options, peak);
      for (const need of needs) expect(isOpen(world, need), `${need} at ${peak}`).toBe(sim.isUnlocked(need));
    }
  });

  it('says the figure it really opens at', () => {
    const library = CIVIC.get('library')!;
    const says = (options: Parameters<typeof Sim.create>[0]) =>
      civicTip(city(options, 0).world, library, true).unlock;
    expect(library.unlockPopulation).toBe(800);
    expect(says({})).toBe('Unlocks at 800 residents');
    expect(says({ match: { ...MATCH.fastStart } })).toBe('Unlocks at 400 residents');
    expect(opensAt(city({ sandbox: true }, 0).world, 800)).toBe(0);
  });
});
