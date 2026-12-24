import { describe, expect, it } from 'vitest';
import { lifeReady } from '../src/data/cityLife';
import type { Command } from '../src/sim/commands';
import { checkInvariants } from '../src/sim/invariants';
import { Sim, type SimEvent } from '../src/sim/sim';
import { festivalMood, festivalNow, festivalVisitors } from '../src/sim/systems/festivals';
import { startWar } from '../src/sim/systems/war';
import { beachCrowd, waterVisitors } from '../src/sim/systems/waterLeisure';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf, hourOfDay } from '../src/sim/time';
import { lifeTown } from './lifeTown';

/**
 * Whatever comes in the middle of a fair, a match or a hot day on the beach (City Life): snow, a storm, a
 * flood over the park, an earthquake, a tornado, raiders and a nuclear winter. The town takes it, the day
 * ends once and says how, and a save made at the worst moment plays on to the same city.
 */
describe.runIf(lifeReady('festivals') && lifeReady('water'))('whatever comes', () => {
  const town = lifeTown('public/demo.citybloom');
  const copy = (sim: Sim): Sim => {
    const s = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('', true))) as ReturnType<Sim['save']>);
    s.testMode = true;
    return s;
  };
  const go = (sim: Sim, cmd: Command) =>
    expect(sim.dispatch(cmd), JSON.stringify(cmd)).toMatchObject({ ok: true });
  const runTo = (sim: Sim, month: number, hour: number) => {
    while (dateOf(sim.tick).month !== month) sim.advance(TICKS_PER_MONTH);
    while (Math.floor(hourOfDay(sim.tick)) !== hour) sim.advance(TICKS_PER_HOUR);
  };
  // July: a match day (every other month) and the street fair, at once.
  const july = copy(town.sim);
  startWar(july);
  runTo(july, 6, 15);
  july.advance(20);
  const park = july.state.festivals!.now!;

  it('(the fair is on and the match being played)', () => {
    expect(festivalNow(july)?.id).toBe('midsummer');
    expect(july.state.festivals!.season!.match).toMatchObject({ civic: town.stadium });
    expect(july.tick).toBeGreaterThan(july.state.festivals!.season!.match!.kickOff);
    expect(july.state.beach).toBeDefined();
  });

  const weather = (kind: 'snow' | 'storm' | 'heat' | 'fog', hours = 30): Command => ({
    type: 'cheat',
    cheat: 'weather',
    kind,
    strength: 1,
    hours,
  });
  const at = { x: park.x, z: park.z };
  const TROUBLE: Record<string, (sim: Sim) => void> = {
    snow: (s) => go(s, weather('snow')),
    'a storm': (s) => go(s, weather('storm')),
    fog: (s) => go(s, weather('fog')),
    'a heatwave': (s) => go(s, weather('heat')),
    'an earthquake': (s) => go(s, { type: 'disaster', kind: 'earthquake', at, size: 7.6 }),
    'a tornado': (s) => go(s, { type: 'disaster', kind: 'tornado', at, size: 30, heading: 0.4 }),
    'a meteor': (s) => go(s, { type: 'disaster', kind: 'meteor', at, size: 90 }),
    'a flooded park': (s) => {
      s.state.civics.get(park.civic)!.flooded = true;
      s.civicStatusChanged(park.civic);
    },
    'the park bulldozed': (s) => go(s, { type: 'bulldoze', target: { kind: 'civic', id: park.civic } }),
    'the stadium bulldozed': (s) => go(s, { type: 'bulldoze', target: { kind: 'civic', id: town.stadium! } }),
    raiders: (s) => go(s, { type: 'cheat', cheat: 'raidIn', hours: 1 }),
    'a nuclear winter': (s) => go(s, { type: 'friendWinter', id: '2-1' }),
    'no money at all': (s) => void s.spend(s.state.treasury + 50_000, 'other'),
  };

  for (const [name, strike] of Object.entries(TROUBLE))
    it(`${name}: a day and a half of it, and the same again from a save in the middle`, () => {
      const sim = copy(july);
      strike(sim);
      sim.advance(7);
      const twin = copy(sim);
      const news: SimEvent[] = [];
      for (let h = 0; h < 36; h++) {
        sim.advance(TICKS_PER_HOUR);
        news.push(...sim.events.splice(0));
        checkInvariants(sim);
        const st = sim.stats();
        for (const v of [festivalVisitors(sim), waterVisitors(sim), sim.state.tourism.visitors, st.approval])
          expect(Number.isFinite(v) && v >= 0, `hour ${h}`).toBe(true);
      }
      twin.advance(36 * TICKS_PER_HOUR);
      expect(twin.hash()).toBe(sim.hash());
      // The fair ended once, one way or the other, and the match was played or wasn't.
      const said = (kind: string) => news.filter((e) => e.kind === kind);
      const fair = [
        ...said('festivalOver'),
        ...said('festivalOff').filter((e) => e.info!.festival === 'midsummer'),
      ];
      expect(fair).toHaveLength(1);
      expect(said('matchResult').length).toBeLessThanOrEqual(1);
      if (name !== 'the stadium bulldozed' && !/earthquake|tornado|meteor|raiders/.test(name))
        expect(said('matchResult')).toHaveLength(1);
      if (/park/.test(name))
        expect(fair[0]).toMatchObject({ kind: 'festivalOff', info: { why: expect.stringMatching(/park/) } });
      if (name === 'raiders')
        expect(fair[0]).toMatchObject({ info: { why: 'there are raiders on the way' } });
      expect(festivalNow(sim)).toBeNull();
      const home = [...sim.state.buildings.values()].find((b) => b.pop > 0)!;
      expect(festivalMood(sim, home)).toBeGreaterThanOrEqual(0);
    });

  it('nobody is on the sand in snow, a storm or a nuclear winter', () => {
    for (const kind of ['snow', 'storm'] as const) {
      const sim = copy(july);
      go(sim, weather(kind));
      sim.advance(61);
      expect(beachCrowd(sim.state.weather, 13)).toBe(0);
    }
    const winter = copy(july);
    const before = beachCrowd(winter.state.weather, 13);
    go(winter, { type: 'friendWinter', id: '2-2' });
    winter.advance(3 * TICKS_PER_MONTH);
    expect(beachCrowd(winter.state.weather, 13)).toBeLessThan(before);
  });
});
