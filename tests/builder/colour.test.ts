import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { TILE, TILES } from '../../src/builder/catalogue';
import {
  alike,
  colourOn,
  inSet,
  isThing,
  PAINT_SETS,
  paintAll,
  paintOne,
  partsOf,
  pour,
  type Paint,
} from '../../src/builder/paint';
import { autoPlace, useOf, type Eye } from '../../src/builder/place';
import { settingsOf } from '../../src/builder/shapes';
import { fromText, recipeText } from '../../src/builder/text';
import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../src/models/baked';
import { decodeModels, encodeModels } from '../../src/models/codec';
import { linear, USUAL, type Colour } from '../../src/models/kit/colours';
import { makeDesign } from '../../src/models/kit/design';
import { readRecipe, type Recipe, type Use } from '../../src/models/kit/recipe';
import { ROLES } from '../../src/models/roles';
import { buildHandModel } from '../../src/render/assets/handmade';
import { rimCode } from '../../src/render/assets/builder';

/** A piece's own colour (docs/plans/builder.md): tap the awning, make it pink, and only that awning turns pink. */

const FRONT: Eye = [0, -1];
const plot = (w = 16): Recipe => ({
  v: 1,
  id: 'mine',
  name: 'Mine',
  w,
  d: w,
  pieces: [{ p: 'ground', at: [0, 0, 0], o: { w, d: w, of: 'grass' } }],
});
const tapped = (r: Recipe, ...tiles: string[]): Recipe =>
  tiles.reduce((s, t) => ({ ...s, pieces: autoPlace(s, TILE.get(t)!, FRONT).pieces }), r);
const at = (r: Recipe, p: string) => r.pieces.findIndex((u) => u.p === p);

/** Every part of a piece and its colour. */
const worn = (u: Use, paint?: Paint) =>
  Object.fromEntries(partsOf(u).map((p) => [p.id, p.role && colourOn(paint, u, p.role)]));

