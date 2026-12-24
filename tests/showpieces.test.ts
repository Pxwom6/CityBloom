import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { reachable } from '../scripts/lib/zonedLots';
import type { ClientWorld } from '../src/client/world';
import { ZONED_DEFS } from '../src/data/buildings';
import { LETTERED, SHOW, SHOWS, sightOf } from '../src/data/showpieces';
import { CELL } from '../src/data/zones';
import { assets, VARIANTS } from '../src/render/assets/registry';
import { appearance, handmade } from '../src/render/assets/handmade';
import { inOrder, likelyWorn, Looks, touching, worn } from '../src/render/buildingLooks';
import type { BuildingData } from '../src/sim/protocol';
import { SpatialHash } from '../src/sim/world/spatial';
import { known } from './knownDesign';

const recipes = await loadRecipes();
const zoned = recipes.filter((r) => ZONED_DEFS.has(r.id.slice(0, 4)));

const designs = zoned.map(known);

/** A page's copy of a city's buildings: just what looks go by. */
class Town {
  buildings = new Map<number, BuildingData>();
  bldHash = new SpatialHash(32);
  world = this as unknown as ClientWorld;

  set(b: BuildingData): void {
    this.take(b.id);
    const r = (Math.max(b.w, b.d) * CELL) / 2;
    this.buildings.set(b.id, b);
    this.bldHash.insert(b.id, { minX: b.x - r, minZ: b.z - r, maxX: b.x + r, maxZ: b.z + r });
  }

  take(id: number): void {
    this.buildings.delete(id);
    this.bldHash.remove(id);
  }
}

/** Dice that fall the same every time. */
function dice(seed: number): (n: number) => number {
  let s = seed;
  return (n) => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.floor((s / 2 ** 32) * n);
  };
}

const building = (id: number, def: string, x: number, z: number, w: number, d: number, variant: number) =>
  ({ id, def, x, z, w, d, variant, state: 1 }) as BuildingData;

/** Rows of lots along streets, a mix of what towns are made of. */
function town(seed: number, defs = ['R003@1x2', 'R011@1x2', 'C013@1x1', 'I111@2x3', 'I011@2x2']): Town {
  const roll = dice(seed);
  const t = new Town();
  let id = 1;
  for (let row = 0; row < 16; row++) {
    const [def, lot] = defs[row % defs.length]!.split('@') as [string, string];
    const [w, d] = lot.split('x').map(Number) as [number, number];
    for (let x = 0; x < 640; x += w * CELL)
      if (roll(10)) t.set(building(id++, def, x, row * 32, w, d, roll(1 << 16)));
  }
  return t;
}

const apart = (a: BuildingData, b: BuildingData) => Math.hypot(a.x - b.x, a.z - b.z);

const look = (looks: Looks, b: BuildingData) => assets.zonedWheel(b.def, b.w, b.d).looks[looks.look(b)]!;

/** What a page that has only just come sees: a look and an appearance for every building. */
const fresh = (t: Town) => {
  const looks = new Looks(t.world);
  return new Map(inOrder(t.world).map((b) => [b.id, `${looks.look(b)} ${looks.appearance(b)}`]));
};

beforeAll(() => handmade.set(designs));
afterAll(() => handmade.set([]));

