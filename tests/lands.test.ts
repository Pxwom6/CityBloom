import { beforeAll, describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { CLIMATES, FLASH_FLOOD, PRESET_CLIMATE, SEASONS } from '../src/data/climate';
import { LANDS_WEEK, challengeFor } from '../src/data/challenges';
import { CHALLENGE_LANDS } from '../src/data/challengeMaps';
import { MATCH_PRESETS, cleanMatchSettings, defaultMatch } from '../src/data/match';
import { FERRY } from '../src/data/waterLife';
import {
  GRID_CELL,
  GRID_RES,
  HEIGHT_RES,
  HEIGHT_STEP,
  MAP_SIZE,
  SHORE_HEIGHT,
  type MapPreset,
} from '../src/data/world';
import { lifeNotice } from '../src/client/lifeNotices';
import { LAND_LOOK, landSeason } from '../src/render/landLook';
import { checkInvariants } from '../src/sim/invariants';
import { Sim } from '../src/sim/sim';
import { Player } from '../src/sim/ai/mayor';
import { floodLevel } from '../src/sim/systems/disasters';
import { sandyCell } from '../src/sim/systems/waterLeisure';
import { pumpWouldGive } from '../src/sim/systems/utilities';
import { exportMap } from '../src/sim/actions/mapEdit';
import { checkMap, mapFromGenerator } from '../src/sim/terrain/customMap';
import { TERRAIN_VERSION, TerrainGen } from '../src/sim/terrain/generate';
import { fillPits } from '../src/sim/terrain/lands';
import { Terrain } from '../src/sim/terrain/terrain';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf } from '../src/sim/time';
import { BERTH_DEPTH, WATERFRONT, deadEnds } from '../src/sim/world/civic';
import { weatherLines } from '../src/ui/weather';
import { buildTown } from './helpers';

/**
 * City Life's two new lands (feature 6): the islands and the desert, on twenty seeds of each. Room for a
 * first town by the highway, water where it should be and pumps that reach it, islands a ferry or a bridge
 * can join, a dry riverbed that floods after a warning, a climate each, a careful mayor's first years, and
 * the same ground on opening a save.
 */
const SEEDS = Array.from({ length: 20 }, (_, k) => `l${k}`);
const made = new Map<string, Terrain>();
const land = (preset: MapPreset, seed: string): Terrain => {
  const key = `${preset}/${seed}`;
  let t = made.get(key);
  if (!t) made.set(key, (t = new Terrain(seed, preset)));
  return t;
};
const mid = (i: number) => (i + 0.5) * GRID_CELL;

/** Pieces of the map of one kind (cells sharing a side), largest first: each cell's piece, and their sizes. */
function pieces(is: (k: number) => boolean): { of: Int32Array; sizes: number[] } {
  const n = GRID_RES;
  const of = new Int32Array(n * n).fill(-1);
  const sizes: number[] = [];
  for (let k = 0; k < n * n; k++) {
    if (of[k] !== -1 || !is(k)) continue;
    const q = [k];
    of[k] = sizes.length;
    let size = 0;
    while (q.length) {
      const a = q.pop()!;
      size++;
      const i = a % n;
      for (const b of [i > 0 ? a - 1 : -1, i < n - 1 ? a + 1 : -1, a - n, a + n])
        if (b >= 0 && b < n * n && of[b] === -1 && is(b)) {
          of[b] = sizes.length;
          q.push(b);
        }
    }
    sizes.push(size);
  }
  return { of, sizes };
}

const heightOf = (t: Terrain) => (k: number) => t.heightAt(mid(k % GRID_RES), mid(Math.floor(k / GRID_RES)));
/** Hectares in so many raster cells. */
const ha = (cells: number) => (cells * GRID_CELL * GRID_CELL) / 10_000;

