import { describe, expect, it } from 'vitest';
import { soles } from '../../src/inside/hand';
import { House, open, rooms, type Page } from './house';

/**
 * What two friends do together in a room (a fish thrown and caught, both ends of a barbell, half a cat each) is the same
 * thing at the same moment on every page: when they do it at once, when one comes in on the middle of it, and when one
 * goes. (In a browser: e2e/mates-toys.spec.ts.)
 */

/** Rooms with something for two: where the feet go. */
const PADS = [
  ...'C103-4 R211-2 R222-2 R222-4 C203-3 C202-2 C212 R113 R112-2 R102-2'.split(' '),
  ...'R001 R003-2 R013 R022-3 R123 R202 R202-3 R202-4 R221-2 R223 R122 R203-6'.split(' '),
  // (One of each from the shelf, `insideTwo.ts`.)
  ...'R001-2 R001-3 R002-2 R003-3 R012-2 R012-3'.split(' '),
];
/** So far apart may two pages be (s): a word's way there, and the least time between two words. */
const APART = 0.25;

const toysOf = (design: string) => open(design).built.toys;
const feetOn = (p: Page, toy: ReturnType<typeof toysOf>[number]) => {
  const b = soles(toy)[0]!;
  Object.assign(p.me, { x: (b.min[0] + b.max[0]) / 2, y: 0, z: (b.min[2] + b.max[2]) / 2 });
};
/** Goes on for so long, with every page's toys held against the first one's all the while. */
function together(house: House, pages: readonly Page[], seconds: number): void {
  /** Since when they have differed over a toy (ms). */
  const since = new Map<string, number>();
  const kinds = toysOf(house.design).map((t) => t.kind);
  house.run(seconds, (now) => {
    const [a, ...rest] = pages.filter((p) => p.company);
    for (const b of rest)
      a!.go.toys.forEach((t, i) => {
        const u = b.go.toys[i]!;
        const key = `${b.id}:${i}`;
        // (What stays on, a lamp or a wheel, has no beginning that matters.)
        const plays = t.on && kinds[i] === 'once';
        const same = t.on === u.on && (!plays || Math.abs(t.since - u.since) < APART);
        if (same) return void since.delete(key);
        const from = since.get(key) ?? now;
        since.set(key, from);
        const toy = toysOf(house.design)[i]!.name;
        expect(
          now - from,
          `${toy} (${i}) on page ${b.id}: ${u.on} ${u.since}, not ${t.on} ${t.since}`,
        ).toBeLessThan(APART * 1000);
      });
  });
}

describe.each(PADS)('%s', (design) => {
  const toys = toysOf(design);
  const pads = toys.flatMap((t, i) => (t.tread && t.kind === 'once' ? [i] : []));
  const [left, right] = [pads[0]!, pads[1] ?? pads[0]!];
  const longest = Math.max(...pads.map((i) => toys[i]!.secs));

  it('goes the same for both, whoever’s foot it was', () => {
    expect(pads.length).toBeGreaterThan(0);
    const house = new House(design);
    const [ada, sam] = [house.add(1), house.add(2)];
    ada.enter();
    sam.enter();
    together(house, [ada, sam], 1);
    for (let round = 0; round < 3; round++) {
      feetOn(ada, toys[left]!);
      together(house, [ada, sam], 0.3 * round);
      feetOn(sam, toys[right]!);
      together(house, [ada, sam], 0.5);
      // Both halves are going, for both of them.
      for (const p of [ada, sam])
        expect([left, right].map((i) => p.go.toys[i]!.on || toys[i]!.secs < 1)).toEqual([true, true]);
      together(house, [ada, sam], 0.4);
      for (const p of [ada, sam]) p.me.y = 40;
      together(house, [ada, sam], round < 2 ? 0.6 : longest + 0.5);
    }
    for (const p of [ada, sam]) expect(pads.some((i) => p.go.toys[i]!.on)).toBe(false);
  });

  it('whoever comes in on the middle of it sees the rest of it, and is never the one who starts it', () => {
    const house = new House(design);
    const [ada, sam, mia] = [house.add(1), house.add(2), house.add(3)];
    ada.enter();
    sam.enter();
    house.run(1);
    feetOn(ada, toys[left]!);
    feetOn(sam, toys[right]!);
    house.run(Math.min(longest * 0.45, 3));
    mia.enter();
    house.run(0.5);
    // (One that is over in a moment may just be over.)
    for (const i of [left, right].filter((i) => toys[i]!.secs > 2))
      expect(mia.go.toys[i]!.on, toys[i]!.name).toBe(ada.go.toys[i]!.on);
    if (longest > 2) expect([left, right].some((i) => mia.go.toys[i]!.on)).toBe(true);
    together(house, [ada, sam, mia], longest + 0.5);
    expect(pads.some((i) => mia.go.toys[i]!.on)).toBe(false);
    // They still stand there, and somebody else comes in: nothing starts for that.
    mia.leave();
    house.run(1);
    mia.toys.length = 0;
    mia.enter();
    house.run(2);
    expect(mia.toys).toEqual([]);
  });

  it('goes on to its end for whoever stays, though who started it has gone', () => {
    const house = new House(design);
    const [ada, sam, mia] = [house.add(1), house.add(2), house.add(3)];
    for (const p of [ada, sam, mia]) p.enter();
    house.run(1);
    feetOn(ada, toys[left]!);
    feetOn(sam, toys[right]!);
    house.run(0.3);
    sam.leave();
    house.run(0.1);
    const on = ada.go.toys[right]!.on;
    expect(mia.go.toys[right]!.on).toBe(on);
    together(house, [ada, mia], longest + 0.5);
    expect(pads.some((i) => ada.go.toys[i]!.on)).toBe(false);
  });
});

it('every other room as well: anything at all, by three of them at once, words lost now and then', () => {
  let seed = 11;
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  [...rooms.keys()]
    .filter((_, k) => k % 9 === 0)
    .forEach((design) => {
      const house = new House(design);
      const pages = [1, 2, 3].map((id) => house.add(id));
      for (const p of pages) p.enter();
      house.run(1);
      const { toys } = pages[0]!.go;
      house.lose = () => dice() < 0.15;
      for (let k = 0; k < 12; k++) {
        pages[Math.floor(dice() * 3)]!.use(Math.floor(dice() * toys.length));
        house.run(0.1 + dice() * 0.5);
      }
      house.lose = () => false;
      // (Two words more, and they agree about everything.)
      for (const p of pages) p.me.x += 0.05;
      house.run(0.5);
      for (const p of pages) p.me.x -= 0.05;
      house.run(0.5);
      for (const p of pages.slice(1))
        p.go.toys.forEach((t, i) => {
          const a = toys[i]!;
          const { name, kind, secs } = open(design).built.toys[i]!;
          // (What is about to be over may be over on one page and not yet on the other: by as much as they may be apart.)
          const late = t.on ? t : a;
          if (t.on !== a.on && kind === 'once' && late.since > secs - APART) return;
          expect(t.on, `${design}: ${name}`).toBe(a.on);
          if (t.on && kind === 'once') expect(Math.abs(t.since - a.since), design).toBeLessThan(APART);
        });
    });
});
