import { BufferGeometry, Group, Mesh } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PLAIN } from '../../src/look/look';
import { legShape } from '../../src/models/park/bed';
import { Crayon, SlowCrayon } from '../../src/models/park/crayon';
import { bathShape } from '../../src/models/park/haunted/bath';
import { bedroomShape, monsterShape } from '../../src/models/park/haunted/bedroom';
import { hallShape } from '../../src/models/park/haunted/hall';
import { teaRoomShape } from '../../src/models/park/haunted/tea';
import type { Coloured } from '../../src/models/park/train';
import { dressing, People, type Sitter } from '../../src/seat/crew';
import { House } from '../../src/seat/rides/house';
import { rounded, Toy, ToyPaint } from '../../src/seat/rides/machine';

/**
 * What a ride needs is made a little at a time while the player gets on (docs/plans/theme-park.md, "Made while they get
 * on"): counted here, for a clock says nothing about a phone.
 */

const triangles = (g: Group): number => {
  let n = 0;
  g.traverse(
    (o) => o instanceof Mesh && (n += (o.geometry as BufferGeometry).attributes.position!.count / 3),
  );
  return n;
};
const same = (a: Coloured, b: Coloured) => {
  expect(a.lamps).toBe(b.lamps);
  expect(Buffer.from(a.at.buffer).equals(Buffer.from(b.at.buffer))).toBe(true);
  expect(Buffer.from(a.colour.buffer).equals(Buffer.from(b.colour.buffer))).toBe(true);
};

describe('made while they get on', () => {
  it('a room drawn piece by piece is the room drawn at once, and no piece of it is more than a third of it', () => {
    for (const room of [hallShape, bathShape, teaRoomShape, bedroomShape]) {
      const whole = room(new Crayon());
      const c = new SlowCrayon();
      // (Nothing is drawn until somebody asks for it.)
      expect(room(c).at.length).toBe(0);
      expect(c.left).toBeGreaterThan(15);
      let [was, most] = [0, 0];
      while (c.left) {
        c.next();
        const now = c.done().at.length;
        most = Math.max(most, now - was);
        was = now;
      }
      expect(most / whole.at.length).toBeLessThan(1 / 3);
      same(c.done(), whole);
    }
  });

  it('the house is made in well over a hundred goes, and in none of them a tenth of it is drawn anew', () => {
    const slow = new House();
    expect(triangles(slow.group)).toBeLessThan(3000);
    let [goes, was, toys] = [0, 0, 0];
    for (let done = false; !done; goes++) {
      // (No time at all: one piece each.)
      done = slow.make(0);
      const now = slow.group.children.length;
      expect(now - was).toBeLessThan(goes ? 2 : 20);
      if (now > was) toys++;
      was = now;
    }
    expect(goes).toBeGreaterThan(150);
    expect(toys).toBeGreaterThan(40);
    const once = new House();
    expect(once.make()).toBe(true);
    expect(triangles(once.group)).toBe(triangles(slow.group));
    expect(once.group.children.map((o) => o.name).sort()).toEqual(slow.group.children.map((o) => o.name).sort()); // prettier-ignore
    // Asked again there is nothing to do; and half a house can be left alone.
    expect(once.make(0)).toBe(true);
    const half = new House();
    for (let i = 0; i < 60; i++) expect(half.make(0)).toBe(false);
    for (const h of [slow, once, half]) h.dispose();
  });

  it('stops in time: what it makes in one go is what there is time for', () => {
    const count = new House();
    let pieces = 1;
    while (!count.make(0)) pieces++;
    count.dispose();
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 1));
    const h = new House();
    let goes = 1;
    while (!h.make(4)) goes++;
    clock.mockRestore();
    // (A piece a millisecond by that clock: four to a go.)
    expect(Math.abs(goes - pieces / 4)).toBeLessThanOrEqual(1);
    h.dispose();
  });

  it('toys of the very same shape are drawn with one of it, given back with the last of them', () => {
    const paint = new ToyPaint();
    const leg = legShape();
    const all = [0, 1, 2, 3].map(() => new Toy(leg, paint, true));
    const of = (t: Toy) => (t.group.children[0] as Mesh).geometry as BufferGeometry;
    expect(new Set(all.map(of)).size).toBe(1);
    // (The same with sharp edges is another.)
    const sharp = new Toy(leg, paint);
    expect(of(sharp)).not.toBe(of(all[0]!));
    let gone = 0;
    of(all[0]!).addEventListener('dispose', () => gone++);
    for (const t of all.slice(1)) t.dispose();
    all[1]!.dispose();
    expect(gone).toBe(0);
    all[0]!.dispose();
    expect(gone).toBe(1);
    // … and made again for whoever comes after.
    const next = new Toy(leg, paint, true);
    expect(of(next)).not.toBe(of(all[0]!));
    next.dispose();
    sharp.dispose();
    paint.dispose();
  });

  it('round edges are round, sharp ones sharp, and every one of them looks out', () => {
    const { at } = monsterShape();
    const n = rounded(at);
    expect(n.length).toBe(at.length);
    let bent = 0;
    for (let f = 0; f < at.length; f += 9) {
      const [a, b, c] = [0, 3, 6].map((k) => [...at.subarray(f + k, f + k + 3)]) as [
        number[],
        number[],
        number[],
      ];
      const [u, v] = [b, c].map((p) => p.map((x, i) => x - a[i]!)) as [number[], number[]];
      const face = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]; // prettier-ignore
      const long = Math.hypot(...face);
      if (long < 1e-7) continue;
      for (const k of [0, 3, 6]) {
        const way = [n[f + k]!, n[f + k + 1]!, n[f + k + 2]!];
        expect(Math.hypot(...way)).toBeCloseTo(1, 4);
        const cos = way.reduce((s, x, i) => s + (x * face[i]!) / long, 0);
        expect(cos).toBeGreaterThan(0.5);
        if (cos < 0.999) bent++;
      }
    }
    expect(bent).toBeGreaterThan(at.length / 9);
  });

  it('whoever sits there is dressed one after another while the player is on the way, and has sat there all along', () => {
    const all: Sitter[] = [-1, -2, -3].map((id, seat) => ({
      ...{ id, seat, hands: false, look: PLAIN, shirt: '#d8433b' },
    }));
    const people = new People();
    const there = (dt: number) => {
      let n = 0;
      people.show(all, dt, (_, m) => {
        n++;
        // (Nobody hops in who has been there all the time.)
        expect(m.way).toBeNull();
      });
      return n;
    };
    try {
      dressing.most = 0;
      expect(there(0)).toBe(0);
      expect(dressing.waits).toBe(true);
      dressing.most = 1;
      expect([1, 2, 3, 4].map(() => there(1 / 60))).toEqual([1, 2, 3, 3]);
      expect(dressing.waits).toBe(false);
    } finally {
      dressing.most = Infinity;
    }
    people.dispose();
    const atOnce = new People();
    let n = 0;
    atOnce.show(all, 1 / 60, () => n++);
    expect(n).toBe(3);
    atOnce.dispose();
  });
});
