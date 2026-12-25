import { describe, expect, it } from 'vitest';
import { TILES } from '../../src/builder/catalogue';
import { onNewPlot } from '../../src/builder/change';
import { isBody } from '../../src/builder/place';
import type { Eye } from '../../src/builder/place';
import { BuilderSession } from '../../src/builder/session';
import { boxOf, pieceOf, settingsOf, type Ray } from '../../src/builder/shapes';
import { hostOf, isRing, withDependants } from '../../src/builder/site';
import { asItStands } from '../../src/builder/stands';
import { blankPlot, STARTS } from '../../src/builder/starts';
import { surprise } from '../../src/builder/surprise';
import { readText, recipeText } from '../../src/builder/text';
import { buildRecipe, type Recipe } from '../../src/models/kit/recipe';
import { tooMuch } from '../../src/models/kit/theirs';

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

describe('a building brought to a smaller plot', () => {
  /** What is in the air, or on no wall. */
  const loose = (r: Recipe) =>
    r.pieces.flatMap((u, k) => {
      if (!k || hostOf(r.pieces, k) >= 0) return [];
      return pieceOf(u).sits === 'wall' || boxOf(u).y0 > 0.3 ? [`${k} ${u.p} at ${u.at.join()}`] : [];
    });
  it('comes storey by storey, each with its own windows and what stands on it', async () => {
    const s = new BuilderSession(blankPlot(24, 24));
    for (const t of ['block', 'block', 'block']) s.tap(t, FRONT);
    for (const k of [1, 2, 3]) {
      s.select(k);
      s.tap('window', FRONT);
      s.fill();
    }
    s.tap('pitched', FRONT);
    expect(loose(s.kept)).toEqual([]);
    expect(loose(onNewPlot(s.kept, 8, 8))).toEqual([]);
    // The castle's keep and towers, and the city's department store.
    expect(loose(onNewPlot(STARTS.find((x) => x.id === 'castle')!.recipe, 8, 8))).toEqual([]);
    const { default: store } = await import('../../src/models/recipes/C103');
    expect(loose(onNewPlot(store, 16, 16))).toEqual([]);
  });
  it('keeps the awning before its shop window, though the walls would reach the plot’s edge', () => {
    // Every surprise with something on its walls, brought to each smaller plot: a shop from 16 m to 8 m lost both of
    // its awnings in the wall.
    for (let k = 0; k < 60; k++) {
      const r = surprise(k * 104729 + 5);
      expect(loose(r), `surprise ${k}`).toEqual([]);
      for (const side of [8, 16, 24])
        if (side < r.w) expect(loose(onNewPlot(r, side, side)), `surprise ${k} on ${side} m`).toEqual([]);
    }
  });
  it('is the same when it is opened again', async () => {
    // A row of windows made round a corner far from its own place was gone the next time.
    const { default: flats } = await import('../../src/models/recipes/R122-3');
    const small = onNewPlot(asItStands(flats, [{ mirror: false, paint: {} }]), 8, 8);
    expect(readText(recipeText(small)).whole).toBe(true);
  });
});