describe('a colour of its own', () => {
  it('turns one awning pink and leaves the other, and every other thing, as it was', () => {
    const r = tapped(plot(24), 'block', 'block', 'shopfront', 'awning', 'shopfront', 'awning', 'duck');
    const i = at(r, 'awning');
    const pink = paintOne(r, i, 'awning', 'flamingo');
    expect(worn(pink.pieces[i]!, pink.paint).awning).toBe('flamingo');
    expect(pink.paint).toBe(r.paint);
    pink.pieces.forEach((u, k) => k !== i && expect(u).toBe(r.pieces[k]));
  });

  it('is there for every part of every piece on the tray, and leaves its other parts as they were', () => {
    for (const t of TILES) {
      const u = useOf(t);
      const r: Recipe = { ...plot(32), pieces: [u] };
      for (const part of partsOf(u)) {
        const what = `${t.id}: ${part.name}`;
        expect(part.name, what).toMatch(/^[A-Z]/);
        const got = paintOne(r, 0, part.id, 'lagoon').pieces[0]!;
        const now = worn(got);
        expect(now[part.id], what).toBe('lagoon');
        // (Not the shape: only colours changed.)
        const skins = new Set(partsOf(u).flatMap((p) => p.key ?? []));
        const shape = (v: Use) => Object.entries(settingsOf(v)).filter(([k]) => !skins.has(k));
        expect(shape(got), what).toEqual(shape(u));
        for (const p of partsOf(u))
          if (p.id !== part.id && p.role && now[p.id])
            expect(now[p.id], `${what}, ${p.name}`).toBe(worn(u)[p.id]);
        expect(readRecipe(JSON.parse(recipeText({ ...r, pieces: [got] }))).notes, what).toEqual([]);
      }
      expect(new Set(partsOf(u).map((p) => p.id)).size, t.id).toBe(partsOf(u).length);
    }
  });

  it('opens on what somebody taps a thing to paint: a roof’s tiles, a window’s shutters, the star of a star', () => {
    const first = (t: string) => partsOf(useOf(TILE.get(t)!))[0]!.name;
    expect(first('pitched')).toBe('Roof');
    expect(first('window-shutters')).toBe('Shutters');
    expect(first('awning')).toBe('Awning');
    expect(first('star')).toBe('Lit star');
    // A cog and an apple are one piece of the kit, and each is called what it is.
    expect(first('cog')).toBe('Giant cog');
    expect(first('hen')).toBe('Hen');
    // Painting the tiles paints the ridge along them.
    const r = tapped(plot(), 'block', 'pitched');
    const pink = paintOne(r, 2, partsOf(r.pieces[2]!)[0]!.id, 'flamingo').pieces[2]!;
    expect(pink.paint).toEqual({ roof: 'flamingo' });
  });

  it('for all like it: the house’s pot, or every such thing in the garden', () => {
    const r = tapped(plot(24), 'block', 'window', 'window', 'window', 'duck', 'planter', 'planter');
    const w = at(r, 'window');
    expect(alike(r, w, 'frame')).toBe(2);
    const some = paintOne(r, w + 1, 'frame', 'navy');
    const all = paintAll(some, w, 'frame', 'coral');
    for (const u of all.pieces) if (u.p === 'window') expect(worn(u, all.paint).frame).toBe('coral');
    const p = at(r, 'planter');
    expect(alike(r, p, 'sign')).toBe(1);
    const flowers = paintAll(r, p, 'sign', 'plum');
    expect(flowers.paint).toBe(r.paint);
    expect(flowers.pieces.filter((u) => u.p === 'planter').map((u) => worn(u).sign)).toEqual([
      'plum',
      'plum',
    ]);
    expect(worn(flowers.pieces[at(r, 'civ_duck')]!).skin).toBe(USUAL.sign);
  });

  it('a paint set paints all of the house, whatever its pieces had, and nothing in the garden', () => {
    let r = tapped(plot(24), 'block', 'pitched', 'shopfront', 'awning', 'sign', 'duck', 'planter', 'car');
    r = paintOne(r, at(r, 'awning'), 'awning', 'slime' as Colour);
    r = paintOne(r, at(r, 'block'), 'skin', 'coal');
    const things = r.pieces.filter(isThing).map((u) => worn(u, r.paint));
    expect(things.length).toBe(3);
    for (const s of PAINT_SETS) {
      const set = inSet(r, s);
      const [a, b] = [set.pieces[at(set, 'awning')]!, set.pieces[at(set, 'block')]!];
      expect(worn(a, set.paint).awning, s.id).toBe(s.paint.awning);
      expect(worn(b, set.paint).skin, s.id).toBe(s.paint.wall);
      expect(
        set.pieces.filter(isThing).map((u) => worn(u, set.paint)),
        s.id,
      ).toEqual(things);
      // And a duck put there now is as yellow as in the tray.
      const more = tapped(set, 'duck');
      expect(worn(more.pieces[more.pieces.length - 1]!, more.paint).skin, s.id).toBe(USUAL.sign);
    }
    expect(worn(pour(r, 'sign', 'blue').pieces[at(r, 'civ_duck')]!, { sign: 'blue' }).skin).toBe(USUAL.sign);
  });

  it('is kept in the text, read back, and brought into range when it comes from a stranger', () => {
    const r = paintOne(tapped(plot(), 'block', 'awning'), 2, 'awning', 'flamingo');
    const back = fromText(recipeText(r))!;
    expect(back.pieces[2]!.paint).toEqual({ awning: 'flamingo' });
    expect(recipeText(back)).toBe(recipeText(r));
    const strange = JSON.parse(recipeText(r)) as { pieces: { paint?: unknown }[] };
    strange.pieces[2]!.paint = { awning: 'url(x)', roof: 7, __proto__: 'red', wall: 'red', nothing: 'red' };
    const read = readRecipe(strange);
    expect(read.recipe!.pieces[2]!.paint).toEqual({ wall: 'red' });
    expect(read.notes.length).toBe(3);
    strange.pieces[2]!.paint = 'pink';
    expect(readRecipe(strange).recipe!.pieces[2]!.paint).toBeUndefined();
  });
});