describe.each(['islands', 'desert'] as const)('%s, on twenty seeds', (preset) => {
  it('has the highway’s way in dry and gentle, and room for a first town by it', () => {
    for (const seed of SEEDS) {
      const t = land(preset, seed);
      const hz = t.gen.params.highway.connectZ;
      expect(hz, seed).toBeGreaterThan(700);
      expect(hz, seed).toBeLessThan(MAP_SIZE - 700);
      for (let x = 0; x <= 200; x += 10) {
        expect(t.isWater(x, hz), `${seed} at ${x}`).toBe(false);
        expect(t.slopeAt(x, hz), `${seed} at ${x}`).toBeLessThan(0.12);
      }
      let good = 0;
      for (let k = 0; k < GRID_RES * GRID_RES; k++) {
        const x = mid(k % GRID_RES);
        const z = mid(Math.floor(k / GRID_RES));
        if (Math.hypot(x, z - hz) < 600 && !t.isWater(x, z) && t.slopeAt(x, z) < 0.12) good++;
      }
      expect(ha(good), seed).toBeGreaterThan(30);
      for (const h of t.heights) if (!(h > -30 && h < 200)) throw new Error(`${seed}: height ${h}`);
    }
  });

  it('takes the first streets, a railway, and is a playable map in the editor', () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const sim = Sim.create({ seed, preset });
      const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
      const lay = (road: 'avenue' | 'street', a: [number, number], b: [number, number]) =>
        sim.dispatch({
          type: 'buildRoad',
          road,
          points: [
            { x: hw.x + a[0], z: hw.z + a[1] },
            { x: hw.x + b[0], z: hw.z + b[1] },
          ],
        });
      expect(lay('avenue', [0, 0], [480, 0]), seed).toMatchObject({ ok: true });
      for (const dx of [96, 192, 288, 384])
        expect(lay('street', [dx, -160], [dx, 160]), `${seed} at ${dx}`).toMatchObject({ ok: true });
      expect(sim.state.railway, seed).not.toBeNull();
      const map = mapFromGenerator(seed, preset, 'A land');
      expect(checkMap(map).problems, seed).toEqual([]);
      expect(map.railZ, seed).not.toBeNull();
      // Made into a map of the player's own, its water still lies where this land's does.
      const own = new Terrain(seed, preset, TERRAIN_VERSION, map);
      let apart = 0;
      for (let k = 0; k < own.groundwater.length; k++)
        apart += Math.abs(own.groundwater[k]! - sim.terrain.groundwater[k]!) / 255;
      expect(apart / own.groundwater.length, seed).toBeLessThan(0.08);
    }
  });

  it('is quicker to make than 1.3 River Valleys', () => {
    // (Best of three each, taken in turn: another job on the machine slows one and not the other.)
    const time = (p: MapPreset, k: number) => {
      const at = performance.now();
      for (let i = 0; i < 3; i++) new Terrain(`time${k}${i}`, p);
      return performance.now() - at;
    };
    const mine: number[] = [];
    const river: number[] = [];
    for (let k = 0; k < 3; k++) {
      river.push(time('river', k));
      mine.push(time(preset, k));
    }
    expect(Math.min(...mine)).toBeLessThan(1.3 * Math.min(...river));
  });

  it('is the same ground on opening a save, and stays what it is with an old city’s terrain version', () => {
    const sim = Sim.create({ seed: 'l3', preset });
    expect(sim.state.options.terrain).toBe(TERRAIN_VERSION);
    const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    expect(back.terrain.heights).toEqual(sim.terrain.heights);
    expect(back.terrain.groundwater).toEqual(sim.terrain.groundwater);
    expect(back.state.weather.climate).toBe(PRESET_CLIMATE[preset]);
  });
});

