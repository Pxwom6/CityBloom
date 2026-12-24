import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../../scripts/kit/recipes';
import { SHELVES, TILES, TILE } from '../../src/builder/catalogue';
import {
  addFloor,
  bigger,
  copy,
  dropFloor,
  fillWall,
  mirror,
  nudge,
  onNewPlot,
  remove,
  repeat,
  setOne,
  takeApart,
  toMiddle,
  turnPiece,
} from '../../src/builder/change';
import { hasRoom, History, madeOf, meterOf } from '../../src/builder/doc';
import { carry, grip } from '../../src/builder/drag';
import { inSet, PAINT_SETS, PAINTS } from '../../src/builder/paint';
import { autoPlace, isBody, overBody, roofOf, useOf, type Eye } from '../../src/builder/place';
import { hostOf, onPlot } from '../../src/builder/site';
import { boxOf, cast, onWall, pieceOf, settingsOf, shapeOf, type Ray } from '../../src/builder/shapes';
import { COLOURS } from '../../src/models/kit/colours';
import { STARTS } from '../../src/builder/starts';
import { PIECES } from '../../src/models/kit/pieces';
import { buildRecipe, readRecipe, type Recipe, type Use } from '../../src/models/kit/recipe';

const FRONT: Eye = [0, -1];
const plot = (w = 16, d = w): Recipe => ({
  v: 1,
  id: 'mine',
  name: 'Mine',
  w,
  d,
  pieces: [{ p: 'ground', at: [0, 0, 0], o: { w, d, of: 'grass' } }],
});
/** Tap these tiles one after another. */
const tapped = (r: Recipe, ...tiles: string[]): Recipe =>
  tiles.reduce((s, t) => ({ ...s, pieces: autoPlace(s, TILE.get(t)!, FRONT).pieces }), r);
const last = (r: Recipe): Use => r.pieces[r.pieces.length - 1]!;
const only = (r: Recipe, p: string) => r.pieces.filter((u) => u.p === p);

/** A ray from in front and above, at a point. */
const at = (x: number, y: number, z: number, from: [number, number, number] = [x, y + 8, z - 40]): Ray => ({
  from,
  dir: [x - from[0], y - from[1], z - from[2]],
});

/** What must be true of any building the builder makes. */
function sound(r: Recipe): void {
  const read = readRecipe(JSON.parse(JSON.stringify(r)));
  expect(read.notes).toEqual([]);
  expect(read.recipe!.pieces.length).toBe(r.pieces.length);
  for (const u of r.pieces) expect(onPlot(u, r), `${u.p} at ${u.at.join()} is on the plot`).toBe(true);
}

describe('the tray', () => {
  it('offers real pieces with real settings, each under its own name', () => {
    expect(TILES.length).toBeGreaterThan(100);
    expect(new Set(TILES.map((t) => t.id)).size).toBe(TILES.length);
    for (const s of SHELVES) {
      const names = TILES.filter((t) => t.shelf === s.id).map((t) => t.name);
      expect(names.length).toBeGreaterThan(4);
      expect(new Set(names).size).toBe(names.length);
    }
    for (const t of TILES) {
      const p = PIECES.get(t.p);
      expect(p, t.id).toBeDefined();
      for (const [k, v] of Object.entries(t.o ?? {})) {
        expect(Object.keys(p!.params), `${t.id} has ${k}`).toContain(k);
        expect(settingsOf(useOf(t))[k], `${t.id}: ${k}`).toBe(v);
      }
      expect(t.name.length).toBeLessThan(23);
    }
  });

  it('puts every tile somewhere sensible, on an empty plot and on a house', () => {
    const empty = plot(16);
    const house = tapped(plot(16), 'block', 'pitched', 'door', 'window');
    for (const base of [empty, house, plot(8), tapped(plot(8), 'block', 'flat')])
      for (const t of TILES) {
        const r = { ...base, pieces: autoPlace(base, t, FRONT).pieces };
        sound(r);
        expect(r.pieces.length, t.id).toBeGreaterThanOrEqual(base.pieces.length);
      }
  });
});