describe('a wall block as wide as its plot', () => {
  it('stays as high and as deep as it was, however long the button is held', () => {
    for (const { id, recipe } of STARTS) {
      const i = recipe.pieces.findIndex((u) => u.p === 'block');
      if (i < 0) continue;
      for (const key of ['w', 'd']) {
        const s = new BuilderSession(recipe);
        s.select(i);
        const was = settingsOf(recipe.pieces[i]!);
        let widest = 0;
        for (let k = 0; k < 30; k++) {
          s.set(key, Math.floor(settingsOf(s.kept.pieces[i]!)[key] as number) + 1);
          const now = settingsOf(s.kept.pieces[i]!);
          expect(now[key] as number, `${id} ${key}, press ${k}`).toBeGreaterThanOrEqual(widest);
          widest = now[key] as number;
          expect({ ...now, [key]: 0 }, `${id} ${key}, press ${k}`).toEqual({ ...was, [key]: 0 });
        }
        // (Walls with an awning before them stop a step sooner: at the very edge it was in the wall.)
        const awnings = recipe.pieces.flatMap((u, k) => (/^(awning|canopy|porch)$/.test(u.p) ? [k] : []));
        const sooner = key === 'd' && awnings.length ? 1 : 0;
        expect(widest, `${id} ${key}`).toBe((key === 'w' ? recipe.w : recipe.d) - sooner);
        for (const k of awnings)
          expect(hostOf(s.kept.pieces, k), `${id}’s awning, ${key}`).toBe(hostOf(recipe.pieces, k));
        expect(s.said?.text).toMatch(/as big as this plot takes/);
      }
    }
  });
  it('is covered by its roof all the same', () => {
    for (const roof of ['pitched', 'hipped', 'flat', 'cosy', 'battlements']) {
      const s = new BuilderSession(blankPlot(16, 16));
      for (const t of ['block', roof]) s.tap(t, FRONT);
      s.select(1);
      for (let k = 0; k < 10; k++) s.set('w', (settingsOf(s.kept.pieces[1]!).w as number) + 1);
      const [wall, top] = [boxOf(s.kept.pieces[1]!), boxOf(s.kept.pieces[2]!)];
      expect(wall.x1 - wall.x0, roof).toBe(16);
      expect(
        [top.x0 - wall.x0, wall.x1 - top.x1].every((v) => v < 0.1),
        roof,
      ).toBe(true);
    }
  });
  it('“bigger” makes nothing smaller', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    s.tap('block', FRONT);
    s.set('w', 16);
    const was = settingsOf(s.kept.pieces[1]!);
    s.scale(1.12);
    expect(settingsOf(s.kept.pieces[1]!)).toEqual(was);
  });
});

describe('another floor on a shop', () => {
  it('leaves its shop window at the road', () => {
    const s = new BuilderSession({
      ...blankPlot(24, 24),
      pieces: [
        ...blankPlot(24, 24).pieces,
        { p: 'tow_floors', at: [0, 0, 0.5], o: { w: 20, d: 17, floors: 1, storey: 5, edge: 'hedge' } },
        { p: 'shopfront', at: [0, 0.1, -8], o: { w: 6, h: 3.5 } },
      ],
    });
    s.floor(1);
    expect(s.kept.pieces[2]!.at).toEqual([0, 0.1, -8]);
    expect(hostOf(s.kept.pieces, 2)).toBe(1);
  });
});

describe('a tower', () => {
  it('is all there when it is opened again, and in a friend’s city, however many are put on top', () => {
    for (const tile of ['block', 'office']) {
      const s = new BuilderSession(blankPlot(24, 24));
      let refused = 0;
      for (let k = 0; k < 60; k++) if (!s.tap(tile, FRONT)) refused++;
      expect(refused, tile).toBeGreaterThan(0);
      expect(s.said?.text, tile).toBe('That is as tall as it goes');
      const r = s.kept;
      expect(readText(recipeText(r)).recipe!.pieces.length, tile).toBe(r.pieces.length);
      expect(tooMuch(r, buildRecipe(r)), tile).toBeNull();
    }
  });
  it('stops there with “up” as well', () => {
    const s = new BuilderSession(blankPlot(24, 24));
    s.tap('office', FRONT);
    for (let k = 0; k < 25; k++) s.repeat('up', 1);
    expect(s.kept.pieces[1]!.up?.[0] ?? 1).toBeGreaterThan(4);
    expect(s.said?.text).toBe('That is as tall as it goes');
    expect(tooMuch(s.kept, buildRecipe(s.kept))).toBeNull();
  });
});