describe('the islands', () => {
  it('are a main one and others: half the map sea, with sand along the shores', () => {
    let sand = Infinity;
    for (const seed of SEEDS) {
      const t = land('islands', seed);
      const h = heightOf(t);
      const { of, sizes } = pieces((k) => h(k) >= SHORE_HEIGHT);
      const dry = sizes.reduce((a, b) => a + b, 0) / (GRID_RES * GRID_RES);
      expect(dry, seed).toBeGreaterThan(0.38);
      expect(dry, seed).toBeLessThan(0.62);
      const big = [...sizes].sort((a, b) => b - a);
      // The highway's own island is the largest or near it; two others at least take a district.
      const hz = t.gen.params.highway.connectZ;
      const home = of[Math.floor(hz / GRID_CELL) * GRID_RES + Math.floor(300 / GRID_CELL)]!;
      expect(ha(sizes[home]!), seed).toBeGreaterThan(60);
      expect(ha(big[1]!), seed).toBeGreaterThan(20);
      expect(ha(big[2]!), seed).toBeGreaterThan(10);
    }
    for (const seed of SEEDS.slice(0, 6)) {
      const sim = Sim.create({ seed, preset: 'islands' });
      let n = 0;
      for (let k = 0; k < GRID_RES * GRID_RES; k++) if (sandyCell(sim, k)) n++;
      sand = Math.min(sand, n);
    }
    // (A coast has 45 to 120 cells a beach can be painted on: `data/waterLife.ts`.)
    expect(sand).toBeGreaterThan(300);
  });

  it('lie within a ferry’s reach of each other, over water deep enough, and a bridge’s where they are near', () => {
    for (const seed of SEEDS) {
      const t = land('islands', seed);
      const h = heightOf(t);
      const lands = pieces((k) => h(k) >= SHORE_HEIGHT);
      const sea = pieces((k) => h(k) <= FERRY.depth);
      const hz = t.gen.params.highway.connectZ;
      const home = lands.of[Math.floor(hz / GRID_CELL) * GRID_RES + Math.floor(300 / GRID_CELL)]!;
      // Shores with deep water within a pier's length of them, by the island and by the sea they are on.
      const shore = new Map<number, Set<number>>();
      let ports = 0;
      for (let k = 0; k < GRID_RES * GRID_RES; k++) {
        const isle = lands.of[k]!;
        if (isle < 0) continue;
        const i = k % GRID_RES;
        const j = Math.floor(k / GRID_RES);
        for (const [di, dj] of [
          [3, 0],
          [-3, 0],
          [0, 3],
          [0, -3],
        ] as const) {
          const [a, b] = [i + di, j + dj];
          if (a < 0 || b < 0 || a >= GRID_RES || b >= GRID_RES) continue;
          const at = b * GRID_RES + a;
          if (sea.of[at]! >= 0)
            (shore.get(sea.of[at]!) ?? shore.set(sea.of[at]!, new Set()).get(sea.of[at]!)!).add(isle);
          // A seaport's ships need more under them (its quay, and up to 60 m more of water).
          if (isle === home && h(at) <= BERTH_DEPTH) ports++;
        }
      }
      const others = lands.sizes.map((_, n) => n).filter((n) => n !== home && ha(lands.sizes[n]!) > 8);
      const reached = others.filter((n) => [...shore.values()].some((s) => s.has(home) && s.has(n)));
      expect(reached.length, `${seed}: ${reached.length} of ${others.length} islands by ferry`).toBe(
        others.length,
      );
      expect(others.length, seed).toBeGreaterThanOrEqual(2);
      expect(ports, `${seed}: shores for a seaport`).toBeGreaterThan(0);
    }
  });

  it('go down to the sea at the shore: no dry-looking flats that count as water, and room for a pier nearly anywhere', () => {
    const pier = CIVIC.get('ferrypier')!;
    for (const seed of SEEDS) {
      const t = land('islands', seed);
      const h = (x: number, z: number) => t.heightAt(x, z);
      const strip: number[] = [];
      let fits = 0;
      for (let j = 4; j < HEIGHT_RES - 4; j += 2)
        for (let i = 4; i < HEIGHT_RES - 4; i += 2) {
          const [x, z] = [i * HEIGHT_STEP, j * HEIGHT_STEP];
          if (h(x, z) < SHORE_HEIGHT || h(x, z) > 3) continue;
          const dx = h(x - 8, z) - h(x + 8, z);
          const dz = h(x, z - 8) - h(x, z + 8);
          const steep = Math.hypot(dx, dz);
          if (steep < 0.05) continue;
          const [ux, uz] = [dx / steep, dz / steep];
          // From the last dry step on the way out to where the sea covers the ground.
          let edge = 0;
          while (edge < 12 && h(x + ux * edge, z + uz * edge) >= SHORE_HEIGHT) edge++;
          if (edge >= 12) continue;
          let d = 0;
          while (d < 120 && h(x + ux * (edge + d), z + uz * (edge + d)) > 0) d++;
          strip.push(d);
          // A pier's middle on the last dry ground: deep water within its boat's reach of the far end.
          const out = edge - 1 + pier.d / 2;
          for (let k = WATERFRONT.pier.from; k <= WATERFRONT.pier.to; k += WATERFRONT.pier.step)
            if (h(x + ux * (out + k), z + uz * (out + k)) <= FERRY.depth) {
              fits++;
              break;
            }
        }
      strip.sort((a, b) => a - b);
      expect(strip.length, seed).toBeGreaterThan(300);
      // (It was 24 m at the middle and up to 60, and 24 to 32% took a pier. A coast has 2 m and all of it.)
      expect(strip[Math.floor(strip.length / 2)], seed).toBeLessThanOrEqual(5);
      expect(strip[Math.floor(strip.length * 0.95)], seed).toBeLessThanOrEqual(14);
      expect(fits / strip.length, seed).toBeGreaterThan(0.8);
    }
  });

  it('beyond the map stand off it: no shore is cut with a ruler at the city limit', () => {
    for (let k = 0; k < 60; k++) {
      const gen = TerrainGen.create(`edge${k}`, 'islands');
      for (let a = 0; a <= MAP_SIZE; a += 16)
        for (const [x, z, dx, dz] of [
          [0, a, -1, 0],
          [MAP_SIZE, a, 1, 0],
          [a, 0, 0, -1],
          [a, MAP_SIZE, 0, 1],
        ] as const) {
          const jump = Math.abs(gen.height(x, z) - gen.height(x + dx * 0.02, z + dz * 0.02));
          expect(jump, `edge${k} at ${x}, ${z}`).toBeLessThan(0.3);
        }
    }
  });

  it('keep their fresh water under the middle of an island, and thin at the shore', () => {
    const t = land('islands', 'l1');
    const h = heightOf(t);
    let inland = 0;
    let shore = 0;
    let a = 0;
    let b = 0;
    for (let k = 0; k < GRID_RES * GRID_RES; k++) {
      if (h(k) < SHORE_HEIGHT) continue;
      const d = t.gen.shoreIn(mid(k % GRID_RES), mid(Math.floor(k / GRID_RES)));
      if (d > 220) [inland, a] = [inland + t.groundwater[k]!, a + 1];
      else if (d < 25) [shore, b] = [shore + t.groundwater[k]!, b + 1];
    }
    expect(inland / a / 255).toBeGreaterThan(0.7);
    expect(shore / b / 255).toBeLessThan(0.4);
  });
});