describe('a tapped piece', () => {
  it('builds a house in a few taps: walls, roof, door, windows', () => {
    const r = tapped(plot(16), 'block', 'pitched', 'door', 'window', 'window', 'window');
    const [, block, roof, door, ...windows] = r.pieces;
    expect(roof!.at[1]).toBe(boxOf(block!).y1);
    const [o, w] = [settingsOf(roof!), settingsOf(block!)];
    expect([o.w, o.d].sort()).toEqual([w.w, w.d].sort());
    const front = boxOf(block!).z0;
    for (const u of [door!, ...windows]) expect(u.at[2]).toBeCloseTo(front, 5);
    // Side by side, not over one another.
    const spans = [door!, ...windows].map(onWall).sort((a, b) => a.u0 - b.u0);
    for (let i = 1; i < spans.length; i++) expect(spans[i]!.u0).toBeGreaterThanOrEqual(spans[i - 1]!.u1);
    for (const u of windows) expect(u.at[1]).toBe(windows[0]!.at[1]);
    sound(r);
  });

  it('goes on the wall that faces the player', () => {
    const r = tapped(plot(16), 'block');
    const side = autoPlace(r, TILE.get('window')!, [1, 0.1]);
    expect(side.pieces[side.i]!.turn).toBe(6);
    const back = autoPlace(r, TILE.get('window')!, [0.1, 1]);
    expect(back.pieces[back.i]!.turn).toBe(4);
  });

  it('a second block goes on top, a third body beside; a new roof takes the old one’s place', () => {
    const r = tapped(plot(16), 'block', 'block');
    expect(last(r).at[1]).toBe(boxOf(r.pieces[1]!).y1);
    expect(settingsOf(last(r)).w).toBe(settingsOf(r.pieces[1]!).w);
    const roofed = tapped(r, 'pitched', 'chimney', 'flat');
    expect(only(roofed, 'house_roof')).toHaveLength(0);
    expect(only(roofed, 'parapet')).toHaveLength(1);
    const wing = tapped(roofed, 'block');
    expect(last(wing).at[1]).toBe(0);
    sound(wing);
  });

  it('a shop window fills the front, and the awning goes over it, as wide', () => {
    const r = tapped(plot(8), 'block', 'shopfront', 'awning', 'sign');
    const shop = onWall(only(r, 'shopfront')[0]!);
    const awning = onWall(only(r, 'awning')[0]!);
    expect(awning.u1 - awning.u0).toBeGreaterThanOrEqual(shop.u1 - shop.u0);
    expect(awning.y1).toBeGreaterThan(shop.y1 - 0.2);
    expect(onWall(only(r, 'sign')[0]!).y0).toBeGreaterThan(awning.y0);
    sound(r);
  });

  it('another awning where there is no opening left without one stands clear of the first', () => {
    const r = tapped(
      plot(16),
      'block',
      'shopfront',
      'awning',
      'awning',
      'awning',
      'awning',
      'awning',
      'awning',
    );
    const on = only(r, 'awning').map((u) => ({ turn: u.turn ?? 0, ...onWall(u) }));
    expect(on.length).toBe(6);
    on.forEach((a, i) =>
      on.slice(i + 1, 4).forEach((b) => {
        const apart = a.turn !== b.turn || a.u1 <= b.u0 || b.u1 <= a.u0 || a.y1 <= b.y0 || b.y1 <= a.y0;
        expect(apart, `${i}`).toBe(true);
      }),
    );
  });

  it('a tree goes on the grass, clear of the house and of the last tree', () => {
    const r = tapped(plot(16), 'block', 'tree', 'tree', 'tree');
    const trees = only(r, 'tree_spot');
    const house = boxOf(r.pieces[1]!);
    for (const [i, t] of trees.entries()) {
      const b = boxOf(t);
      expect(b.x1 <= house.x0 || b.x0 >= house.x1 || b.z1 <= house.z0 || b.z0 >= house.z1).toBe(true);
      for (const v of trees.slice(i + 1))
        expect(Math.hypot(t.at[0] - v.at[0], t.at[2] - v.at[2])).toBeGreaterThan(2.5);
    }
  });

  it('the first door is in the middle of the front, the next ones at its sides', () => {
    for (const w of [8, 16, 24, 32])
      for (const t of ['door', 'door-double', 'garage']) {
        const r = tapped(plot(w), 'block', t);
        const b = boxOf(r.pieces[1]!);
        expect(last(r).at[0], `${t} on ${w} m`).toBeCloseTo((b.x0 + b.x1) / 2, 1);
        sound(tapped(r, t, t));
      }
  });

  it('a door takes the place of the middle window when the front is full of them', () => {
    let r = tapped(plot(16), 'block', 'window-shutters');
    r = { ...r, pieces: fillWall(r, 2).pieces };
    const copies = (x: Recipe) =>
      only(x, last(r).p).reduce((s, u) => s + (u.row?.[0] ?? 1) * (u.up?.[0] ?? 1), 0);
    const had = copies(r);
    expect(had).toBeGreaterThan(2);
    const one = tapped(r, 'door');
    expect(last(one).p).toBe('door');
    expect(last(one).turn ?? 0).toBe(0);
    expect(copies(one)).toBe(had - 1);
    sound(one);
    // With floors on it, only the window at the foot goes; the rest of the wall is as it was.
    const high = { ...r, pieces: addFloor({ ...r, pieces: addFloor(r).pieces }).pieces };
    const door = tapped(high, 'door-double');
    expect(last(door).turn ?? 0).toBe(0);
    expect(copies(high) - copies(door)).toBeGreaterThanOrEqual(1);
    expect(copies(high) - copies(door)).toBeLessThanOrEqual(2);
    sound(door);
    // Where there is a door already, the next one goes where there is room for it.
    expect(copies(tapped(one, 'door'))).toBe(copies(one));
  });

  it('a duck sits on the roof', () => {
    const r = tapped(plot(16), 'block', 'flat', 'duck');
    expect(last(r).at[1]).toBeGreaterThanOrEqual(boxOf(r.pieces[1]!).y1);
  });
});

