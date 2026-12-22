import { describe, expect, it } from 'vitest';
import { FESTIVAL, FESTIVALS } from '../src/data/festivals';
import { roomRefusal, type SharedRules } from '../src/sim/rules';
import { InvariantError, checkInvariants } from '../src/sim/invariants';
import type { Sim } from '../src/sim/sim';
import {
  festivalCrowd,
  festivalMood,
  festivalNow,
  festivalVisitors,
  nextOpening,
  type FestivalsReport,
} from '../src/sim/systems/festivals';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, TICKS_PER_YEAR, dateOf } from '../src/sim/time';
import { buildTown, newSim, placeAlong, serveTown } from './helpers';

/** Festivals and match days (City Life, feature 3): the foundation, that the feature's own tests join. */

function town(): { sim: Sim; park: number; small: number } {
  const sim = newSim({ disasters: false });
  const { streets } = buildTown(sim);
  serveTown(sim);
  const small = placeAlong(sim, 'park_small', streets[0]!);
  const park = placeAlong(sim, 'park_small', streets[2]!);
  return { sim, park, small };
}

describe('the calendar', () => {
  it('finds when each celebration opens next, this month or next year', () => {
    for (const def of FESTIVALS) {
      const month = def.month === 'founding' ? 2 : def.month;
      for (const tick of [0, 1, 5_000, 123_456, 7 * TICKS_PER_YEAR]) {
        const at = nextOpening(def, tick);
        const d = dateOf(at);
        expect(at, def.id).toBeGreaterThanOrEqual(tick);
        expect(at - tick, def.id).toBeLessThanOrEqual(TICKS_PER_YEAR);
        expect([d.month, d.hour, d.minute], def.id).toEqual([month, def.hour, 0]);
        // At the very minute it opens, and the minute after.
        expect(nextOpening(def, at)).toBe(at);
        expect(nextOpening(def, at + 1)).toBe(at + TICKS_PER_YEAR);
      }
    }
  });
});

describe('the mayor’s choice', () => {
  it('stands until changed, keeps its place, and taken back leaves the city as it was', () => {
    const { sim, park } = town();
    const before = sim.hash();
    expect(sim.dispatch({ type: 'setFestival', festival: 'harvest', size: 'small', at: park })).toMatchObject(
      {
        ok: true,
        info: { cost: FESTIVAL.get('harvest')!.shows.small.cost },
      },
    );
    // Bigger, where it was; then wherever is best.
    sim.dispatch({ type: 'setFestival', festival: 'harvest', size: 'big' });
    expect(sim.state.festivals!.choice.harvest).toEqual({ size: 'big', at: park });
    sim.dispatch({ type: 'setFestival', festival: 'harvest', size: 'big', at: null });
    expect(sim.state.festivals!.choice.harvest).toEqual({ size: 'big' });
    expect(sim.stats().festivals).toEqual({
      now: null,
      next: { id: 'harvest', size: 'big', at: nextOpening(FESTIVAL.get('harvest')!, sim.tick) },
    });
    sim.dispatch({ type: 'setFestival', festival: 'harvest', size: 'none' });
    expect(sim.state.festivals).toBeUndefined();
    expect(sim.hash()).toBe(before);
    // Nothing to do is no failure: the box was already unticked.
    expect(sim.dispatch({ type: 'setFestival', festival: 'lights', size: 'none' }).ok).toBe(true);
    expect(sim.hash()).toBe(before);
  });

  it('is refused for a place that isn’t an open park, and before the city is big enough', () => {
    const { sim } = town();
    const plant = [...sim.state.civics.values()].find((c) => c.def === 'coal')!;
    for (const at of [plant.id, 999_999])
      expect(sim.dispatch({ type: 'setFestival', festival: 'lights', size: 'small', at })).toMatchObject({
        ok: false,
        reason: 'A festival needs an open park or plaza',
      });
    const village = newSim();
    expect(village.dispatch({ type: 'setFestival', festival: 'lights', size: 'small' })).toMatchObject({
      ok: false,
      reason: 'Unlocks at 800 residents',
    });
    expect(village.state.festivals).toBeUndefined();
  });

  it('is asked of the city before it is chosen, with the places it may be held', () => {
    const { sim, park, small } = town();
    const r = sim.query({ type: 'festivals' }) as FestivalsReport;
    expect(r.calendar.map((c) => [c.id, c.size])).toEqual(FESTIVALS.map((f) => [f.id, 'none']));
    expect(r.calendar.every((c) => c.locked.big === null)).toBe(true);
    // The largest first; of parks alike, the oldest (the served town came with one of its own).
    const ids = r.places.map((p) => p.id);
    expect(ids.slice(-2)).toEqual([small, park]);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(r.season).toBeNull();
    expect(sim.state.festivals).toBeUndefined();
  });

  it('is a policy to a room: a player without policies can’t make it', () => {
    const rules: SharedRules = { perms: { 2: ['money'] }, host: 1, spendLimit: null };
    const cmd = { type: 'setFestival', festival: 'harvest', size: 'big' } as const;
    expect(roomRefusal(rules, 2, cmd)).toBe('The host hasn’t let you change policies'.replace('’', "'"));
    expect(roomRefusal({ ...rules, perms: { 2: ['policies'] } }, 2, cmd)).toBeNull();
  });
});

describe('what the city reads of a festival', () => {
  /** A festival put on by hand, as `festivalsHour` will open one. */
  function staged() {
    const { sim, park } = town();
    sim.advance(TICKS_PER_MONTH);
    sim.dispatch({ type: 'setFestival', festival: 'midsummer', size: 'big', at: park });
    const c = sim.state.civics.get(park)!;
    const show = FESTIVAL.get('midsummer')!.shows.big;
    sim.state.festivals!.now = {
      id: 'midsummer',
      size: 'big',
      civic: park,
      x: c.x,
      z: c.z,
      from: sim.tick,
      until: sim.tick + 9 * TICKS_PER_HOUR,
      visitors: show.visitors,
    };
    return { sim, park, show };
  }

  it('its visitors, its crowd on the roads and its neighbours’ good mood, only while it is on', () => {
    const { sim, park, show } = staged();
    checkInvariants(sim);
    expect(festivalNow(sim)?.id).toBe('midsummer');
    expect(sim.stats().festivals!.now).toMatchObject({ id: 'midsummer', civic: park });
    expect(festivalCrowd(sim)).toMatchObject({ trips: show.trips, civic: { id: park } });
    const near = [...sim.state.buildings.values()].find((b) => b.zone === 1 && b.pop > 0)!;
    expect(festivalMood(sim, near)).toBeGreaterThan(0);
    expect(festivalMood(sim, near)).toBeLessThanOrEqual(show.mood);
    // The day's visitors, and cars on the way in.
    const plain = sim.state.tourism.visitors;
    sim.advance(3 * TICKS_PER_HOUR);
    expect(sim.state.tourism.visitors).toBeGreaterThanOrEqual(plain + show.visitors);
    expect(sim.tripSamples.some((t) => t.purpose === 'event' && t.from === park)).toBe(true);
    sim.advance(7 * TICKS_PER_HOUR);
    expect(festivalNow(sim)).toBeNull();
    expect([festivalVisitors(sim), festivalCrowd(sim), festivalMood(sim, near)]).toEqual([0, null, 0]);
    expect(sim.state.tourism.visitors).toBe(plain);
  });

  it('a record that can’t be is caught', () => {
    const { sim } = staged();
    sim.state.festivals!.now!.until = sim.state.festivals!.now!.from;
    expect(() => checkInvariants(sim)).toThrow(InvariantError);
  });
});