describe('a colour of its own in the city', () => {
  const info = { kind: 'civic', def: 'landmark2', design: 1 } as const;
  const r = tapped(plot(), 'block', 'block', 'pitched', 'shopfront', 'awning', 'window', 'window', 'duck');
  const pink = paintOne(paintOne(r, at(r, 'awning'), 'awning', 'flamingo'), 1, 'skin', 'poppy');

  it('is carried by the triangles, near, far and on the skyline, and through the packed file', () => {
    const plain = makeDesign(r, info);
    const m = makeDesign(pink, info);
    // The same building otherwise, and nothing more in a file that has none.
    expect('own' in plain || 'triOwn' in plain).toBe(false);
    expect(m.positions).toEqual(plain.positions);
    expect(m.triFlags).toEqual(plain.triFlags);
    expect(m.own).toEqual([linear('poppy'), linear('flamingo')]);
    for (const level of [TRI_NEAR, TRI_FAR, TRI_SKY])
      for (const own of [1, 2])
        expect(
          [...m.triOwn!].some((o, t) => o === own && m.triFlags[t]! & level),
          `${level} ${own}`,
        ).toBe(true);
    // Only where that role is, in that one piece.
    const awning = ROLES.indexOf('awning');
    m.triOwn!.forEach((o, t) => o === 2 && expect(m.triRole[t]).toBe(awning));
    const [back] = decodeModels(encodeModels([m]));
    expect(back!.triOwn).toEqual(m.triOwn);
    expect(back!.own).toEqual(m.own);
    // What it costs: a byte a triangle and the colours' own list.
    expect(encodeModels([m]).length - encodeModels([plain]).length).toBeLessThan(m.triRole.length + 200);
  });

  it('is drawn in the vertices’ colours, so it needs no material of its own', () => {
    const draw = (b: Recipe) =>
      buildHandModel(makeDesign(b, info), {
        W: 16,
        D: 16,
        seed: 1,
        lit: 0.6,
        mirror: false,
        base: null,
        own: ['wall', 'wall_alt', 'roof', 'awning', 'sign'],
      });
    const [a, b] = [draw(r), draw(pink)];
    const want = new Color(...linear('flamingo'));
    // (Darker near the ground, as all of a building is: its hue is what tells.)
    const has = (m: { col: Float32Array }) => {
      let n = 0;
      const { col } = m;
      for (let i = 0; i < col.length; i += 3) {
        const k = col[i]! / want.r;
        if (k > 0.7 && Math.abs(col[i + 1]! / want.g - k) < 0.01 && Math.abs(col[i + 2]! / want.b - k) < 0.01)
          n++;
      }
      return n;
    };
    for (const level of ['near', 'far', 'sky'] as const) {
      const [x, y] = [a, b].map((m) => (level === 'near' ? m : m[level]!)) as [typeof a, typeof b];
      expect(y.pos.length, level).toBe(x.pos.length);
      expect(has(x), level).toBe(0);
      expect(has(y), level).toBeGreaterThan(0);
      // Its windows light as they did.
      expect(y.win, level).toEqual(x.win);
    }
  });

  it('is on a window’s frame from afar too, where frame and glass are one face', () => {
    const win = at(r, 'window');
    const navy = paintOne(r, win, 'frame', 'flamingo');
    const own = ['wall', 'wall_alt', 'roof', 'awning', 'sign'] as const;
    const code = rimCode(...linear('flamingo'));
    const framed = (b: Recipe) => {
      const [m] = decodeModels(encodeModels([makeDesign(b, info)]));
      const o = { W: 16, D: 16, seed: 1, lit: 0.6, mirror: false, base: null, own };
      const { rim, pane } = buildHandModel(m!, o).far!;
      // (Which face it is, from what of the code is colour.)
      return [...rim!].filter((c, k) => (pane![k * 2] || pane![k * 2 + 1]) && (c & 4095) === code).length;
    };
    expect(framed(r)).toBe(0);
    // One window: two triangles.
    expect(framed(navy)).toBe(6);
  });
});
