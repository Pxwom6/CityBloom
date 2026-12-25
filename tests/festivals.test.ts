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
  festivalsHour,
  nextOpening,
  type FestivalsReport,
} from '../src/sim/systems/festivals';
import { HOURLY_AT, TICKS_PER_HOUR, TICKS_PER_MONTH, TICKS_PER_YEAR, dateOf } from '../src/sim/time';
import { lifeNotice } from '../src/client/lifeNotices';
import { FESTIVAL_DAY } from '../src/data/festivals';
import { Sim as SimClass, type SimEvent } from '../src/sim/sim';
import { startDisaster } from '../src/sim/systems/disasters';
import { happinessFactors } from '../src/sim/systems/happiness';
import { festivalCost, festivalRoom, festivalWeather } from '../src/sim/systems/festivals';
import { waitWords } from '../src/ui/Festivals';
import { GRID_CELL, GRID_RES } from '../src/data/world';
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

/** A spot on open water, for a flood. */
function wettest(sim: Sim): { x: number; z: number } {
  const k = sim.waterDist().indexOf(0);
  return { x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL };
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
      match: null,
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
    expect(roomRefusal(rules, 2, cmd)).toBe("The host hasn't let you choose the festivals");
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
    expect([festivalVisitors(sim), festivalCrowd(sim)]).toEqual([0, null]);
    // It is still talked about next day, less and less, and then it is over.
    const after = festivalMood(sim, near);
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(show.mood * FESTIVAL_DAY.glow.share);
    expect(happinessFactors(sim, near).map((f) => f.label)).toContain('Still talking about the festival');
    expect(sim.state.tourism.visitors).toBe(plain);
    sim.advance(FESTIVAL_DAY.glow.hours * TICKS_PER_HOUR);
    expect(festivalMood(sim, near)).toBe(0);
    expect(sim.state.festivals!.glow).toBeUndefined();
  });

  it('its good mood fades to the day after’s, with no hour between without either', () => {
    const { sim, show } = staged();
    const near = [...sim.state.buildings.values()].find((b) => b.zone === 1 && b.pop > 0)!;
    const on = festivalMood(sim, near);
    const { until } = sim.state.festivals!.now!;
    const seen = new Set<string>();
    while (sim.tick < until + 3 * TICKS_PER_HOUR) {
      sim.step();
      const mood = festivalMood(sim, near);
      if (sim.tick < until) expect(mood).toBe(on);
      else
        expect(mood, `${sim.tick - until} minutes after`).toBeGreaterThan(on * FESTIVAL_DAY.glow.share * 0.8);
      if (sim.tick >= until) expect(mood).toBeLessThanOrEqual(show.mood * FESTIVAL_DAY.glow.share);
      if (sim.tick >= until)
        for (const f of happinessFactors(sim, near)) if (/estival/.test(f.label)) seen.add(f.label);
    }
    expect([...seen]).toEqual(['Still talking about the festival']);
  });

  it('a record that can’t be is caught', () => {
    const { sim } = staged();
    sim.state.festivals!.now!.until = sim.state.festivals!.now!.from;
    expect(() => checkInvariants(sim)).toThrow(InvariantError);
  });
});