describe('a showpiece', () => {
  it('sends the flag it comes down on to a corner of the roof', () => {
    const r = tapped(plot(16), 'block', 'flat', 'flag', 'duck');
    const [flag, duck] = [only(r, 'civ_flag')[0]!, boxOf(last(r))];
    const [x, , z] = flag.at;
    expect(x < duck.x0 || x > duck.x1 || z < duck.z0 || z > duck.z1).toBe(true);
    const roof = boxOf(r.pieces[1]!);
    expect(x > roof.x0 && x < roof.x1 && z > roof.z0 && z < roof.z1).toBe(true);
    sound(r);
    // On the castle that is the keep: the duck in the middle of it, the flag in its corner, neither in the air.
    const castle = STARTS.find((s) => s.id === 'castle')!.recipe;
    const { pieces, i } = autoPlace(castle, TILE.get('duck')!, FRONT);
    const keep = boxOf(castle.pieces[4]!);
    const pole = pieces.find((u) => u.p === 'civ_flag')!;
    expect(pieces[i]!.at[0]).toBeCloseTo((keep.x0 + keep.x1) / 2, 0);
    expect(pieces[i]!.at[2]).toBeCloseTo((keep.z0 + keep.z1) / 2, 0);
    for (const u of [pole, pieces[i]!]) {
      expect(u.at[1]).toBeCloseTo(keep.y1, 0);
      expect(u.at[0] > keep.x0 && u.at[0] < keep.x1 && u.at[2] > keep.z0 && u.at[2] < keep.z1).toBe(true);
    }
  });
});

