import { describe, expect, it } from 'vitest';
import { cleanDrive, DRIVES, type RideSpot } from '../../relay/street';
import { Bump, EACH, HEN, RATE, ROUND } from '../../src/seat/rides/bump';
import { HeardDrive, NOBODY, OwnWheel, pushed, STAYS, WAY } from '../../src/seat/rides/wheels';
import { BEATS, CARS, DODGE, FLOOR, HATS, HOLDS, played, SEATS, seen, storyOf } from './thumbs';
import { parkReady } from '../../src/tools/parkHands';

/** The dodgems' rule, and what a thumb does put into letters (docs/plans/theme-park.md, "The dodgems"). */

/** Two cars on a floor where all the others are out of the way, both going as they are put. */
function two(a: readonly number[], b: readonly number[], how: { holds?: 0 | 1; rolls?: 1 } = {}) {
  const f = new Bump();
  const wheels = new Map(Array.from({ length: SEATS }, (_, i) => [i, [new OwnWheel()]] as const));
  const go = (till: number) => {
    for (let k = Math.round(f.n / 4); k / 10 <= till; k++) {
      const beat = k - DODGE.go * 10;
      if (beat >= 0)
        for (const [i, [w]] of wheels) {
          const [, , nx, nz] = i === 0 ? a : i === 1 ? b : [0, 0, 0, 0];
          const way = i < 2 && (nx || nz) && how.rolls !== i ? Math.atan2(nz!, nx!) : null;
          w!.push(beat, pushed(way, how.holds === i));
        }
      f.to(k / 10, wheels);
    }
  };
  go(DODGE.go);
  // (In a row along the far kerb, noses to it.)
  for (let i = 2; i < CARS; i++) f.put(i, -8.7 + (i - 2) * 2.05, FLOOR.z - ROUND, 0, 1);
  f.put(0, a[0]!, a[1]!, a[2]!, a[3]!, 3.5);
  f.put(1, b[0]!, b[1]!, b[2]!, b[3]!, 3.5);
  return { f, go };
}
const first = (f: Bump) => f.done.find((o) => o.by < 2 && o.of < 2)!;

describe('a bump', () => {
  it('into somebody’s side or back takes the hat on top of their pile', () => {
    for (const b of [
      [1.2, -3, 0, 1],
      [1.2, -1, 0, -1],
      [1.5, -2, 1, 0],
    ]) {
      // (From behind only a quicker one gets there.)
      const { f, go } = two([-1.5, -2, 1, 0], b, b[2] ? { rolls: 1 } : {});
      const [mine, theirs] = [f.pile(0), f.pile(1)];
      go(DODGE.go + 1.2);
      const k = first(f);
      expect([k.what, k.by, k.of, k.hat]).toEqual(['hat', 0, 1, theirs[2]]);
      expect(f.pile(0)).toEqual([...mine, theirs[2]]);
      expect(f.pile(1)).toEqual(theirs.slice(0, 2));
    }
  });

  it('nose to nose swaps the piles, whole', () => {
    const { f, go } = two([-2, -2, 1, 0], [2, -2, -1, 0]);
    const [mine, theirs] = [f.pile(0), f.pile(1)];
    go(DODGE.go + 1);
    expect(first(f).what).toBe('swap');
    expect(f.pile(0)).toEqual(theirs);
    expect(f.pile(1)).toEqual(mine);
    // They fly apart, and that was one swap, not one there and one back.
    const [a, b] = [f.car(0, seen()), f.car(1, seen())];
    expect(b.x - a.x).toBeGreaterThan(2 * ROUND + 0.3);
    expect(f.done.filter((o) => o.what === 'swap')).toHaveLength(1);
  });

  it('gets nothing from whoever holds on to their hats, and whoever tried comes off worst', () => {
    const { f, go } = two([-1.5, -2, 1, 0], [2, -2, 0, 1], { holds: 1 });
    go(DODGE.go + 0.9);
    expect(first(f).what).toBe('held');
    expect([f.count(0), f.count(1)]).toEqual([EACH, EACH]);
    // (Two seconds of it, and that arm needs a rest.)
    const c = seen();
    let held = 0;
    for (let k = 1; k <= 40; k++) {
      go(DODGE.go + 0.9 + k / 10);
      if (f.car(1, c).holds) held++;
    }
    expect(held).toBeLessThan(14);
    expect(f.car(1, c).spent).toBe(true);
  });

  it('takes one at a time: whoever has just lost a hat keeps the next for a moment', () => {
    for (let seed = 0; seed < 6; seed++) {
      const { done } = played(seed, 8);
      const lost = new Map<number, number>();
      for (const o of done) {
        if (o.what === 'hat') {
          expect(o.tick - (lost.get(o.of) ?? -Infinity)).toBeGreaterThanOrEqual(1.5 * RATE);
          lost.set(o.of, o.tick);
        } else if (o.what === 'swap') for (const i of [o.by, o.of]) lost.set(i, o.tick);
      }
    }
  });
});

