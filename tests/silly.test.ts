/** The flying saucer and the giant duck (docs/plans/silly-disasters.md): whole visits, and what a mayor can do. */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { sillyNotice, sillyNow, sillyReport, untilWords } from '../src/client/sillyWords';
import { CIVIC } from '../src/data/civic';
import { SILLY, SILLY_KINDS, type SillyKind } from '../src/data/silly';
import { GRID_CELL, GRID_RES, MAP_SIZE } from '../src/data/world';
import { checkInvariants } from '../src/sim/invariants';
import { Rng } from '../src/sim/rng';
import { decodeSave } from '../src/sim/saveBytes';
import type { SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { cityCentre } from '../src/sim/systems/disasters';
import { sillyAt, sillyVisitors, type SillyAct } from '../src/sim/systems/silly';
import { nearestWater } from '../src/sim/systems/sillyWays';
import { checksum } from '../src/sim/sync';
import { TICKS_PER_HOUR, TICKS_PER_MONTH, dateOf } from '../src/sim/time';
import { accessOf, BState } from '../src/sim/world/buildings';
import type { Civic } from '../src/sim/world/civic';
import { lakeTown } from './disasterTown';
import { buildTown, newSim, placeAlong, serveTown } from './helpers';
import { openSave } from './lifeTown';

/** A town, copied for each test: what is done to one is not done to the next. */
let inland: SaveFile;
let ashore: SaveFile;
let shore = { x: 0, z: 0 };
const copy = (s: SaveFile): Sim => {
  const sim = Sim.fromSave(JSON.parse(JSON.stringify(s)) as SaveFile);
  sim.testMode = true;
  return sim;
};

beforeAll(() => {
  const a = newSim({ disasters: false });
  const town = buildTown(a);
  placeAlong(a, 'park_small', town.streets[1]!);
  serveTown(a);
  a.advance(TICKS_PER_MONTH * 3);
  inland = a.save('Inland', true) as SaveFile;
  const b = newSim({ seed: 'b', preset: 'lakes', disasters: false });
  const lake = lakeTown(b);
  placeAlong(b, 'park_small', lake.avenue[0]!);
  b.advance(TICKS_PER_MONTH * 3);
  ashore = b.save('Ashore', true) as SaveFile;
  shore = lake.shore;
}, 120_000);

interface Seen {
  acts: SillyAct[];
  /** What was lifted, and what was set down again. */
  up: string[];
  down: string[];
  over: Record<string, number | string> | null;
  events: string[];
}

/** Play until it has been and gone, checking the city as it goes. */
function play(sim: Sim, each?: (act: SillyAct) => void): Seen {
  const seen: Seen = { acts: [], up: [], down: [], over: null, events: [] };
  let was = '';
  sim.events.length = 0;
  for (let i = 0; i < 6000; i++) {
    sim.step();
    for (const e of sim.events.splice(0)) {
      seen.events.push(e.kind);
      if (e.kind === 'disasterOver') seen.over = e.info!;
    }
    if (i % 20 === 0) checkInvariants(sim);
    const v = sim.state.disasters.find((d) => d.visit)?.visit;
    if (!v) {
      if (seen.acts.length) return seen;
      continue;
    }
    if (`${v.act}:${v.from}` === was) continue;
    was = `${v.act}:${v.from}`;
    seen.acts.push(v.act);
    if (v.act === 'beam') seen.up.push(v.now!.what);
    if (v.act === 'drop') seen.down.push(v.now!.what);
    each?.(v.act);
  }
  throw new Error(`never over: ${seen.acts.join(' ')}`);
}
const loose = (sim: Sim, kind: SillyKind, at = cityCentre(sim)) =>
  sim.dispatch({ type: 'disaster', kind, at });
const count = (sim: Sim, state: BState) =>
  [...sim.state.buildings.values()].filter((b) => b.state === state).length;
const marks = (sim: Sim, k: string) => sim.state.silly!.marks.filter((m) => m.k === k);

describe('the flying saucer', () => {
  it('is seen first, looks round, lifts one of everything, puts most of it back wrong, and leaves a crop circle', () => {
    const sim = copy(inland);
    const looks = new Map([...sim.state.buildings.values()].map((b) => [b.id, b.variant]));
    const [standing, people] = [count(sim, BState.Active), sim.state.totals.population];
    expect(loose(sim, 'ufo').ok).toBe(true);
    expect(sim.state.silly?.coming).toMatchObject({ kind: 'ufo', at: sim.state.tick + SILLY.toolWarning });
    // One at a time.
    expect(loose(sim, 'duck')).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/One visitor at a time/),
    });
    const seen = play(sim);
    expect(seen.acts.slice(0, 4)).toEqual(['arrive', 'look', 'go', 'beam']);
    expect(seen.acts.slice(-3)).toEqual(['go', 'press', 'leave']);
    // What goes up: a house for good, and a house, a shed and a car that come back.
    expect(new Set(seen.up).size).toBe(seen.up.length);
    for (const what of ['gone', 'car', 'shed', 'house']) expect(seen.up).toContain(what);
    expect([...seen.down].sort()).toEqual(['car', 'house', 'shed']);
    expect(seen.over).toMatchObject({
      kind: 'ufo',
      destroyed: 1,
      painted: 1,
      taken: seen.up.length,
      dark: 0,
    });
    // One house short, and one that isn't as it was; nobody was hurt.
    const changed = [...sim.state.buildings.values()].filter(
      (b) => b.state === BState.Active && looks.has(b.id) && looks.get(b.id) !== b.variant,
    );
    expect(changed).toHaveLength(1);
    expect(count(sim, BState.Active)).toBeGreaterThanOrEqual(standing - 6);
    expect(sim.state.totals.population).toBeGreaterThan(people * 0.8);
    expect(seen.over!.casualties).toBe(0);
    // Left to be seen: the circle in an open field, a car on a roof and a shed somewhere silly.
    const [circle] = marks(sim, 'circle');
    expect(circle!.r).toBe(SILLY.ufo.circle.lit);
    expect(sim.bldHash.queryPoint(circle!.x, circle!.z, circle!.r)).toEqual([]);
    expect(seen.over).toMatchObject({ x: circle!.x, z: circle!.z });
    expect(sim.state.buildings.get(marks(sim, 'car')[0]!.b!)?.state).toBe(BState.Active);
    expect(marks(sim, 'shed')).toHaveLength(1);
    expect(sillyVisitors(sim)).toBeGreaterThan(0);
  });

  it('finds nothing to look at in a dark town, and the dark costs money by the hour', () => {
    const sim = copy(inland);
    expect(sim.dispatch({ type: 'lightsOut', on: true })).toMatchObject({ ok: false });
    loose(sim, 'ufo');
    expect(sim.dispatch({ type: 'lightsOut', on: true }).ok).toBe(true);
    expect(sim.dispatch({ type: 'lightsOut', on: true }).ok).toBe(false);
    const standing = [...sim.state.buildings.values()].map((b) => `${b.id}:${b.variant}`);
    const seen = play(sim);
    expect(seen.up).toEqual([]);
    expect(seen.acts).toEqual(['arrive', 'look', 'go', 'press', 'leave']);
    expect(seen.over).toMatchObject({ destroyed: 0, damaged: 0, taken: 0, dark: 1 });
    expect(marks(sim, 'circle')[0]!.r).toBe(SILLY.ufo.circle.dark);
    // The lights come on again by themselves.
    expect(sim.state.silly!.dark).toBeUndefined();
    const now = new Set([...sim.state.buildings.values()].map((b) => `${b.id}:${b.variant}`));
    expect(standing.filter((b) => now.has(b)).length).toBeGreaterThan(standing.length * 0.95);
    const lit = copy(inland);
    loose(lit, 'ufo');
    play(lit);
    expect(sillyVisitors(sim)).toBeLessThan(sillyVisitors(lit) / 2);
    expect(-(sim.state.economy.month.lightsOut ?? 0)).toBeGreaterThanOrEqual(20);
    expect(lit.state.economy.month.lightsOut).toBeUndefined();
  });

  it('gives back what it has when the lights go out half way', () => {
    const sim = copy(inland);
    loose(sim, 'ufo');
    let left = 0;
    const seen = play(sim, (act) => {
      if (act !== 'beam' || sim.state.silly?.dark !== undefined) return;
      const v = sim.state.disasters[0]!.visit!;
      if (v.now!.what !== 'car') return;
      left = v.wants!.length;
      sim.dispatch({ type: 'lightsOut', on: true });
    });
    expect(left).toBeGreaterThan(0);
    expect(seen.up.at(-1)).toBe('car');
    expect(seen.down).toEqual(['car']);
  });
});

