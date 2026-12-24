import { describe, expect, it } from 'vitest';
import type { BuildingDetails } from '../src/sim/protocol';
import type { Sim } from '../src/sim/sim';
import type { Advice } from '../src/sim/systems/advisors';
import type { DistrictReport } from '../src/sim/systems/economy';
import type { HomeFacts } from '../src/sim/systems/homeFacts';
import type { Thought } from '../src/sim/systems/thoughts';
import { HOURLY_AT, MATCH_SLICES, TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { BState } from '../src/sim/world/buildings';
import { buildTown, newSim, serveTown } from './helpers';

/**
 * A round of matching people to work and shops clears everybody's place and fills them again over four ticks,
 * every other hour. Whatever a player asks in the middle of one (paused there, it stands) is answered with the
 * figures from before it: the inspector had jobless homes and empty works, a diary kept "laid off" for good,
 * and a promise to cut commutes was measured by a half-counted one.
 */
function town(): Sim {
  const sim = newSim({ disasters: false });
  buildTown(sim);
  serveTown(sim);
  sim.advance(TICKS_PER_MONTH * 2);
  return sim;
}

/** On to `minute` of an hour with a round in it. */
function to(sim: Sim, minute: number): void {
  while (
    sim.tick % TICKS_PER_HOUR !== minute ||
    Math.floor(sim.tick / TICKS_PER_HOUR) % 2 ||
    (sim.tick + TICKS_PER_HOUR) % TICKS_PER_MONTH < 2 * TICKS_PER_HOUR
  )
    sim.advance(1);
}

describe('a question asked in the middle of a matching round', () => {
  it('is answered as it was a minute before', () => {
    const sim = town();
    to(sim, HOURLY_AT.matcher - 1);
    const all = [...sim.state.buildings.values()].filter((b) => b.state === BState.Active && b.pop > 0);
    const homes = all.filter((b) => b.zone === 1 && b.employed > 0).slice(0, 12);
    const works = all.filter((b) => b.zone !== 1).slice(0, 12);
    expect(homes.length).toBe(12);
    expect(works.length).toBe(12);
    const details = (id: number) => sim.query({ type: 'building', id }) as BuildingDetails;
    const about = /job|commute|shops|staffed|workers|customers/i;
    const asked = () => ({
      homes: homes.map((b) => {
        const d = details(b.id);
        const h = sim.query({ type: 'home', id: b.id }) as HomeFacts;
        return {
          inspector: [d.employed, d.commute, d.shop, d.toRegion],
          diary: [h.workers, h.employed, h.commute, h.toRegion],
          mood: [...d.factors, ...h.factors].filter((f) => about.test(f.label)),
        };
      }),
      works: works.map((b) => {
        const d = details(b.id);
        return { is: [d.pop, d.shop, d.fromRegion], mood: d.factors.filter((f) => about.test(f.label)) };
      }),
      jobs: (sim.query({ type: 'districts' }) as DistrictReport[]).map((d) => d.jobs),
      payers: sim.budget().payers.I,
      commute: sim.stats(true).avgCommute,
    });
    const taxes = () =>
      (sim.query({ type: 'districts' }) as DistrictReport[]).reduce((n, d) => n + d.taxes, 0);
    const finance = () =>
      (sim.query({ type: 'advisors' }) as Advice[]).find((a) => /balance|than we earn/.test(a.title))!.text;
    const glum = () =>
      (sim.query({ type: 'thoughts', count: 1000 }) as Thought[]).filter((t) =>
        /work\.|rejection|dead around|empty all day|anyone to hire|had the staff/.test(t.text),
      ).length;
    const earned = () => Number(/[\d,]+/.exec(finance())![0].replace(/,/g, ''));
    const was = asked();
    const before = { taxes: taxes(), earned: earned(), glum: glum() };
    for (let k = 0; k < MATCH_SLICES - 1; k++) {
      sim.advance(1);
      // (The round is on: the town's own figures are from the middle of it.)
      expect(works.reduce((n, b) => n + b.pop, 0)).toBeLessThan(was.works.reduce((n, w) => n + w.is[0]!, 0));
      const hash = sim.hash();
      expect(asked(), `minute ${HOURLY_AT.matcher + k}`).toEqual(was);
      // (People go on moving in, on the first of these minutes.)
      expect(Math.abs(taxes() / before.taxes - 1)).toBeLessThan(0.05);
      expect(Math.abs(earned() - before.earned)).toBeLessThan(150);
      expect(glum()).toBeLessThanOrEqual(before.glum);
      expect(sim.hash()).toBe(hash);
    }
  });

  it('nor is a promise to cut commutes measured by a half-counted one', () => {
    const sim = town();
    const commute = () => {
      expect(sim.dispatch({ type: 'cheat', cheat: 'electionIn', months: 3 }).ok).toBe(true);
      expect(sim.dispatch({ type: 'promise', promise: 'commute', on: true }).ok).toBe(true);
      const made = sim.state.election.promises.find((p) => p.id === 'commute')!.baseline[0];
      expect(sim.dispatch({ type: 'promise', promise: 'commute', on: false }).ok).toBe(true);
      return made;
    };
    to(sim, HOURLY_AT.matcher - 1);
    const right = commute();
    expect(right).toBeGreaterThan(0);
    for (let k = 0; k < MATCH_SLICES - 1; k++) {
      sim.advance(1);
      expect(commute(), `minute ${HOURLY_AT.matcher + k}`).toBe(right);
    }
  });
});
