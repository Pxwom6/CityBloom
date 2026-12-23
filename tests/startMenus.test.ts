import { describe, expect, it } from 'vitest';
import { PRESET_CLIMATE } from '../src/data/climate';
import { MAP_PRESETS } from '../src/data/world';
import { mapFromGenerator, unpackHeights } from '../src/sim/terrain/customMap';
import { sampleHeights } from '../src/sim/terrain/generate';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { cityDrawing, cityPicture, lightAt, townSize } from '../src/ui/menus/cityPicture';
import { FLAT_PRESET, editorSource, flatSource } from '../src/ui/menus/mapPictures';
import { savedAgo } from '../src/ui/menus/Saves';

/** 07:00 is tick 0 (March); so an hour of the game's day in its nth month. */
const at = (month: number, hour: number) => month * TICKS_PER_MONTH + (hour - 7) * TICKS_PER_HOUR;
const town = (population: number, cityName = 'Pinewick', tick = at(4, 12)) => ({
  cityName,
  population,
  tick,
});
const paths = (svg: string) => svg.split('<path').length;

describe("a saved city's picture (the menu refresh)", () => {
  it('is the same for the same save, and another town has another picture', () => {
    expect(cityDrawing(town(3000))).toBe(cityDrawing(town(3000)));
    expect(cityDrawing(town(3000, 'Ashton'))).not.toBe(cityDrawing(town(3000)));
    expect(cityPicture(town(3000))).toBe(cityPicture(town(3000)));
    expect(cityPicture(town(3000), 'wide')).not.toBe(cityPicture(town(3000)));
  });

  it('grows with the town: more built, then taller', () => {
    const sizes = [0, 40, 400, 4000, 40_000].map((p) => paths(cityDrawing(town(p))));
    for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1]!);
    let last = townSize(0);
    for (const p of [1, 20, 500, 3000, 20_000, 150_000]) {
      const now = townSize(p);
      expect(now.built).toBeGreaterThanOrEqual(last.built);
      expect(now.tall).toBeGreaterThanOrEqual(last.tall);
      last = now;
    }
  });

  it('shows the season and the light the save was left in', () => {
    const day = cityDrawing(town(3000));
    expect(cityDrawing(town(3000, 'Pinewick', at(4, 23)))).not.toBe(day);
    // Lamplit windows after dark, none at noon.
    expect(cityDrawing(town(3000, 'Pinewick', at(4, 23)))).toContain('#ffd873');
    expect(day).not.toContain('#ffd873');
    expect(cityDrawing(town(3000, 'Pinewick', at(10, 12)))).not.toBe(day);
    expect([3, 6, 12, 19, 23].map(lightAt)).toEqual(['night', 'dawn', 'day', 'dusk', 'night']);
  });

  it('stands on its own land: sand and cactuses in the desert, palms on the islands, and snow on neither', () => {
    const on = (climate: 'arid' | 'tropical' | 'temperate' | undefined, month: number) =>
      cityDrawing({ ...town(3000, 'Pinewick', at(month, 12)), climate });
    expect(on(undefined, 4)).toBe(on('temperate', 4));
    expect(new Set([on('temperate', 4), on('arid', 4), on('tropical', 4)]).size).toBe(3);
    // January: the meadow is white, and the other two aren't.
    const white = '#e6edf1';
    expect(on('temperate', 10)).toContain(white);
    for (const c of ['arid', 'tropical'] as const) {
      expect(on(c, 10)).not.toContain(white);
      expect(on(c, 10)).not.toMatch(/NaN|undefined/);
    }
  });

  it('draws whatever a listing holds, and puts none of its words in the picture', () => {
    for (const population of [-5, NaN, 1, 9_999_999])
      for (const tick of [0, 1, 99_999_999])
        for (const cityName of ['', ' ', '<script>x</script>', 'Llanfairpwllgwyngyll', '城市']) {
          const svg = cityDrawing({ cityName, population, tick });
          expect(svg).not.toMatch(/NaN|undefined|Infinity|script/);
          expect(svg.startsWith('<svg')).toBe(true);
        }
  });
});

describe("the map editor's start (the menu refresh)", () => {
  it('shows the ground the editor opens with: heights, the ways in and the climate', () => {
    for (const seed of ['kestrel', 'postcard'])
      for (const { id } of MAP_PRESETS) {
        const src = editorSource(seed, id);
        const map = mapFromGenerator(seed, id, 'x');
        expect(src.highwayZ, id).toBe(map.highwayZ);
        expect(src.railZ, id).toBe(map.railZ);
        expect(src.climate).toBe(map.climate);
        const h = unpackHeights(map.heights);
        for (const [x, z] of [
          [80, 160],
          [1024, 1024],
          [1800, 400],
        ] as const)
          expect(src.height(x, z)).toBeCloseTo(sampleHeights(h, x, z), 1);
      }
  });

  it('a flat meadow is the flat map the editor makes', () => {
    for (const seed of ['kestrel', 'x', 'edit']) {
      const src = flatSource(seed);
      const map = mapFromGenerator(seed, FLAT_PRESET, 'x', true);
      expect(src.highwayZ).toBe(map.highwayZ);
      expect(src.railZ).toBe(map.railZ);
      expect(src.climate).toBe(PRESET_CLIMATE[FLAT_PRESET]);
      expect(src.climate).toBe(map.climate);
      expect(src.height(700, 900)).toBeCloseTo(sampleHeights(unpackHeights(map.heights), 700, 900), 3);
      expect(src.forest(700, 900)).toBe(0);
    }
  });
});

describe('when something was saved', () => {
  it('is said as people say it', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    const ago = (minutes: number) => savedAgo(new Date(now - minutes * 60_000).toISOString(), now);
    expect(ago(0)).toBe('just now');
    // A clock set back since: not "in the future".
    expect(ago(-30)).toBe('just now');
    expect(ago(12)).toBe('12 min ago');
    expect(ago(59.8)).toBe('1 h ago');
    expect(ago(200)).toBe('3 h ago');
    expect(ago(30 * 60)).toBe('yesterday');
    expect(ago(3 * 24 * 60)).toBe('3 days ago');
    expect(ago(40 * 24 * 60)).toMatch(/2026/);
    expect(savedAgo('')).toBe('');
  });
});