describe('a round of it', () => {
  it('starts with everybody apart and three hats each, their own at the foot of the pile', () => {
    const f = new Bump();
    for (let i = 0; i < CARS; i++) {
      expect(f.pile(i)).toEqual([i, i + CARS, i + 2 * CARS]);
      const a = f.car(i, seen());
      expect(Math.abs(a.x)).toBeLessThan(FLOOR.x - ROUND);
      expect(Math.abs(a.z)).toBeLessThan(FLOOR.z - ROUND);
      for (let j = i + 1; j < CARS; j++) {
        const b = f.car(j, seen());
        expect(Math.hypot(a.x - b.x, a.z - b.z), `${i} and ${j}`).toBeGreaterThan(2 * ROUND + 0.3);
      }
    }
  });

  it('keeps every hat on somebody’s head, every car on the floor, and none in another', () => {
    const c = Array.from({ length: CARS }, seen);
    for (let seed = 0; seed < 5; seed++)
      for (const players of [0, 1, 3, 8]) {
        let deep = 0;
        for (const till of [3, 12.3, 31, 56.7, DODGE.seconds]) {
          const f = played(seed, players, till);
          const all = c.flatMap((_, i) => f.pile(i));
          expect(all.sort((a, b) => a - b)).toEqual(Array.from({ length: HATS }, (_, i) => i));
          c.forEach((o, i) => f.car(i, o));
          c.forEach((a, i) => {
            expect(Math.abs(a.x)).toBeLessThanOrEqual(FLOOR.x - ROUND + 1e-9);
            expect(Math.abs(a.z)).toBeLessThanOrEqual(FLOOR.z - ROUND + 1e-9);
            expect(Math.hypot(a.nx, a.nz)).toBeCloseTo(1, 9);
            for (const b of c.slice(i + 1))
              deep = Math.max(deep, 2 * ROUND - Math.hypot(a.x - b.x, a.z - b.z));
          });
          if (till === DODGE.seconds) for (const o of c) expect(Math.hypot(o.vx, o.vz)).toBeLessThan(0.05);
        }
        // (Three in a corner lean on each other for a moment.)
        expect(deep).toBeLessThan(0.45);
      }
  });

  it('is lively: hats go over all the time, piles are swapped now and then, and the lead changes', () => {
    let [hats, swaps, leads, most] = [0, 0, 0, 0];
    const rounds = 10;
    for (let seed = 0; seed < rounds; seed++) {
      const b = played(seed, 2);
      hats += b.done.filter((o) => o.what === 'hat').length;
      swaps += b.done.filter((o) => o.what === 'swap').length;
      most = Math.max(most, b.count(b.tallest()));
      let was = -1;
      for (let t = 8; t < 78; t += 2) {
        const is = played(seed, 2, t).tallest();
        if (is !== was) leads++;
        was = is;
      }
    }
    console.info(`dodgems: a round has ${hats / rounds} hats, ${swaps / rounds} swaps, ${leads / rounds} leads, tallest ${most}`); // prettier-ignore
    expect(hats / rounds).toBeGreaterThan(25);
    expect(swaps / rounds).toBeGreaterThan(2);
    expect(leads / rounds).toBeGreaterThan(4);
  }, 60_000);

  it('is fair to every seat, and playing well beats the guests more often than not', () => {
    const won = Array.from({ length: SEATS }, () => 0);
    let [players, guests, own] = [0, 0, 0];
    for (let seed = 0; seed < 24; seed++) {
      const b = played(seed, 4);
      won[b.tallest()]!++;
      for (let i = 0; i < SEATS; i++) {
        if (i < 4) players += b.count(i) / 4;
        else guests += b.count(i) / 4;
      }
      own += b.count(HEN);
    }
    console.info(`dodgems: hats at the bell: a player ${(players / 24).toFixed(1)}, a guest ${(guests / 24).toFixed(1)}, the hen ${(own / 24).toFixed(1)}; won by seat ${won.join(' ')}`); // prettier-ignore
    expect(players).toBeGreaterThan(guests);
  });

  it('comes to the same number from the same thumbs, however it is cut into pictures', () => {
    const whole = played(3, 5);
    expect(storyOf(played(3, 5))).toBe(storyOf(whole));
  });
});

