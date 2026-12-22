import { describe, expect, it } from 'vitest';
import { unlocksAt } from '../src/data/unlocks';
import { DENSITY_UNLOCK_POPULATION } from '../src/data/buildings';
import { ROAD_TYPES } from '../src/data/roads';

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
