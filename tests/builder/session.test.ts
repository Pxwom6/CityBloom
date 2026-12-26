import { describe, expect, it } from 'vitest';
import { meterOf } from '../../src/builder/doc';
import { colourIn, PAINT_SETS } from '../../src/builder/paint';
import type { Eye } from '../../src/builder/place';
import { BuilderSession } from '../../src/builder/session';
import { boxOf, pieceOf, settingsOf, type Ray } from '../../src/builder/shapes';
import { hostOf, onPlot } from '../../src/builder/site';
import { blankPlot, STARTS } from '../../src/builder/starts';
import { surprise } from '../../src/builder/surprise';
import { fromText, recipeText } from '../../src/builder/text';
import { PIECES } from '../../src/models/kit/pieces';
import { readRecipe, type Recipe } from '../../src/models/kit/recipe';
import { plotRoom } from '../../src/models/plotRoom';

const FRONT: Eye = [0, -1];
/** Straight down on a spot, and straight at a wall. */
const down = (x: number, z: number): Ray => ({ from: [x, 60, z], dir: [0, -1, 0] });
const ahead = (x: number, y: number): Ray => ({ from: [x, y, -60], dir: [0, 0, 1] });

/** Everything a building must be to stand in a city. */
function sound(r: Recipe, name: string): void {
  expect(readRecipe(r).notes, name).toEqual([]);
  expect(meterOf(r).full, `${name}: room`).toBeLessThanOrEqual(1);
  r.pieces.forEach((u, i) => {
    const kept = settingsOf(u);
    for (const [key, v] of Object.entries(u.o ?? {})) expect(kept[key], `${name}: ${u.p}.${key}`).toBe(v);
    expect(onPlot(u, r), `${name}: ${u.p} on the plot`).toBe(true);
    // Nothing hangs in the air: something is under it, or it reaches into something.
    if (pieceOf(u).sits !== 'wall' && u.at[1] > 0.6) {
      const b = boxOf(u);
      const under = r.pieces.some((v, k) => {
        const o = boxOf(v);
        const over = b.x0 < o.x1 && b.x1 > o.x0 && b.z0 < o.z1 && b.z1 > o.z0;
        return k !== i && over && o.y0 < u.at[1] && o.y1 >= u.at[1] - 0.06;
      });
      expect(under, `${name}: ${u.p} stands on something`).toBe(true);
    }
  });
}

describe('buildings to begin with', () => {
  it('has a dozen, all whole, on a plot of the city’s', () => {
    expect(STARTS).toHaveLength(12);
    expect(new Set(STARTS.map((s) => s.id)).size).toBe(12);
    for (const s of STARTS) {
      sound(s.recipe, s.id);
      expect([8, 16, 24, 32]).toContain(s.recipe.w);
      expect(s.recipe.w).toBe(s.recipe.d);
      // Every window and door is on a wall.
      s.recipe.pieces.forEach((u, i) => {
        if (pieceOf(u).sits === 'wall')
          expect(hostOf(s.recipe.pieces, i), `${s.id}: ${u.p}`).toBeGreaterThanOrEqual(0);
      });
    }
  });
});

describe('Surprise me', () => {
  const plots = [undefined, [8, 8], [16, 16], [24, 24], [32, 32], [16, 8], [48, 32]] as const;
  it('makes a whole building of any number, on any plot', () => {
    for (let seed = 0; seed < 350; seed++) {
      const p = plots[seed % plots.length];
      const r = surprise(seed, p && { w: p[0], d: p[1] });
      if (p) expect([r.w, r.d]).toEqual([...p]);
      sound(r, `surprise ${seed} on ${p?.join('×') ?? 'its own plot'}`);
      expect(r.pieces.length, `surprise ${seed}`).toBeGreaterThanOrEqual(5);
      // Nothing hangs on nothing.
      for (const [i, u] of r.pieces.entries())
        if (pieceOf(u).sits === 'wall')
          expect(hostOf(r.pieces, i), `surprise ${seed}: ${u.p}`).toBeGreaterThanOrEqual(0);
    }
  });
  it('makes the same of the same number, and seldom the same twice', () => {
    expect(surprise(7)).toEqual(surprise(7));
    const kinds = new Set(Array.from({ length: 60 }, (_, i) => recipeText(surprise(i))));
    expect(kinds.size).toBeGreaterThan(57);
  });
});