describe('a cornice between the walls and their roof', () => {
  it('comes down without the roof, which stays on the walls', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    for (const t of ['block', 'cornice', 'pitched']) s.tap(t, FRONT);
    const at = (p: string) => s.kept.pieces.findIndex((u) => u.p === p);
    expect(hostOf(s.kept.pieces, at('house_roof'))).toBe(at('block'));
    const roof = s.kept.pieces[at('house_roof')]!.at;
    s.lift(at('band'));
    s.carry({ from: [0, 1, -60], dir: [0, 0, 1] }, FRONT, 0.3);
    s.drop();
    expect(s.kept.pieces[at('band')]!.at[1]).toBeLessThan(2.5);
    expect(s.kept.pieces[at('house_roof')]!.at).toEqual(roof);
    s.remove();
    expect(s.kept.pieces.map((u) => u.p)).toEqual(['ground', 'block', 'house_roof']);
  });
});

describe('a deck on two blocks', () => {
  it('stays up when one of them is taken away, and comes down with the other', () => {
    const s = new BuilderSession({
      ...blankPlot(24, 24),
      pieces: [
        ...blankPlot(24, 24).pieces,
        { p: 'block', at: [-5, 0, 0], o: { w: 4, d: 6, h: 4 } },
        { p: 'block', at: [5, 0, 0], o: { w: 4, d: 6, h: 4 } },
        { p: 'block', at: [0, 4, 0], o: { w: 14, d: 6, h: 3 } },
      ],
    });
    s.select(1);
    s.remove();
    expect(s.kept.pieces[2]!.at[1]).toBe(4);
    s.select(1);
    s.remove();
    expect(s.kept.pieces[1]!.at[1]).toBe(0);
  });
});

describe('a door dragged up its wall', () => {
  it('stops under the wall’s top', () => {
    for (const t of ['door', 'shopfront']) {
      const s = new BuilderSession(blankPlot(16, 16));
      for (const own of ['block', t]) s.tap(own, FRONT);
      const { i } = s;
      const [wall, door] = [boxOf(s.kept.pieces[1]!), boxOf(s.kept.pieces[i]!)];
      const mid = (door.x0 + door.x1) / 2;
      s.lift(i);
      for (const y of [1, 2, 2.6, 3, wall.y1 - 0.1]) {
        s.carry({ from: [mid, y, -30], dir: [0, 0, 1] }, FRONT, 0.1);
        const at = s.recipe.pieces[i]!;
        expect(boxOf(at).y1, `${t} at ${y}`).toBeLessThanOrEqual(wall.y1 + 0.05);
      }
      s.drop();
    }
  });
});

describe('a button that changes nothing', () => {
  it('is no step: “redo” is still there', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    s.tap('block', FRONT);
    s.tap('pitched', FRONT);
    s.undo();
    s.select(1);
    s.middle();
    s.set('w', settingsOf(s.kept.pieces[1]!).w!);
    s.pot('wall', 'cream');
    s.pot('wall', 'cream');
    s.undo();
    s.undo();
    expect(s.kept.pieces).toHaveLength(1);
    s.redo();
    s.redo();
    expect(s.canRedo).toBe(false);
    s.undo();
    s.select(1);
    s.middle();
    expect(s.canRedo).toBe(true);
  });
});

describe('a cornice tapped twice', () => {
  it('is one, in hand', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    for (const t of ['block', 'cornice', 'cornice']) s.tap(t, FRONT);
    expect(s.kept.pieces.filter((u) => isRing(u))).toHaveLength(1);
    expect(isRing(s.kept.pieces[s.i]!)).toBe(true);
    expect(s.said?.text).toBe('There is one there already');
  });
});

describe('a roof turned a quarter', () => {
  it('covers its walls still, its ridge the other way', () => {
    for (const t of ['pitched', 'hipped', 'flat', 'cosy', 'cornice']) {
      const s = new BuilderSession(blankPlot(24, 24));
      s.tap('block', FRONT);
      s.set('w', 10);
      s.set('d', 6);
      s.tap(t, FRONT);
      const { i } = s;
      const was = s.kept.pieces[i]!.turn ?? 0;
      s.turn();
      expect(s.kept.pieces[i]!.turn ?? 0, t).toBe((was + 2) % 8);
      const [wall, roof] = [boxOf(s.kept.pieces[1]!), boxOf(s.kept.pieces[i]!)];
      expect([roof.x0 <= wall.x0 + 0.03, roof.x1 >= wall.x1 - 0.03, roof.z0 <= wall.z0 + 0.03], t).toEqual([
        true,
        true,
        true,
      ]);
      expect([roof.x1 - wall.x1 < 1, roof.z1 - wall.z1 < 1], t).toEqual([true, true]);
    }
  });
});

