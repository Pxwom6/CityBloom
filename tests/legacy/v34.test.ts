import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { FESTIVAL_IDS } from '../../src/data/festivals';
import { GRID_RES } from '../../src/data/world';
import { checkInvariants } from '../../src/sim/invariants';
import { SAVE_VERSION, encodeState, migrations, type SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { checksum, partHashes } from '../../src/sim/sync';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { sandyRun } from '../lockstep/waterSection';
import { newSim } from '../helpers';

/**
 * City Life, save v35: festivals and the beach appear when first used (`SimState.festivals`, `beach`), so a
 * v34 city loads as it was and plays on exactly as it did, and a city that uses neither carries neither.
 *
 * The save is a coast town from the end of the polish update, before any of City Life: buses, a seaport, a
 * park, a landmark, a hotel, a district and a deal, which are what City Life's features stand beside. Its
 * golden is what that code played it on to in two months. A moved hash is a bug to find, never a golden to
 * rewrite; the one exception is the polish update itself changing the sim before City Life is merged with
 * its last commit, and then the golden is taken again there, on code without City Life
 * (`scripts/dev/lifegolden.ts`). (The corpus tests also play it for two years, as they do every save in `Saves/legacy`.)
 */
const V34 = 'Saves/legacy/v34-coast.citybloom';
const GOLDEN = 'tests/fixtures/life/v34-coast.json';
const load = () => decodeSave(new Uint8Array(readFileSync(V34)));

/** The names City Life adds to a saved state. */
const NEW_KEYS = ['festivals', 'beach'];

describe('City Life: save v35', () => {
  it('has an identity migration from v34', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(35);
    const state = { x: 1 };
    expect(migrations[34]!(state)).toBe(state);
  });

  it('a v34 save plays two months on to exactly the parts it was saved with', () => {
    const save = load();
    expect(save.version).toBe(34);
    const sim = Sim.fromSave(save);
    expect(sim.state.version).toBe(SAVE_VERSION);
    expect(sim.lines().length).toBeGreaterThan(0);
    sim.advance(2 * TICKS_PER_MONTH);
    checkInvariants(sim);
    for (const k of NEW_KEYS) expect(Object.keys(sim.state), k).not.toContain(k);
    const parts = partHashes(sim);
    delete parts.version;
    expect(parts).toEqual(JSON.parse(readFileSync(GOLDEN, 'utf8')));
  });

  it('a save relabelled as v34 loads the same', () => {
    const sim = newSim({ disasters: false });
    sim.advance(TICKS_PER_MONTH);
    const file = { ...sim.save('2026-12-23'), version: 34 };
    expect(Sim.fromSave(file).hash()).toBe(sim.hash());
  });

  it('festivals chosen and a beach painted are kept, and the page’s part beside them', () => {
    const sim = Sim.fromSave(load());
    sim.testMode = true;
    const park = [...sim.state.civics.values()].find((c) => c.def === 'park_small')!;
    expect(sim.dispatch({ type: 'setFestival', festival: 'midsummer', size: 'big', at: park.id }).ok).toBe(
      true,
    );
    const painted = sim.dispatch({
      type: 'paintBeach',
      on: true,
      area: { kind: 'brush', points: sandyRun(sim), radius: 20 },
    });
    expect(painted).toMatchObject({ ok: true });
    const file = sim.save('');
    file.meta.life = { people: [{ id: { home: 1, born: 0, slot: 0 }, since: 5, diary: [] }] };
    const again = decodeSave(encodeSave(file));
    expect(again.meta.life).toEqual(file.meta.life);
    const back = Sim.fromSave(again);
    expect(back.state.festivals!.choice).toEqual({ midsummer: { size: 'big', at: park.id } });
    expect(back.state.beach).toBeInstanceOf(Uint8Array);
    expect(back.state.beach).toEqual(sim.state.beach);
    expect(back.hash()).toBe(sim.hash());
    expect(checksum(back)).toBe(checksum(sim));
    // And they play on together.
    back.advance(TICKS_PER_MONTH);
    sim.advance(TICKS_PER_MONTH);
    expect(back.hash()).toBe(sim.hash());
  });

  it('a festival there isn’t, or a beach of the wrong size, is dropped from a save edited by hand', () => {
    const sim = Sim.fromSave(load());
    sim.dispatch({ type: 'setFestival', festival: 'harvest', size: 'small' });
    const edit = (change: (s: Record<string, unknown>) => void): Sim => {
      const file = JSON.parse(JSON.stringify(sim.save(''))) as SaveFile;
      change(file.state as Record<string, unknown>);
      return Sim.fromSave(file);
    };
    const odd = edit((s) => {
      const f = s.festivals as { choice: Record<string, unknown> };
      f.choice.carnival = { size: 'big' };
      f.choice.blossom = { size: 'enormous' };
    });
    expect(odd.state.festivals!.choice).toEqual({ harvest: { size: 'small' } });
    checkInvariants(odd);
    expect(edit((s) => (s.beach = [1, 2, 3])).state.beach).toBeUndefined();
  });

  it('a new town’s saved state has neither, at the top or anywhere below', () => {
    const sim = newSim({ disasters: false });
    sim.advance(2 * TICKS_PER_MONTH);
    const text = JSON.stringify(encodeState(sim.state));
    for (const k of NEW_KEYS) expect(text.includes(`"${k}"`), k).toBe(false);
    expect(sim.stats().festivals).toBeNull();
    expect(sim.snapshot().beach).toBeUndefined();
    expect(FESTIVAL_IDS.length).toBe(6);
    expect(sim.state.districtCells.length).toBe(GRID_RES * GRID_RES);
  });
});
