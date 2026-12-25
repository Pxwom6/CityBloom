import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../src/client/saves';
import { DISTRICT } from '../src/data/balance';
import { challengeFor, challengeOptions, LANDS_WEEK } from '../src/data/challenges';
import { CHALLENGE_TOWN } from '../src/sim/runReplay';
import { Sim } from '../src/sim/sim';
import { districtAt, districtFigures } from '../src/sim/systems/districts';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, connectPoint, newSim } from './helpers';

/** A city two are playing (1 and 2), each with an undo of their own. */
function shared() {
  const sim = newSim({ seed: 'dist' });
  const c = connectPoint(sim);
  sim.shared = true;
  let stroke = 0;
  return {
    sim,
    make: (by: number, name: string) => sim.dispatch({ type: 'createDistrict', name }, by),
    brush: (by: number, district: number, dx: number) =>
      sim.dispatch(
        {
          type: 'paintDistrict',
          district,
          area: { kind: 'brush', points: [{ x: c.x + dx, z: c.z }], radius: 40 },
          stroke: ++stroke,
        },
        by,
      ),
    undo: (by: number) => sim.dispatch({ type: 'undo' }, by),
    redo: (by: number) => sim.dispatch({ type: 'redo' }, by),
    cells: (id: number) => sim.state.districtCells.reduce((n, v) => n + (v === id ? 1 : 0), 0),
    names: () => [...sim.state.districts.values()].map((d) => d.name),
  };
}

describe('undoing districts in a shared city', () => {
  it('leaves a district a friend has painted, until they take their paint back', () => {
    const { sim, make, brush, undo, cells, names } = shared();
    make(1, 'Harbour');
    brush(1, 1, 60);
    brush(2, 1, 400);
    expect(undo(1).ok).toBe(true);
    expect(undo(1)).toMatchObject({
      ok: false,
      reason: "Can't undo the new district: that district has been painted since",
    });
    expect(names()).toEqual(['Harbour']);
    expect(undo(2).ok).toBe(true);
    expect(undo(1).ok).toBe(true);
    expect(sim.state.districts.size).toBe(0);
    expect(cells(1)).toBe(0);
  });

  it('never takes away, or pours old ground into, the district that has its number now', () => {
    const { sim, make, brush, undo, cells, names } = shared();
    make(1, 'Old Town');
    brush(1, 1, 60);
    // The friend dissolves it and makes one of their own, painted elsewhere.
    expect(sim.dispatch({ type: 'removeDistrict', district: 1 }, 2).ok).toBe(true);
    expect(make(2, 'Docks')).toMatchObject({ ok: true, created: [1] });
    brush(2, 1, 400);
    const docks = cells(1);
    undo(1);
    expect(undo(1)).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/that district has changed since$/),
    });
    expect(names()).toEqual(['Docks']);
    expect(cells(1)).toBe(docks);

    // And the other way about: dissolved by the first, whose undo would give its ground to the friend's.
    const two = shared();
    two.make(1, 'Old Town');
    two.brush(1, 1, 60);
    expect(two.sim.dispatch({ type: 'removeDistrict', district: 1 }, 1).ok).toBe(true);
    two.make(2, 'Docks');
    two.brush(2, 1, 400);
    expect(two.undo(1)).toMatchObject({ ok: false });
    expect(two.names()).toEqual(['Docks']);
    expect(two.cells(1)).toBe(docks);
  });

  it('gives ground back to no district that has gone since', () => {
    const { sim, make, brush, undo, redo, cells } = shared();
    make(2, 'Docks');
    brush(2, 1, 60);
    make(1, 'Old Town');
    brush(1, 2, 60);
    expect(sim.dispatch({ type: 'removeDistrict', district: 1 }, 2).ok).toBe(true);
    expect(undo(1).ok).toBe(true);
    expect([cells(1), cells(2)]).toEqual([0, 0]);
    expect(undo(1).ok).toBe(true);
    expect(redo(1).ok).toBe(true);
    expect(sim.dispatch({ type: 'removeDistrict', district: 2 }, 2).ok).toBe(true);
    redo(1);
    expect([cells(1), cells(2)]).toEqual([0, 0]);
  });
});