describe('what the saucer has in its beam can go while it has it', () => {
  /** The first house lifted, and what is done to it while it hangs there. */
  const withHouse = (undo: (sim: Sim, house: number) => void) => {
    const sim = copy(inland);
    expect(loose(sim, 'ufo').ok).toBe(true);
    let done = false;
    const seen = play(sim, (act) => {
      const now = sim.state.disasters.find((d) => d.visit)!.visit!.now;
      if (done || act !== 'beam' || now?.what !== 'house') return;
      done = true;
      undo(sim, now.id);
      expect(sim.state.buildings.has(now.id)).toBe(false);
    });
    expect(done).toBe(true);
    expect(seen.acts.at(-1)).toBe('leave');
    return seen;
  };

  it('the house is bulldozed', () => {
    const seen = withHouse((sim, id) => {
      expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id } }).ok).toBe(true);
    });
    expect(seen.over).not.toBeNull();
  });

  it('the road in front of it is bulldozed', () => {
    withHouse((sim, id) => {
      const { seg } = accessOf(sim, sim.state.buildings.get(id)!)!;
      expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: seg } }).ok).toBe(true);
    });
  });
});

describe('the giant duck', () => {
  it('comes out of the water, walks in, eats, and goes home for a swim, leaving footprints and what it trod on', () => {
    const sim = copy(ashore);
    const treasury = sim.state.treasury;
    expect(loose(sim, 'duck').ok).toBe(true);
    expect(sim.state.silly!.coming!.wet).toBe(true);
    const seen = play(sim);
    expect(seen.acts).toEqual(['rise', 'walk', 'eat', 'walk', 'settle']);
    const over = seen.over!;
    expect(over).toMatchObject({ kind: 'duck', meals: 1, chute: 0, bread: 0, casualties: 0 });
    expect(Number(over.steps)).toBeGreaterThan(20);
    expect(Number(over.destroyed)).toBeLessThanOrEqual(SILLY.duck.squash.max);
    expect(seen.events.filter((k) => k === 'squashed')).toHaveLength(Number(over.destroyed));
    // Afloat, in the water, for people to come and see.
    const [afloat] = marks(sim, 'duck');
    expect(sim.terrain.heightAt(afloat!.x, afloat!.z)).toBeLessThan(1);
    expect(sillyVisitors(sim)).toBeGreaterThan(0);
    expect(marks(sim, 'foot').length).toBeGreaterThan(10);
    expect(sim.state.silly!.marks.length).toBeLessThanOrEqual(SILLY.marks);
    // Everything it trod on is mended within days, and paid for; then its prints and the duck itself are gone.
    const trodden = [...sim.state.roadDamage.keys()];
    sim.advance(TICKS_PER_MONTH * 2);
    checkInvariants(sim);
    for (const seg of trodden) expect(sim.state.roadDamage.has(seg)).toBe(false);
    expect([...sim.state.civics.values()].every((c) => !c.damage)).toBe(true);
    expect(sim.state.treasury).not.toBe(treasury);
    sim.advance(TICKS_PER_MONTH * SILLY.duck.printMonths);
    expect(sim.state.silly!.marks).toEqual([]);
    expect(sillyVisitors(sim)).toBe(0);
  });

  it('goes to bread put out for it, eats that up, and treads on less the better it is placed', () => {
    const sim = copy(ashore);
    expect(sim.dispatch({ type: 'layBread', at: shore })).toMatchObject({ ok: false });
    loose(sim, 'duck');
    const { x, z } = sim.state.silly!.coming!;
    // On the shore where it comes out.
    const way = { x: shore.x - x, z: shore.z - z };
    const far = Math.hypot(way.x, way.z) || 1;
    let at = shore;
    let r = sim.preview({ type: 'layBread', at });
    for (let k = 30; k < 200 && !r.ok; k += 10) {
      at = { x: x + (way.x / far) * k, z: z + (way.z / far) * k };
      r = sim.preview({ type: 'layBread', at });
    }
    const had = sim.state.treasury;
    expect(sim.dispatch({ type: 'layBread', at })).toMatchObject({ ok: true, cost: SILLY.bread.cost });
    expect(sim.state.treasury).toBe(had - SILLY.bread.cost);
    // Not on top of the first, nor in the water.
    expect(sim.dispatch({ type: 'layBread', at }).ok).toBe(false);
    expect(sim.dispatch({ type: 'layBread', at: { x, z } }).ok).toBe(false);
    // In a park, yes; not in the middle of any other city building, nor of a house.
    const civics = [...sim.state.civics.values()];
    const [park, plant] = [
      civics.find((c) => c.def === 'park_small')!,
      civics.find((c) => c.def !== 'park_small'),
    ];
    expect(sim.preview({ type: 'layBread', at: { x: park.x, z: park.z } }).ok).toBe(true);
    if (plant) expect(sim.preview({ type: 'layBread', at: { x: plant.x, z: plant.z } }).ok).toBe(false);
    const house = [...sim.state.buildings.values()][0]!;
    expect(sim.preview({ type: 'layBread', at: { x: house.x, z: house.z } })).toMatchObject({
      ok: false,
      reason: 'Somebody’s house is in the way',
    });
    let ate = { x: 0, z: 0 };
    const seen = play(sim, (act) => {
      const v = sim.state.disasters[0]!.visit!;
      if (act === 'eat') ate = { x: v.way[2]!, z: v.way[3]! };
    });
    expect(ate.x).toBeCloseTo(at.x, 0);
    expect(ate.z).toBeCloseTo(at.z, 0);
    expect(seen.over).toMatchObject({ meals: 1, bread: 1 });
    expect(sim.state.silly!.bread).toBeUndefined();
    const free = copy(ashore);
    loose(free, 'duck');
    const without = play(free);
    expect(Number(seen.over!.steps)).toBeLessThanOrEqual(Number(without.over!.steps));
    expect(Number(seen.over!.destroyed)).toBeLessThanOrEqual(Number(without.over!.destroyed));
  });

  it('turns towards bread put out while it is walking', () => {
    const sim = copy(ashore);
    loose(sim, 'duck');
    let turned = false;
    const seen = play(sim, (act) => {
      if (act !== 'walk' || turned) return;
      turned = true;
      sim.advance(SILLY.duck.stride * 3 + 2);
      const v = sim.state.disasters[0]!.visit!;
      const here = sillyAt(v, sim.state.tick);
      for (const [dx, dz] of [
        [60, 0],
        [-60, 0],
        [0, 60],
        [0, -60],
      ] as const)
        if (sim.dispatch({ type: 'layBread', at: { x: here.x + dx, z: here.z + dz } }).ok) return;
      throw new Error('nowhere for bread');
    });
    expect(turned).toBe(true);
    expect(seen.over).toMatchObject({ bread: 1 });
  });

  it('drops in by parachute where there is no water near, and leaves an egg', () => {
    const sim = copy(inland);
    // (Far from the river, if there is one.)
    const wd = sim.waterDist();
    const dry = [...wd].every((v) => v > 0) ? cityCentre(sim) : null;
    const far = { x: 0, z: 0, d: 0 };
    for (let k = 0; k < wd.length; k++)
      if (wd[k]! > far.d)
        Object.assign(far, { x: ((k % 128) + 0.5) * 16, z: (Math.floor(k / 128) + 0.5) * 16, d: wd[k]! });
    const at = dry ?? far;
    if (far.d < SILLY.duck.water + 100 && !dry) {
      // This map is nowhere dry enough: the water is taken away from under it.
      wd.fill(9_999);
      sim.waterDist = () => wd;
    }
    loose(sim, 'duck', at);
    expect(sim.state.silly!.coming!.wet).toBeUndefined();
    const seen = play(sim);
    expect(seen.acts[0]).toBe('fall');
    expect(seen.acts.at(-1)).toBe('up');
    expect(seen.over).toMatchObject({ chute: 1, meals: 1 });
    expect(marks(sim, 'egg')).toHaveLength(1);
    expect(marks(sim, 'duck')).toHaveLength(0);
    expect(marks(sim, 'puddle')).toHaveLength(0);
  });
});