describe('the desert’s year', () => {
  it('is never hotter than 45°, and a heatwave is over when it isn’t hot', () => {
    let most = -Infinity;
    let least = Infinity;
    const hot = new Map<number, number>();
    for (const seed of SEEDS.slice(0, 6)) {
      const sim = Sim.create({ seed, preset: 'desert', disasters: false });
      sim.state.weather.intensity = 3;
      for (let h = 0; h < 24 * 12 * 3; h++) {
        sim.advance(TICKS_PER_HOUR);
        const w = sim.state.weather;
        most = Math.max(most, w.temp);
        if (w.kind !== 'heat') continue;
        const { month } = dateOf(sim.tick);
        hot.set(month, (hot.get(month) ?? 0) + 1);
        least = Math.min(least, w.mean);
      }
    }
    expect(most).toBeLessThanOrEqual(45);
    expect(most).toBeGreaterThan(41);
    // Summer has them, winter none, and the coolest day called one is a hot day.
    expect(hot.get(6)! + hot.get(7)!).toBeGreaterThan(20);
    for (const month of [10, 11, 0, 1, 2]) expect(hot.get(month), `month ${month}`).toBeUndefined();
    expect(least).toBeGreaterThanOrEqual(28);
  });

  it('a hot spell that outlasts the summer goes on as fine weather to its own end', () => {
    const sim = Sim.create({ seed: 'dry', preset: 'desert', disasters: false });
    sim.testMode = true;
    while (dateOf(sim.tick).month !== 8) sim.advance(TICKS_PER_MONTH);
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 60 });
    const { until } = sim.state.weather;
    sim.advance(TICKS_PER_HOUR);
    expect(sim.state.weather.kind).toBe('heat');
    while (sim.state.weather.kind === 'heat') {
      expect(sim.state.weather.mean).toBeGreaterThanOrEqual(28);
      sim.advance(TICKS_PER_HOUR);
    }
    expect(sim.tick).toBeLessThan(until);
    expect(sim.state.weather).toMatchObject({ kind: 'clear', strength: 0, until });
    expect(sim.state.weather.mean).toBeLessThan(28);
  });
});