describe('of as many hats', () => {
  it('a player goes before a guest, and of two players whoever got there first', () => {
    let [ties, guests, both] = [0, 0, 0];
    for (let seed = 0; seed < 60; seed++) {
      const players = 1 + (seed % 4);
      const b = played(seed, players);
      // The round once more, from nothing but what happened in it: who has how many, and since when.
      const all = Array.from({ length: CARS }, (_, i) => ({ i, n: 3, since: 0 }));
      for (const o of b.done) {
        const [by, of] = [all[o.by]!, all[o.of]!];
        const was = [by.n, of.n] as const;
        if (o.what === 'hat') [by.n, of.n] = [by.n + 1, of.n - 1];
        if (o.what === 'swap') [by.n, of.n] = [of.n, by.n];
        if (by.n !== was[0]) by.since = of.since = o.tick;
      }
      expect(all.map((c) => c.n)).toEqual(all.map((c) => b.count(c.i)));
      const most = Math.max(...all.slice(0, SEATS).map((c) => c.n));
      const best = all.slice(0, SEATS).filter((c) => c.n === most);
      const mine = best.filter((c) => c.i < players).sort((p, q) => p.since - q.since);
      if (best.length > 1) ties++;
      if (mine.length && mine.length < best.length) guests++;
      if (mine.length > 1) both++;
      const first = mine[0] ?? best.sort((p, q) => p.since - q.since)[0]!;
      const won = all[b.tallest()]!;
      expect([won.n, won.i < players, won.since], `round ${seed}`).toEqual([most, first.i < players, first.since]); // prettier-ignore
    }
    // (All of it does come about.)
    console.info(`dodgems: of 60 rounds ${ties} had two piles as high, ${guests} a guest's and a player's, ${both} two players'`); // prettier-ignore
    expect(Math.min(guests, both)).toBeGreaterThan(2);
  }, 60_000);

  it('somebody who has got off, or been away for the last ten seconds, is one of the guests', () => {
    const b = new Bump();
    const w = new OwnWheel();
    for (let i = 0; i < BEATS - 100 - STAYS; i++) w.push(i, 5);
    const wheels = new Map([[2, [w]]]);
    b.to(40, wheels);
    expect([b.played(2), b.played(1)]).toEqual([true, false]);
    b.to(80, wheels);
    // (Their thumb was thought to stay as it was for two seconds more.)
    expect(b.played(2)).toBe(false);
    b.again();
    expect(b.played(2)).toBe(false);
  });
});