describe('more than one showpiece', () => {
  /** How much of one box lies in the other, of the second. */
  const inside = (a: Use, b: Use) => {
    const [p, q] = [boxOf(a), boxOf(b)];
    const over = (a0: number, a1: number, b0: number, b1: number) =>
      Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) / (b1 - b0);
    return over(p.x0, p.x1, q.x0, q.x1) * over(p.y0, p.y1, q.y0, q.y1) * over(p.z0, p.z1, q.z0, q.z1);
  };
  const flat = (w: number) => tapped(plot(w), 'block', 'flat');
  const bases = [flat(16), flat(24), tapped(plot(16), 'block', 'pitched')].concat(
    STARTS.filter((s) => ['shop', 'castle', 'factory', 'lighthouse'].includes(s.id)).map((s) => s.recipe),
  );

  it.each([
    ['duck', 'apple'],
    ['apple', 'duck'],
    ['teddy', 'duck'],
    ['planet', 'teapot'],
    ['duck', 'teddy'],
    ['duck', 'robot'],
    ['cup', 'ice-cream'],
  ])('%s, then %s: beside it, or standing on top of it, never in the middle of it', (a, b) => {
    for (const base of bases) {
      const one = autoPlace(base, TILE.get(a)!, FRONT);
      const two = autoPlace({ ...base, pieces: one.pieces }, TILE.get(b)!, FRONT);
      expect(inside(two.pieces[one.i]!, two.pieces[two.i]!)).toBeLessThan(0.3);
      sound({ ...base, pieces: two.pieces });
    }
  });

  it('three are a crowd, and none is in another', () => {
    const r = tapped(plot(16), 'block', 'flat', 'duck', 'apple', 'teddy');
    const three = r.pieces.slice(-3);
    for (const u of three) for (const v of three) if (u !== v) expect(inside(u, v)).toBeLessThan(0.3);
    sound(r);
  });
});

describe('a second thing on the roof', () => {
  const things = ['chimney', 'chimneys', 'water-tank', 'air', 'skylight', 'pergola'];

  it.each(['flat', 'pitched', 'hipped'])('on a %s one it stands beside the first, not on it', (roof) => {
    for (const a of things)
      for (const b of things) {
        const r = tapped(plot(16), 'block', roof, a, b);
        const [p, q] = r.pieces.slice(-2).map(boxOf) as [ReturnType<typeof boxOf>, ReturnType<typeof boxOf>];
        const met = p.x0 < q.x1 && q.x0 < p.x1 && p.z0 < q.z1 && q.z0 < p.z1;
        expect(met, `${a}, then ${b}`).toBe(false);
        sound(r);
      }
  });
});