describe('the desert', () => {
  it('has no pit in the flat top of a rock', () => {
    const n = HEIGHT_RES;
    for (const seed of SEEDS) {
      const h = land('desert', seed).heights;
      const filled = h.slice();
      fillPits(filled, n);
      // What is filled again is what was still a pit.
      expect(filled, seed).toEqual(h);
      // Checked apart from the filling: from any ground up on a rock there is a way off it that never climbs.
      const low = new Uint8Array(n * n);
      const order = [...h.keys()].sort((a, b) => h[a]! - h[b]!);
      for (const k of order) {
        const i = k % n;
        low[k] = !i || i === n - 1 || k < n || k >= n * n - n || h[k]! < 22 ? 1 : 0;
      }
      for (let again = true; again;) {
        again = false;
        for (const k of order) {
          if (low[k]) continue;
          if ([k - 1, k + 1, k - n, k + n].some((m) => low[m] && h[m]! <= h[k]!)) {
            low[k] = 1;
            again = true;
          }
        }
      }
      expect(low.indexOf(0), seed).toBe(-1);
    }
  });

  it('has one river to pump from, little ground water anywhere else, and oil', () => {
    for (const seed of SEEDS) {
      const t = land('desert', seed);
      const h = heightOf(t);
      const water = pieces((k) => h(k) < SHORE_HEIGHT);
      const wet = water.sizes.reduce((x, y) => x + y, 0) / (GRID_RES * GRID_RES);
      expect(wet, seed).toBeGreaterThan(0.01);
      expect(wet, seed).toBeLessThan(0.07);
      let dry = 0;
      let n = 0;
      let oil = 0;
      let mesa = 0;
      for (let k = 0; k < GRID_RES * GRID_RES; k++) {
        const ground = t.gen.desertGround(mid(k % GRID_RES), mid(Math.floor(k / GRID_RES)))!;
        if (t.oil[k]! > 90) oil++;
        if (h(k) > 35) mesa++;
        if (ground.green > 0 || h(k) < SHORE_HEIGHT) continue;
        n++;
        if (t.groundwater[k]! / 255 < 0.35) dry++;
      }
      expect(dry / n, seed).toBeGreaterThan(0.85);
      expect(oil / (GRID_RES * GRID_RES), seed).toBeGreaterThan(0.08);
      expect(mesa / (GRID_RES * GRID_RES), seed).toBeGreaterThan(0.015);
      expect(mesa / (GRID_RES * GRID_RES), seed).toBeLessThan(0.2);
      // The river lies a walk from the highway, never across the first streets.
      const hz = t.gen.params.highway.connectZ;
      let x = 24;
      while (x < MAP_SIZE && !t.isWater(x, hz)) x += 4;
      expect(x, seed).toBeGreaterThan(530);
      expect(x, seed).toBeLessThan(900);
    }
  });

  it('gives a pump at the old well by the highway its best, one further on a third, a river pump all its own', () => {
    for (const seed of SEEDS.slice(0, 5)) {
      const sim = Sim.create({ seed, preset: 'desert' });
      const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
      const share = (dx: number) => {
        const by = pumpWouldGive(sim, CIVIC.get('pump')!, hw.x + dx, hw.z + 20)!;
        return by.water / by.of;
      };
      expect(share(100), seed).toBeGreaterThan(0.85);
      expect(share(300), seed).toBeLessThan(0.45);
      let x = hw.x;
      while (!sim.terrain.isWater(x + 8, hw.z)) x += 8;
      const r = sim.dispatch({
        type: 'buildRoad',
        road: 'street',
        points: [
          { x: hw.x, z: hw.z },
          { x: x - 10, z: hw.z },
        ],
      });
      expect(r, seed).toMatchObject({ ok: true });
      // Straight on where that street ends, its wheel in the river.
      const last = Math.max(...((r.ok && r.created) || []).filter((id) => sim.state.net.segments.has(id)));
      const placed = deadEnds(sim.net, last, CIVIC.get('riverpump')!.d).some(
        ({ pose }) => sim.dispatch({ type: 'placeBuilding', def: 'riverpump', ...pose }).ok,
      );
      expect(placed, `${seed}: a river pump at the end of the street`).toBe(true);
    }
  });

  it('has a dry riverbed on the highway’s side: dry, low, and one a street can cross', () => {
    for (const seed of SEEDS.slice(0, 8)) {
      const sim = Sim.create({ seed, preset: 'desert' });
      const l = sim.terrain.gen.params.land!;
      if (l.kind !== 'desert') throw new Error('not a desert');
      const bed = l.washes[0]!.points.filter(([x]) => x > 60);
      let low = 0;
      for (const [x, z] of bed.slice(0, -2)) {
        const h = sim.terrain.heightAt(x, z);
        expect(h, `${seed} at ${x}, ${z}`).toBeGreaterThan(SHORE_HEIGHT);
        expect(h, `${seed} at ${x}, ${z}`).toBeLessThan(7.2);
        if (h < FLASH_FLOOD.level[0]) low++;
      }
      expect(low, seed).toBeGreaterThan(1);
      const [x, z] = bed[2]!;
      expect(
        sim.dispatch({
          type: 'buildRoad',
          road: 'street',
          points: [
            { x, z: z - 110 },
            { x, z: z + 110 },
          ],
        }),
        seed,
      ).toMatchObject({ ok: true });
    }
  });
});

