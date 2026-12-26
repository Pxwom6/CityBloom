import { beforeAll, describe, expect, it } from 'vitest';
import { CityPlace } from '../src/street/cityPlace';
import { tour } from '../src/street/tour';
import { Walker } from '../src/street/walker';
import { streetTown, type StreetTown } from './streetTown';

/**
 * A house is finished round whoever stands on its site, a friend builds a school where one stands: they are set down
 * beside it, and nobody who only walks about ever is.
 */
const TOWNS = ['Saves/Ashton.citybloom', 'public/demo.citybloom', 'Saves/legacy/v21-highlands.citybloom'];

/** Where they are set down, however many frames it takes to find out. */
function outOf(place: CityPlace, w: Walker): ReturnType<CityPlace['outOf']> {
  for (let k = 0; k < 400; k++) {
    place.look(w.x, w.z);
    const out = place.outOf(w);
    if (out) return out;
  }
  return null;
}

/** The furthest anybody gets from there in `seconds`, by the stick alone, straight on in one of so many ways. */
function furthest(place: CityPlace, from: Walker, seconds: number): number {
  let best = 0;
  for (let k = 0; k < 16 && best < 8; k++) {
    const a = (k / 16) * Math.PI * 2;
    const w = new Walker();
    w.put(place, from.x, from.z, from.y + 0.5);
    for (let i = 0; i < seconds * 30; i++) {
      place.look(w.x, w.z);
      w.step(place, { x: Math.cos(a), z: Math.sin(a), jump: false }, 1 / 30);
    }
    best = Math.max(best, Math.hypot(w.x - from.x, w.z - from.z));
  }
  return best;
}

/** Dice that fall the same every time. */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

describe('what goes up round somebody', () => {
  for (const file of TOWNS) {
    let town: StreetTown;
    beforeAll(async () => {
      town = await streetTown(file);
    }, 120_000);

    it(`${file}: out of every building there is, and away`, () => {
      const { world, city } = town;
      const all = [...world.buildings.values(), ...world.civics.values()].filter(
        (b) => (b as { state?: number }).state !== 0,
      );
      let shut = 0;
      const wrong: string[] = [];
      for (const b of all) {
        const place = new CityPlace(city);
        const w = new Walker();
        place.look(b.x, b.z);
        // (As they stood on the bare ground before it.)
        Object.assign(w, { x: b.x, z: b.z, y: world.ground.h(b.x, b.z) });
        const out = outOf(place, w);
        if (!out) continue;
        shut++;
        const name = `${(b as { def?: string }).def ?? 'house'} ${b.id}`;
        if (!w.put(place, out.x, out.z, out.y + 0.3)) wrong.push(`${name}: nowhere to stand`);
        else if (outOf(place, w)) wrong.push(`${name}: out of one thing and into another`);
        else if (furthest(place, w, 3) < 4)
          wrong.push(`${name}: no further than ${furthest(place, w, 3).toFixed(1)} m`);
      }
      expect(wrong).toEqual([]);
      expect(shut).toBeGreaterThan(all.length / 4);
    }, 120_000);

    it(`${file}: nobody who walks about is taken for shut in`, () => {
      const { world, city } = town;
      const place = new CityPlace(city);
      const w = new Walker();
      const roll = dice(7);
      const taken: string[] = [];
      let way = 0;
      for (let k = 0; k < 24_000; k++) {
        if (k % 1200 === 0) {
          const t = tour(world, { seed: 5 + k, length: 60, by: 'foot' })[0]!;
          place.look(t.x, t.z);
          w.put(place, t.x, t.z, t.y + 3);
        }
        if (k % 45 === 0) way = roll() * Math.PI * 2;
        place.look(w.x, w.z);
        // (Now and then as if they had come out of a door or a car: then all that stands there is asked anew.)
        if (k % 200 === 199) place.look(w.x, w.z);
        const out = place.outOf(w);
        if (out) taken.push(`${k}: ${w.x.toFixed(1)},${w.y.toFixed(1)},${w.z.toFixed(1)}`);
        w.step(place, { x: Math.cos(way), z: Math.sin(way), jump: roll() < 0.02 }, 1 / 30);
      }
      expect(taken).toEqual([]);
    }, 120_000);
  }
});
