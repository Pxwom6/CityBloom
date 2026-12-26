/** Learn's lessons (M42): every lesson's town opens as a current save and its steps are short and named. */
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { LESSONS } from '../src/client/lessons';
import { decodeSave } from '../src/client/saves';
import { Sim } from '../src/sim/sim';
import { SAVE_VERSION } from '../src/sim/save';
import { FESTIVAL } from '../src/data/festivals';
import { TICKS_PER_HOUR, dateOf } from '../src/sim/time';
import { placeAlong } from './helpers';

describe('Learn', () => {
  it('covers what the brief asks, war marked opt-in and making buildings in the builder', () => {
    expect(LESSONS.map((l) => l.id)).toEqual([
      'traffic',
      'money',
      'services',
      'disasters',
      'districts',
      'citylife',
      'street',
      'friends',
      'war',
      'buildings',
    ]);
    expect(LESSONS.find((l) => l.id === 'war')!.optIn).toBeTruthy();
    // The builder, piece by piece, on a town of its own; a 3D file is a line at its end (the Workshop has it).
    const own = LESSONS.find((l) => l.id === 'buildings')!;
    expect(own.save).toBe('buildings.citybloom');
    expect(own.steps.map((s) => s.id)).toEqual([
      'buildOpen',
      'buildPlot',
      'buildWalls',
      'buildRoof',
      'buildWindows',
      'buildColour',
      'buildPlace',
      'buildStand',
      'lessonDone',
    ]);
    expect(own.steps.at(-1)!.text).toContain('3D file');
    for (const s of own.steps.slice(0, -1)) expect(s.text).not.toMatch(/3D|Workshop|GLB/);
    expect(LESSONS.every((l) => !l.soon)).toBe(true);
    for (const l of LESSONS) expect(l.minutes).toBeGreaterThanOrEqual(2);
  });

  it('goes on over the menu it had opened, to its last card', () => {
    // A card that isn't about the open screen is hidden by it: behind the menu, the lesson seemed to be over.
    for (const l of LESSONS) {
      const from = l.steps.findIndex((s) => s.screen);
      if (from < 0) continue;
      for (const s of l.steps.slice(from)) expect(s.screen, `${l.id}/${s.id}`).toBe(l.steps[from]!.screen);
    }
  });

  it('gives every ready lesson a town that opens, short steps and a last card', () => {
    for (const l of LESSONS.filter((x) => !x.soon)) {
      const ids = l.steps.map((s) => s.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      expect(ids.at(-1)).toBe('lessonDone');
      for (const s of l.steps)
        for (const x of s.text.split(/(?<=[.!?:])\s+/))
          expect(x.split(/\s+/).length, `${l.id}/${s.id}: ${x}`).toBeLessThanOrEqual(25);
      const file = `public/lessons/${l.save}`;
      expect(existsSync(file), file).toBe(true);
      const save = decodeSave(readFileSync(file));
      expect(save.version).toBe(SAVE_VERSION);
      const sim = Sim.fromSave(save);
      expect(sim.state.totals.population, l.id).toBeGreaterThan(100);
      sim.testMode = true;
      sim.advance(TICKS_PER_HOUR);
    }
  });

  it('making buildings has room beside a road for one of 16 m, or the biggest', () => {
    const sim = Sim.fromSave(decodeSave(readFileSync('public/lessons/buildings.citybloom')));
    const roads = [...sim.state.net.segments.values()].filter((s) => s.type === 'avenue');
    const end = roads.reduce((a, b) => (b.id > a.id ? b : a));
    const at = sim.net.curve(end.id).pointAt(sim.net.curve(end.id).length / 2);
    const built = [...sim.state.buildings.values(), ...sim.state.civics.values()];
    expect(Math.min(...built.map((b) => Math.hypot(b.x - at.x, b.z - at.z)))).toBeGreaterThan(60);
    sim.testMode = true;
    for (const def of ['landmark2', 'landmark4'])
      expect(() => placeAlong(sim, def, end.id), def).not.toThrow();
  });

  it('City life opens on a July morning, in a town that may hold a fair that day and has chosen none', () => {
    const l = LESSONS.find((x) => x.id === 'citylife')!;
    expect(l.life).toBe(true);
    const sim = Sim.fromSave(decodeSave(readFileSync(`public/lessons/${l.save}`)));
    const at = dateOf(sim.tick);
    expect(at.month).toBe(FESTIVAL.get('midsummer')!.month);
    expect(at.hour).toBeLessThan(FESTIVAL.get('midsummer')!.hour - 2);
    expect(sim.state.festivals).toBeUndefined();
    expect(sim.dispatch({ type: 'setFestival', festival: 'midsummer', size: 'small' }).ok).toBe(true);
    sim.advance((FESTIVAL.get('midsummer')!.hour - at.hour + 1) * TICKS_PER_HOUR);
    expect(sim.stats().festivals!.now).toMatchObject({ id: 'midsummer' });
    // Paid for with money to spare, and the lights still on that night.
    expect(sim.state.treasury).toBeGreaterThan(5_000);
    sim.advance(8 * TICKS_PER_HOUR);
    expect(sim.stats().utilities.power.unserved).toBe(0);
  });

  it('opens on towns with water, power and nothing on fire, but where that is the lesson', () => {
    // (Three of them were dry in most homes, and the Workshop's was burning: too few pumps for the ground.)
    for (const id of ['traffic', 'money', 'districts', 'citylife', 'friends', 'buildings', 'disasters']) {
      const l = LESSONS.find((x) => x.id === id)!;
      const sim = Sim.fromSave(decodeSave(readFileSync(`public/lessons/${l.save}`)));
      const homes = [...sim.state.buildings.values()];
      expect(homes.filter((b) => b.fire).length, `${id}: on fire`).toBe(0);
      sim.advance(6 * TICKS_PER_HOUR);
      expect(sim.state.options.disasters, id).toBe(id === 'disasters');
      expect([...sim.state.civics.values()].filter((c) => c.damage > 0).length, `${id}: in ruins`).toBe(0);
      const { power, water } = sim.stats().utilities;
      expect(power.unserved, `${id}: without power`).toBe(0);
      expect(water.unserved, `${id}: without water`).toBe(0);
      expect(homes.filter((b) => b.noWaterH > 0).length, `${id}: dry`).toBe(0);
      expect(homes.filter((b) => b.polluted).length, `${id}: drinking dirty water`).toBe(0);
    }
  });
});