describe('the climates’ year', () => {
  const year = (preset: MapPreset, years = 4) => {
    const sim = Sim.create({ seed: 'wx', preset, disasters: false });
    const out = { min: Infinity, max: -Infinity, snow: 0, wet: 0, storms: 0, hours: 0 };
    let was = '';
    for (let h = 0; h < 24 * 12 * years; h++) {
      sim.advance(TICKS_PER_HOUR);
      const w = sim.state.weather;
      out.min = Math.min(out.min, w.temp);
      out.max = Math.max(out.max, w.temp);
      out.snow = Math.max(out.snow, w.snow);
      out.hours++;
      if (w.kind === 'rain' || w.kind === 'storm') out.wet++;
      if (w.kind === 'storm' && was !== 'storm') out.storms++;
      was = w.kind;
      expect(w.flash).toBeUndefined();
    }
    return out;
  };

  it('the islands are warm all year, with showers and no snow', () => {
    const y = year('islands');
    expect(y.min).toBeGreaterThan(12);
    expect(y.snow).toBe(0);
    expect(y.wet / y.hours).toBeGreaterThan(0.1);
  });

  it('the desert is hot and dry, cold at night in winter, and storms now and then', () => {
    const y = year('desert');
    expect(y.max).toBeGreaterThan(38);
    expect(y.min).toBeLessThan(8);
    expect(y.snow).toBe(0);
    expect(y.wet / y.hours).toBeLessThan(0.12);
    expect(y.storms).toBeGreaterThan(0);
  });

  it('each season looks as the land wears it, whole again under a nuclear winter', () => {
    for (const [id, look] of Object.entries(LAND_LOOK)) {
      expect(CLIMATES).toHaveProperty(id);
      for (let s = 0; s < 4; s++) {
        const pure = [0, 1, 2, 3].map((k) => (k === s ? 1 : 0));
        const worn = landSeason(look, pure, 0);
        expect(
          worn.reduce((a, b) => a + b, 0),
          `${id} ${SEASONS[s]}`,
        ).toBeCloseTo(1, 6);
        expect(landSeason(look, pure, 1)).toEqual(pure);
        if (!look.seasons) expect(worn).toEqual(pure);
        else expect(worn[3], `${id}: nothing goes bare`).toBe(0);
      }
    }
  });
});