describe('who built what in a shared city', () => {
  it('is not muddled by districts, which have numbers of their own', () => {
    const { sim, make } = shared();
    const c = connectPoint(sim);
    const r = sim.dispatch({ type: 'buildRoad', road: 'street', points: [c, { x: c.x + 200, z: c.z }] }, 1);
    const seg = r.ok ? r.created![0]! : 0;
    expect(seg).toBeLessThan(DISTRICT.limit);
    for (let k = 1; k <= seg; k++) expect(make(2, `Quarter ${k}`).ok).toBe(true);
    expect(sim.state.builtBy.get(seg)).toBe(1);
    // Nor does a district keep a road that has gone on the list.
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: seg } }, 1).ok).toBe(true);
    sim.advance(TICKS_PER_MONTH);
    expect(sim.state.districts.has(seg)).toBe(true);
    expect(sim.state.builtBy.has(seg)).toBe(false);
  });
});

describe('districts (M21)', () => {
  it('go round the palette, and round again once each of its colours is worn', () => {
    const colours = (sim: Sim, more = DISTRICT.limit) => {
      for (let k = 0; k < more; k++)
        expect(sim.dispatch({ type: 'createDistrict', name: `Quarter ${k}` }).ok).toBe(true);
      return [...sim.state.districts.values()].map((d) => d.color);
    };
    const round = Array.from({ length: DISTRICT.colors }, (_, k) => k);
    const sim = newSim({ seed: 'dist' });
    expect(colours(sim)).toEqual([...round, ...round].slice(0, DISTRICT.limit));
    // The one that is worn least is next.
    for (const district of [5, 5 + DISTRICT.colors])
      expect(sim.dispatch({ type: 'removeDistrict', district }).ok).toBe(true);
    expect(colours(sim, 1).at(-1)).toBe(4);
    // (A challenge from before City Life is played again as it was played.)
    const old = Sim.create(challengeOptions(challengeFor(LANDS_WEEK - 1), CHALLENGE_TOWN));
    const last = DISTRICT.colors - 1;
    expect(colours(old)).toEqual([
      ...round,
      ...Array.from({ length: DISTRICT.limit - DISTRICT.colors }, () => last),
    ]);
  });

  it('are named, painted with a brush, erased, renamed and removed, and a drag is one undo step', () => {
    const sim = newSim({ seed: 'dist' });
    const c = connectPoint(sim);
    const r = sim.dispatch({ type: 'createDistrict', name: '  Old   Town ' });
    expect(r.ok).toBe(true);
    const id = r.ok ? r.created![0]! : 0;
    expect(id).toBe(1);
    expect(sim.state.districts.get(id)).toMatchObject({ name: 'Old Town', color: 0, policies: [] });
    expect(sim.dispatch({ type: 'createDistrict', name: '   ' })).toMatchObject({ ok: false });
    // Two brush commands from one drag.
    const brush = (points: { x: number; z: number }[], district = id) =>
      sim.dispatch({
        type: 'paintDistrict',
        district,
        area: { kind: 'brush', points, radius: 40 },
        stroke: 3,
      });
    expect(brush([c, { x: c.x + 100, z: c.z }]).ok).toBe(true);
    expect(
      brush([
        { x: c.x + 100, z: c.z },
        { x: c.x + 200, z: c.z },
      ]).ok,
    ).toBe(true);
    expect(districtAt(sim.state.districtCells, c.x + 150, c.z + 10)).toBe(id);
    expect(districtAt(sim.state.districtCells, c.x + 150, c.z + 80)).toBe(0);
    const painted = sim.state.districtCells.reduce((n, v) => n + (v === id ? 1 : 0), 0);
    expect(painted).toBeGreaterThan(50);
    expect(sim.history.undo[sim.history.undo.length - 1]!.label).toBe('district painting');
    sim.dispatch({ type: 'undo' });
    expect(sim.state.districtCells.every((v) => v === 0)).toBe(true);
    sim.dispatch({ type: 'redo' });
    expect(sim.state.districtCells.reduce((n, v) => n + (v === id ? 1 : 0), 0)).toBe(painted);
    // Erasing, a second district over part of the first, renaming and removing.
    expect(brush([{ x: c.x + 190, z: c.z }], 0).ok).toBe(true);
    expect(districtAt(sim.state.districtCells, c.x + 190, c.z)).toBe(0);
    const two = sim.dispatch({ type: 'createDistrict', name: 'Riverside' });
    const id2 = two.ok ? two.created![0]! : 0;
    expect(sim.state.districts.get(id2)!.color).toBe(1);
    brush([{ x: c.x + 50, z: c.z }], id2);
    expect(districtAt(sim.state.districtCells, c.x + 50, c.z)).toBe(id2);
    expect(sim.dispatch({ type: 'renameDistrict', district: id2, name: 'Quayside' }).ok).toBe(true);
    expect(sim.state.districts.get(id2)!.name).toBe('Quayside');
    expect(sim.dispatch({ type: 'removeDistrict', district: id }).ok).toBe(true);
    expect(sim.state.districtCells.some((v) => v === id)).toBe(false);
    expect(districtAt(sim.state.districtCells, c.x + 50, c.z)).toBe(id2);
    // The lowest free id is reused.
    const three = sim.dispatch({ type: 'createDistrict', name: 'Hilltop' });
    expect(three.ok && three.created![0]).toBe(1);
    // Saved and loaded, exactly.
    const again = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    expect(again.hash()).toBe(sim.hash());
    expect(again.state.districts.get(id2)!.name).toBe('Quayside');
  });

  it('policies: district-only ones go on districts, city-only ones on the city', () => {
    const sim = newSim({ seed: 'dist2' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const r = sim.dispatch({ type: 'createDistrict', name: 'Old Town' });
    const id = r.ok ? r.created![0]! : 0;
    expect(sim.dispatch({ type: 'setPolicy', id: 'heritage', on: true })).toMatchObject({ ok: false });
    expect(
      sim.dispatch({ type: 'setDistrictPolicy', district: id, policy: 'tourismCampaign', on: true }),
    ).toMatchObject({
      ok: false,
    });
    expect(sim.dispatch({ type: 'setDistrictPolicy', district: id, policy: 'heritage', on: true }).ok).toBe(
      true,
    );
    expect(sim.dispatch({ type: 'setDistrictPolicy', district: id, policy: 'recycling', on: true }).ok).toBe(
      true,
    );
    expect(sim.state.districts.get(id)!.policies).toEqual(['heritage', 'recycling']);
    // Already in force across the city: no point in a district too.
    sim.dispatch({ type: 'setPolicy', id: 'fireSafety', on: true });
    expect(
      sim.dispatch({ type: 'setDistrictPolicy', district: id, policy: 'fireSafety', on: true }),
    ).toMatchObject({
      ok: false,
    });
    expect(sim.dispatch({ type: 'setDistrictPolicy', district: id, policy: 'recycling', on: false }).ok).toBe(
      true,
    );
    expect(sim.state.districts.get(id)!.policies).toEqual(['heritage']);
  });

  it('a grown town reports figures per district, and older saves load without districts and play on', () => {
    const sim = newSim({ seed: 'dist3' });
    buildTown(sim);
    sim.advance(3 * TICKS_PER_MONTH);
    const c = connectPoint(sim);
    const r = sim.dispatch({ type: 'createDistrict', name: 'West End' });
    const id = r.ok ? r.created![0]! : 0;
    sim.dispatch({
      type: 'paintDistrict',
      district: id,
      area: { kind: 'brush', points: [c, { x: c.x + 200, z: c.z }], radius: 200 },
    });
    const f = districtFigures(sim);
    const total = sim.state.totals.population;
    expect(f.get(id)!.population).toBeGreaterThan(0);
    expect(f.get(id)!.population + f.get(0)!.population).toBe(total);
    const reports = sim.query({ type: 'districts' }) as { id: number; taxes: number }[];
    expect(reports.find((x) => x.id === id)!.taxes).toBeGreaterThan(0);
    // The version-10 playtest save.
    const old = Sim.fromSave(decodeSave(readFileSync('Saves/Ashton.citybloom')));
    expect(old.state.districts.size).toBe(0);
    expect(old.state.districtCells.length).toBe(128 * 128);
    old.testMode = true;
    old.advance(TICKS_PER_MONTH / 4);
    const again = Sim.fromSave(JSON.parse(JSON.stringify(old.save())));
    expect(again.hash()).toBe(old.hash());
  });
});
