import { Color, Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { makeDesign } from '../src/models/kit/design';
import { reachable } from '../scripts/lib/zonedLots';
import { TimelapseRecorder } from '../src/client/timelapse';
import type { TimelapseStore } from '../src/client/timelapseStore';
import type { ClientWorld } from '../src/client/world';
import { ZONED_DEFS } from '../src/data/buildings';
import { PAINTS, type PaintId } from '../src/data/paints';
import type { Game } from '../src/game';
import { ROLES, type Role } from '../src/models/roles';
import { targetOf } from '../src/models/spec';
import { OWN_GLOW } from '../src/render/assets/builder';
import { handmade } from '../src/render/assets/handmade';
import { assets, VARIANTS } from '../src/render/assets/registry';
import { Arrays, appendModel } from '../src/render/modelMerge';
import { apart, glowOf, PAINT_SETS } from '../src/render/paints';
import { Paintwork, type Painter } from '../src/render/paintwork';
import type { BuildingData, DistrictData } from '../src/sim/protocol';
import { known } from './knownDesign';

const recipes = await loadRecipes();
const zoned = recipes.filter((r) => ZONED_DEFS.has(r.id.slice(0, 4)));
const IDS = PAINTS.map((p) => p.id);
const code = (hex: string) => parseInt(hex, 16);
/** A design's own colour for a role, as it is drawn. */
const ownOf = (def: string, w: number, d: number, look: number, role: Role): number | null => {
  const c = assets.zonedDesign(def, w, d, look)!.colors[ROLES.indexOf(role)];
  return c ? new Color(...c).getHex() : null;
};

/** Every look of every lot a zoned building can stand on. */
function* everyLook(): Generator<[def: string, w: number, d: number, look: number]> {
  const lots = reachable();
  const seen = new Set<string>();
  for (const def of ZONED_DEFS.values())
    for (const [w, d] of lots.get(`${def.zone}${def.density}${def.level}`)!)
      for (let look = 0; look < VARIANTS; look++) {
        // (A deeper lot looks no different.)
        const k = `${def.id}@${w}:${assets.zonedAppearance(def.id, w, d, look)}`;
        if (seen.has(k)) continue;
        seen.add(k);
        yield [def.id, w, d, look];
      }
}
/** What each copy on a lot is painted, by role: from the appearance, which is what is drawn. */
const copies = (def: string, w: number, d: number, look: number, paint: PaintId | null) =>
  assets
    .zonedAppearance(def, w, d, look, paint)
    .split('|')
    .map((s) => {
      const list = s.slice(s.indexOf(':') + 1).split(',');
      return (role: Role): number | null => {
        const hex = list[ROLES.indexOf(role)];
        return hex ? code(hex) : ownOf(def, w, d, look, role);
      };
    });

beforeAll(() => handmade.set(zoned.map(known)));
afterAll(() => handmade.set([]));

describe('the paints', () => {
  it('are sets of proper colours, each with room for a street to vary', () => {
    expect(Object.keys(PAINT_SETS).sort()).toEqual([...IDS].sort());
    for (const id of IDS) {
      const { for: uses, glow, ...set } = PAINT_SETS[id];
      for (const part of [set, ...Object.values(uses ?? {})])
        for (const [role, list] of Object.entries(part)) {
          expect(new Set(list).size, `${id} ${role}`).toBe(list.length);
          for (const c of list) expect(c, `${id} ${role}`).toMatch(/^#[0-9a-f]{6}$/);
          if (role !== 'trim') expect(list.length, `${id} ${role}`).toBeGreaterThanOrEqual(3);
        }
      expect(set.roofs.length, id).toBeGreaterThanOrEqual(5);
      // A lit window is 0.6 to 1: what shines beside it is no brighter.
      for (const g of Object.values(glow ?? {})) expect(g > 0 && g < 1, id).toBe(true);
    }
  });

  it('keep roof, door, awning and sign clear of the wall behind them, on every building there is', () => {
    const least: Record<string, number> = {};
    for (const [def, w, d, look] of everyLook())
      for (const id of IDS)
        for (const worn of copies(def, w, d, look, id)) {
          const wall = worn('wall') ?? worn('wall_alt');
          if (wall === null) continue;
          for (const role of ['roof', 'door', 'awning', 'sign'] as Role[]) {
            const c = worn(role);
            // (A part in a colour of the design's own is as it was built.)
            if (c === null || c === ownOf(def, w, d, look, role)) continue;
            least[role] = Math.min(least[role] ?? Infinity, Math.sqrt(apart(c, wall)));
          }
        }
    expect(least.roof).toBeGreaterThanOrEqual(70);
    expect(least.door).toBeGreaterThanOrEqual(130);
    expect(least.awning).toBeGreaterThanOrEqual(110);
    expect(least.sign).toBeGreaterThanOrEqual(110);
  });

  it('keep the windows clear of the walls round them, and glass as it is', () => {
    const near: string[] = [];
    for (const [def, w, d, look] of everyLook())
      for (const id of IDS)
        for (const worn of copies(def, w, d, look, id))
          for (const g of ['glass', 'shop_glass'] as Role[]) {
            const [glass, wall] = [worn(g), worn('wall')];
            if (glass === null || wall === null) continue;
            expect(glass).toBe(ownOf(def, w, d, look, g));
            if (apart(glass, wall) < 60 * 60) near.push(`${def}/${look} ${id} ${g}`);
          }
    expect(near).toEqual([]);
  });

  it('never make two looks alike that weren’t, in one paint or where two meet', () => {
    const lots = reachable();
    for (const def of ZONED_DEFS.values())
      for (const [w, d] of lots.get(`${def.zone}${def.density}${def.level}`)!) {
        const looks = [...Array(VARIANTS).keys()];
        const as = (paint: PaintId | null) =>
          looks.map((k) => assets.zonedAppearance(def.id, w, d, k, paint));
        const built = as(null);
        const all = new Set(built);
        for (const id of IDS) {
          const painted = as(id);
          painted.forEach((p, k) => {
            const twin = painted.indexOf(p);
            expect(built[twin], `${def.id}@${w}x${d} ${id}: ${twin} and ${k}`).toBe(built[k]);
            expect(all.has(p) && twin === k, `${def.id}@${w}x${d} ${id}: ${k}`).toBe(false);
            all.add(p);
          });
        }
      }
  });

  it('leave a design’s shape, place and turn as they are', () => {
    const shape = (s: string) => s.split('|').map((c) => c.slice(0, c.indexOf(':')));
    for (const [def, w, d, look] of everyLook())
      for (const id of IDS)
        expect(shape(assets.zonedAppearance(def, w, d, look, id))).toEqual(
          shape(assets.zonedAppearance(def, w, d, look)),
        );
  });
});

describe('a painted building, made', () => {
  const LOTS: Record<string, [w: number, d: number]> = {
    ...{ R013: [2, 3], R113: [3, 3], C013: [2, 2], I011: [2, 2] },
  };
  const ID = Object.keys(LOTS);
  const lot = (def: string) => LOTS[def]!;
  beforeAll(async () => {
    const list = await Promise.all(
      zoned
        .filter((r) => ID.includes(r.id))
        .map((r) => {
          const t = targetOf(r.id)!;
          return makeDesign(r, { kind: t.kind, def: t.def, design: t.design });
        }),
    );
    handmade.set(list);
  });
  afterAll(() => handmade.set(zoned.map(known)));

  it('differs in its colours alone, and holds everything else once for all its paints', () => {
    for (const def of ID) {
      const [w, d] = lot(def);
      const built = assets.zoned(def, w, d, 0);
      const painted = assets.zoned(def, w, d, 0, 'seaside');
      expect(painted.pos, def).toBe(built.pos);
      expect(painted.emi).toBe(built.emi);
      expect(painted.packed!.nrm).toBe(built.packed!.nrm);
      expect(painted.packed!.col).not.toEqual(built.packed!.col);
      expect(assets.zoned(def, w, d, 0, 'seaside')).toBe(painted);
      // From afar too, in whatever order they are first drawn.
      const autumn = assets.zoned(def, w, d, 0, 'autumn');
      expect(autumn.sky!.pos, `${def} on the skyline`).toBe(built.sky!.pos);
      expect(painted.far!.pos, `${def} from afar`).toBe(built.far!.pos);
      expect(autumn.far!.packed!.nrm).toBe(built.far!.packed!.nrm);
      expect(painted.sky!.pos).toBe(built.sky!.pos);
      expect(autumn.pos).toBe(built.pos);
      // Neon shines after dark, and in the daytime is a colour like any other.
      const neon = assets.zoned(def, w, d, 0, 'neon');
      expect(neon.pos).toBe(built.pos);
      const lamps = (e: Float32Array) => e.reduce((n, v) => n + (v > OWN_GLOW ? 1 : 0), 0);
      expect(lamps(built.emi)).toBe(0);
      expect(lamps(neon.emi), def).toBeGreaterThan(0);
    }
    expect(Object.keys(glowOf('neon')!)).not.toContain('wall');
    // What nothing wears any more is let go; what is worn is the same look as before.
    const [w, d] = lot('R013');
    const kept = assets.zoned('R013', w, d, 0, 'seaside');
    const gone = assets.zoned('R013', w, d, 0);
    assets.keepPaints(new Set<PaintId | null>(['seaside']));
    expect(assets.zoned('R013', w, d, 0, 'seaside')).toBe(kept);
    const again = assets.zoned('R013', w, d, 0);
    expect(again).not.toBe(gone);
    expect(again.pos).toBe(kept.pos);
    expect(again.packed!.col).toEqual(gone.packed!.col);
  });

  it('still shows that it is empty or burnt, whatever it wears', () => {
    /** How bright each corner is, in all. */
    const light = (def: string, id: PaintId | null, state: boolean | number) => {
      const out = new Arrays(false);
      appendModel(out, assets.zoned(def, ...lot(def), 0, id), 0, 0, 0, 0, state);
      const p = out.geometry().getAttribute('paint').array;
      let [sum, colourful, lit] = [0, 0, 0];
      for (let i = 0; i < out.n; i++) {
        const rgb = [p[i * 4]!, p[i * 4 + 1]!, p[i * 4 + 2]!];
        sum += rgb[0]! + rgb[1]! + rgb[2]!;
        colourful += Math.max(...rgb) - Math.min(...rgb);
        if (out.glow(i) > 0) lit++;
      }
      return { sum, colourful, lit: lit > 0 };
    };
    for (const def of ID)
      for (const id of [null, ...IDS]) {
        const [well, empty, burnt] = [light(def, id, false), light(def, id, true), light(def, id, 1)];
        expect(well.lit, `${def} ${id}`).toBe(true);
        expect([empty.lit, burnt.lit], `${def} ${id}`).toEqual([false, false]);
        expect(empty.sum / well.sum, `${def} ${id}`).toBeLessThan(0.65);
        // (As grey as it goes as built: yards and glass are the same for all.)
        expect(empty.colourful / well.colourful, `${def} ${id}`).toBeLessThan(0.5);
        expect(burnt.sum / well.sum, `${def} ${id}`).toBeLessThan(0.3);
      }
  });
});

describe('painting a town', () => {
  const at = (id: number, x: number, z = 0) =>
    ({ id, def: 'R013', x, z, w: 1, d: 1, variant: 0, state: 1 }) as BuildingData;
  /** A page's copy of a city: a row of houses, and a district from 400 m on. */
  const town = () => {
    const w = {
      buildings: new Map(Array.from({ length: 20 }, (_, i) => [i + 1, at(i + 1, i * 50 + 10)])),
      districts: new Map<number, DistrictData['list'][number]>(),
      districtsVersion: 0,
      paint: null as PaintId | null,
      districtAt: (x: number) => (x >= 400 ? 1 : 0),
    };
    const log: { ready: number[]; done: number[][]; worn: (string | null)[][] } = {
      ready: [],
      done: [],
      worn: [],
    };
    const painter: Painter = {
      ready: (b) => log.ready.push(b.id),
      done: (ids) => log.done.push(ids),
      behind: () => 0,
      finished: (worn) => log.worn.push([...worn].sort()),
    };
    const p = new Paintwork(w as unknown as ClientWorld, painter);
    p.begin();
    const wears = () => [...w.buildings.values()].map((b) => p.of(b));
    return { w, p, log, wears };
  };
  const eye = new Vector3(500, 60, 0);

  it('goes block by block, the nearest first, each building in its old paint until its turn', () => {
    const { w, p, log, wears } = town();
    p.update(eye);
    expect(log.done).toEqual([]);
    w.paint = 'seaside';
    w.districtsVersion++;
    p.update(eye);
    expect(p.busy).toBe(true);
    expect(log.done).toHaveLength(1);
    const first = log.done[0]!;
    const far = (id: number) => Math.abs(w.buildings.get(id)!.x - eye.x);
    expect(Math.max(...first.map(far))).toBeLessThan(200);
    expect(wears().filter(Boolean)).toHaveLength(first.length);
    // Another choice while it is at it: nothing is left in between.
    w.paint = 'autumn';
    w.districtsVersion++;
    while (p.busy || log.worn.length === 0) p.update(eye);
    expect(new Set(wears())).toEqual(new Set(['autumn']));
    expect(log.worn).toEqual([['autumn']]);
  });

  it('lets go of what was made ready for a trial taken off before a block of it was done', () => {
    const { p, log } = town();
    p.update(eye);
    p.trial = { paint: 'neon' };
    // (A phone: no more than a building's look fits in a frame.)
    p.frameMs = -1;
    p.update(eye);
    expect([p.busy, log.done.length, log.worn.length]).toEqual([true, 0, 0]);
    p.trial = null;
    p.update(eye);
    expect([p.busy, log.done.length]).toEqual([false, 0]);
    expect(log.worn).toEqual([[null]]);
  });

  it('is only being tried until the town is in its own colours again: no picture that is kept is taken of it', () => {
    const { w, p } = town();
    const paintwork = p;
    let taken = 0;
    const game = {
      settings: { timelapse: true },
      mode: 'play',
      world: { stats: { tick: 0 } },
      renderer: { buildings: { paintwork } },
    };
    vi.stubGlobal('document', { visibilityState: 'visible' });
    const lapse = new TimelapseRecorder(game as unknown as Game, {} as TimelapseStore);
    lapse.key = 'city';
    lapse.capture = () => void taken++;
    /** A step of the timelapse goes by: was a frame of it kept? */
    const step = () => {
      const had = taken;
      game.world.stats.tick += lapse.step;
      lapse.frame();
      return taken > had;
    };
    p.update(eye);
    lapse.frame();
    expect(step()).toBe(true);
    p.trial = { paint: 'neon' };
    expect(step()).toBe(false);
    p.update(eye, true);
    expect([p.busy, step()]).toEqual([false, false]);
    // Taken off: not before the last block has its own colours back.
    p.trial = null;
    expect(step()).toBe(false);
    p.update(eye);
    expect([p.busy, step()]).toEqual([true, false]);
    p.update(eye, true);
    // (The frame that waited is due at once.)
    lapse.frame();
    expect(taken).toBe(2);
    // Kept, it is the city's.
    p.trial = { paint: 'autumn' };
    p.keeping = true;
    w.paint = 'autumn';
    w.districtsVersion++;
    p.update(eye, true);
    expect(step()).toBe(true);
    vi.unstubAllGlobals();
  });

  it('gives a district its own, “as built” too, and a trial shows on this page until it is kept or dropped', () => {
    const { w, p, wears, log } = town();
    w.districts.set(1, { id: 1, name: 'Harbour', color: 0, policies: [], paint: 'built' });
    w.paint = 'forest';
    w.districtsVersion++;
    p.update(eye, true);
    expect(wears()).toEqual(Array.from({ length: 20 }, (_, i) => (i * 50 + 10 < 400 ? 'forest' : null)));
    expect(log.worn.at(-1)).toEqual(['forest', null].sort());
    p.trial = { paint: 'neon', district: 1 };
    p.update(eye, true);
    expect(new Set(wears())).toEqual(new Set(['forest', 'neon']));
    // Another place on trial leaves a district's own alone.
    p.trial = { paint: 'paper' };
    p.update(eye, true);
    expect(new Set(wears())).toEqual(new Set(['paper', null]));
    // Kept: on show until the city says so itself, and never back to the old one in between.
    p.keeping = true;
    p.update(eye, true);
    expect(p.trial).not.toBeNull();
    w.paint = 'paper';
    w.districtsVersion++;
    p.update(eye, true);
    expect([p.trial, p.keeping]).toEqual([null, false]);
    expect(new Set(wears())).toEqual(new Set(['paper', null]));
    // A building that comes later is painted before it is drawn; one that goes is forgotten.
    const b = at(99, 120);
    p.came(b);
    expect(p.of(b)).toBe('paper');
    p.went(99);
    expect(p.of(b)).toBeNull();
    // Dropped, or the district gone: as the city.
    w.districts.clear();
    w.districtAt = () => 0;
    w.districtsVersion++;
    p.update(eye, true);
    expect(new Set(wears())).toEqual(new Set(['paper']));
  });
});