describe('a flash flood', () => {
  let town: Player;
  beforeAll(() => {
    town = new Player('careful', { seed: 'one', preset: 'desert' });
    for (let k = 0; k < 40 * 4 && town.sim.state.totals.population < 1_800; k++) {
      town.play();
      town.sim.advance(TICKS_PER_HOUR * 6);
    }
    expect(town.sim.state.totals.population).toBeGreaterThan(1_500);
  }, 120_000);
  const copy = () => {
    const sim = Sim.fromSave(JSON.parse(JSON.stringify(town.sim.save())));
    sim.testMode = true;
    sim.dispatch({ type: 'setWeather', intensity: 2 });
    return sim;
  };
  const storm = (sim: Sim, strength = 1) =>
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength, hours: 3 });
  /** Storms until one brings a flood (the dice are the hour's: three in four do). */
  const warned = (sim: Sim) => {
    for (let k = 0; k < 12 && !sim.state.weather.flash; k++) {
      storm(sim);
      if (!sim.state.weather.flash) sim.advance(TICKS_PER_HOUR);
    }
    return sim.state.weather.flash!;
  };

  it('is told of hours before, comes down the dry riverbed, and is gone the same day', () => {
    const sim = copy();
    const f = warned(sim);
    expect(f).toBeTruthy();
    const hours = (f.at - sim.state.tick) / TICKS_PER_HOUR;
    expect(hours).toBeGreaterThanOrEqual(FLASH_FLOOD.hours[0]);
    expect(hours).toBeLessThanOrEqual(FLASH_FLOOD.hours[1]);
    // In a riverbed, and under the desert's floor.
    expect(sim.terrain.gen.desertGround(f.x, f.z)!.wash).toBeGreaterThan(0.5);
    expect(f.level).toBeLessThan(6);
    const advice = sim.query({ type: 'advisors' }) as { title: string }[];
    expect(advice.some((a) => a.title === 'Flash flood coming')).toBe(true);
    const says = lifeNotice({ kind: 'flashFlood', info: { hours, x: f.x, z: f.z } })!;
    expect(says.text).toContain(`${hours} hours`);
    expect(says.at).toEqual({ x: f.x, z: f.z });
    checkInvariants(sim);
    sim.advance(f.at - sim.state.tick + TICKS_PER_HOUR);
    expect(sim.state.weather.flash).toBeUndefined();
    const flood = sim.state.disasters.find((d) => d.kind === 'flood')!;
    expect(flood).toMatchObject({ x: f.x, z: f.z, size: f.level, quick: true });
    expect(floodLevel(flood, flood.start + FLASH_FLOOD.riseTicks)).toBeCloseTo(f.level, 6);
    // The first streets, on the desert's floor, stay dry.
    const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
    for (let x = hw.x; x < hw.x + 400; x += 40)
      expect(sim.terrain.heightAt(x, hw.z)).toBeGreaterThan(FLASH_FLOOD.level[1]);
    checkInvariants(sim);
    sim.advance(TICKS_PER_HOUR * 10);
    expect(sim.state.disasters.some((d) => d.kind === 'flood')).toBe(false);
  });

  it('comes to a save and a copy of the city alike', () => {
    const a = copy();
    warned(a);
    const b = Sim.fromSave(JSON.parse(JSON.stringify(a.save())));
    b.testMode = true;
    for (const sim of [a, b]) sim.advance(TICKS_PER_HOUR * 9);
    expect(b.state.disasters).toEqual(a.state.disasters);
    expect(b.state.weather).toEqual(a.state.weather);
    expect(b.state.rng).toEqual(a.state.rng);
  });

  it('is called off when the player turns disasters, or the weather, off', () => {
    for (const off of [
      { type: 'setDisasters', on: false },
      { type: 'setWeather', intensity: 0 },
    ] as const) {
      const sim = copy();
      const f = warned(sim);
      expect(sim.stats().weather.flash).toBeTruthy();
      expect(sim.preview(off).ok).toBe(true);
      expect(sim.state.weather.flash).toBe(f);
      expect(sim.dispatch(off).ok).toBe(true);
      expect(sim.stats().weather.flash).toBeUndefined();
      sim.advance(f.at - sim.state.tick + TICKS_PER_HOUR);
      expect(sim.state.disasters.filter((d) => d.kind === 'flood')).toEqual([]);
    }
  });

  /** A town on a player's own map: flat meadow by a lake, in the desert's climate, its banks lowered or not. */
  const dryLake = (banks: boolean) => {
    const map = mapFromGenerator('dry', 'lakes', 'Dry lake', true);
    const line = (dz: number) => [60, 700].map((x) => ({ x, z: map.highwayZ - dz }));
    const ed = Sim.create({ editor: true }, map);
    const brush = { type: 'editMap', stroke: 1 } as const;
    for (let i = 0; i < 6; i++)
      ed.dispatch({ ...brush, brush: 'water', points: line(330), radius: 80, strength: 3 });
    if (banks) ed.dispatch({ ...brush, brush: 'lower', points: line(200), radius: 100, strength: 1 });
    ed.dispatch({ type: 'setMapInfo', climate: 'arid' });
    const sim = Sim.create({ sandbox: true, disasters: true, region: false }, exportMap(ed)!.map);
    sim.testMode = true;
    buildTown(sim, { length: 640, streets: 5 });
    sim.advance(TICKS_PER_MONTH);
    sim.dispatch({ type: 'setWeather', intensity: 2 });
    // (A storm a minute, until one brings a flood.)
    for (let k = 0; k < 40 && !sim.state.weather.flash; k++) {
      sim.advance(1);
      sim.state.totals.population = 2_000;
      storm(sim);
    }
    return sim;
  };

  it('on a map without a riverbed wets only homes on low banks, and is told so', () => {
    const sim = dryLake(true);
    const f = sim.state.weather.flash!;
    expect(f).toMatchObject({ shore: true });
    const under = [...sim.state.buildings.values()].map((b) => sim.terrain.heightAt(b.x, b.z) < f.level);
    expect(under).toContain(true);
    expect(under).toContain(false);
    const said = sim.events.find((e) => e.kind === 'flashFlood')!;
    const words = [
      lifeNotice(said)!.text,
      ...weatherLines(sim.stats().weather, sim.state.tick),
      ...(sim.query({ type: 'advisors' }) as { title: string; text: string }[])
        .filter((a) => a.title === 'Flash flood coming')
        .map((a) => a.text),
    ].filter((t) => /flood|Water will/i.test(t));
    expect(words).toHaveLength(3);
    expect(words.join()).not.toMatch(/riverbed|mesas|desert floor/);
  });

  it('is not warned of where no home by the water is low enough for one: a whole town would be under', () => {
    const sim = dryLake(false);
    expect(sim.state.weather).toMatchObject({ kind: 'storm', climate: 'arid' });
    expect(sim.state.weather.flash).toBeUndefined();
    expect(sim.events.filter((e) => e.kind === 'flashFlood')).toEqual([]);
  });

  it('never comes with disasters off, to a hamlet, or in another climate', () => {
    const off = copy();
    off.dispatch({ type: 'setDisasters', on: false });
    const hamlet = Sim.create({ seed: 'one', preset: 'desert', disasters: true });
    hamlet.testMode = true;
    const coast = copy();
    coast.state.weather.climate = 'maritime';
    for (const sim of [off, hamlet, coast])
      for (let k = 0; k < 12; k++) {
        storm(sim);
        expect(sim.state.weather.flash).toBeUndefined();
        sim.advance(TICKS_PER_HOUR);
      }
  });
});

