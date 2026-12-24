import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { challengeFor, challengeOptions, LANDS_WEEK } from '../src/data/challenges';
import { DRESSES, dressName, isDressChoice, seasonDress, type DressId } from '../src/data/dress';
import { FESTIVALS } from '../src/data/festivals';
import { DRESSING, dressedUp, seasonNow } from '../src/render/dress';
import { Paintwork, type Painter } from '../src/render/paintwork';
import type { BuildingData } from '../src/sim/protocol';
import { roomRefusal, type SharedRules } from '../src/sim/rules';
import type { SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR } from '../src/sim/time';
import { buildTown, connectPoint, newSim } from './helpers';

/** A save as it comes back from a file. */
const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));

/** A town with two districts, each round a point of its own. */
function town(seed = 'dress') {
  const sim = newSim({ seed });
  buildTown(sim, { length: 300, streets: 2 });
  const c = connectPoint(sim);
  const [harbour, end] = ['Harbour', 'Old End'].map((name, k) => {
    const r = sim.dispatch({ type: 'createDistrict', name });
    const district = r.ok ? r.created![0]! : 0;
    const points = [{ x: c.x + 60 + k * 160, z: c.z }];
    sim.dispatch({ type: 'paintDistrict', district, area: { kind: 'brush', points, radius: 50 } });
    return district;
  }) as [number, number];
  return { sim, harbour, end };
}

