import { describe, expect, it } from 'vitest';
import { BattleStreets, CLEAR, carShare, streetsUnderFire } from '../../src/render/battleStreets';
import { thoughts } from '../../src/sim/systems/thoughts';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, newSim, serveTown } from '../helpers';

/** The town under fire: cars drove through the tanks and people said business was booming. */

/** Streets a hundred metres apart, each along x at z = 100 × its number. */
const near = (_x: number, z: number, r: number): number[] =>
  [0, 1, 2, 3, 4, 5].filter((id) => Math.abs(id * 100 - z) <= r);

describe('the streets a battle clears', () => {
  it('are those near a unit still fighting, and a wreck’s own', () => {
    expect([...streetsUnderFire([{ x: 0, z: 200, state: 0 }], near)].sort()).toEqual([1, 2, 3]);
    expect([...streetsUnderFire([{ x: 0, z: 400, state: 2 }], near)]).toEqual([4]);
    expect(CLEAR.fight).toBe(150);
  });

  it('are worked out about once a second, and open again when the field is clear', () => {
    const b = new BattleStreets(near);
    expect(b.update([], 0)).toBe(false);
    const peace = b.streets;
    expect(b.update([{ x: 0, z: 200, state: 1 }], 1)).toBe(true);
    expect(b.streets.has(2)).toBe(true);
    // Moved on, a moment later: not yet; a second later, yes.
    expect(b.update([{ x: 0, z: 500, state: 1 }], 3)).toBe(false);
    expect(b.update([{ x: 0, z: 500, state: 1 }], 10)).toBe(true);
    expect(b.streets.has(2)).toBe(false);
    expect(b.update([], 11)).toBe(true);
    expect(b.streets).toBe(peace);
    expect(b.carShare(0, 500)).toBe(1);
  });

  it('a car gives way before it reaches a unit: none is left within a tank’s length of one', () => {
    const units = [{ x: 0, z: 0, state: 0 }];
    expect(carShare(units, 60, 0)).toBe(1);
    expect(carShare(units, 18, 0)).toBeGreaterThan(0);
    expect(carShare(units, 18, 0)).toBeLessThan(1);
    for (const d of [0, 3, 8.9]) expect(carShare(units, d, 0)).toBe(0);
    expect(carShare([], 0, 0)).toBe(1);
  });
});

describe('what people say in a battle', () => {
  it('is not that business is booming', () => {
    const sim = newSim({ rivals: true, disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(3 * TICKS_PER_MONTH);
    const feed = () => {
      const all = [];
      for (let h = 0; h < 40; h++) {
        sim.state.tick += TICKS_PER_HOUR;
        all.push(...thoughts(sim));
      }
      return all;
    };
    expect(feed().some((t) => t.mood === 1)).toBe(true);
    sim.state.war!.battle = {} as never;
    const said = feed();
    expect(said.filter((t) => t.mood === 1)).toEqual([]);
    expect(said.map((t) => t.text)).toContain('The sirens! Everyone to the shelter!');
  });
});
