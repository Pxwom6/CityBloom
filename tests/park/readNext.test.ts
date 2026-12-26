import { describe, expect, it } from 'vitest';
import { RACE } from '../../src/seat/rides/race';
import { WAITS, GONE, Together, TIMES, type Aboard, type Rider } from '../../src/seat/together';
import { Heard } from '../../src/seat/turns';
import { mates, RIDE, ride, type Page } from './pagesAway';

/**
 * Read before the update goes out: what goes wrong on a ride with friends when a page is put away, its computer sleeps, or
 * the room shuts. Every `fault` below fails on next-update-2 (3b865b08); the ones beside them show what is sound.
 */

/** They lean about as they please, and bop. */
const leans = (p: Page, roll: () => number) => {
  const often = (every: number) => roll() < p.kind.frame() / 1000 / every;
  if (p.t < 9.6) return p.out ? often(3) : p.t > 1.8 && often(0.8);
  return p.t > RACE.go - 0.5 && often(1.1);
};
const winner = (p: Page) => p.race.now.mats.findIndex((m) => m.place === 1);
const ends = (p: Page) => p.race.now.mats.map((m) => m.place).join();

/** They have ridden something together before; then one computer sleeps for a minute, and nobody's line drops. */
const rodeBefore = (sleep: number) => (pages: readonly Page[], pass: (ms: number) => void) => {
  for (let k = 0; k < 5; k++) {
    for (const p of pages)
      p.say2({ t: 'st', s: [Math.round(p.own()), 0, 0, 0, 0, 0, 6], k: [RIDE + 1, 0, Math.round(p.now2()), 1, k % 2] });
    pass(400);
  }
  if (sleep) {
    pass(sleep);
    pages[0]!.sleeps(sleep);
  }
};

describe('a computer that slept', () => {
  it('fault: the hands of whoever sits at it are put three seconds too early from then on', () => {
    const h = new Heard();
    let slept = 0;
    // (Their page's clock is 5 s behind the room's, and a word takes 40 ms.)
    const says = (room: number, state: number, out: 0 | 1, left: number) =>
      h.hear([RIDE, 1, left, state, out], room - 5000 - slept, room + 40);
    says(100_000, 1, 0, 100_000);
    says(110_000, 1, 1, 100_000);
    expect(h.turns.at(-1)!.at).toBe(110_040);
    slept = 60_000;
    says(200_000, 0, 0, 205_000);
    says(205_000, 1, 0, 205_000);
    says(215_000, 1, 1, 205_000);
    expect(Math.abs(h.turns.at(-1)!.at - 215_040)).toBeLessThan(400);
  });

  for (const sleep of [0, 60_000])
    it(`${sleep ? 'fault' : 'sound'}: a race after ${sleep ? 'that' : 'an earlier ride'} ends the same on both pages`, () => {
      const wrong: string[] = [];
      for (let seed = 0; seed < 20; seed++) {
        const pages = ride(seed + 1300, mates(seed + 1300, 2), leans, RACE.seconds - 0.5, 'mats', rodeBefore(sleep));
        const [a, b] = pages as [Page, Page];
        if (ends(a) !== ends(b)) wrong.push(`round ${seed}: ${ends(a)} / ${ends(b)}, won by ${winner(a)} / ${winner(b)}`);
      }
      expect(wrong).toEqual([]);
    });
});

describe('a phone put away in the middle of a race', () => {
  for (const away of [undefined, [16, 21]] as const)
    it(`${away ? 'fault' : 'sound'}: ${away ? 'five seconds of it' : 'not at all'}, and the race ends the same on both pages`, () => {
      const wrong: string[] = [];
      for (let seed = 0; seed < 20; seed++) {
        const kinds = mates(seed + 1300, 2);
        if (away) kinds[0]!.away = away;
        const [a, b] = ride(seed + 1300, kinds, leans, RACE.seconds - 0.5, 'mats') as [Page, Page];
        if (ends(a) !== ends(b)) wrong.push(`round ${seed}: ${ends(a)} / ${ends(b)}, won by ${winner(a)} / ${winner(b)}`);
      }
      expect(wrong).toEqual([]);
    });
});

describe('a room that shuts while friends wait in the station', () => {
  it('fault: the ride still goes', () => {
    let own = 5000;
    const room = 1.7e12;
    const heard: Rider[] = [];
    let line: Aboard | null = {
      ...{ you: 1, others: 1, sure: true, riders: () => heard, now: () => own + room },
      tell: () => {},
    };
    const t = new Together(RIDE, 30_000, () => line);
    const step = (ms: number) => {
      for (let k = 0; k < ms; k += 16) {
        own += 16;
        t.frame(line ? own + room : own, true, own);
      }
    };
    step(500);
    heard.push({ id: 2, seat: 1, at: own + room + 6000, state: WAITS, hands: false });
    step(500);
    expect([t.state, t.here().length]).toEqual([WAITS, 1]);
    // The host shuts the room: this page is alone in a copy of the city, and goes by its own time again.
    line = null;
    step(TIMES.friends + 5000);
    t.go(own);
    step(3000);
    expect(t.state).toBe(GONE);
  });
});