describe('dressing up', () => {
  it('goes by the season: each has its set, and a festival its own', () => {
    const year = Array.from({ length: 12 }, (_, m) => seasonDress(m));
    expect(new Set(year)).toEqual(new Set(DRESSES.map((d) => d.id)));
    expect([year[11], year[0], year[3], year[6], year[8], year[9]]).toEqual([
      ...['winter', 'winter', 'blossom', 'fete', 'lanterns', 'spooky'],
    ]);
    // October's ghosts wait for the harvest market to close.
    expect(seasonDress(9, 'harvest')).toBe('lanterns');
    expect(seasonDress(9)).toBe('spooky');
    // Whatever is held, in whatever month, there is something to wear; a year further on is the same month.
    for (const f of FESTIVALS)
      for (let m = 0; m < 12; m++) expect(DRESSES.map((d) => d.id)).toContain(seasonDress(m, f.id));
    expect(seasonDress(25)).toBe(seasonDress(1));
    expect(isDressChoice('season')).toBe(true);
    for (const odd of ['none', '', 'tartan', null, undefined, 3, ['winter'], 'constructor'])
      expect(isDressChoice(odd), String(odd)).toBe(false);
    expect([dressName('season'), dressName('fete'), dressName(null), dressName('none')]).toEqual([
      ...['By the season', 'Summer fête', 'Nothing up', 'Nothing up'],
    ]);
  });

  it('is told to the page however it comes and goes: chosen, undone and done again', () => {
    const { sim, harbour } = town();
    const w = new ClientWorld(structuredClone(sim.snapshot()));
    const seen = () => {
      w.applyFrame(structuredClone(sim.collectFrame()));
      return [w.paint, w.dress, w.districts.get(harbour)?.dress ?? null];
    };
    const told: unknown[] = [];
    for (const cmd of [
      { type: 'setPaint', paint: 'paper' },
      { type: 'setDress', dress: 'winter' },
      { type: 'setDress', dress: 'spooky', district: harbour },
      ...[{ type: 'undo' }, { type: 'undo' }, { type: 'redo' }, { type: 'undo' }, { type: 'undo' }],
    ] as const) {
      expect(sim.dispatch(cmd).ok).toBe(true);
      told.push(seen());
    }
    expect(told).toEqual([
      ['paper', null, null],
      ['paper', 'winter', null],
      ['paper', 'winter', 'spooky'],
      ['paper', 'winter', null],
      ['paper', null, null],
      ['paper', 'winter', null],
      ['paper', null, null],
      [null, null, null],
    ]);
  });

  it('is chosen for the whole city or a district, over any paint, for nothing, and undone', () => {
    const { sim, harbour, end } = town();
    sim.dispatch({ type: 'setPaint', paint: 'sweets' });
    const [bare, money] = [sim.hash(), sim.state.treasury];
    const worn = () => [
      sim.state.dress ?? null,
      sim.state.districts.get(harbour)?.dress ?? null,
      sim.state.districts.get(end)?.dress ?? null,
    ];
    expect(sim.dispatch({ type: 'setDress', dress: 'season' }).ok).toBe(true);
    expect(sim.history.undo.at(-1)!.label).toBe('dressing up');
    expect(sim.dispatch({ type: 'setDress', dress: 'spooky', district: harbour }).ok).toBe(true);
    expect(sim.dispatch({ type: 'setDress', dress: 'none', district: end }).ok).toBe(true);
    expect(worn()).toEqual(['season', 'spooky', 'none']);
    expect([sim.state.treasury, sim.state.paint]).toEqual([money, 'sweets']);
    // What it has up already, and where there is nothing to dress.
    for (const cmd of [
      { dress: 'season' },
      { dress: 'spooky', district: harbour },
      { dress: 'winter', district: 99 },
      { dress: 'tartan' as 'winter' },
    ] as const)
      expect(sim.dispatch({ type: 'setDress', ...cmd }), JSON.stringify(cmd)).toMatchObject({ ok: false });
    // A look at it first changes nothing.
    const now = sim.hash();
    expect(sim.preview({ type: 'setDress', dress: 'fete' }).ok).toBe(true);
    expect(sim.hash()).toBe(now);
    for (const want of [
      ['season', 'spooky', null],
      ['season', null, null],
      [null, null, null],
    ]) {
      expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
      expect(worn()).toEqual(want);
    }
    // Not a key of it is left.
    expect(sim.hash()).toBe(bare);
    expect('dress' in sim.state).toBe(false);
    for (let i = 0; i < 3; i++) sim.dispatch({ type: 'redo' });
    expect(worn()).toEqual(['season', 'spooky', 'none']);
    // Taken down by hand comes to the same.
    sim.dispatch({ type: 'setDress', dress: 'none' });
    sim.dispatch({ type: 'setDress', dress: null, district: harbour });
    sim.dispatch({ type: 'setDress', dress: null, district: end });
    expect(sim.hash()).toBe(bare);
    expect(sim.dispatch({ type: 'setDress', dress: 'none' })).toMatchObject({ ok: false });
    // A game's rules never read it: dressed up or not, a town grows the same.
    const twin = Sim.fromSave(packed(sim));
    twin.dispatch({ type: 'setDress', dress: 'winter' });
    for (const s of [sim, twin]) s.advance(12 * TICKS_PER_HOUR);
    twin.dispatch({ type: 'setDress', dress: null });
    expect(twin.hash()).toBe(sim.hash());
  });

  it('goes with its district when that is removed, and comes back with it', () => {
    const { sim, harbour } = town();
    sim.dispatch({ type: 'setDress', dress: 'lanterns', district: harbour });
    const up = sim.hash();
    expect(sim.dispatch({ type: 'removeDistrict', district: harbour }).ok).toBe(true);
    const r = sim.dispatch({ type: 'createDistrict', name: 'New Town' });
    expect(r.ok && r.created![0]).toBe(harbour);
    expect(sim.state.districts.get(harbour)!.dress).toBeUndefined();
    sim.dispatch({ type: 'undo' });
    sim.dispatch({ type: 'undo' });
    expect(sim.state.districts.get(harbour)!.dress).toBe('lanterns');
    expect(sim.hash()).toBe(up);
  });

  it('is saved, and shown to whoever opens or visits the city, from the first frame on', () => {
    const { sim, harbour, end } = town();
    expect(dressedUp(new ClientWorld(structuredClone(sim.snapshot())))).toBe(false);
    sim.dispatch({ type: 'setDress', dress: 'none', district: end });
    // (A district with nothing up in a city with nothing up needs nothing fetched.)
    expect(dressedUp(new ClientWorld(structuredClone(sim.snapshot())))).toBe(false);
    sim.dispatch({ type: 'setDress', dress: 'winter' });
    const back = Sim.fromSave(packed(sim));
    expect(back.hash()).toBe(sim.hash());
    // A visitor's page is made from the save alone.
    const page = new ClientWorld(structuredClone(back.snapshot()));
    const seen = () => [page.dress, page.districts.get(harbour)!.dress, page.districts.get(end)!.dress];
    expect(seen()).toEqual(['winter', undefined, 'none']);
    expect(dressedUp(page)).toBe(true);
    const version = page.districtsVersion;
    back.dispatch({ type: 'setDress', dress: 'season' });
    back.dispatch({ type: 'setDress', dress: 'fete', district: harbour });
    page.applyFrame(structuredClone(back.collectFrame()));
    expect(seen()).toEqual(['season', 'fete', 'none']);
    expect(page.districtsVersion).toBeGreaterThan(version);
    back.dispatch({ type: 'undo' });
    back.dispatch({ type: 'undo' });
    page.applyFrame(structuredClone(back.collectFrame()));
    expect(seen()).toEqual(['winter', undefined, 'none']);
    // New cities begin in March.
    expect(seasonNow(page)).toBe('blossom');
  });

  it('that this version doesn’t know leaves the place undressed, and the rest of the save whole', () => {
    const { sim, harbour, end } = town();
    sim.dispatch({ type: 'setPaint', paint: 'neon', district: harbour });
    const bare = sim.hash();
    sim.dispatch({ type: 'setDress', dress: 'blossom' });
    sim.dispatch({ type: 'setDress', dress: 'spooky', district: harbour });
    for (const odd of ['tartan', '', 7, null, { id: 'winter' }, ['winter'], '__proto__', 'constructor']) {
      const file = packed(sim);
      const state = file.state as unknown as Record<string, unknown>;
      state.dress = odd;
      const list = JSON.stringify(state.districts);
      const other = list.replace('"dress":"spooky"', `"dress":${JSON.stringify(odd)}`);
      expect(other).not.toBe(list);
      state.districts = JSON.parse(other);
      const back = Sim.fromSave(decodeSave(encodeSave(file)));
      expect(back.state.dress, JSON.stringify(odd)).toBeUndefined();
      expect(back.state.districts.get(harbour)).not.toHaveProperty('dress');
      expect(back.state.districts.get(harbour)!.paint).toBe('neon');
      expect(back.hash()).toBe(bare);
      expect(back.dispatch({ type: 'setDress', dress: 'winter', district: end }).ok).toBe(true);
    }
  });

  it('is absent from an old save, which loads, plays and dresses up like any city', () => {
    const file = decodeSave(new Uint8Array(readFileSync('Saves/legacy/v19-river.citybloom')));
    const sim = Sim.fromSave(file);
    expect('dress' in sim.state).toBe(false);
    expect(new ClientWorld(structuredClone(sim.snapshot())).dress).toBeNull();
    expect(JSON.stringify(sim.save())).not.toContain('"dress"');
    expect(sim.dispatch({ type: 'setDress', dress: 'season' }).ok).toBe(true);
    expect(Sim.fromSave(packed(sim)).state.dress).toBe('season');
  });

  it('in a shared city is for whoever may set policies', () => {
    const rules: SharedRules = { perms: { 2: ['money'], 3: ['policies'] }, host: 1, spendLimit: null };
    const cmd = { type: 'setDress', dress: 'winter' } as const;
    expect(roomRefusal(rules, 2, cmd)).toMatch(/hasn't let you dress up the city/);
    expect(roomRefusal(rules, 2, { ...cmd, district: 1 })).toMatch(/hasn't let you/);
    expect(roomRefusal(rules, 3, cmd)).toBeNull();
    expect(roomRefusal(rules, 1, cmd)).toBeNull();
    // The sim itself holds to it too.
    const { sim } = town();
    sim.shared = true;
    sim.rules = rules;
    expect(sim.dispatch(cmd, 2)).toMatchObject({ ok: false });
    expect(sim.state.dress).toBeUndefined();
    expect(sim.dispatch(cmd, 3).ok).toBe(true);
  });

  it('is no part of a weekly challenge set before pages knew of it', () => {
    const run = (week: number) => {
      const sim = Sim.create(challengeOptions(challengeFor(week), 'Challenge town'));
      const r = sim.preview({ type: 'setDress', dress: 'winter' });
      return r.ok ? null : r.reason;
    };
    expect(run(LANDS_WEEK - 1)).toMatch(/^This week’s challenge keeps/);
    expect(run(LANDS_WEEK)).toBeNull();
  });
});

describe('dressing a town', () => {
  beforeAll(() => DRESSING.load());
  const at = (id: number, x: number) =>
    ({ id, def: 'R013', x, z: 0, w: 1, d: 1, variant: 0, state: 1 }) as BuildingData;
  /** A page's copy of a city: a row of houses, and a district from 400 m on. */
  const town = () => {
    const w = {
      buildings: new Map(Array.from({ length: 20 }, (_, i) => [i + 1, at(i + 1, i * 50 + 10)])),
      districts: new Map<number, { id: number; dress?: string }>(),
      districtsVersion: 0,
      paint: null as string | null,
      dress: null as string | null,
      districtAt: (x: number) => (x >= 400 ? 1 : 0),
    };
    const ready: (DressId | null)[] = [];
    const finished: string[][] = [];
    const painter: Painter = {
      ready: (_b, _paint, _away, dress) => ready.push(dress),
      done: () => {},
      behind: () => 0,
      finished: (_worn, dressed) => finished.push([...dressed].sort()),
    };
    const p = new Paintwork(w as unknown as ClientWorld, painter);
    p.begin();
    const wears = () => [...w.buildings.values()].map((b) => p.dressOf(b));
    return { w, p, ready, finished, wears };
  };
  const eye = new Vector3(500, 60, 0);

  it('is the city’s or the district’s own, and what is tried stays on this page until it is kept', () => {
    const { w, p, wears, finished } = town();
    w.districts.set(1, { id: 1, dress: 'none' });
    w.dress = 'fete';
    w.districtsVersion++;
    p.update(eye, true);
    const by = (city: string | null, district: string | null) =>
      Array.from({ length: 20 }, (_, i) => (i * 50 + 10 < 400 ? city : district));
    expect(wears()).toEqual(by('fete', null));
    expect(finished.at(-1)).toEqual(['fete']);
    p.dressTrial = { dress: 'spooky', district: 1 };
    p.update(eye, true);
    expect(wears()).toEqual(by('fete', 'spooky'));
    p.dressTrial = { dress: 'winter' };
    p.update(eye, true);
    expect(wears()).toEqual(by('winter', null));
    // Kept: on show until the city says so itself.
    p.keepingDress = true;
    p.update(eye, true);
    expect(p.dressTrial).not.toBeNull();
    w.dress = 'winter';
    w.districtsVersion++;
    p.update(eye, true);
    expect([p.dressTrial, p.keepingDress]).toEqual([null, false]);
    expect(wears()).toEqual(by('winter', null));
    // Taken down everywhere: nothing is remembered of any of it.
    w.districts.clear();
    w.dress = null;
    w.districtsVersion++;
    p.update(eye, true);
    expect(wears()).toEqual(by(null, null));
    expect(finished.at(-1)).toEqual([]);
  });

  it('by the season changes when the season does, and nothing else is touched by that', () => {
    const { w, p, wears, ready } = town();
    p.season = 'blossom';
    w.dress = 'season';
    w.districts.set(1, { id: 1, dress: 'lanterns' });
    w.districtsVersion++;
    p.update(eye, true);
    expect(new Set(wears())).toEqual(new Set(['blossom', 'lanterns']));
    ready.length = 0;
    p.update(eye, true);
    expect(ready).toEqual([]);
    p.season = 'fete';
    p.update(eye, true);
    expect(new Set(wears())).toEqual(new Set(['fete', 'lanterns']));
    expect(ready).toEqual(Array(8).fill('fete'));
    // A city that chose its own pays no heed to the year.
    w.dress = 'winter';
    w.districtsVersion++;
    p.update(eye, true);
    ready.length = 0;
    p.season = 'spooky';
    p.update(eye, true);
    expect(ready).toEqual([]);
  });
});