describe('how much of a show each building makes', () => {
  it('is said of designs there are, and of zoned buildings alone', () => {
    const ids = new Set(zoned.map((r) => r.id));
    expect([...SHOWS.keys()].filter((id) => !ids.has(id))).toEqual([]);
    // Most buildings are everyday ones.
    expect(SHOWS.size).toBeLessThan(ids.size / 2);
  });

  it('never draws letters in a mirror', () => {
    // Every design with an A, a B or a C on one of its blocks is known to have them…
    const lettered = zoned.filter((r) => r.pieces.some((p) => /^[A-Z]$/.test(String(p.o?.sign ?? ''))));
    expect([...LETTERED].sort()).toEqual(lettered.map((r) => r.id).sort());
    // …and none of its looks is turned left to right, as every other look of the rest is.
    const mirrored = (id: string) => {
      const m = designs.find((d) => d.id === id)!;
      const at = (rank: number) =>
        appearance(m, { W: m.w, D: m.d, seed: rank, rank, mirror: true }).includes('~');
      return Array.from({ length: VARIANTS }, (_, rank) => at(rank)).filter(Boolean).length;
    };
    for (const id of LETTERED) expect(mirrored(id), id).toBe(0);
    expect(mirrored('R203')).toBeGreaterThan(0);
  });

  it('leaves an everyday building to choose on nearly every lot', () => {
    const lots = reachable();
    const loud: string[] = [];
    for (const def of ZONED_DEFS.values())
      for (const [w, d] of lots.get(`${def.zone}${def.density}${def.level}`)!) {
        const wheel = assets.zonedWheel(def.id, w, d);
        const fit = wheel.looks.map((l) => l.design!);
        expect(fit.every(Boolean), `${def.id} on ${w}x${d}`).toBe(true);
        expect(wheel.calm).toBeGreaterThanOrEqual(VARIANTS / 2);
        const quiet = wheel.looks.slice(0, wheel.calm).map((l) => l.design!.show ?? 0);
        const least = Math.min(...fit.map((m) => m.show ?? 0));
        // The first of the looks are the quietest designs that fit, whatever they are.
        expect(new Set(quiet)).toEqual(new Set([least]));
        if (least === 2) loud.push(`${def.id}@${w}x${d}`);
      }
    // Nowhere but showpieces to choose from.
    expect(loud).toEqual([]);
  });

  it('gives a character or a showpiece two of a lot’s twelve looks, and each design its paints in turn', () => {
    const { looks, calm } = assets.zonedWheel('R011', 1, 2);
    expect(looks.map((l) => l.design!.id)).toEqual([...Array<string>(10).fill('R011'), 'R011-2', 'R011-2']);
    expect([calm, looks.map((l) => l.rank)]).toEqual([10, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1]]);
    const works = assets.zonedWheel('I111', 2, 3).looks.map((l) => l.design!.id);
    expect(works).toEqual([...Array<string>(8).fill('I111'), 'I111-2', 'I111-2', 'I111-3', 'I111-3']);
    // Where none makes a show, or none is known to, the designs take turns as they always have.
    const plain = assets.zonedWheel('R013', 1, 2);
    expect(plain.calm).toBe(VARIANTS);
    expect(plain.looks.slice(0, 4).map((l) => l.design!.id)).toEqual([
      'R013-2',
      'R013-3',
      'R013-4',
      'R013-2',
    ]);
    handmade.set(designs.map((m) => ({ ...m, show: undefined })));
    expect(assets.zonedWheel('R011', 1, 2).looks.map((l) => l.design!.design)).toEqual(
      Array.from({ length: VARIANTS }, (_, i) => 1 + (i % 2)),
    );
    handmade.set(designs);
  });
});

