import { describe, expect, it } from 'vitest';
import { isBody } from '../../src/builder/place';
import type { Eye } from '../../src/builder/place';
import { BuilderSession } from '../../src/builder/session';
import { boxOf, pieceOf, type Ray } from '../../src/builder/shapes';
import { hostOf, isRing, withDependants } from '../../src/builder/site';
import { blankPlot, STARTS } from '../../src/builder/starts';
import type { Recipe } from '../../src/models/kit/recipe';

/**
 * What a player presses or drags leaves a building whole: a roof on its walls, nothing in the air, nothing gone the
 * next time it is opened.
 */

const FRONT: Eye = [0, -1];
const down = (x: number, z: number): Ray => ({ from: [x, 60, z], dir: [0, -1, 0] });
const start = (id: string): Recipe => STARTS.find((s) => s.id === id)!.recipe;
const middle = (r: Recipe, i: number) => {
  const b = boxOf(r.pieces[i]!);
  return [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2] as const;
};

/** How far each piece on a house has come from where it was, seen from the house (m). */
function askew(was: Recipe, now: Recipe, i: number): number {
  const [a, b] = [was.pieces[i]!.at, now.pieces[i]!.at];
  let most = 0;
  for (const k of withDependants(was.pieces, [i])) {
    if (pieceOf(was.pieces[k]!).sits === 'wall') continue;
    const [u, v] = [was.pieces[k]!.at, now.pieces[k]!.at];
    for (const n of [0, 1, 2]) most = Math.max(most, Math.abs(v[n]! - b[n]! - (u[n]! - a[n]!)));
  }
  return most;
}

describe('a house carried to the edge of its plot', () => {
  it('keeps its roof straight on its walls, and all that is on it, there and back', () => {
    for (const { id, recipe } of STARTS) {
      const i = recipe.pieces.findIndex((u) => isBody(u));
      for (const [x, z] of [
        [1, 1],
        [-1, -1],
      ] as const) {
        const s = new BuilderSession(recipe);
        s.select(i);
        s.lift(i);
        s.carry(down(x * recipe.w, z * recipe.d), FRONT, 0.3);
        s.drop();
        expect(askew(recipe, s.kept, i), `${id} to ${x}, ${z}`).toBeLessThan(0.03);
        // Taken back, all of it comes.
        s.lift(i);
        s.carry(down(...middle(recipe, i)), FRONT, 0.3);
        s.drop();
        expect(askew(recipe, s.kept, i), `${id} from ${x}, ${z}`).toBeLessThan(0.03);
      }
    }
  });
  it('does with the arrows too, however often they are pressed', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    for (const t of ['block', 'cornice', 'pitched']) s.tap(t, FRONT);
    const was = s.kept;
    s.select(1);
    for (let k = 0; k < 20; k++) s.nudge(1, 0, FRONT);
    for (let k = 0; k < 20; k++) s.nudge(0, 1, FRONT);
    expect(askew(was, s.kept, 1)).toBeLessThan(0.03);
    for (let k = 0; k < 30; k++) s.nudge(-1, 0, FRONT);
    expect(askew(was, s.kept, 1)).toBeLessThan(0.03);
    expect(
      s.kept.pieces.filter((u) => isRing(u)).map((u) => hostOf(s.kept.pieces, s.kept.pieces.indexOf(u))),
    ).toEqual([1]);
  });
});

describe('a piece moved a step', () => {
  it('stays on what it stands on, whatever is over it', () => {
    // The folly's columns stand on its step, under its dome: one press put them on top of that.
    const r = start('folly');
    r.pieces.forEach((u, i) => {
      if (u.p !== 'column') return;
      for (const [x, y] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const) {
        const s = new BuilderSession(r);
        s.select(i);
        s.nudge(x, y, FRONT);
        expect(s.kept.pieces[i]!.at[1], `column ${i}, ${x}, ${y}`).toBe(u.at[1]);
      }
    });
  });
  it('is as deep in a roof as it was: a chimney doesn’t hop when the house takes a step', () => {
    const r = start('house');
    const [house, chimney] = ['block', 'chimney'].map((p) => r.pieces.findIndex((u) => u.p === p));
    const s = new BuilderSession(r);
    s.select(house!);
    s.nudge(1, 0, FRONT);
    expect(s.kept.pieces[chimney!]!.at[1]).toBe(r.pieces[chimney!]!.at[1]);
    // Along the ridge the roof is as high.
    s.select(chimney!);
    s.nudge(1, 0, FRONT);
    expect(s.kept.pieces[chimney!]!.at[1]).toBe(r.pieces[chimney!]!.at[1]);
  });
  it('goes down when it leaves the roof, and up on a wall it comes to', () => {
    const s = new BuilderSession({
      ...blankPlot(24, 24),
      pieces: [
        ...blankPlot(24, 24).pieces,
        { p: 'block', at: [-3, 0, 0], o: { w: 6, d: 8, h: 6 } },
        { p: 'block', at: [3, 0, 0], o: { w: 6, d: 8, h: 3 } },
        { p: 'air_unit', at: [3, 3, 0] },
      ],
    });
    s.select(3);
    const heights = (press: number) => {
      const out = [s.kept.pieces[3]!.at[1]];
      for (let k = 0; k < 100; k++) {
        s.nudge(press, 0, FRONT);
        const y = s.kept.pieces[3]!.at[1];
        if (y !== out[out.length - 1]) out.push(y);
      }
      return out;
    };
    // (Seen from the road, right is −x.)
    expect(heights(1)).toEqual([3, 6, 0]);
    expect(heights(-1)).toEqual([0, 6, 3, 0]);
  });
});
