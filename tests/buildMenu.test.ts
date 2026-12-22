import { describe, expect, it } from 'vitest';
import { onBuildMenu } from '../src/client/buildMenu';
import { CIVIC, CIVIC_DEFS } from '../src/data/civic';
import type { RegionProjectState } from '../src/sim/systems/region';
import { newSim } from './helpers';

const sunfield = CIVIC.get('sunfield')!;
const project = (p: Partial<RegionProjectState>): RegionProjectState => ({
  mine: 400_000,
  total: 600_000,
  goal: 600_000,
  funded: true,
  host: true,
  built: false,
  power: 0,
  ...p,
});

describe('the build menu', () => {
  it('offers the region’s great work only to the city that is to build it', () => {
    const sim = newSim();
    // On its own (the $0 power plant beside the wind turbines that no spot would take).
    expect(onBuildMenu(sunfield, sim.stats())).toBe(false);
    const power = CIVIC_DEFS.filter((d) => d.category === 'power' && onBuildMenu(d, sim.stats()));
    expect(power.map((d) => d.id)).toContain('wind');
    // Locked for now, but on the row: it says when it unlocks.
    expect(power.map((d) => d.id)).toContain('solar');
    for (const d of power) expect(d.cost, d.id).toBeGreaterThan(0);

    sim.state.region.project = project({ funded: false, total: 100_000 });
    expect(onBuildMenu(sunfield, sim.stats())).toBe(false);
    sim.state.region.project = project({ host: false });
    expect(onBuildMenu(sunfield, sim.stats())).toBe(false);
    sim.state.region.project = project({});
    expect(onBuildMenu(sunfield, sim.stats())).toBe(true);
    sim.state.region.project = project({ built: true });
    expect(onBuildMenu(sunfield, sim.stats())).toBe(false);
  });

  it('keeps the rail link and the atom bomb’s buildings to the cities that can have them', () => {
    const stats = newSim().stats();
    for (const d of CIVIC_DEFS.filter((x) => x.railLink))
      expect(onBuildMenu(d, stats)).toBe(stats.railLinkOffered);
    for (const id of ['enrichment', 'atomsilo']) expect(onBuildMenu(CIVIC.get(id)!, stats), id).toBe(false);
  });
});