describe('a city of them', () => {
  const t = town(5);
  const looks = new Looks(t.world);
  const all = inOrder(t.world);

  it('is mostly everyday buildings, with a character here and a showpiece there', () => {
    const by = [0, 0, 0];
    for (const b of all) by[look(looks, b).show]!++;
    expect(all.length).toBeGreaterThan(400);
    expect(by[0]! / all.length).toBeGreaterThan(0.9);
    expect(by[1]).toBeGreaterThan(5);
    expect(by[2]).toBeGreaterThan(3);
    expect(by[2]! / all.length).toBeLessThan(0.04);
  });

  it('has no two of one showpiece, or of one character, in sight of each other', () => {
    for (const a of all)
      for (const b of all) {
        const l = look(looks, a);
        if (a.id >= b.id || !l.show || look(looks, b).design !== l.design) continue;
        expect(apart(a, b)).toBeGreaterThanOrEqual(SHOW.sight[l.show]);
      }
  });

  it('sets as many different ones about as it can where a type is all characters and showpieces', () => {
    // An egg farm or a pumpkin farm, and nothing else for that lot.
    const farms = town(3, ['I012@2x2', 'R003@1x2', 'R013@1x2', 'R003@1x2']);
    const seen = new Looks(farms.world);
    const loud = inOrder(farms.world).filter((b) => b.def === 'I012');
    const design = (b: BuildingData) => look(seen, b).design!;
    expect(new Set(loud.map((b) => design(b).id)).size).toBe(2);
    for (const b of loud) {
      const before = loud.filter((o) => o.id < b.id && apart(o, b) < SHOW.sight[design(o).show!]);
      const others = new Set(before.map((o) => design(o).id));
      if (others.size < 2) expect([...others]).not.toContain(design(b).id);
    }
  });

  it('has one tower of letters to a skyline, however long the row of towers', () => {
    const letters = known(zoned.find((r) => r.id === 'R203-2')!);
    expect(letters.show).toBe(2);
    // (Towers as tall as they are made: what is known of the others here is a house's height.)
    handmade.set(designs.map((m) => (/^[RC]2/.test(m.id) ? { ...m, h: 60 } : m)));
    try {
      const towers = town(11, [`R203@${letters.w / CELL}x${letters.d / CELL}`, 'R003@1x2']);
      const seen = new Looks(towers.world);
      const abc = inOrder(towers.world).filter((b) => look(seen, b).design?.id === letters.id);
      expect(abc.length).toBeGreaterThan(0);
      for (const a of abc)
        for (const b of abc) if (a.id < b.id) expect(apart(a, b)).toBeGreaterThanOrEqual(sightOf(2, 60));
      expect(sightOf(2, 60)).toBeGreaterThan(SHOW.sight[2]);
      expect(sightOf(2, 10)).toBe(SHOW.sight[2]);
    } finally {
      handmade.set(designs);
    }
  });

  it('has no two alike side by side', () => {
    for (const a of all)
      for (const b of all)
        if (a.id < b.id && touching(a, b)) expect(looks.appearance(a)).not.toBe(looks.appearance(b));
  });

  it.each([9, 23, 71])('looks the same to everyone, whoever saw it grow or came just now (%i)', (seed) => {
    const roll = dice(seed);
    const grown = new Town();
    const seen = new Looks(grown.world);
    const drawn = new Map<number, string>();
    const draw = (ids: Iterable<number>) => {
      for (const id of ids) {
        const b = grown.buildings.get(id);
        if (b) drawn.set(id, `${seen.look(b)} ${seen.appearance(b)}`);
        else drawn.delete(id);
      }
    };
    const change = (ids: number[]) => {
      const others = seen.settle(ids);
      draw(ids);
      draw(others);
      return others.length;
    };
    // It is built a street at a time, some of it knocked down and some of it replaced or grown into another
    // type (a building keeps its number through that).
    let next = 1;
    let moved = 0;
    for (const b of all) {
      const ids = [next];
      grown.set({ ...b, id: next++ });
      if (roll(4) === 0) {
        const old = 1 + roll(next - 1);
        const was = grown.buildings.get(old);
        if (was && roll(2)) grown.take(old);
        else if (was)
          grown.set({ ...was, def: { R003: 'R013', R011: 'R001', R013: 'R011' }[was.def] ?? was.def });
        ids.push(old);
      }
      moved += change(ids);
      if (next % 60 === 0) expect(drawn).toEqual(fresh(grown));
    }
    expect(drawn).toEqual(fresh(grown));
    // It does come up that one building's going changes another, but seldom.
    expect(moved).toBeGreaterThan(0);
    expect(moved / next).toBeLessThan(0.1);
  });

  it('stays as it is when buildings change in what they need, and not in what they are', () => {
    const b = all[40]!;
    const before = looks.look(b);
    t.set({ ...b, flags: 2, fire: 0.5 } as BuildingData);
    expect(looks.settle([b.id])).toEqual([]);
    expect(looks.look(t.buildings.get(b.id)!)).toBe(before);
  });

  it('is known from its save well enough to have its models ready', () => {
    const wears = worn(
      { ...t.world, buildings: t.buildings, civics: new Map() } as ClientWorld,
      new Looks(t.world),
    );
    const likely = likelyWorn({ buildings: { $m: all.map((b) => [b.id, b]) } });
    const missed = [...wears].filter((m) => !likely.has(m));
    expect(missed.map((m) => m.id)).toEqual([]);
  });
});