describe('a carried piece', () => {
  const house = tapped(plot(16), 'block', 'pitched', 'window');
  const i = house.pieces.length - 1;

  it('follows the finger along the wall and round the corner, and lines up', () => {
    const wall = boxOf(house.pieces[1]!);
    const g = grip(house.pieces, i);
    const right = carry(house, g, at(2.1, 1.7, wall.z0), FRONT);
    expect(right.pieces[i]!.at[0]).toBeGreaterThan(1.4);
    expect(right.pieces[i]!.at[2]).toBeCloseTo(wall.z0, 5);
    const side = carry(house, g, at(wall.x1, 1.7, 0, [40, 9, 0]), [1, 0]);
    expect(side.pieces[i]!.turn).toBe(6);
    expect(side.pieces[i]!.at[0]).toBeCloseTo(wall.x1, 5);
  });

  it('never ends up nowhere: a ray at the sky or the road still gives a place on the plot', () => {
    for (const u of ['window', 'duck', 'tree', 'pitched', 'block', 'band', 'dormer', 'awning', 'path'])
      for (const ray of [at(0, 60, 0), at(50, 0, -20), at(-30, 3, 30), at(0, 0, 0)]) {
        const t = TILE.get(u)!;
        const placed = autoPlace(house, t, FRONT);
        const held = carry(house, grip(placed.pieces, placed.i, true), ray, FRONT);
        sound({ ...house, pieces: held.pieces });
      }
  });

  it('a roof stays on a house, however far the finger goes', () => {
    for (const t of ['pitched', 'hipped', 'flat']) {
      const r = tapped(plot(24), 'block', t);
      const wall = boxOf(r.pieces[1]!);
      for (const to of [at(10, 0, -10), at(-11, 0, 9), at(0, 0, 11), at(40, 0, 40)]) {
        const held = carry(r, grip(r.pieces, 2), to, FRONT);
        expect(held.pieces[2]!.at[1], t).toBeCloseTo(wall.y1, 1);
        const b = boxOf(held.pieces[2]!);
        // Square on it: one that fits doesn't slide half off.
        expect((b.x0 + b.x1) / 2, t).toBeCloseTo((wall.x0 + wall.x1) / 2, 1);
        expect((b.z0 + b.z1) / 2, t).toBeCloseTo((wall.z0 + wall.z1) / 2, 1);
      }
    }
  });

  it('a hat let go over a tower goes on the tower, not on the house beside it', () => {
    let r = tapped(plot(24), 'block', 'pitched', 'turret');
    const tower = boxOf(last(r));
    const placed = autoPlace(r, TILE.get('tower-roof')!, FRONT, 1);
    r = { ...r, pieces: placed.pieces };
    // The finger is on the tower's wall, half way up.
    const on: Ray = {
      from: [(tower.x0 + tower.x1) / 2, 9, tower.z0 - 25],
      dir: [0, -0.28, 1],
    };
    const held = carry(r, grip(r.pieces, placed.i, true), on, FRONT).pieces[placed.i]!;
    expect(held.at[1]).toBeCloseTo(tower.y1, 1);
    expect(held.at[0]).toBeCloseTo((tower.x0 + tower.x1) / 2, 1);
  });

  it('takes its roof, windows and chimney along with a wall block', () => {
    const r = tapped(house, 'chimney');
    const held = carry(
      r,
      grip(r.pieces, 1),
      at(r.pieces[1]!.at[0] + 1, 0, r.pieces[1]!.at[2] + 1),
      FRONT,
      0.15,
    );
    const d = [0, 2].map((k) => held.pieces[1]!.at[k]! - r.pieces[1]!.at[k]!);
    expect(Math.abs(d[0]!) + Math.abs(d[1]!)).toBeGreaterThan(0.4);
    for (const k of [2, 3, 4]) {
      expect(held.pieces[k]!.at[0] - r.pieces[k]!.at[0]).toBeCloseTo(d[0]!, 5);
      expect(held.pieces[k]!.at[2] - r.pieces[k]!.at[2]).toBeCloseTo(d[1]!, 5);
    }
  });

  it('stands a chimney on the slope, its foot in the tiles', () => {
    const r = tapped(house, 'chimney');
    const k = r.pieces.length - 1;
    const held = carry(r, grip(r.pieces, k), at(1.5, 5, 0), FRONT);
    const roof = boxOf(r.pieces[2]!);
    const y = held.pieces[k]!.at[1];
    expect(y).toBeGreaterThan(roof.y0 - 0.1);
    expect(y).toBeLessThan(roof.y1);
  });
});