describe('where the duck swims', () => {
  it('is clear of bridges, wherever there is water that is', () => {
    const sim = openSave('public/scenarios/stadium.citybloom');
    const over = (p: { x: number; z: number }) =>
      [...sim.state.net.segments.keys()].some(
        (id) => sim.net.curve(id).project(p).d < 24 + sim.net.halfWidth(id),
      );
    // From every street corner in town: its bridges cross the lake right beside it.
    const seen = { swims: 0, first: 0 };
    const wd = sim.waterDist();
    for (const n of sim.state.net.nodes.values()) {
      const at = nearestWater(sim, n, SILLY.duck.water);
      if (!at) continue;
      seen.swims++;
      expect(wd[Math.floor(at.z / GRID_CELL) * GRID_RES + Math.floor(at.x / GRID_CELL)]).toBe(0);
      expect(over(at), `${at.x}, ${at.z}`).toBe(false);
      if (over(n)) seen.first++;
    }
    expect(seen.swims).toBeGreaterThan(20);
  });

  it('is beside a pier rather than under it, and under it where that is all the water there is', () => {
    const sim = copy(ashore);
    loose(sim, 'duck');
    const { x, z } = sim.state.silly!.coming!;
    const at = { x, z };
    expect(nearestWater(sim, at, 20)).toEqual(at);
    const pier = { id: 9_999, def: 'fishingpier', x, z, y: 1, angle: 0, side: 1, access: null };
    sim.addCivic({ ...pier, damage: 0, flooded: false, modules: [] } as unknown as Civic);
    const beside = nearestWater(sim, at, SILLY.duck.water)!;
    expect(Math.hypot(beside.x - x, beside.z - z)).toBeGreaterThan(30);
    const pond = sim.waterDist().map((_, k) => {
      const [i, j] = [k % GRID_RES, Math.floor(k / GRID_RES)];
      return Math.abs(i - Math.floor(x / GRID_CELL)) <= 1 && Math.abs(j - Math.floor(z / GRID_CELL)) <= 1
        ? 0
        : 99;
    });
    sim.waterDist = () => pond;
    expect(nearestWater(sim, at, SILLY.duck.water)).toEqual(at);
  });

  it('one set loose while the last is still afloat is that one again: never two in one spot', () => {
    const sim = copy(ashore);
    for (let visit = 0; visit < 3; visit++) {
      loose(sim, 'duck');
      play(sim, (act) => {
        const v = sim.state.disasters.find((d) => d.visit)!.visit!;
        // (Coming up, and settling down again, it is the only one there.)
        if (act !== 'rise' && act !== 'settle') return;
        for (const m of marks(sim, 'duck'))
          expect(Math.hypot(m.x - v.way[0]!, m.z - v.way[1]!)).toBeGreaterThan(SILLY.duck.apart);
      });
      expect(marks(sim, 'duck')).toHaveLength(1);
    }
    const dry = copy(inland);
    const wd = dry.waterDist().fill(9_999);
    dry.waterDist = () => wd;
    for (let visit = 0; visit < 2; visit++) {
      loose(dry, 'duck');
      play(dry);
      expect(marks(dry, 'egg')).toHaveLength(1);
    }
  });
});

