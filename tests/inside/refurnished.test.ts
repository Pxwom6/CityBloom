import { describe, expect, it } from 'vitest';
import type { HomeThing } from '../../src/data/homeThings';
import { furnished, homeRecipe } from '../../src/home/rooms';
import { carriedOver, samePlace } from '../../src/inside/carried';
import { Goings } from '../../src/inside/motion';
import { pretend } from '../../src/inside/pretend';
import { openSite, type Opened } from '../../src/inside/site';
import base from '../../src/models/recipes/inside/town/mayorhouse';
import { House, type Page } from './house';

/**
 * A room that somebody moves something in while friends are there (the mayor's house): what is on stays on for all of
 * them, nobody comes in again, and whoever sits stays seated, wherever the chair goes.
 */

const thing = (n: number, kind: string, x: number, z: number, turn = 0): HomeThing => ({
  ...{ n, kind, room: 0, x, z, turn },
});
const THINGS = [
  thing(1, 'oldchair', 26, 24, 1),
  thing(2, 'lamp', 2, 20),
  thing(3, 'sofa', 4, 36),
  thing(4, 'kitchen', 26, 38),
  thing(5, 'jukebox', 0, 4),
];
const shelf = { page: true, wheel: true, jar: 'flood', gnome: true } as const;
function made(things: readonly HomeThing[]): { opened: Opened; piece: Map<number, number>; own: number } {
  const empty = homeRecipe(base, 0, [], shelf);
  const { recipe, piece } = furnished(empty, 0, things);
  const site = pretend({
    design: 'mayorhouse',
    seed: 3,
    when: { hour: 11, season: 'summer', weather: 'clear' },
  });
  return { opened: openSite(site, recipe, true), piece, own: empty.pieces.length };
}
type Made = ReturnType<typeof made>;
function carried(was: Made, now: Made) {
  const pieces = now.opened.recipe.pieces.map((_, i) => (i < now.own ? i : -1));
  for (const [n, i] of now.piece) pieces[i] = was.piece.get(n) ?? -1;
  return carriedOver(was.opened.built, now.opened.built, pieces);
}
/** The toys of a thing, by their numbers in the room. */
const toysOf = (m: Made, n: number) => {
  const [a, b] = m.opened.built.loose![m.piece.get(n)!]!.toys;
  return Array.from({ length: b - a }, (_, k) => a + k);
};

describe('the same room with something in it moved', () => {
  const was = made(THINGS);
  // The kitchen sold, the lamp elsewhere, a cat come in.
  const now = made([
    ...THINGS.filter((t) => t.n !== 4).map((t) => (t.n === 2 ? { ...t, x: 40, z: 20 } : t)),
    thing(6, 'cat', 20, 2),
  ]);
  const c = carried(was, now);

  it('every toy is found again, by whose it is', () => {
    for (const n of [1, 2, 3, 5]) expect(toysOf(now, n).map((i) => c.toys[i])).toEqual(toysOf(was, n));
    for (const i of toysOf(now, 6)) expect(c.toys[i]).toBe(-1);
    // What hangs on the walls as well.
    const [a, b] = [was, now].map((m) => Math.min(...[...m.piece.keys()].flatMap((n) => toysOf(m, n)))) as [
      number,
      number,
    ];
    expect(a).toBeGreaterThan(3);
    expect(c.toys.slice(0, b)).toEqual(Array.from({ length: a }, (_, i) => i));
  });

  it('and goes on where it was, with whatever in it has its turn later', () => {
    const [juke] = toysOf(was, 5) as [number];
    const [lamp] = toysOf(was, 2) as [number];
    const go = new Goings(was.opened.built.toys, was.opened.built.cues);
    go.step(3);
    go.press(juke);
    go.press(lamp);
    const twin = go.twin();
    for (let k = 0; k < 50; k++) for (const g of [go, twin]) g.step(1 / 60);
    const next = new Goings(now.opened.built.toys, now.opened.built.cues);
    next.carry(go, c.toys);
    expect(next.time).toBe(go.time);
    for (let k = 0; k < 400; k++) for (const g of [next, twin]) g.step(1 / 60);
    const its = (g: Goings, m: Made, toy: number) =>
      g.cues.filter((_, k) => m.opened.built.cues[k]!.toy === toy);
    for (const n of [1, 2, 3, 5])
      toysOf(now, n).forEach((i, k) => {
        const old = toysOf(was, n)[k]!;
        expect(next.toys[i], `${n}/${k}`).toEqual(twin.toys[old]);
        expect(its(next, now, i)).toEqual(its(twin, was, old));
      });
    expect(next.toys[toysOf(now, 2)[0]!]!.on).toBe(twin.toys[lamp]!.on);
  });

  it('whoever sits on a chair that is moved goes with it, and one that is sold is gone', () => {
    const { places } = was.opened.ground;
    const seat = places.findIndex((p) => p.of === was.piece.get(3) && p.pose === 'sit');
    expect(seat).toBeGreaterThanOrEqual(0);
    const later = made(THINGS.map((t) => (t.n === 3 ? { ...t, x: 0, z: 14, turn: 3 } : t)));
    const at = samePlace(later.opened.ground.places, places, seat, carried(was, later));
    expect(later.opened.ground.places[at]).toMatchObject({ of: later.piece.get(3), pose: 'sit' });
    expect(Math.hypot(...[0, 2].map((k) => later.opened.ground.places[at]!.at[k]! - places[seat]!.at[k]!))).toBeGreaterThan(1); // prettier-ignore
    const sold = made(THINGS.filter((t) => t.n !== 3));
    expect(samePlace(sold.opened.ground.places, places, seat, carried(was, sold))).toBe(-1);
  });
});

describe('friends in it', () => {
  it('hear of nothing twice, nobody comes in again, and all agree on what is on, before, while and after', () => {
    const house = new House('mayorhouse');
    const before = made(THINGS);
    const after = made(THINGS.map((t) => (t.n === 2 ? { ...t, x: 40, z: 20 } : t)));
    const [a, b] = [house.add(1), house.add(2)];
    const of = new Map<Page, Made>();
    for (const p of [a, b]) {
      p.enter();
      p.company!.refurnished(before.opened, [], house.now);
      p.go = new Goings(before.opened.built.toys, before.opened.built.cues);
      of.set(p, before);
    }
    const lamp = (p: Page) => p.go.toys[toysOf(of.get(p)!, 2)[0]!]!.on;
    const move = (p: Page) => {
      const c = carried(before, after);
      const go = new Goings(after.opened.built.toys, after.opened.built.cues);
      go.carry(p.go, c.toys);
      p.go = go;
      p.company!.refurnished(after.opened, c.toys, house.now);
      of.set(p, after);
    };
    const press = (p: Page) => p.use(toysOf(of.get(p)!, 2)[0]!);
    house.run(1);
    const was = lamp(a);
    press(a);
    house.run(0.5);
    expect([lamp(a), lamp(b)]).toEqual([!was, !was]);
    // One page has it moved a moment before the other, and it is touched just then.
    move(a);
    press(a);
    house.run(0.2);
    move(b);
    house.run(1);
    expect([lamp(a), lamp(b)]).toEqual([was, was]);
    press(b);
    house.run(1);
    expect([lamp(a), lamp(b)]).toEqual([!was, !was]);
    expect(a.see(2)!.seen).toBe(1);
    for (const p of [a, b]) expect(p.heard.filter((h) => h === 'in').length).toBeLessThanOrEqual(1);
  });
});