describe('changing', () => {
  const shop = tapped(plot(16), 'block', 'flat', 'shopfront', 'awning', 'window', 'window');

  it('a wider, taller block keeps its roof on and its windows on the wall', () => {
    const { pieces } = setOne(shop, 1, 'h', 6.5);
    expect(pieces[2]!.at[1]).toBe(boxOf(pieces[1]!).y1);
    const wide = setOne({ ...shop, pieces }, 1, 'd', 9);
    const b = boxOf(wide.pieces[1]!);
    expect(settingsOf(wide.pieces[2]!).d).toBe(9);
    const hung = wide.pieces.filter((u) => pieceOf(u).sits === 'wall');
    for (const u of hung)
      expect(
        [b.z0, b.z1, b.x0, b.x1].some((v) => Math.min(Math.abs(u.at[2] - v), Math.abs(u.at[0] - v)) < 0.03),
      ).toBe(true);
    sound({ ...shop, pieces: wide.pieces });
  });

  it('another floor lifts the roof and all above it, and puts windows over the shop', () => {
    const r = tapped(shop, 'duck');
    const up = addFloor(r);
    const [was, is] = [boxOf(r.pieces[1]!), boxOf(up.pieces[1]!)];
    expect(is.y1 - was.y1).toBeCloseTo(3, 5);
    expect(up.pieces[2]!.at[1]).toBeCloseTo(is.y1, 5);
    const duck = (p: readonly Use[]) => p.find((u) => u.p === 'civ_duck')!.at[1];
    expect(duck(up.pieces) - duck(r.pieces)).toBeCloseTo(3, 5);
    const over = up.pieces.filter((u) => u.p === 'window' && u.at[1] > was.y1 - 0.1);
    expect(over.length).toBeGreaterThan(1);
    expect(only({ ...r, pieces: up.pieces }, 'shopfront')).toHaveLength(1);
    sound({ ...r, pieces: up.pieces });
    // Up and down again gives the same building.
    const down = dropFloor({ ...r, pieces: up.pieces });
    expect(down.pieces.map((u) => u.p).sort()).toEqual(r.pieces.map((u) => u.p).sort());
    expect(boxOf(down.pieces[1]!)).toEqual(was);
  });

  it('ten floors up is still sound', () => {
    let r = shop;
    for (let k = 0; k < 10; k++) r = { ...r, pieces: addFloor(r).pieces };
    sound(r);
    const b = boxOf(r.pieces[1]!);
    for (const u of only(r, 'window')) expect(boxOf(u).y1).toBeLessThan(b.y1 + 0.01);
  });

  it('a brick out of a stack lets the rest down, and a roof goes with its walls', () => {
    const r = tapped(plot(16), 'block', 'block', 'pitched', 'window');
    const out = remove(r.pieces, 1);
    const block = out.pieces.find((u) => u.p === 'block')!;
    expect(block.at[1]).toBe(0);
    expect(out.pieces.find((u) => u.p === 'house_roof')!.at[1]).toBe(boxOf(block).y1);
    const none = remove(out.pieces, out.pieces.indexOf(block));
    expect(none.pieces.map((u) => u.p)).toEqual(['ground']);
  });

  it('copies, fills a wall, mirrors, repeats and takes apart', () => {
    const r = tapped(plot(24), 'block', 'block', 'flat', 'window');
    const i = r.pieces.length - 1;
    const two = copy(r, i);
    expect(two.pieces).toHaveLength(r.pieces.length + 1);
    expect(two.pieces[two.i]!.at).not.toEqual(r.pieces[i]!.at);
    const full = fillWall(r, i);
    expect(full.pieces.length).toBeGreaterThan(r.pieces.length + 2);
    sound({ ...r, pieces: full.pieces });
    const tw = mirror({ ...r, pieces: two.pieces }, two.i);
    expect(tw.pieces.length === two.pieces.length || tw.pieces.length === two.pieces.length + 1).toBe(true);
    const row = repeat(r, i, 'row', 2);
    expect(row.pieces[i]!.row![0]).toBe(3);
    const apart = takeApart(row.pieces, i);
    expect(apart.pieces).toHaveLength(r.pieces.length + 2);
    const box = (u: Use[]) =>
      u.map(boxOf).reduce((a, b) => ({ ...a, x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1) }));
    const [a, b] = [boxOf(row.pieces[i]!), box(apart.pieces.slice(i, i + 3))];
    expect(b.x0).toBeCloseTo(a.x0, 5);
    expect(b.x1).toBeCloseTo(a.x1, 5);
  });

  it('turns a window to the next wall, and a house with all that is on it', () => {
    const r = tapped(plot(16), 'block', 'pitched', 'door', 'window');
    const w = turnPiece(r, 4);
    expect(w.pieces[4]!.turn).toBe(2);
    expect(hostOf(w.pieces, 4)).toBe(1);
    const h = turnPiece(r, 1);
    expect(h.pieces[3]!.turn).toBe(2);
    for (const k of [2, 3, 4]) expect(hostOf(h.pieces, k)).toBe(1);
    sound({ ...r, pieces: h.pieces });
  });

  it('the same building on a smaller or bigger plot keeps its front to the road', () => {
    const r = tapped(plot(24), 'block', 'pitched', 'door', 'tree', 'tree', 'hedge');
    for (const s of [8, 16, 32]) sound(onNewPlot(r, s, s));
    const big = onNewPlot(r, 32, 32);
    expect(boxOf(big.pieces[1]!).z0 + 16).toBeCloseTo(boxOf(r.pieces[1]!).z0 + 12, 5);
  });
});