describe('a duck that has had its fill', () => {
  it('is sold no more bread, from the meal that fills it', () => {
    const sim = copy(ashore);
    const card = () => sillyNow(sim.disasterData(), sim.state.tick, () => null, 0)!;
    /** The first spot round the duck that takes bread, or why the last one didn't. */
    const lay = () => {
      const here = sillyAt(sim.state.disasters[0]!.visit!, sim.state.tick);
      let why = '';
      for (let r = 60; r <= 180; r += 40)
        for (let k = 0; k < 8; k++) {
          const at = {
            x: here.x + Math.cos((k * Math.PI) / 4) * r,
            z: here.z + Math.sin((k * Math.PI) / 4) * r,
          };
          const said = sim.dispatch({ type: 'layBread', at });
          if (said.ok) return null;
          why = said.reason;
          if (why === 'It has eaten its fill') return why;
        }
      return why;
    };
    loose(sim, 'duck');
    const { start } = (() => {
      while (!sim.state.disasters.length) sim.step();
      return sim.state.disasters[0]!;
    })();
    let bought = 0;
    let refused = 0;
    let was = '';
    for (let i = 0; i < 12_000 && sim.state.disasters.length; i++) {
      sim.step();
      const v = sim.state.disasters[0]?.visit;
      if (!v || `${v.act}:${v.from}` === was) continue;
      was = `${v.act}:${v.from}`;
      if (v.act === 'rise' || v.act === 'settle') continue;
      const offered = card().bread;
      const why = sim.state.silly!.bread ? null : lay();
      if (why === 'It has eaten its fill') {
        expect(offered).toBe(false);
        refused++;
      } else if (why === null && offered) bought++;
      // It never walks home past bread that was paid for.
      if (v.act === 'walk' && !v.bread && v.meals) expect(sim.state.silly!.bread).toBeUndefined();
    }
    expect(sim.state.disasters).toEqual([]);
    expect(sim.state.tick - start).toBeGreaterThan(SILLY.duck.most);
    expect(bought).toBeGreaterThan(3);
    expect(refused).toBeGreaterThan(0);
  });
});