describe('what a thumb did, in letters', () => {
  const k = (state = 1, seat = 0, at = 1000): RideSpot => [9, seat, at, state, 0];

  it('points the way it was pushed, to within six degrees', () => {
    for (let a = -7; a < 7; a += 0.05) {
      const v = pushed(a, false);
      const [x, z] = WAY[v - 1]!;
      expect(Math.acos(Math.min(1, x * Math.cos(a) + z * Math.sin(a)))).toBeLessThan(0.103);
      expect(pushed(a, true)).toBe(v + HOLDS);
    }
    expect(pushed(null, false)).toBe(0);
  });

  it('comes to the others whole, though every second word is lost', () => {
    for (const lost of [0, 2]) {
      const own = new OwnWheel();
      const heard = new HeardDrive();
      let n = 0;
      for (let b = 0; b < BEATS; b++) {
        own.push(b, (b * 7) % 31);
        const d = own.word(b * 100, 1, 1);
        // (As it goes: a line of text, cleaned by the room.)
        if (d && (!lost || ++n % lost)) heard.hear(k(), cleanDrive(JSON.parse(JSON.stringify(d)))!);
        for (let q = 0; q <= b - 22; q++) expect(heard.now!.wheel.known(q)).toBe(own.known(q));
      }
      // The bell: all of it, twice.
      let said = 0;
      for (let ms = 75_000; ms < 80_000; ms += 20) {
        const d = own.word(ms, 1, 1);
        if (d?.[0] === 0) said++;
        // (No word of it is longer than a region reads.)
        if (d) expect(d[1].length).toBeLessThanOrEqual(DRIVES.most);
        if (d) heard.hear(k(), d);
      }
      expect(said).toBe(2);
      expect(heard.now!.wheel.till).toBe(BEATS);
      for (let q = 0; q < BEATS; q++) expect(heard.now!.wheel.known(q)).toBe(own.known(q));
    }
  }, 30_000);

  it('stands as it was first heard, and a page that slept had nobody at the wheel', () => {
    const own = new OwnWheel();
    for (let b = 0; b < 40; b++) own.push(b, 5);
    own.push(100, 6);
    expect(own.known(39)).toBe(5);
    expect(own.known(70)).toBe(-1);
    // (For two seconds it is thought to stay as it was, as it is on the pages that hear nothing.)
    expect([own.at(41), own.at(58), own.at(59), own.at(99), own.at(100)]).toEqual([5, 5, -1, -1, 6]);
    // A picture that took a third of a second is no sleep.
    own.push(104, 7);
    expect(own.at(102)).toBe(7);
    const heard = new HeardDrive();
    heard.hear(k(), [0, 'FFF']);
    heard.hear(k(), [0, 'GGGG']);
    expect([0, 1, 2, 3].map((b) => heard.now!.wheel.known(b))).toEqual([5, 5, 5, 6]);
    expect(NOBODY).toBe(64);
  });

  it('is another round’s when the ride has left again, and another car’s when they got off and on', () => {
    const heard = new HeardDrive();
    heard.hear(k(), [0, 'FFF']);
    const was = heard.now!;
    // (Two had sat down in one car: this one is in the next.)
    heard.hear(k(1, 1), [3, 'F']);
    expect(heard.now).toBe(was);
    expect(was.seat).toBe(1);
    heard.hear(undefined, undefined);
    expect(heard.now).toBe(was);
    heard.hear(k(1, 1), [9, 'F']);
    expect(heard.now).toBe(was);
    heard.hear(undefined, undefined);
    heard.hear(k(1, 4), [20, 'F']);
    expect(heard.now).not.toBe(was);
    expect([was.seat, heard.now!.seat]).toEqual([1, 4]);
    heard.hear(k(0, 4, 90_000), undefined);
    expect(heard.now).toBeNull();
  });

  it('is believed by the room only as far as it is that', () => {
    expect(cleanDrive([0, 'AB_-.'])).toEqual([0, 'AB_-.']);
    expect(cleanDrive([700, 'A'.repeat(50), 7])).toEqual([700, 'A'.repeat(50), 7]);
    for (const bad of [
      ...[null, 'A', {}, [], [0], [0, ''], [0, 5], [-1, 'A'], [750, 'A'], [0, 'A', 10]],
      ...[
        [0, 'A', 1, 2],
        [0, 'A<b>'],
        [0, 'A A'],
        [0, 'A\n'],
        [700, 'A'.repeat(51)],
        [0, 'A'.repeat(DRIVES.most + 1)],
        [0, 'é'],
      ],
    ])
      expect(cleanDrive(bad), JSON.stringify(bad)).toBeNull();
  });
});

describe('what is said once one stands', () => {
  it('dodgems and teacups are open, a helter-skelter is', () => {
    expect(parkReady('Dodgems', true)).toBe('Dodgems are open');
    expect(parkReady('Teacups', false)).toBe('Teacups are built, but no path goes to them: draw one');
    expect(parkReady('Helter-skelter', true)).toBe('Helter-skelter is open');
    expect(parkReady('Pirate ship', false)).toBe('Pirate ship is built, but no path goes to it: draw one');
  });
});
