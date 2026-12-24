import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { challengeFor, challengeOptions, LANDS_WEEK } from '../src/data/challenges';
import { roomRefusal, type SharedRules } from '../src/sim/rules';
import type { SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR } from '../src/sim/time';
import { buildTown, connectPoint, newSim } from './helpers';

/** A save as it comes back from a file. */
const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));

/** A town with two districts, each round a point of its own. */
function town(seed = 'paint') {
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

describe('a city’s paint', () => {
  it('is chosen for the whole city or a district, for nothing, and undone like any other work', () => {
    const { sim, harbour, end } = town();
    const [bare, money] = [sim.hash(), sim.state.treasury];
    const worn = () => [
      sim.state.paint ?? null,
      sim.state.districts.get(harbour)?.paint ?? null,
      sim.state.districts.get(end)?.paint ?? null,
    ];
    expect(sim.dispatch({ type: 'setPaint', paint: 'seaside' }).ok).toBe(true);
    expect(sim.history.undo.at(-1)!.label).toBe('paint');
    expect(sim.dispatch({ type: 'setPaint', paint: 'neon', district: harbour }).ok).toBe(true);
    expect(sim.dispatch({ type: 'setPaint', paint: 'built', district: end }).ok).toBe(true);
    expect(worn()).toEqual(['seaside', 'neon', 'built']);
    expect(sim.state.treasury).toBe(money);
    // What it wears already, and where there is nothing to paint.
    expect(sim.dispatch({ type: 'setPaint', paint: 'seaside' })).toMatchObject({ ok: false });
    expect(sim.dispatch({ type: 'setPaint', paint: 'neon', district: harbour })).toMatchObject({ ok: false });
    expect(sim.dispatch({ type: 'setPaint', paint: 'neon', district: 99 })).toMatchObject({ ok: false });
    expect(sim.dispatch({ type: 'setPaint', paint: 'tartan' as 'neon' })).toMatchObject({ ok: false });
    // A look at it first changes nothing.
    const now = sim.hash();
    expect(sim.preview({ type: 'setPaint', paint: 'paper' }).ok).toBe(true);
    expect(sim.hash()).toBe(now);
    for (const want of [
      ['seaside', 'neon', null],
      ['seaside', null, null],
      [null, null, null],
    ]) {
      expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
      expect(worn()).toEqual(want);
    }
    // Not a key of it is left.
    expect(sim.hash()).toBe(bare);
    expect('paint' in sim.state).toBe(false);
    for (let i = 0; i < 3; i++) sim.dispatch({ type: 'redo' });
    expect(worn()).toEqual(['seaside', 'neon', 'built']);
    // Put back by hand comes to the same.
    sim.dispatch({ type: 'setPaint', paint: 'built' });
    sim.dispatch({ type: 'setPaint', paint: null, district: harbour });
    sim.dispatch({ type: 'setPaint', paint: null, district: end });
    expect(sim.hash()).toBe(bare);
    // A game's rules never read it: painted or not, a town grows the same.
    const twin = Sim.fromSave(packed(sim));
    twin.dispatch({ type: 'setPaint', paint: 'rainbow' });
    for (const s of [sim, twin]) s.advance(12 * TICKS_PER_HOUR);
    twin.dispatch({ type: 'setPaint', paint: 'built' });
    expect(twin.hash()).toBe(sim.hash());
  });

  it('goes with its district when that is removed, and comes back with it', () => {
    const { sim, harbour } = town();
    sim.dispatch({ type: 'setPaint', paint: 'autumn', district: harbour });
    const painted = sim.hash();
    expect(sim.dispatch({ type: 'removeDistrict', district: harbour }).ok).toBe(true);
    expect(sim.dispatch({ type: 'setPaint', paint: 'forest', district: harbour })).toMatchObject({
      ok: false,
    });
    // The next one with its number starts as the city is.
    const r = sim.dispatch({ type: 'createDistrict', name: 'New Town' });
    expect(r.ok && r.created![0]).toBe(harbour);
    expect(sim.state.districts.get(harbour)!.paint).toBeUndefined();
    sim.dispatch({ type: 'undo' });
    sim.dispatch({ type: 'undo' });
    expect(sim.state.districts.get(harbour)!.paint).toBe('autumn');
    expect(sim.hash()).toBe(painted);
  });

  it('is saved, and shown to whoever opens or visits the city, from the first frame on', () => {
    const { sim, harbour, end } = town();
    sim.dispatch({ type: 'setPaint', paint: 'oldtown' });
    sim.dispatch({ type: 'setPaint', paint: 'built', district: end });
    const file = packed(sim);
    const back = Sim.fromSave(file);
    expect(back.hash()).toBe(sim.hash());
    // A visitor's page is made from the save alone.
    const page = new ClientWorld(structuredClone(back.snapshot()));
    const seen = () => [page.paint, page.districts.get(harbour)!.paint, page.districts.get(end)!.paint];
    expect(seen()).toEqual(['oldtown', undefined, 'built']);
    const version = page.districtsVersion;
    back.dispatch({ type: 'setPaint', paint: 'neon' });
    back.dispatch({ type: 'setPaint', paint: 'sweets', district: harbour });
    page.applyFrame(structuredClone(back.collectFrame()));
    expect(seen()).toEqual(['neon', 'sweets', 'built']);
    expect(page.districtsVersion).toBeGreaterThan(version);
    back.dispatch({ type: 'undo' });
    back.dispatch({ type: 'undo' });
    page.applyFrame(structuredClone(back.collectFrame()));
    expect(seen()).toEqual(['oldtown', undefined, 'built']);
  });

  it('that this version doesn’t know leaves the place as it was built, and the rest of the save whole', () => {
    const { sim, harbour, end } = town();
    const bare = sim.hash();
    sim.dispatch({ type: 'setPaint', paint: 'paper' });
    sim.dispatch({ type: 'setPaint', paint: 'neon', district: harbour });
    for (const odd of ['tartan', '', 7, null, { id: 'neon' }, ['neon'], '__proto__', 'constructor']) {
      const file = packed(sim);
      const state = file.state as unknown as Record<string, unknown>;
      state.paint = odd;
      const list = JSON.stringify(state.districts);
      const other = list.replace('"paint":"neon"', `"paint":${JSON.stringify(odd)}`);
      expect(other).not.toBe(list);
      state.districts = JSON.parse(other);
      const back = Sim.fromSave(decodeSave(encodeSave(file)));
      expect(back.state.paint, JSON.stringify(odd)).toBeUndefined();
      expect(back.state.districts.get(harbour)!.paint).toBeUndefined();
      expect(back.hash()).toBe(bare);
      // And it can be painted again.
      expect(back.dispatch({ type: 'setPaint', paint: 'paper', district: end }).ok).toBe(true);
    }
  });

  it('is absent from an old save, which loads, plays and is painted like any city', () => {
    const file = decodeSave(new Uint8Array(readFileSync('Saves/legacy/v19-river.citybloom')));
    const sim = Sim.fromSave(file);
    expect('paint' in sim.state).toBe(false);
    const page = new ClientWorld(structuredClone(sim.snapshot()));
    expect(page.paint).toBeNull();
    expect(JSON.stringify(sim.save())).not.toContain('"paint"');
    expect(sim.dispatch({ type: 'setPaint', paint: 'forest' }).ok).toBe(true);
    expect(Sim.fromSave(packed(sim)).state.paint).toBe('forest');
  });

  it('in a shared city is for whoever may set policies', () => {
    const rules: SharedRules = { perms: { 2: ['money'], 3: ['policies'] }, host: 1, spendLimit: null };
    const cmd = { type: 'setPaint', paint: 'neon' } as const;
    expect(roomRefusal(rules, 2, cmd)).toMatch(/hasn't let you paint the city/);
    expect(roomRefusal(rules, 2, { ...cmd, district: 1 })).toMatch(/hasn't let you/);
    expect(roomRefusal(rules, 3, cmd)).toBeNull();
    expect(roomRefusal(rules, 1, cmd)).toBeNull();
    // The sim itself holds to it too.
    const { sim } = town();
    sim.shared = true;
    sim.rules = rules;
    expect(sim.dispatch(cmd, 2)).toMatchObject({ ok: false });
    expect(sim.state.paint).toBeUndefined();
    expect(sim.dispatch(cmd, 3).ok).toBe(true);
  });

  it('is no part of a weekly challenge set before pages knew of it', () => {
    const run = (week: number) => {
      const sim = Sim.create(challengeOptions(challengeFor(week), 'Challenge town'));
      const r = sim.preview({ type: 'setPaint', paint: 'seaside' });
      return r.ok ? null : r.reason;
    };
    expect(run(LANDS_WEEK - 1)).toBe('This week’s challenge keeps the colours it was built in');
    expect(run(LANDS_WEEK)).toBeNull();
  });
});