describe('what the saucer takes for houses, and where it leaves a shed', () => {
  it('only homes are houses, with a family to wave', () => {
    let homes = 0;
    for (let k = 0; k < 12; k++) {
      const sim = copy(inland);
      sim.advance(k);
      loose(sim, 'ufo');
      while (!sim.state.disasters.length) sim.step();
      for (const l of sim.state.disasters[0]!.visit!.wants!) {
        if (!['house', 'shed', 'gone'].includes(l.what)) continue;
        expect(sim.state.buildings.get(l.id)!.zone, l.what).toBe(1);
        homes++;
      }
    }
    expect(homes).toBeGreaterThan(12);
  });

  it('puts the shed down on the map, never on the highway outside it', () => {
    let off = 0;
    for (let k = 0; k < 24; k++) {
      const sim = copy(inland);
      // (Its dice go by its id: this many throws, for two of them to be the highway's road.)
      sim.state.nextId += k;
      for (const c of [...sim.state.civics.values()]) if (c.def === 'park_small') sim.removeCivic(c.id);
      // (Over the houses by the way in from the highway, which begins outside the map.)
      const hw = sim.state.net.nodes.get(sim.state.highway.connect)!;
      loose(sim, 'ufo', { x: hw.x, z: hw.z });
      off += [...sim.state.net.segments.keys()].filter((id) => {
        const c = sim.net.curve(id);
        return c.pointAt(c.length / 2).x < 0 && c.project(hw).d < SILLY.ufo.reach;
      }).length;
      play(sim);
      for (const m of sim.state.silly!.marks) {
        expect(Math.min(m.x, m.z), m.k).toBeGreaterThanOrEqual(0);
        expect(Math.max(m.x, m.z), m.k).toBeLessThanOrEqual(MAP_SIZE);
      }
      const { marks: kept } = Sim.fromSave(JSON.parse(JSON.stringify(sim.save()))).state.silly!;
      expect(kept).toEqual(sim.state.silly!.marks);
    }
    expect(off).toBeGreaterThan(0);
  });
});