describe('a floor off', () => {
  it('takes the top one of a stack of blocks, and its roof comes down', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    for (const t of ['block', 'block', 'block', 'window', 'flat']) s.tap(t, FRONT);
    const top = (p: string) => Math.max(0, ...s.kept.pieces.flatMap((u) => (u.p === p ? [boxOf(u).y1] : [])));
    s.select(-1);
    for (const left of [2, 1]) {
      const was = top('parapet') - top('block');
      expect(s.floor(-1)).toBe(true);
      expect(s.kept.pieces.filter((u) => u.p === 'block')).toHaveLength(left);
      expect(top('parapet') - top('block')).toBeCloseTo(was);
    }
    expect(s.floor(-1)).toBe(false);
    expect(s.said?.text).toBe('That is the last floor');
  });
  it('takes off again the one that was just put on', () => {
    for (const r of [
      // (What the folly has is a step, not a floor.)
      ...STARTS.flatMap((x) => (x.id === 'folly' ? [] : [x.recipe])),
      {
        ...blankPlot(24, 24),
        pieces: [{ p: 'tow_floors', at: [0, 0, 0] as [number, number, number], o: { floors: 1 } }],
      },
    ]) {
      const s = new BuilderSession(r);
      if (!s.floor(1)) continue;
      expect(s.floor(-1), r.name).toBe(true);
    }
  });
});

describe('a floor on and off again', () => {
  it('leaves every window it had, those under the top edge as well', () => {
    const s = new BuilderSession({
      ...blankPlot(16, 16),
      pieces: [
        ...blankPlot(16, 16).pieces,
        { p: 'block', at: [0, 0, 0], o: { w: 9, d: 7, h: 6 } },
        { p: 'window', at: [-2, 0.9, -3.5] },
        { p: 'window', at: [-2, 4.2, -3.5] },
        { p: 'window', at: [2, 4.2, -3.5] },
      ],
    });
    const windows = () =>
      s.kept.pieces.flatMap((u) => (u.p === 'window' ? [`${u.at[0]}, ${u.at[1]}`] : [])).sort();
    const was = windows();
    s.floor(1);
    expect(windows()).toEqual([...was, '-2, 7.2', '2, 7.2'].sort());
    s.floor(-1);
    expect(windows()).toEqual(was);
  });
});

describe('a copy', () => {
  /** What is under a piece's middle (or it stands on the grass, or hangs on a wall). */
  const held = (r: Recipe, i: number) => {
    const u = r.pieces[i]!;
    if (pieceOf(u).sits === 'wall') return hostOf(r.pieces, i) >= 0;
    return boxOf(u).y0 < 0.3 || hostOf(r.pieces, i) >= 0;
  };
  it('stands on something, or hangs on a wall, whatever it is a copy of', () => {
    for (const [w, d] of [
      [24, 24],
      [16, 16],
    ] as const)
      for (const t of TILES) {
        const s = new BuilderSession(blankPlot(w, d));
        for (const own of ['block', 'pitched']) s.tap(own, FRONT);
        if (!s.tap(t.id, FRONT)) continue;
        const { i } = s;
        if (!held(s.kept, i)) continue;
        const was = s.kept.pieces.length;
        if (!s.copy() || s.kept.pieces.length === was) continue;
        expect(held(s.kept, s.i), `${t.id} on ${w} × ${d}`).toBe(true);
        // A way in is at the ground, not over the roof.
        if (pieceOf(s.kept.pieces[i]!).sits === 'wall' && s.kept.pieces[i]!.at[1] < 0.3)
          expect(s.kept.pieces[s.i]!.at[1], `${t.id} on ${w} × ${d}`).toBeLessThan(0.3);
      }
  });
});