describe('a year of festivals', () => {
  /** Hour by hour for `months`, gathering what is announced. */
  function play(sim: Sim, months: number, each?: () => void): SimEvent[] {
    const out: SimEvent[] = [];
    for (let h = 0; h < months * 24; h++) {
      sim.advance(TICKS_PER_HOUR);
      each?.();
      out.push(...sim.events.splice(0));
    }
    return out;
  }
  const all = (sim: Sim, size: 'small' | 'big', at?: number) => {
    for (const f of FESTIVALS)
      sim.dispatch({ type: 'setFestival', festival: f.id, size, ...(at ? { at } : {}) });
  };

  it('each opens on its hour, is paid for once, draws its crowd and closes, and comes again next year', () => {
    const { sim, park } = town();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 500_000 });
    all(sim, 'small', park);
    const opened: { id: string; from: string; on: number }[] = [];
    let spent = 0;
    const events = play(sim, 12, () => {
      const now = festivalNow(sim);
      if (now && opened.at(-1)?.on !== now.from) {
        const d = dateOf(now.from);
        opened.push({ id: now.id, from: `${d.month}:${d.hour}`, on: now.from });
        expect(now.civic).toBe(park);
        expect(now.until - now.from).toBe(FESTIVAL.get(now.id)!.hours * TICKS_PER_HOUR);
      }
      spent = Math.max(spent, -(sim.state.economy.month.festivals ?? 0));
    });
    // From March: Town Day (chosen in time for its own noon), then round to New Year.
    expect(opened.map((o) => [o.id, o.from])).toEqual([
      ['townday', '2:12'],
      ['blossom', '3:10'],
      ['midsummer', '6:14'],
      ['harvest', '9:9'],
      ['lights', '11:16'],
      ['newyear', '0:18'],
    ]);
    const kinds = events.filter((e) => e.kind.startsWith('festival'));
    expect(kinds.filter((e) => e.kind === 'festival')).toHaveLength(6);
    expect(kinds.filter((e) => e.kind === 'festivalOver')).toHaveLength(6);
    expect(spent).toBe(1_500);
    // The book says what each was; the history has each once.
    const { last } = sim.state.festivals!;
    expect(Object.keys(last)).toHaveLength(6);
    for (const [id, h] of Object.entries(last)) {
      const show = FESTIVAL.get(id as 'harvest')!.shows.small;
      expect(h.cost, id).toBe(show.cost);
      expect(h.times, id).toBe(1);
      expect(h.visitors, id).toBeGreaterThan(show.visitors * FESTIVAL_DAY.wet * FESTIVAL_DAY.room.min * 0.85);
      expect(h.visitors, id).toBeLessThanOrEqual(show.visitors * 1.25 * 1.1 * 1.1);
    }
    play(sim, 12);
    expect(sim.state.festivals!.last.harvest!.times).toBe(2);
    expect(sim.state.chronicle.events.filter((e) => e.kind === 'festival')).toHaveLength(6);
  });

  it('one chosen on the day itself still opens while most of it is to come, and only once', () => {
    const { sim } = town();
    // To noon in April: Blossom Day began at ten.
    while (dateOf(sim.tick).month !== 3 || dateOf(sim.tick).hour !== 12) sim.advance(TICKS_PER_HOUR);
    sim.dispatch({ type: 'setFestival', festival: 'blossom', size: 'small' });
    sim.advance(TICKS_PER_HOUR);
    expect(festivalNow(sim)).toMatchObject({ id: 'blossom' });
    expect(dateOf(sim.state.festivals!.now!.from).hour).toBe(10);
    // The evening is too late to begin.
    const { sim: late } = town();
    while (dateOf(late.tick).month !== 3 || dateOf(late.tick).hour !== 16) late.advance(TICKS_PER_HOUR);
    late.dispatch({ type: 'setFestival', festival: 'blossom', size: 'small' });
    late.advance(4 * TICKS_PER_HOUR);
    expect(late.state.festivals!.last.blossom).toBeUndefined();
  });

  it('says it is minutes away while one chosen now would still open today', () => {
    const { sim } = town();
    const next = (id = 'blossom') =>
      (sim.query({ type: 'festivals' }) as FestivalsReport).calendar.find((c) => c.id === id)!.next;
    while (dateOf(sim.tick).month !== 3 || dateOf(sim.tick).hour !== 9) sim.advance(TICKS_PER_HOUR);
    const opens = nextOpening(FESTIVAL.get('blossom')!, sim.tick);
    expect(next()).toBe(opens);
    sim.advance(3 * TICKS_PER_HOUR);
    // (Noon: it would have opened at ten, and most of it is to come.)
    expect(next()).toBe(opens);
    sim.dispatch({ type: 'setFestival', festival: 'blossom', size: 'small' });
    expect(next()).toBe(opens);
    expect(sim.stats().festivals!.next).toEqual({ id: 'blossom', size: 'small', at: opens });
    expect(waitWords(sim.tick, next())).toBe('any minute now');
    // Held, it is next year's that comes next; and so it is on an evening too late to begin.
    sim.advance(TICKS_PER_HOUR);
    expect(festivalNow(sim)).toMatchObject({ id: 'blossom' });
    expect(next()).toBe(opens + TICKS_PER_YEAR);
    const { sim: late } = town();
    late.state.tick = opens + 6 * TICKS_PER_HOUR;
    const report = late.query({ type: 'festivals' }) as FestivalsReport;
    expect(report.calendar.find((c) => c.id === 'blossom')!.next).toBe(opens + TICKS_PER_YEAR);
  });

  it('says it is minutes away only while it would be, for every festival', () => {
    const { sim } = town();
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.state.options.sandbox = true;
    const year = sim.tick + TICKS_PER_YEAR;
    for (const def of FESTIVALS) {
      const opens = nextOpening(def, year);
      const seen = new Set<string>();
      // (Chosen on the day itself, from its hour to its last: it is on by the hour's next turn, or never.)
      for (let past = 7; past < def.hours * TICKS_PER_HOUR; past += 13) {
        delete sim.state.festivals;
        sim.state.tick = opens + past;
        const { next } = (sim.query({ type: 'festivals' }) as FestivalsReport).calendar.find(
          (c) => c.id === def.id,
        )!;
        sim.dispatch({ type: 'setFestival', festival: def.id, size: 'small' });
        for (let k = 0; k < TICKS_PER_HOUR; k++) {
          sim.state.tick++;
          if (sim.state.tick % TICKS_PER_HOUR === HOURLY_AT.economy) festivalsHour(sim);
        }
        const held = festivalNow(sim)?.id === def.id;
        expect(next, `${def.id}, ${past} minutes on`).toBe(held ? opens : opens + TICKS_PER_YEAR);
        seen.add(waitWords(opens + past, next));
      }
      expect([...seen]).toEqual(['any minute now', 'in 12 months']);
    }
  });

  it('goes on with a giant duck in town, and not in a flood', () => {
    for (const kind of ['duck', 'flood'] as const) {
      const { sim, park } = town();
      while (dateOf(sim.tick).month !== 3 || dateOf(sim.tick).hour !== 8) sim.advance(TICKS_PER_HOUR);
      sim.dispatch({ type: 'setFestival', festival: 'blossom', size: 'small' });
      const at = sim.state.civics.get(park)!;
      if (kind === 'duck') sim.dispatch({ type: 'disaster', kind, at: { x: at.x, z: at.z } });
      // (Far off: the park itself is dry, and it is still an emergency.)
      else expect(startDisaster(sim, kind, wettest(sim), { size: 1 }).ok).toBe(true);
      const events = play(sim, 0.11);
      expect(sim.state.disasters.some((d) => d.kind === kind)).toBe(true);
      expect(festivalNow(sim)?.id, kind).toBe(kind === 'duck' ? 'blossom' : undefined);
      expect(events.some((e) => e.kind === 'festivalOff')).toBe(kind === 'flood');
    }
  });

  it('is called off, said once, for want of money, a park, or a quiet day', () => {
    const off = (events: SimEvent[]) =>
      events.filter((e) => e.kind === 'festivalOff').map((e) => lifeNotice(e)!.text);
    // To the morning of Blossom Day.
    const ready = (size: 'small' | 'big') => {
      const t = town();
      while (dateOf(t.sim.tick).month !== 3 || dateOf(t.sim.tick).hour !== 8) t.sim.advance(TICKS_PER_HOUR);
      t.sim.dispatch({ type: 'setFestival', festival: 'blossom', size });
      t.sim.events.length = 0;
      return t;
    };
    const poor = ready('big');
    poor.sim.spend(poor.sim.state.treasury - 5_000, 'cheats');
    const events = play(poor.sim, 0.5);
    expect(off(events)).toEqual(['Blossom Day was called off: there isn’t the money for it.']);
    expect(poor.sim.state.economy.month.festivals).toBeUndefined();
    expect(poor.sim.state.festivals!.last).toEqual({});

    const bare = ready('small');
    for (const c of [...bare.sim.state.civics.values()]) if (c.def === 'park_small') c.damage = 48;
    expect(off(play(bare.sim, 0.5))).toEqual([
      'Blossom Day was called off: there is no open park or plaza to hold it in.',
    ]);

    // Its park goes in the middle of it: it ends, and what it brought ends with it.
    const lost = ready('small');
    play(lost.sim, 0.15);
    const now = festivalNow(lost.sim)!;
    lost.sim.state.civics.get(now.civic)!.flooded = true;
    expect(off(play(lost.sim, 0.1))).toEqual(['Blossom Day was called off: its park is under water.']);
    expect([festivalVisitors(lost.sim), festivalCrowd(lost.sim)]).toEqual([0, null]);
  });

  it('a bigger place holds more, the weather thins it, and a big city holds a bigger one', () => {
    expect([festivalRoom({ w: 16, d: 16 }), festivalRoom({ w: 48, d: 48 })]).toEqual([0.75, 1.25]);
    const { sim } = town();
    const w = sim.state.weather;
    Object.assign(w, { kind: 'clear', strength: 0 });
    expect(festivalWeather(sim, 'harvest')).toBe(1);
    Object.assign(w, { kind: 'rain', strength: 1 });
    expect(festivalWeather(sim, 'harvest')).toBe(FESTIVAL_DAY.wet);
    Object.assign(w, { kind: 'snow', strength: 1 });
    expect(festivalWeather(sim, 'lights')).toBeGreaterThan(1);
    const { big } = FESTIVAL.get('lights')!.shows;
    expect(festivalCost(sim, big)).toBe(big.cost);
    sim.state.totals.population = 80_000;
    expect(festivalCost(sim, big)).toBe(2 * big.cost);
    sim.state.totals.population = 900_000;
    expect(festivalCost(sim, big)).toBe(FESTIVAL_DAY.scaleMost * big.cost);
  });

  it('goes the same from a save, whether the save is before, during or after', () => {
    const { sim } = town();
    all(sim, 'small');
    for (const hours of [2, 5, 24 * 3, 24 * 3 + 5]) {
      const back = SimClass.fromSave(JSON.parse(JSON.stringify(sim.save())));
      sim.advance(hours * TICKS_PER_HOUR);
      back.advance(hours * TICKS_PER_HOUR);
      expect(back.hash()).toBe(sim.hash());
    }
  });

  it('the cheat holds one now, for pictures, and a city without a park can’t', () => {
    const { sim, park } = town();
    sim.dispatch({ type: 'setFestival', festival: 'lights', size: 'small', at: park });
    expect(sim.dispatch({ type: 'cheat', cheat: 'festival', festival: 'lights', size: 'big' })).toMatchObject(
      {
        ok: true,
        info: { civic: park },
      },
    );
    expect(festivalNow(sim)).toMatchObject({ id: 'lights', size: 'big', civic: park, from: sim.tick });
    const village = newSim();
    expect(village.dispatch({ type: 'cheat', cheat: 'festival', festival: 'lights', size: 'big' }).ok).toBe(
      false,
    );
  });
});
