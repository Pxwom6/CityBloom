import { describe, expect, it } from 'vitest';
import { CityLife } from '../src/client/cityLife';
import { masthead } from '../src/client/paper';
import { cleanFollowed } from '../src/client/peopleDiary';
import { checkCommand } from '../src/sim/commandCheck';
import { ferryLines } from '../src/sim/systems/ferries';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { STROKE_MOST, thinned } from '../src/tools/beachTool';
import type { Game } from '../src/game';
import { newSim } from './helpers';
import { placeOnShore, riverTown } from './waterTown';

/** What a reading of City Life by somebody who hadn't written it found (December 2026). */
describe('City Life, reviewed', () => {
  it('a page sent an older copy of a shared city doesn’t close the same month twice', () => {
    const stats = { tick: 9 * TICKS_PER_MONTH + 100 };
    const life = new CityLife({
      world: { stats },
      panel: null,
      notify() {},
      city: { id: 'c1' },
    } as never as Game);
    const closed: number[] = [];
    Object.assign(life, {
      parts: () => [{ begin() {}, frame() {}, month: (k: number) => closed.push(k) }],
    });
    life.begin(null);
    // (Months 10 and 11, then the room's stored snapshot of month 9, and the way back.)
    for (const m of [10, 11, 9, 10, 11, 12]) life.frame({ tick: m * TICKS_PER_MONTH + 200 } as never);
    expect(closed).toEqual([9, 10, 11]);
  });

  it('a bridge widened over a ferry line gives the same line on every page, drawn or not', () => {
    const run = (drawn: boolean) => {
      const sim = newSim({ seed: 'd', disasters: false });
      const town = riverTown(sim);
      placeOnShore(sim, 'ferrypier', town.banks[1]!);
      placeOnShore(sim, 'ferrypier', town.south);
      if (drawn) sim.collectFrame();
      let widened = 0;
      for (const seg of town.bridge)
        if (sim.dispatch({ type: 'upgradeRoad', seg, road: 'avenue' }).ok) widened++;
      expect(widened).toBeGreaterThan(0);
      return sim;
    };
    const [a, b] = [run(true), run(false)];
    expect(ferryLines(a)[0]!.loopTime).toBe(ferryLines(b)[0]!.loopTime);
    a.advance(2 * TICKS_PER_MONTH);
    b.advance(2 * TICKS_PER_MONTH);
    expect(a.hash()).toBe(b.hash());
  }, 60_000);

  it('a finger’s stroke along the whole shore is one a room will take', () => {
    // (Up and down the map's shore, a point every 8 m.)
    const at = (k: number) => ({ x: 100 + ((k * 8) % 1_800), z: 100 });
    let path = [at(0)];
    for (let k = 1; k < 1_000; k++) path = thinned([...path, at(k)]);
    expect(path.length).toBeLessThanOrEqual(STROKE_MOST);
    expect(path[0]).toEqual(at(0));
    expect(path.at(-1)).toEqual(at(999));
    const paint = (points: typeof path) =>
      checkCommand({
        type: 'paintBeach',
        on: true,
        area: { kind: 'brush', points, radius: 32 },
        stroke: 1,
      } as never);
    expect(paint(path)).toHaveProperty('cmd');
    const most = Array.from({ length: STROKE_MOST + 1 }, (_, k) => ({ x: 100 + k, z: 100 }));
    expect(paint(most.slice(1))).toHaveProperty('cmd');
    expect(paint(most)).toHaveProperty('problem');
  });

  it('a doctored save can’t send the page looking for neighbours without end', () => {
    const who = { id: { home: 1, born: 1, slot: 0 }, since: 1, diary: [], gone: { tick: 1, from: 's' } };
    const at = (x: number) => cleanFollowed([{ ...who, at: { x, z: 0, street: 's' } }])[0]?.at;
    expect(at(1e300)).toBeUndefined();
    expect(at(900)).toEqual({ x: 900, z: 0, street: 's' });
  });

  it('a town may have dollars in its name', () => {
    expect(masthead('Ca$$h', 100).name).toContain('Ca$$h');
  });
});