describe('surprises one after another', () => {
  it('are never the same kind twice running, and each kind has its turn', () => {
    for (const plot of [undefined, { w: 8, d: 8 }, { w: 24, d: 24 }]) {
      const names = Array.from({ length: 48 }, (_, i) => surprise(i, plot).name);
      for (let i = 1; i < names.length; i++) expect(names[i], `${i}`).not.toBe(names[i - 1]);
      expect(new Set(names).size).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('a building as text', () => {
  it('comes back as it was, and is the same text again', () => {
    for (const s of STARTS) {
      const text = recipeText(s.recipe);
      expect(text.length).toBeLessThan(6000);
      const back = fromText(text)!;
      expect(back.pieces).toHaveLength(s.recipe.pieces.length);
      back.pieces.forEach((u, i) => {
        expect(settingsOf(u)).toEqual(settingsOf(s.recipe.pieces[i]!));
        const [a, b] = [boxOf(u), boxOf(s.recipe.pieces[i]!)];
        for (const side of ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'] as const)
          expect(a[side]).toBeCloseTo(b[side], 6);
      });
      expect(recipeText(back)).toBe(text);
    }
  });
  it('says nothing of what its maker called it', () => {
    const r = { ...STARTS[0]!.recipe, id: 'leo-1', name: 'Leo’s house' };
    expect(recipeText(r)).not.toContain('Leo');
  });
  it('is nothing when it can’t be read, and what is left of it when a piece is unknown', () => {
    expect(fromText('{"v":1')).toBeNull();
    expect(fromText('[]')).toBeNull();
    const r = JSON.parse(recipeText(STARTS[1]!.recipe)) as Recipe;
    r.pieces.push({ p: 'no_such_piece', at: [0, 0, 0] });
    expect(fromText(JSON.stringify(r))!.pieces).toHaveLength(STARTS[1]!.recipe.pieces.length);
  });
});

describe('a session', () => {
  const shop = () => {
    const s = new BuilderSession(blankPlot(8, 8));
    for (const t of ['block', 'shopfront', 'awning', 'sign', 'flat', 'cup'])
      expect(s.tap(t, FRONT), t).toBe(true);
    return s;
  };

  it('builds a small shop of six taps, everything where it belongs', () => {
    const s = shop();
    sound(s.kept, 'shop');
    expect(s.kept.pieces.map((u) => u.p)).toEqual([
      'ground',
      'block',
      'shopfront',
      'awning',
      'sign',
      'parapet',
      'giant_cup',
    ]);
    // The last one put down is in hand.
    expect(s.i).toBe(6);
    expect(s.nameOf()).toBe('Giant cup');
  });

  it('takes back every step and does it again', () => {
    const s = shop();
    const done = recipeText(s.kept);
    let n = 0;
    while (s.canUndo) {
      s.undo();
      n++;
    }
    expect(n).toBe(6);
    expect(s.empty).toBe(true);
    while (s.canRedo) s.redo();
    expect(recipeText(s.kept)).toBe(done);
  });

  it('makes no step of what changes nothing: undo always takes something back, and redo stays', () => {
    const s = new BuilderSession(STARTS.find((x) => x.id === 'shop')!.recipe);
    const texts = [recipeText(s.kept)];
    const press = (what: string, act: () => unknown) => {
      act();
      expect(recipeText(s.kept), what).not.toBe(texts.at(-1));
      texts.push(recipeText(s.kept));
      // The same again, by a quick thumb.
      act();
      expect(recipeText(s.kept), what).toBe(texts.at(-1));
    };
    press('a paint set', () => s.paintSet(PAINT_SETS[2]!));
    press('a pot', () => s.pot('wall', 'plum'));
    press('the ground', () => s.cover('water'));
    s.select(s.kept.pieces.findIndex((u) => u.p === 'window'));
    press('a colour of its own', () => s.colour('frame', 'tomato'));
    press('a choice', () => s.set('top', 'round'));
    s.select(s.kept.pieces.findIndex((u) => u.p === 'sign'));
    s.nudge(1, 0, [0, -1]);
    texts.push(recipeText(s.kept));
    press('to the middle', () => s.middle());
    for (let k = texts.length - 2; k >= 0; k--) {
      s.undo();
      expect(recipeText(s.kept)).toBe(texts[k]);
    }
    expect(s.canUndo).toBe(false);
    // The colour it has, pressed again: what was undone can still be done again.
    s.pot('wall', colourIn(s.kept.paint, 'wall'));
    expect(s.canRedo).toBe(true);
  });

  it('makes one step of a button held down', () => {
    const s = shop();
    s.select(1);
    const h = settingsOf(s.kept.pieces[1]!).h as number;
    for (let k = 1; k <= 6; k++) s.set('h', h + k * 0.25);
    s.undo();
    expect(settingsOf(s.kept.pieces[1]!).h).toBe(h);
  });

  it('shows a carried piece where it is held and keeps it only when it is put down', () => {
    const s = shop();
    const before = s.kept;
    s.liftNew('window', FRONT);
    s.carry(ahead(0, 2), FRONT, 0.3);
    expect(s.recipe.pieces).toHaveLength(before.pieces.length + 1);
    expect(s.kept).toBe(before);
    s.cancel();
    expect(s.recipe).toBe(before);
    s.liftNew('duck', FRONT);
    s.carry(down(1, 1), FRONT, 0.3);
    s.drop();
    expect(s.kept.pieces).toHaveLength(before.pieces.length + 1);
    sound(s.kept, 'with a duck');
  });

  it('never leaves the plot, however far it is dragged', () => {
    const s = shop();
    s.liftNew('tree', FRONT);
    for (const [x, z] of [
      [90, 0],
      [-90, -90],
      [3, 40],
    ] as const) {
      s.carry(down(x, z), FRONT, 0.3);
      expect(onPlot(s.recipe.pieces[s.i]!, s.recipe)).toBe(true);
    }
  });

  it('says so when the plot is full, and takes nothing that doesn’t fit', () => {
    const s = new BuilderSession(blankPlot(8, 8));
    s.tap('block', FRONT);
    for (let k = 0; k < 60 && !s.said; k++) s.tap('steam-engine', FRONT);
    expect(s.said!.text).toMatch(/full/);
    expect(meterOf(s.kept).full).toBeLessThanOrEqual(1);
  });

  it('nudges a window along its wall as it is seen, and a tree over the grass', () => {
    const s = new BuilderSession(blankPlot(16, 16));
    s.tap('block', FRONT);
    s.tap('window', FRONT);
    const x = s.kept.pieces[s.i]!.at[0];
    s.nudge(1, 0, FRONT);
    // Looked at from the road, right is −x.
    expect(s.kept.pieces[s.i]!.at[0]).toBeLessThan(x);
    s.tap('tree', FRONT);
    const z = s.kept.pieces[s.i]!.at[2];
    s.nudge(0, 1, FRONT);
    expect(s.kept.pieces[s.i]!.at[2]).toBeGreaterThan(z);
  });

  it('paints the whole building in one press, and back', () => {
    const s = shop();
    const was = recipeText(s.kept);
    s.paintSet(PAINT_SETS[3]!);
    expect(s.kept.paint?.wall).toBe(PAINT_SETS[3]!.paint.wall);
    s.undo();
    expect(recipeText(s.kept)).toBe(was);
  });

  it('puts the building on another plot and the grass under it', () => {
    const s = shop();
    s.plot(24, 24);
    expect([s.kept.w, s.kept.d]).toEqual([24, 24]);
    sound(s.kept, 'on a bigger plot');
    s.cover('paving');
    expect(settingsOf(s.kept.pieces[0]!).of).toBe('paving');
    s.plot(8, 8);
    sound(s.kept, 'and back');
  });
});

describe('every piece of the kit', () => {
  it('can be chosen in a building that has it, and has a name', () => {
    for (const p of PIECES.values()) {
      const r: Recipe = {
        ...blankPlot(48, 48),
        pieces: [...blankPlot(48, 48).pieces, { p: p.id, at: [0, 0, 0] }],
      };
      const s = new BuilderSession(r);
      s.select(1);
      expect(s.nameOf(), p.id).toMatch(/\S/);
      s.turn();
      s.scale(1.12);
      s.remove();
      expect(s.empty, p.id).toBe(true);
    }
  });
  it('has room for the biggest plots’ buildings and a limit for the smallest', () => {
    expect(plotRoom(8, 8)).toBeLessThan(plotRoom(16, 16));
    expect(plotRoom(48, 48)).toBeLessThanOrEqual(6000);
  });
});
