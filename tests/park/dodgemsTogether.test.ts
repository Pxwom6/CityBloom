import { afterEach, describe, expect, it, vi } from 'vitest';
import { Bump, HATS_LATE } from '../../src/seat/rides/bump';
import { pushedBy } from '../../src/seat/rides/wheels';
import { BACK, GONE } from '../../src/seat/together';
import { city, mates, ride, type Kind, type Page } from './pages';
import { BEATS, CARS, DODGE, HATS, Player } from './thumbs';

/**
 * Friends on the dodgems (docs/plans/theme-park.md, "The dodgems"): every page reckons all the cars from everybody's thumbs,
 * and it is the same round on all of them, whatever their lines are like. As `pagesAway.test.ts` has it, on the room's own
 * desk and with `Mates` itself.
 */
// (What is behind which door is made with the game; nobody here goes in anywhere.)
vi.mock('virtual:citybloom-doors', () => ({ NAMES: {} }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** So many friends who all play to win, and what became of it. */
function round(seed: number, kinds: readonly Kind[], more?: (pages: readonly Page[]) => void, till = 87) {
  return ride(seed, kinds, () => false, till, 'cars', (pages) => {
    for (const p of pages) {
      const plays = new Player(seed * 97 + p.id);
      p.thumb = () => plays.push(p.dodge.bump, p.seat!.seat, p.t);
    }
    more?.(pages);
  }); // prettier-ignore
}

/** The round as it was, from the thumbs one page knows of at the end. */
function truth(p: Page) {
  const b = new Bump();
  const cars = p.dodge.driven.cars;
  const shown = new Map<number, string>();
  const steps: string[] = [];
  for (let k = 0; k <= DODGE.nest * 10; k++) {
    b.to(k / 10, cars);
    shown.set(k, Array.from({ length: CARS }, (_, i) => b.pile(i, HATS_LATE).join(' ')).join('/'));
    if (k % 100 === 0) steps.push(b.sum.toString(16));
  }
  return { b, shown, steps };
}
const headOf = (piles: string): number[] => {
  const at = Array.from({ length: HATS }, () => -1);
  piles.split('/').forEach((l, i) => l && l.split(' ').forEach((h) => (at[Number(h)] = i)));
  return at;
};
/** How many hats are on another head than they should be. */
const wrong = (a: string, b: string): number => {
  const [p, q] = [headOf(a), headOf(b)];
  return p.filter((o, i) => o !== q[i]).length;
};

/** The score they all end with, and that it is the same reckoning to the last bit. */
function agree(pages: readonly Page[], what: string): ReturnType<typeof truth> {
  const is = truth(pages[0]!);
  // (Which thumb did what in every tenth, in every car, as each page reckons with it.)
  const thumbs = (p: Page) =>
    Array.from({ length: 8 * BEATS }, (_, k) =>
      pushedBy(p.dodge.driven.cars.get(Math.floor(k / BEATS)) ?? [], k % BEATS),
    );
  const all = thumbs(pages[0]!);
  for (const p of pages.slice(1)) {
    const other = thumbs(p).flatMap((v, k) => (v === all[k] ? [] : [`car ${Math.floor(k / BEATS)} at ${k % BEATS}: ${v}, not ${all[k]}`])); // prettier-ignore
    expect(other.slice(0, 6), `${what}, page ${p.id}: ${other.length}`).toEqual([]);
    const t = truth(p);
    expect(t.steps, `${what}, page ${p.id}`).toEqual(is.steps);
    // (What the page itself has on show as the hen sits down.)
    expect(p.shown.get(DODGE.nest * 10), `${what}, page ${p.id}`).toBe(is.shown.get(DODGE.nest * 10));
  }
  return is;
}

/** Friends who sit down together, and then whatever happens to them, moment by moment. */
function floor(seed: number, count: number) {
  const c = city(seed, mates(seed, count), 'cars');
  for (const p of c.pages) {
    const plays = new Player(seed * 97 + p.id);
    p.thumb = () => plays.push(p.dodge.bump, p.seat!.seat, p.t);
  }
  const till = (is: () => boolean, what: string) => {
    for (let k = 0; !is(); k++) {
      if (k > 200_000) throw new Error(`waited too long for ${what}`);
      c.step(1);
      c.draw();
    }
  };
  c.waits(700);
  for (const p of c.pages) p.sits();
  return { ...c, till, all: (t: number) => till(() => c.pages.every((p) => p.t > t), `${t} s`) };
}

const line = (ms: number, frame = 16.7): Kind => ({ lag: () => ms, frame: () => frame, comes: 0 });

describe('the dodgems with friends', () => {
  it('end with the same hats on the same heads at 0, 100 and 300 ms, and hardly any is out of place before the bell', () => {
    const out: string[] = [];
    for (const ms of [0, 100, 300])
      for (const count of [2, 4, 8]) {
        const rounds = Number(process.env.ROUNDS) || (count === 8 ? 1 : 2);
        let [bell, bells, off, all, pages_, most, longest] = [0, 0, 0, 0, 0, 0, 0];
        for (let seed = 0; seed < rounds; seed++) {
          const pages = round(
            seed + ms,
            Array.from({ length: count }, () => line(ms)),
          );
          const is = agree(pages, `${count} at ${ms} ms, round ${seed}`);
          for (const p of pages) {
            pages_++;
            const at = wrong(p.shown.get(780)!, is.shown.get(780)!);
            bell += at;
            most = Math.max(most, at);
            if (at) bells++;
            const long = new Uint8Array(HATS);
            for (let k = 40; k < 780; k++) {
              const s = p.shown.get(k);
              if (s === undefined) continue;
              all++;
              if (wrong(s, is.shown.get(k)!)) off++;
              const [sees, true_] = [headOf(s), headOf(is.shown.get(k)!)];
              for (let h = 0; h < HATS; h++) {
                long[h] = sees[h] === true_[h] ? 0 : long[h]! + 1;
                longest = Math.max(longest, long[h]!);
              }
            }
          }
        }
        // Nobody sees their pile jump at the end: with a good line it is right already, and with a very poor one a page here
        // and there has one hat still to come.
        const as = `${count} at ${ms} ms`;
        expect(bells / pages_, as).toBeLessThanOrEqual(ms < 300 ? 0.25 : 0.5);
        expect(most, as).toBeLessThanOrEqual(ms ? 2 : 0);
        // On the way it comes and goes. With no delay at all, too: a thumb is said six times a second, not sixty, and till the
        // next word it is thought to push as it did. If somebody is bumped just then, a hat may set out for another head than
        // it should: about once in two rounds, for a tenth or two. Nobody sees it. It takes six tenths to get there, and in
        // the first four it only comes down somewhere else (`Flights.goes`).
        if (!ms) expect(longest, as).toBeLessThanOrEqual(4);
        expect(off / all, as).toBeLessThan(ms < 100 ? 0.005 : ms < 300 ? 0.04 : 0.3);
        out.push(`${count} players, ${ms} ms: at the bell ${bells} of ${pages_} pages had a hat out of place (${(bell / pages_).toFixed(2)} hats a page, ${most} at the most); on the way ${((100 * off) / all).toFixed(1)} % of the time, ${longest} tenths at the longest`); // prettier-ignore
      }
    console.info(out.join('\n'));
  }, 600_000);

  it('end the same whatever their lines and pages are like, with words lost by the room, and with somebody who comes late', () => {
    for (let seed = 0; seed < 16; seed++) {
      const kinds = mates(seed, 2 + (seed % 6));
      if (seed % 2) kinds.at(-1)!.comes = 12_000 + seed * 2500;
      const pages = round(seed, kinds);
      const is = agree(pages, `round ${seed}`);
      expect(is.b.done.filter((o) => o.what === 'hat').length).toBeGreaterThan(20);
      // Everybody has a car of their own.
      expect(new Set(pages.map((p) => p.seat!.seat)).size).toBe(pages.length);
      for (const p of pages) expect(p.dodge.driven.own.till).toBe(BEATS);
    }
  }, 600_000);

  for (const [how, away] of [
    ['for a quarter of a minute of it', [22, 37]],
    ['over the bell', [61, 81]],
  ] as const)
    it(`end the same when a phone is put away ${how}`, () => {
      for (let seed = 0; seed < 5; seed++) {
        const kinds = mates(seed + 40, 3);
        kinds[0]!.away = away;
        const pages = round(seed + 40, kinds);
        agree(pages, `round ${seed}`);
        // Nobody was at the wheel then, on any page: one of the guests took it, two seconds after the last word.
        const seat = pages[0]!.seat!.seat;
        const beat = Math.round((away[0] + 8 - DODGE.go) * 10);
        for (const p of pages) {
          const all = p.dodge.driven.cars.get(seat)!;
          expect(all.map((w) => w.at(beat))).toEqual(all.map(() => -1));
        }
      }
    }, 300_000);

  it('end the same for whoever has a line, and for all of them if it is back before the end', () => {
    for (const back of [0, 11])
      for (let seed = 0; seed < 4; seed++) {
        const c = floor(seed + 70, 3);
        const [a, ...rest] = c.pages as [Page, Page, Page];
        c.all(30);
        c.drops(a);
        c.till(() => rest.every((p) => p.t > 30 + (back || 11)), 'a while without them');
        if (back) a.online = true;
        c.all(87);
        agree(back ? c.pages : rest, `round ${seed}, ${back ? 'back' : 'gone'}`);
        expect(a.dodge.bump.n).toBeGreaterThan(3400);
      }
  }, 300_000);

  it('are in the same round when one says "Again!" while the others are on their way, or gets off and on', () => {
    for (let seed = 0; seed < 4; seed++) {
      const c = floor(seed + 90, 3);
      const [a, b, d] = c.pages as [Page, Page, Page];
      c.till(() => c.pages.every((p) => p.seat!.state === BACK), 'the photo');
      for (const p of [a, d]) p.again();
      c.till(() => a.seat!.state === GONE && a.t > 17 + seed * 9, 'the next round');
      // One looked at their photo for a while; another goes for an ice cream meanwhile, and is back.
      b.again();
      d.getsOff();
      c.till(() => a.t > 24 + seed * 9, 'an ice cream');
      d.sits();
      d.dodge.again();
      c.all(87);
      agree(c.pages, `round ${seed}`);
      expect(new Set(c.pages.map((p) => p.seat!.seat)).size).toBe(3);
    }
  }, 300_000);
});
