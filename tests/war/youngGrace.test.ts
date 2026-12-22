import { describe, expect, it } from 'vitest';
import { DIPLOMACY } from '../../src/data/diplomacy';
import type { Sim } from '../../src/sim/sim';
import { diplomacyMonth, underGrace } from '../../src/sim/systems/diplomacy';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { newSim } from '../helpers';

/**
 * A young city's first war (the owner's yes, December 2026): an aggressive neighbour declared total war on
 * a city of a year and a bit, held its HQ for two days and had it for a vassal. Until a city has 3,000
 * residents and two years behind it a computer neighbour declares only a war that a treaty ends.
 */

/** The scale of every war the neighbours declare in 40 rounds of their moves, the city's age and size held. */
function declared(months: number, population: number, setUp?: (sim: Sim) => void): Set<string> {
  const sim = newSim({ rivals: true, disasters: false });
  sim.advance(TICKS_PER_MONTH);
  const s = sim.state;
  for (const n of s.region.neighbours)
    if (n.rival) {
      n.rival.personality = 'aggressive';
      n.rival.relation = -80;
      n.rival.forces = 400;
      n.rival.allies = [];
    }
  s.tick = months * TICKS_PER_MONTH;
  s.totals.population = population;
  setUp?.(sim);
  const seen = new Set<string>();
  for (let k = 0; k < 40; k++) {
    diplomacyMonth(sim);
    for (const w of s.war!.diplomacy!.wars) seen.add(w.scale);
    s.war!.diplomacy!.wars = [];
    delete s.war!.diplomacy!.ended;
  }
  return seen;
}

describe('a young city’s first war', () => {
  it('is never a total one: under two years a neighbour declares only a war a treaty ends', () => {
    expect(DIPLOMACY.grace).toEqual({ population: 3_000, months: 24 });
    expect([...declared(13, 6_000)]).toEqual(['war']);
    expect([...declared(23, 6_000)]).toEqual(['war']);
  });

  it('from two years and 3,000 residents a much stronger neighbour declares total war, as before', () => {
    expect([...declared(24, 3_000)]).toEqual(['total']);
    expect([...declared(60, 20_000)]).toEqual(['total']);
  });

  it('a rising vassal of a small city wants its freedom, not its HQ', () => {
    const rise = (sim: Sim) => {
      for (const n of sim.state.region.neighbours) if (n.rival) n.rival.vassal = { since: 0 };
    };
    expect([...declared(30, 2_000, rise)]).toEqual(['war']);
    expect([...declared(30, 6_000, rise)]).toEqual(['total']);
  });

  it('doesn’t shield a city that has fired the atom bomb', () => {
    const sim = newSim({ rivals: true });
    sim.advance(TICKS_PER_MONTH);
    expect(underGrace(sim)).toBe(true);
    sim.state.war!.diplomacy!.pariah = { since: sim.state.tick, fired: 1 } as never;
    expect(underGrace(sim)).toBe(false);
  });
});