describe('founding there', () => {
  it('matches offer both lands, to every city alike', () => {
    expect(MATCH_PRESETS.slice(-2)).toEqual(['islands', 'desert']);
    for (const preset of ['islands', 'desert'] as const)
      expect(cleanMatchSettings({ ...defaultMatch('abcde'), preset })?.preset).toBe(preset);
  });

  it('weekly challenges come to them from a week not yet played, on maps the mayor grows a town on', () => {
    for (const preset of ['islands', 'desert'])
      expect(CHALLENGE_LANDS.filter((m) => m.preset === preset).length, preset).toBeGreaterThan(5);
    for (let w = 0; w < LANDS_WEEK; w++)
      expect(['river', 'coast', 'lakes', 'highlands'], `week ${w}`).toContain(challengeFor(w).preset);
    const after = Array.from({ length: 60 }, (_, k) => challengeFor(LANDS_WEEK + k).preset);
    expect(after).toContain('islands');
    expect(after).toContain('desert');
    expect(after.filter((p) => p === 'islands' || p === 'desert').length).toBeLessThan(35);
  });

  it.each([
    ['islands', 'one'],
    ['desert', 'one'],
  ] as const)('a careful mayor’s six years on the %s neither fail nor walk it', (preset, seed) => {
    const p = new Player('careful', { seed, preset });
    for (let k = 0; k < 72 * 4; k++) {
      p.play();
      p.sim.advance(TICKS_PER_HOUR * 6);
    }
    const s = p.stats();
    expect(s.population).toBeGreaterThan(6_000);
    expect(s.population).toBeLessThan(70_000);
    expect(s.treasury).toBeGreaterThan(0);
    expect(p.sim.state.tick).toBe(72 * TICKS_PER_MONTH);
    checkInvariants(p.sim);
  });
});

describe('the scenery beyond', () => {
  it('has the highway on dry ground all its length, and nothing broken', () => {
    for (const preset of ['islands', 'desert'] as const)
      for (const seed of SEEDS.slice(0, 6)) {
        const gen = TerrainGen.create(seed, preset);
        const { lineX } = gen.params.highway;
        for (let z = -3000; z <= MAP_SIZE + 3000; z += 40)
          expect(gen.height(lineX, z), `${preset} ${seed} at ${z}`).toBeGreaterThan(1.5);
        for (let k = 0; k < 900; k++) {
          const h = gen.height(-3000 + (k % 30) * 278, -3000 + Math.floor(k / 30) * 278);
          expect(h > -30 && h < 330, `${preset} ${seed}: ${h}`).toBe(true);
        }
      }
  });
});