describe('floors on a shop', () => {
  it('leave the awning, the sign and the canopy where people come in', () => {
    const shop = tapped(plot(16), 'block', 'shopfront', 'awning', 'sign', 'clock', 'flat');
    const high = { ...shop, pieces: addFloor({ ...shop, pieces: addFloor(shop).pieces }).pieces };
    for (const p of ['awning', 'sign']) expect(only(high, p)[0]!.at[1], p).toBe(only(shop, p)[0]!.at[1]);
    expect(only(high, 'parapet')[0]!.at[1]).toBeGreaterThan(only(shop, 'parapet')[0]!.at[1] + 5);
    sound(high);
    const flats = tapped(plot(16), 'block', 'door-double', 'window', 'window', 'canopy');
    const door = onWall(only(flats, last(tapped(plot(16), 'block', 'door-double')).p)[0]!);
    const canopy = onWall(last(flats));
    expect((canopy.u0 + canopy.u1) / 2).toBeCloseTo((door.u0 + door.u1) / 2, 1);
    expect(addFloor(flats).pieces[flats.pieces.length - 1]!.at[1]).toBe(last(flats).at[1]);
  });
});

describe('a row of pillars', () => {
  it('leaves the way in free, and goes up to the roof', () => {
    const r = tapped(plot(24), 'block', 'pillars');
    const o = settingsOf(last(r));
    expect((o.n as number) % 2).toBe(0);
    expect(o.h).toBeCloseTo(boxOf(r.pieces[1]!).y1, 1);
    sound(r);
  });
});

describe('small steps', () => {
  const r = tapped(plot(16), 'block', 'window', 'tree');

  it('a window goes right and up as the player sees it, and no further than its wall', () => {
    const [x, y] = r.pieces[2]!.at;
    // (From the road, right is towards -x.)
    expect(nudge(r, 2, 1, 0, FRONT).pieces[2]!.at[0]).toBeCloseTo(x - 0.25, 5);
    expect(nudge(r, 2, 0, 1, FRONT).pieces[2]!.at[1]).toBeCloseTo(y + 0.25, 5);
    let far: Recipe = r;
    for (let k = 0; k < 60; k++) far = { ...far, pieces: nudge(far, 2, 1, 0, FRONT).pieces };
    const wall = boxOf(r.pieces[1]!);
    expect(boxOf(far.pieces[2]!).x0).toBeGreaterThanOrEqual(wall.x0 - 0.01);
    sound(far);
    const back = toMiddle(far, 2).pieces[2]!;
    expect(back.at[0]).toBeCloseTo((wall.x0 + wall.x1) / 2, 5);
  });

  it('a tree goes away from the player and stays on the plot', () => {
    const z = r.pieces[3]!.at[2];
    expect(nudge(r, 3, 0, 1, FRONT).pieces[3]!.at[2]).toBeCloseTo(z + 0.25, 5);
    let far: Recipe = r;
    for (let k = 0; k < 90; k++) far = { ...far, pieces: nudge(far, 3, -1, -1, FRONT).pieces };
    sound(far);
  });
});

