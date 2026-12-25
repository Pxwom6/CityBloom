import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../src/client/saves';
import { WEATHER, WEATHER_KINDS, type WeatherKind } from '../src/data/climate';
import type { MapPreset } from '../src/data/world';
import { Sim } from '../src/sim/sim';
import { pumpShare, seasonAt, weatherHour, weatherSummary, weatherUse } from '../src/sim/systems/weather';
import { dateOf, TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { seasonNotice, weatherLines, weatherNotice } from '../src/ui/weather';

/** Hours of each kind of weather, peak ground snow and the temperature range over `months`. */
function sample(sim: Sim, months: number) {
  const hours: Partial<Record<WeatherKind, number>> = {};
  const bySeason: Record<string, Partial<Record<WeatherKind, number>>> = {};
  let snow = 0;
  let min = Infinity;
  let max = -Infinity;
  for (let h = 0; h < (months * TICKS_PER_MONTH) / TICKS_PER_HOUR; h++) {
    sim.advance(TICKS_PER_HOUR);
    const w = sim.state.weather;
    hours[w.kind] = (hours[w.kind] ?? 0) + 1;
    const season = seasonAt(w, sim.state.tick);
    (bySeason[season] ??= {})[w.kind] = (bySeason[season]![w.kind] ?? 0) + 1;
    snow = Math.max(snow, w.snow);
    min = Math.min(min, w.temp);
    max = Math.max(max, w.temp);
  }
  return { hours, bySeason, snow, min, max };
}

const empty = (preset: MapPreset, seed = 'wx') => Sim.create({ seed, preset, disasters: false });

describe('seasons and weather (M22)', () => {
  it('a new city starts in spring on a fair morning, and its weather is the same every time', () => {
    const a = empty('river');
    expect(dateOf(a.state.tick).month).toBe(2);
    expect(seasonAt(a.state.weather, a.state.tick)).toBe('spring');
    expect(a.state.weather).toMatchObject({
      kind: 'clear',
      climate: 'temperate',
      seasons: true,
      intensity: 2,
    });
    const b = empty('river');
    const seq = (s: Sim) => {
      const out: string[] = [];
      for (let h = 0; h < 24 * 20; h++) {
        s.advance(TICKS_PER_HOUR);
        out.push(`${s.state.weather.kind}:${s.state.weather.temp}`);
      }
      return out.join(' ');
    };
    const sa = seq(a);
    expect(sa).toBe(seq(b));
    // Twenty days of spring: some weather besides sunshine.
    expect(new Set(sa.split(' ').map((x) => x.split(':')[0])).size).toBeGreaterThan(2);
  });

  it('climates differ: alpine winters are snowy, maritime ones wet and mild', () => {
    const alpine = sample(empty('highlands'), 12);
    const maritime = sample(empty('coast'), 12);
    console.log(
      `[weather] alpine winter ${JSON.stringify(alpine.bySeason.winter)} ${alpine.min}…${alpine.max} °C; ` +
        `maritime winter ${JSON.stringify(maritime.bySeason.winter)} ${maritime.min}…${maritime.max} °C`,
    );
    expect(alpine.bySeason.winter?.snow ?? 0).toBeGreaterThan(4);
    expect(alpine.snow).toBeGreaterThan(0.5);
    expect(alpine.min).toBeLessThan(-5);
    expect(maritime.bySeason.winter?.snow ?? 0).toBeLessThan(alpine.bySeason.winter?.snow ?? 0);
    expect((maritime.bySeason.winter?.rain ?? 0) + (maritime.bySeason.winter?.storm ?? 0)).toBeGreaterThan(4);
    expect(maritime.min).toBeGreaterThan(alpine.min);
  });

  it('with seasons off there is no snow and no heatwave; with weather off it is always clear', () => {
    const mild = empty('highlands');
    mild.dispatch({ type: 'setWeather', seasons: false });
    const m = sample(mild, 12);
    expect(m.hours.snow ?? 0).toBe(0);
    expect(m.hours.heat ?? 0).toBe(0);
    expect(m.snow).toBe(0);
    // Always late spring: a cold alpine night can touch freezing, but never snow.
    expect(m.min).toBeGreaterThan(-3);
    const off = empty('lakes');
    expect(off.dispatch({ type: 'setWeather', intensity: 0 })).toMatchObject({ ok: true });
    const o = sample(off, 12);
    expect(Object.keys(o.hours)).toEqual(['clear']);
    // Seasons still turn: a continental winter is freezing even under clear skies.
    expect(o.min).toBeLessThan(-5);
  });

  it('with weather off the land never dries out, and land that had comes back', () => {
    // (Nothing could end a dry spell there: no rain falls, and no snow melts.)
    const off = empty('islands');
    off.dispatch({ type: 'setWeather', intensity: 0 });
    sample(off, 12);
    expect(off.state.weather.dryness).toBe(0);
    expect(pumpShare(off.state.weather)).toBe(1);
    off.state.weather.dryness = 1;
    off.advance(3 * TICKS_PER_MONTH);
    expect(off.state.weather.dryness).toBe(0);
  });

  it('calls no spell a heatwave while homes are heating', () => {
    const [heat, seen] = [WEATHER_KINDS.indexOf('heat'), { waves: 0, spring: 0 }];
    for (let k = 0; k < 10; k++) {
      const sim = empty('lakes', `heat${k}`);
      const w = sim.state.weather;
      for (let h = 0; h < 24 * 12 * 4; h++) {
        sim.state.tick += TICKS_PER_HOUR;
        sim.events.length = 0;
        weatherHour(sim);
        if (w.kind !== 'heat') continue;
        expect(w.mean).toBeGreaterThanOrEqual(WEATHER.heatBelow);
        if (!sim.events.some((e) => e.kind === 'weather' && e.id === heat)) continue;
        seen.waves++;
        if (seasonAt(w, sim.state.tick) === 'spring') seen.spring++;
      }
    }
    // (A warm May still has one now and then.)
    expect(seen.waves).toBeGreaterThan(20);
    expect(seen.spring).toBeGreaterThan(0);
  });

  it('older saves get weather and play on; the weather survives a save and load exactly', () => {
    const old = Sim.fromSave(decodeSave(readFileSync('Saves/Ashton.citybloom')));
    expect(old.state.weather).toMatchObject({ climate: expect.any(String), kind: 'clear', seasons: true });
    expect(old.state.rng.weather).toHaveLength(4);
    const pop = old.state.totals.population;
    old.advance(TICKS_PER_MONTH);
    expect(old.state.totals.population).toBeGreaterThan(pop * 0.9);
    const again = Sim.fromSave(JSON.parse(JSON.stringify(old.save())));
    expect(again.hash()).toBe(old.hash());
    old.advance(TICKS_PER_MONTH);
    again.advance(TICKS_PER_MONTH);
    expect(again.state.weather).toEqual(old.state.weather);
  });
});

describe('what the page says of the weather', () => {
  const summary = (sim: Sim, over: Partial<ReturnType<typeof weatherSummary>> = {}) => ({
    ...weatherSummary(sim),
    ...over,
  });

  it('a heatwave uses more power and water only where it is hot enough to', () => {
    const heat = WEATHER_KINDS.indexOf('heat');
    expect(weatherNotice(heat, 30)).toMatch(/more power and water/);
    const mild = weatherNotice(heat, WEATHER.coolAbove)!;
    expect(mild).toMatch(/groundwater pumps/);
    expect(mild).not.toMatch(/power/);
    expect(weatherNotice(WEATHER_KINDS.indexOf('fog'), 10)).toBeNull();
  });

  it('a city spared its first winter is not told that its homes are heating', () => {
    const sim = Sim.fromSave(decodeSave(readFileSync('Saves/legacy/v19-lakes.citybloom')));
    const { grace } = sim.state.weather;
    const { tick } = sim.state;
    expect(grace).toBeTruthy();
    const cold = summary(sim, { mean: -5 });
    expect(weatherUse(cold, tick).power.R).toBe(1);
    expect(weatherLines(cold, tick).join()).not.toMatch(/Heating/);
    // The next winter counts in full.
    expect(weatherLines(cold, grace!.until).join()).toMatch(/Heating: homes use 48% more power/);
  });

  it('warns of no flood with disasters off, and of no snow or heatwave with the weather off', () => {
    const sim = empty('river');
    const high = summary(sim, { river: 2 });
    expect(weatherLines(high, 0, true).join()).toMatch(/2\.0 m above normal: homes beside it may flood/);
    expect(weatherLines(high, 0, false).join()).toMatch(/2\.0 m above normal\./);
    for (const climate of ['temperate', 'continental', 'tropical', 'arid'] as const)
      for (const season of [0, 1, 2, 3]) {
        const says = seasonNotice(season, false, climate, true)!;
        expect(says, `${climate} ${season}`).toBeTruthy();
        expect(says).not.toMatch(/heatwave|snow slows|ploughed|storms|showers/);
      }
    expect(seasonNotice(3, false, 'temperate', true)).toMatch(/heating/);
    // (Under a nuclear winter too: a clear sky, however cold, has no snow in it.)
    expect(seasonNotice(3, true, 'arid', true)).not.toMatch(/snow/);
  });
});