describe('saved, undone, forbidden', () => {
  it.each(SILLY_KINDS)(
    'a %s saved in the middle of anything it does goes on to the very same end',
    (kind) => {
      const sim = copy(kind === 'duck' ? ashore : inland);
      loose(sim, kind);
      const saves: { act: string; save: SaveFile }[] = [
        { act: 'coming', save: JSON.parse(JSON.stringify(sim.save('Mid', true))) as SaveFile },
      ];
      let next: number | null = null;
      const seen = play(sim, (act) => {
        if (saves.some((s) => s.act === act)) return;
        // Half way through it.
        const v = sim.state.disasters[0]!.visit!;
        next = Math.floor((v.from + v.until) / 2);
        const at = copy(JSON.parse(JSON.stringify(sim.save('Mid', true))) as SaveFile);
        while (at.state.tick < next) at.step();
        saves.push({ act, save: JSON.parse(JSON.stringify(at.save('Mid', true))) as SaveFile });
      });
      const end = sim.state.tick + 300;
      sim.advance(end - sim.state.tick);
      expect(saves.map((s) => s.act)).toEqual(['coming', ...new Set(seen.acts)]);
      for (const { act, save } of saves) {
        const again = Sim.fromSave(save);
        again.advance(end - again.state.tick);
        expect([act, again.hash(), checksum(again)]).toEqual([act, sim.hash(), checksum(sim)]);
      }
    },
  );

  it('a save that makes no sense loses its visitor, and nothing else', () => {
    const sim = copy(ashore);
    loose(sim, 'duck');
    sim.advance(SILLY.toolWarning + SILLY.duck.rise + 40);
    const save = JSON.parse(JSON.stringify(sim.save('Bad', true))) as SaveFile;
    const state = save.state as unknown as {
      disasters: { visit: { way: unknown } }[];
      silly: { marks: unknown[] };
    };
    state.disasters[0]!.visit.way = ['x', null];
    state.silly.marks.push({ k: 'house', x: 1, z: 1 }, { k: 'foot', x: 'NaN' }, null);
    const back = Sim.fromSave(save);
    expect(back.state.disasters).toEqual([]);
    expect(back.state.silly!.marks.every((m) => ['foot', 'puddle'].includes(m.k))).toBe(true);
    checkInvariants(back);
    back.advance(600);
    checkInvariants(back);
  });

  it('what the mayor builds and takes back while one is about leaves the visit alone', () => {
    const sim = copy(ashore);
    loose(sim, 'duck');
    sim.advance(SILLY.toolWarning + SILLY.duck.rise + 60);
    const before = JSON.stringify([sim.state.silly, sim.state.disasters]);
    const c = cityCentre(sim);
    const r = sim.dispatch({ type: 'zone', zone: 'none', area: { kind: 'brush', points: [c], radius: 30 } });
    expect(r.ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(JSON.stringify([sim.state.silly, sim.state.disasters])).toBe(before);
    checkInvariants(sim);
  });

  it('never in a scenario, a challenge or a match, nor with raiders about', () => {
    const sim = copy(inland);
    const o = sim.state.options as unknown as Record<string, unknown>;
    sim.state.scenario = { status: 'playing' } as never;
    expect(loose(sim, 'ufo')).toMatchObject({ ok: false, reason: 'Not in the middle of a scenario' });
    o.challenge = {};
    expect(loose(sim, 'ufo')).toMatchObject({ ok: false, reason: 'Not in the middle of a challenge' });
    delete o.challenge;
    delete (sim.state as { scenario?: unknown }).scenario;
    o.match = {};
    expect(loose(sim, 'duck')).toMatchObject({ ok: false, reason: 'Not in the middle of a match' });
    delete o.match;
    expect('silly' in sim.state).toBe(false);
  });

  it('comes by itself only to a grown city with disasters on, and at its own hour', async () => {
    const save = await decodeSave(new Uint8Array(readFileSync('Saves/Town20k.citybloom')));
    const open = (over: Record<string, unknown>) => {
      const sim = Sim.fromSave(structuredClone(save));
      Object.assign(sim.state.options, { disasters: true }, over);
      sim.state.disasters = [];
      return sim;
    };
    const month = dateOf(open({}).state.tick).totalMonths;
    expect(month).toBeGreaterThanOrEqual(SILLY.from);
    const comes = (kind: SillyKind) => {
      for (let i = 0; ; i++) {
        const hit = SILLY_KINDS.filter((k) =>
          Rng.fromSeed(`s${i}:silly:${k}:${month + 1}`).chance(1 / SILLY.every),
        );
        if (hit.length === 1 && hit[0] === kind) return `s${i}`;
      }
    };
    for (const kind of SILLY_KINDS) {
      const seed = comes(kind);
      const sim = open({ seed });
      const day = (s: Sim) => {
        for (let h = 0; h < 48 && !s.state.silly?.coming; h++) s.advance(TICKS_PER_HOUR);
        return s.state.silly?.coming;
      };
      const c = day(sim)!;
      expect(c.kind).toBe(kind);
      expect(dateOf(sim.state.tick).hour).toBe(SILLY.seen[kind]);
      expect(dateOf(c.at).hour).toBe(SILLY.comes[kind]);
      if (kind !== 'ufo') continue;
      const off = open({ seed, disasters: false });
      expect(day(off)).toBeUndefined();
      expect('silly' in off.state).toBe(false);
    }
  }, 120_000);
});

describe('what is said of them', () => {
  const place = (id: number) => (id ? 'the fire station' : null);
  const address = () => 'Fern Street';

  it('has words for everything either does, and for how it went', () => {
    for (const [kind, from, at] of [
      ['ufo', inland, undefined],
      ['duck', ashore, undefined],
    ] as const) {
      const sim = copy(from);
      const said = new Set<string>();
      const say = () => {
        const d = sim.disasterData();
        const now = sillyNow(d, sim.state.tick, place, 120)!;
        expect(now.kind).toBe(kind);
        for (const t of [now.title, now.text]) expect(t).not.toMatch(/undefined|null|NaN|\bthe the\b/);
        said.add(now.text);
        for (const a of d.active) {
          const n = sillyNotice({ kind: 'disaster', id: a.id }, d.active, address)!;
          expect(n.text).toMatch(/duck|saucer/);
        }
      };
      loose(sim, kind, at);
      say();
      const coming = sim.events.find((e) => e.kind === 'sillyComing')!;
      expect(sillyNotice(coming, [], address)!.text).toMatch(
        kind === 'ufo' ? /flying saucer/ : /ashore near Fern/,
      );
      const { over, acts } = play(sim, say);
      expect(said.size).toBeGreaterThanOrEqual(new Set(acts).size);
      const report = sillyReport(over!)!;
      expect(report.text).toMatch(kind === 'ufo' ? /crop circle/ : /swim/);
      expect(sillyNow(sim.disasterData(), sim.state.tick, place, 120)).toBeNull();
    }
    const trod = (house: number) =>
      sillyNotice({ kind: 'squashed', id: 1, info: { house } }, [], address)!.text;
    expect(trod(1)).toMatch(/trod on a house/);
    expect(trod(0)).toMatch(/trod on a building/);
    expect(sillyReport({ kind: 'flood' })).toBeNull();
    expect(sillyReport({ kind: 'ufo', taken: 0, dark: 1, x: 1, z: 1 })!.text).toMatch(
      /found nothing to look at/,
    );
    expect(sillyReport({ kind: 'duck', chute: 1, x: 1, z: 1 })!.text).toMatch(
      /nothing was squashed\. It left an egg/,
    );
    expect(sillyReport({ kind: 'duck', destroyed: 2, damaged: 1, roads: 1 })!.text).toMatch(
      /2 buildings squashed, 1 service building trodden on and 1 road closed/,
    );
    expect([untilWords(20), untilWords(60), untilWords(290)]).toEqual([
      'within the hour',
      'in about 1 hour',
      'in about 5 hours',
    ]);
    expect(CIVIC.has('park_small')).toBe(true);
  });
});
