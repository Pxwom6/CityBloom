import { afterEach, describe, expect, it, vi } from 'vitest';
import { PLAIN } from '../../src/look/look';
import { RACE } from '../../src/seat/rides/race';
import { Watched } from '../../src/seat/rides/replay';
import type { Aboard as Aboard_ } from '../../src/seat/ridden';
import { BACK, WAITS, GONE, Together, TIMES, type Aboard, type Rider } from '../../src/seat/together';
import { Heard } from '../../src/seat/turns';
import { city, mates, RIDE, ride, type Kind, type Page } from './pages';

/**
 * A ride with friends when a page is put away in the middle of it, its computer sleeps, or the room shuts: the same ride on
 * all of their pages all the same (docs/plans/theme-park.md, "Riding together").
 */

// (What is behind which door is made with the game; nobody here goes in anywhere.)
vi.mock('virtual:citybloom-doors', () => ({ NAMES: {} }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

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
      p.tells({
        t: 'st',
        s: [Math.round(p.own()), 0, 0, 0, 0, 0, 6],
        k: [RIDE + 1, 0, Math.round(p.now()), 1, k % 2],
      });
    pass(400);
  }
  if (sleep) {
    pass(sleep);
    pages[0]!.sleeps(sleep);
  }
};

describe('a computer that slept', () => {
  it('has its player’s hands go up when they did, and not three seconds sooner from then on', () => {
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
    it(`a race after ${sleep ? 'that' : 'an earlier ride'} ends the same on both pages`, () => {
      const wrong: string[] = [];
      for (let seed = 0; seed < 20; seed++) {
        const pages = ride(
          seed + 1300,
          mates(seed + 1300, 2),
          leans,
          RACE.seconds - 0.5,
          'mats',
          rodeBefore(sleep),
        );
        const [a, b] = pages as [Page, Page];
        if (ends(a) !== ends(b))
          wrong.push(`round ${seed}: ${ends(a)} / ${ends(b)}, won by ${winner(a)} / ${winner(b)}`);
      }
      expect(wrong).toEqual([]);
    });
});

describe('two clocks that drift apart', () => {
  /** Rides one after another for an hour: a few words in each, and hands up now and then. */
  for (const by of [1e-4, -1e-4])
    it(`have the hands up at their own beat for an hour, with theirs ${by > 0 ? 'slow' : 'fast'}`, () => {
      const h = new Heard();
      const out: number[] = [];
      for (let room = 1e6; room < 1e6 + 3_600_000; room += 45_000) {
        const says = (at: number, state: number, up: 0 | 1) =>
          h.hear([RIDE, 1, room + 5000, state, up], (at - 5000) * (1 - by), at + 40 + ((at / 7) % 25));
        says(room, 0, 0);
        says(room + 2600, 0, 0);
        says(room + 5000, 1, 0);
        for (let k = 0; k < 8; k++) {
          says(room + 8000 + k * 3000, 1, k % 2 ? 0 : 1);
          out.push(h.turns.at(-1)!.at - (room + 8000 + k * 3000));
        }
      }
      expect(out.length).toBeGreaterThan(600);
      // (So long a word is on its way; and a turn is said with a tenth of a second to spare on either side of its beat.)
      expect(Math.min(...out)).toBeGreaterThan(0);
      expect(Math.max(...out)).toBeLessThan(100);
    });

  it('and a word held up for two seconds moves nothing', () => {
    const h = new Heard();
    const says = (at: number, state: number, up: 0 | 1, late = 40) =>
      h.hear([RIDE, 1, 3000, state, up], at, at + 5000 + late);
    says(0, 0, 0);
    says(3000, 1, 0);
    says(9000, 1, 1, 2000);
    expect(Math.abs(h.turns[0]!.at - 14_040)).toBeLessThan(5);
  });

  it('come to the same race on both pages after an hour of rides', () => {
    const wrong: string[] = [];
    for (let seed = 0; seed < 8; seed++) {
      const kinds = mates(seed + 1300, 2);
      kinds[0]!.slow = seed % 2 ? 1e-4 : -1e-4;
      const hour = (pages: readonly Page[], pass: (ms: number, every?: number) => void) => {
        for (let k = 0; k < 80; k++) {
          for (const state of [0, 1, 1, 2])
            for (const p of pages) {
              const s = [Math.round(p.own()), 0, 0, 0, 0, 0, 6];
              p.tells({ t: 'st', s, k: [RIDE + 1, p.id, Math.round(p.now()), state, 0] });
              pass(5000, 50);
            }
          pass(5000, 50);
        }
      };
      const [a, b] = ride(seed + 1300, kinds, leans, RACE.seconds - 0.5, 'mats', hour) as [Page, Page];
      if (ends(a) !== ends(b)) wrong.push(`round ${seed}: ${ends(a)} / ${ends(b)}`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('a phone put away in the middle of a race', () => {
  for (const away of [undefined, [16, 21]] as const)
    it(`${away ? 'five seconds of it' : 'not at all'}, and the race ends the same on both pages`, () => {
      const wrong: string[] = [];
      for (let seed = 0; seed < 20; seed++) {
        const kinds = mates(seed + 1300, 2);
        if (away) kinds[0]!.away = away;
        const [a, b] = ride(seed + 1300, kinds, leans, RACE.seconds - 0.5, 'mats') as [Page, Page];
        if (ends(a) !== ends(b))
          wrong.push(`round ${seed}: ${ends(a)} / ${ends(b)}, won by ${winner(a)} / ${winner(b)}`);
      }
      expect(wrong).toEqual([]);
    });
});

describe('the seat of whoever puts their phone away', () => {
  const quiet = (): Kind => ({ lag: () => 40, frame: () => 16, comes: 0 });
  /** Three of them in one train, and it has been out for so long (s; 0: it still stands). */
  const three = (out: number) => {
    const c = city(7, [quiet(), quiet(), quiet()], 'mats');
    c.waits(200);
    for (const p of c.pages) p.sits();
    const [a, b, d] = c.pages as [Page, Page, Page];
    expect(c.waits(3000, () => c.pages.every((p) => beside(p).length === 2))).toBe(true);
    if (out) expect(c.waits(60_000, () => c.pages.every((p) => p.t > out))).toBe(true);
    for (const p of c.pages) p.said.length = 0;
    return { ...c, a, b, d };
  };
  const beside = (p: Page) => p.does(() => p.seat!.here().map((o) => o.id)).sort((q, r) => q - r);

  it('is kept for them till the round is over, and free for the next', () => {
    const { a, b, d, waits } = three(16);
    a.hides(true);
    waits(1000);
    // Still there for the others, who know that nobody is looking; and nobody is asked along by them.
    expect([beside(b), beside(d), b.said]).toEqual([[1, 3], [1, 2], []]);
    const [them] = b.does(() => b.mates.people());
    expect([them!.asleep, them!.room]).toEqual([true, 'on the helter-skelter']);
    expect(b.does(() => b.mates.rider(RIDE))).toBe('Friend 3');
    // To the very end of it, and not a moment longer.
    expect(waits(30_000, () => b.t > RACE.seconds - 0.1)).toBe(true);
    expect(beside(b)).toEqual([1, 3]);
    expect(waits(30_000, () => b.seat!.state === BACK && d.seat!.state === BACK)).toBe(true);
    waits(400);
    expect([beside(b), beside(d), b.said]).toEqual([[3], [2], ['1 left']]);
    // The next one doesn't wait for them, and has their seat to give.
    const at = b.now();
    for (const p of [b, d]) p.does(() => p.seat!.again(p.now()));
    waits(200);
    expect(b.does(() => b.seat!.waitsFor(b.now()))).toEqual([]);
    expect(b.does(() => b.mates.aboard.riders(RIDE).map((o) => o.id))).toEqual([3]);
    expect(waits(5000, () => b.seat!.state === GONE && d.seat!.state === GONE)).toBe(true);
    expect(b.now() - at).toBeLessThan(TIMES.joins);
  });

  it('is theirs as if nothing had been, if they are back before the end', () => {
    const { a, b, d, waits } = three(16);
    const as = () => b.does(() => b.mates.aboard.riders(RIDE).find((o) => o.id === 1)!);
    const before = as();
    a.hides(true);
    waits(5000);
    a.hides(false);
    waits(600);
    expect([beside(a), beside(b), beside(d)]).toEqual([[2, 3], [1, 3], [1, 2]]); // prettier-ignore
    expect([a.said, b.said, d.said]).toEqual([[], [], []]);
    expect(as().away).toBe(false);
    expect(Math.abs(as().since! - before.since!)).toBeLessThan(30);
    expect(Math.abs(a.t - b.t)).toBeLessThan(0.2);
  });

  it('is empty at once if they get off, close the page, or the room has no line to them any more', () => {
    const goes: Record<string, (c: ReturnType<typeof three>) => void> = {
      'gets off': ({ a }) => a.getsOff(),
      'closes the page': ({ a }) => a.closes(),
      'puts it away, and closes it from there': ({ a, waits }) => {
        a.hides(true);
        waits(700);
        a.closes();
      },
      'puts it away, and the line goes': ({ a, b, waits, drops }) => {
        a.hides(true);
        waits(700);
        expect(beside(b)).toEqual([1, 3]);
        drops(a);
      },
    };
    for (const [how, go] of Object.entries(goes)) {
      const c = three(16);
      go(c);
      c.waits(300);
      expect([beside(c.b), beside(c.d), c.b.said], how).toEqual([[3], [2], ['1 left']]);
    }
  });

  it('is empty while the train still stands, and nobody waits for them', () => {
    const { a, b, d, waits } = three(0);
    a.hides(true);
    waits(300);
    expect([beside(b), beside(d)]).toEqual([[3], [2]]);
    expect(waits(TIMES.friends + 1000, () => b.seat!.state === GONE && d.seat!.state === GONE)).toBe(true);
    waits(1000);
    expect([beside(b), beside(d)]).toEqual([[3], [2]]);
  });

  it('holds up nobody who sits down in the station meanwhile', () => {
    // (A coaster: the next train.)
    for (const away of [false, true]) {
      const o: Rider = { ...{ id: 2, seat: 0, at: 1e6 - 5000, state: GONE, hands: false }, away };
      const line: Aboard = {
        ...{ you: 1, others: 1, sure: true, riders: () => [o], now: () => now },
        tell() {},
      };
      let now = 1e6;
      const t = new Together(RIDE, 40_000, () => line);
      while (t.state === WAITS && now < 1.1e6) t.frame((now += 16));
      const waited = now - 1e6;
      if (away) expect(waited).toBeLessThan(TIMES.friends + 100);
      else expect(waited).toBeGreaterThan(35_000);
    }
  });
});

describe('whoever says "Again!" while the others are already on their way round', () => {
  /** What happened on it, as this page has it. */
  const story = (p: Page) =>
    [p.gallop, p.stir, p.ghosts, p.race].flatMap((o) => o.sums.done.map((q) => `${q.tick} ${q.seat} ${q.what}`)); // prettier-ignore
  for (const what of ['horses', 'cups', 'beds', 'mats'] as const)
    it(`gets on in the middle of it on every page alike (${what})`, () => {
      const wrong: string[] = [];
      for (let seed = 0; seed < 12; seed++) {
        const c = city(seed + 2100, mates(seed + 2100, 2), what);
        const [a, b] = c.pages as [Page, Page];
        const goes = (till: () => boolean) => {
          for (let k = 0; !till(); k++) {
            expect(k).toBeLessThan(200_000);
            c.step(1);
            c.draw((p) => c.roll() < p.kind.frame() / 1000 / (p.out ? 2 : 1.2));
          }
        };
        c.waits(700);
        for (const p of c.pages) p.sits();
        goes(() => a.seat!.state === BACK && b.seat!.state === BACK);
        // One looks at the photo for a long while. The other is off without them.
        a.again();
        goes(() => a.seat!.state === GONE && a.t > 6);
        b.again();
        goes(() => a.t > a.seat!.round / 1000 - 1.5 && b.t > a.seat!.round / 1000 - 1.5);
        const [p, q] = [story(a), story(b)];
        if (p.join() !== q.join())
          wrong.push(`round ${seed}: ${p.length} and ${q.length}, from ${p.findIndex((o, i) => o !== q[i])} on`); // prettier-ignore
      }
      expect(wrong).toEqual([]);
    });
});

describe('a line that drops for a moment in the middle of a ride', () => {
  const story = (p: Page) =>
    [p.gallop, p.stir, p.ghosts, p.race].flatMap((o) => o.sums.done.map((q) => `${q.tick} ${q.seat} ${q.what}`)); // prettier-ignore
  /** Three of them, and the second has no line for so long (ms) from 14 s on. `still`: nobody has their hands out meanwhile. */
  const rides = (seed: number, what: 'horses' | 'cups' | 'beds' | 'mats', long: number, still: boolean) => {
    const c = city(seed, mates(seed, 3), what);
    const b = c.pages[1]!;
    const goes = (till: () => boolean) => {
      for (let k = 0; !till(); k++) {
        expect(k).toBeLessThan(200_000);
        c.step(1);
        c.draw((p) => {
          if (still && p.t > 11.5 && p.t < 15.5 + long / 1000) return p.out;
          return c.roll() < p.kind.frame() / 1000 / (p.out ? 2 : 1.2);
        });
      }
    };
    c.waits(700);
    for (const p of c.pages) p.sits();
    goes(() => b.seat!.state === GONE && b.t > 14);
    c.drops(b);
    b.cut();
    const at = c.clock.now();
    goes(() => c.clock.now() - at > long);
    c.returns(b);
    goes(() => c.pages.every((p) => p.t > p.seat!.round / 1000 - 1.5));
    return c.pages;
  };

  for (const what of ['horses', 'cups', 'beds', 'mats'] as const)
    it(`takes nothing from it on any page that anybody did before or after (${what})`, () => {
      const wrong: string[] = [];
      for (let seed = 0; seed < 10; seed++) {
        const [a, ...rest] = rides(seed + 3100, what, 1500, true) as [Page, ...Page[]];
        for (const p of rest)
          if (story(p).join() !== story(a).join() || ends(p) !== ends(a))
            wrong.push(`round ${seed}, page ${p.id}: ${ends(p)} / ${ends(a)}`);
      }
      expect(wrong).toEqual([]);
    });

  it('is nothing to the others, who go on as one', () => {
    const wrong: number[] = [];
    for (let seed = 0; seed < 16; seed++) {
      const [a, , d] = rides(seed + 3100, 'cups', 4000, false) as [Page, Page, Page];
      if (story(a).join() !== story(d).join()) wrong.push(seed);
    }
    expect(wrong).toEqual([]);
  });

  it('has whoever is gone slide on without them to the end of the round, and not into the next', () => {
    const w = new Watched();
    const o = { id: 2, seat: 1, hands: false, look: PLAIN, shirt: '#d8433b' };
    const at = (t: number, all: object[]) =>
      w.riders({ all, t, dt: 0.1, time: t, mine: 0 } as unknown as Aboard_, 8, false);
    expect([...at(1, [o]).keys()].sort()).toEqual([0, 1]);
    expect([...at(2, []).keys()].sort()).toEqual([0, 1]);
    // (Somebody else in their seat begins there; and one who only moved isn't in two.)
    expect(at(3, [{ ...o, id: 3 }]).get(1)!.who).toBe(3);
    expect([...at(4, [{ ...o, id: 3, seat: 2 }]).keys()].sort()).toEqual([0, 2]);
    at(5, []);
    w.again();
    expect([...at(1, []).keys()]).toEqual([0]);
  });
});

describe('a room that shuts while friends wait in the station', () => {
  it('goes all the same', () => {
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
