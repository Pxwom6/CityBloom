import { describe, expect, it } from 'vitest';
import { STICKER_FACTS } from '../src/data/stickers';
import type { HomeFacts } from '../src/sim/systems/homeFacts';
import type { StickerFacts } from '../src/sim/systems/stickerFacts';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, newSim, placeAlong, serveTown } from './helpers';

/** What City Life's page asks of the sim (the `home` and `stickers` queries): answers, never changes. */
describe('City Life’s questions', () => {
  it('a home says how many live, work and learn there; a shop, or no building, is nobody’s home', () => {
    const sim = newSim({ disasters: false });
    const { streets } = buildTown(sim);
    serveTown(sim);
    placeAlong(sim, 'park_small', streets[0]!);
    sim.advance(2 * TICKS_PER_MONTH);
    const before = sim.hash();
    const home = [...sim.state.buildings.values()].find((b) => b.zone === 1 && b.pop > 0)!;
    const f = sim.query({ type: 'home', id: home.id }) as HomeFacts;
    expect(f).toMatchObject({ id: home.id, born: home.born, lived: true, pop: home.pop });
    expect(f.workers).toBeLessThanOrEqual(f.pop);
    expect(f.employed).toBeLessThanOrEqual(f.workers);
    expect(f.seats).toHaveLength(3);
    expect(f.factors.length).toBeGreaterThan(0);
    const shop = [...sim.state.buildings.values()].find((b) => b.zone === 2)!;
    expect(sim.query({ type: 'home', id: shop.id })).toBeNull();
    expect(sim.query({ type: 'home', id: 999_999 })).toBeNull();

    const facts = sim.query({ type: 'stickers' }) as StickerFacts;
    expect(Object.keys(facts).sort()).toEqual([...STICKER_FACTS].sort());
    // (The town's own park, and the one placed here.)
    expect(facts.parks).toBe([...sim.state.civics.values()].filter((c) => c.def === 'park_small').length);
    expect(facts.parks).toBeGreaterThan(0);
    for (const v of Object.values(facts)) expect(Number.isFinite(v)).toBe(true);
    expect(sim.hash()).toBe(before);
  });
});