describe('paint', () => {
  it('has real colours, and sixteen or so sets that differ', () => {
    for (const c of PAINTS) expect(COLOURS[c]).toBeDefined();
    expect(new Set(PAINTS).size).toBe(PAINTS.length);
    expect(new Set(PAINT_SETS.map((s) => JSON.stringify(s.paint))).size).toBe(PAINT_SETS.length);
    for (const s of PAINT_SETS) for (const c of Object.values(s.paint)) expect(COLOURS[c]).toBeDefined();
  });

  it('paints a building it can still read back', () => {
    sound(inSet(tapped(plot(16), 'block', 'pitched', 'awning', 'duck'), PAINT_SETS[3]!));
  });
});

describe('undo and room', () => {
  it('goes back and forth, and a held button is one step', () => {
    const a = plot(16);
    const h = new History({ recipe: a, i: -1 });
    const b = tapped(a, 'block');
    h.push({ recipe: b, i: 1 });
    let c = b;
    for (let k = 0; k < 5; k++) {
      c = { ...c, pieces: bigger(c, 1, 1.05).pieces };
      h.push({ recipe: c, i: 1 }, 'size');
    }
    expect(h.undo()!.recipe).toBe(b);
    expect(h.undo()!.recipe).toBe(a);
    expect(h.undo()).toBeNull();
    expect(h.redo()!.recipe).toBe(b);
    expect(h.redo()!.recipe).toBe(c);
  });

  it('says when a plot is full, but lets a full one be thinned', () => {
    let r = plot(8);
    while (meterOf(r).full <= 1) r = tapped(r, 'fountain');
    expect(hasRoom(r, plot(8))).toBe(false);
    expect(hasRoom({ ...r, pieces: r.pieces.slice(0, -1) }, r)).toBe(true);
  });
});

describe('the game’s own buildings', () => {
  it('open in the builder: every piece knows what it is on, and pointing finds them', async () => {
    const recipes = await loadRecipes();
    expect(recipes.length).toBeGreaterThan(200);
    let loose = 0;
    let all = 0;
    for (const r of recipes) {
      r.pieces.forEach((u, i) => {
        all++;
        if (pieceOf(u).sits === 'wall' && hostOf(r.pieces, i) < 0) loose++;
      });
      const hit = cast(r.pieces, at(0, 1, 0, [3, 30, -60]));
      expect(hit, r.id).not.toBeNull();
      // The same triangles as the building the game makes.
      const drawn = buildRecipe(r).reduce((s, p) => s + p.tris.length / 9, 0);
      const mine = r.pieces.reduce((s, u) => s + shapeOf(u).tris, 0);
      expect(mine).toBeGreaterThanOrEqual(drawn - madeOf(only(r, 'tree_spot')) * 40);
    }
    // Some hang on a shape only their own building has.
    expect(loose / all).toBeLessThan(0.12);
  }, 60_000);

  it('take another floor, a new roof and a door without falling apart', async () => {
    const recipes = await loadRecipes();
    for (const r of recipes.filter((_, k) => k % 4 === 0)) {
      const up = addFloor(r);
      expect(readRecipe({ ...r, pieces: up.pieces }).notes).toEqual([]);
      const body = r.pieces.findIndex(
        (u) => isBody(u) && roofOf(u) && overBody(r.pieces, r.pieces.indexOf(u)) >= 0,
      );
      const t = autoPlace(r, TILE.get('pitched')!, FRONT, body);
      expect(readRecipe({ ...r, pieces: t.pieces }).notes).toEqual([]);
    }
  }, 60_000);
});
