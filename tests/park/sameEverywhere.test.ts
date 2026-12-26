import { describe, expect, it } from 'vitest';
import { cleanStreet, StreetDesk, type StreetNews, type StreetPlace } from '../../relay/street';
import { FakeClock } from '../../relay/tests/harness';
import { RoomClock } from '../../src/net/roomClock';
import { CAROUSEL, Gallop, type News } from '../../src/seat/rides/gallop';
import { heldOn } from '../../src/seat/hens';
import { DROP, DROP_PHOTO } from '../../src/seat/rides/drop';
import { bedOf, Ghosts } from '../../src/seat/rides/ghosts';
import { HAUNT } from '../../src/seat/rides/bedway';
import { BOP, courseOf, Race, RACE, SEATS } from '../../src/seat/rides/race';
import { Watched } from '../../src/seat/rides/replay';
import { bubblesOver, cupOf, OVER, SETTLES, Stir, TEA } from '../../src/seat/rides/stir';
import { PLAIN } from '../../src/look/look';
import { GONE, riderOf, Together, type Aboard } from '../../src/seat/together';
import { beatOf, BEAT, DROPS, Heard, Own, SAID, sayable } from '../../src/seat/turns';

/**
 * The same bites and the same kisses on every friend's page (src/seat/turns.ts, src/seat/rides/gallop.ts): pages on the real
 * desk, each with its own clock, its own line and its own pace, and no word between them that wasn't there before.
 */
const RIDE = 9;
type What = 'horses' | 'cups' | 'beds' | 'mats' | 'tower';
const ROUND = CAROUSEL.seconds * 1000;

/** Numbers from 0 to 1, the same ones for the same seed. */
function dice(seed: number): () => number {
  let n = Math.imul(seed + 1, 2654435761) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
  };
}

interface Kind {
  /** Milliseconds of its line, one way, now; and of a frame of it. */
  lag: () => number;
  frame: () => number;
  /** When it gets on (ms). */
  comes: number;
}

/** One player's page: what `ParkSeat`, `Friend` and the carousel do with it, and nothing to draw. */
class Page {
  /** This page's own clock is so far off the room's (it began when the page did). */
  readonly zero: number;
  readonly clock: RoomClock;
  readonly heard = new Map<number, { w: StreetPlace; turns: Heard }>();
  readonly gallop = new Gallop(RIDE);
  readonly stir = new Stir();
  readonly ghosts = new Ghosts();
  readonly race = new Race(courseOf(RIDE));
  /** On whose heads the hen was as it came, and who kept it. */
  hens: number[] | null = null;
  kept: number[] = [];
  /** So much of the race this page has told its player of already. */
  private heardOf = 0;
  /** How often their own cup has bubbled over, as this page told them. */
  over = 0;
  private readonly watched = new Watched();
  seat: Together | null = null;
  asked = 0;
  t = 0;
  out = false;
  next = 0;
  last = 0;
  readonly news: { t: number; seat: number; what: News }[] = [];

  constructor(
    readonly id: number,
    readonly kind: Kind,
    roll: () => number,
    private readonly room: () => number,
    private readonly say: (p: Page, m: object) => void,
    private readonly others: () => number,
    private readonly what: What,
  ) {
    this.zero = room() - Math.floor(roll() * 9e6);
    // (What time this device thinks it is: out by a little, and one in eight was set by hand.)
    const out = roll() < 0.125 ? 90_000 * (roll() - 0.5) : 160 * (roll() - 0.5);
    this.clock = new RoomClock((at) => at + this.zero + out);
  }
  own(): number {
    return this.room() - this.zero;
  }
  hears(w: StreetNews): void {
    if (w.t === 'sg') {
      // (As `Mates` does: it asked as the player sat down.)
      this.clock.trip(this.own() - this.asked);
      return this.clock.hear(w.now, this.own());
    }
    if (w.t !== 'st' || !('from' in w) || 'up' in w) return;
    if (w.at !== undefined) this.clock.hear(w.at, this.own());
    const f = this.heard.get(w.from) ?? { w, turns: new Heard() };
    this.heard.set(w.from, { w, turns: f.turns });
    f.turns.hear(w.k, w.s[0], w.at);
  }
  sits(): void {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const page = this;
    const line: Aboard = {
      you: page.id,
      get others() {
        return page.others();
      },
      get sure() {
        return page.clock.heard > heard;
      },
      riders: () =>
        [...page.heard].flatMap(([id, { w, turns }]) => (w.k ? [{ ...riderOf(id, w.k), ...turns.all }] : [])),
      now: () => page.clock.now(page.own()),
      get way() {
        return page.clock.way;
      },
      tell: (k) => page.say(page, { t: 'st', s: [Math.round(page.own()), 0, 0, 0, 0, 0, 6], k }),
    };
    const { heard } = this.clock;
    const round = {
      cups: TEA.seconds * 1000,
      beds: HAUNT.seconds * 1000,
      mats: RACE.seconds * 1000,
      tower: DROP.seconds * 1000,
      horses: ROUND,
    }[this.what];
    this.seat = new Together(RIDE, round, () => line, undefined, undefined, true);
    this.seat.beats = true;
    this.asked = this.own();
    this.say(this, { t: 'sg', a: 'due' });
  }
  /** A frame of it. `press`: they press the button. */
  draws(press: boolean): void {
    const { seat, gallop } = this;
    if (!seat) return;
    const now = this.clock.now(this.own());
    const dt = (this.own() - this.last) / 1000;
    this.last = this.own();
    if (press && seat.state === GONE) this.hands(!this.out);
    seat.frame(now, true, this.own());
    if (seat.state !== GONE) return;
    const t = (now - seat.at) / 1000;
    // (As `ParkSeat.further` does: a little quicker or slower until it is where the others are.)
    const off = t - (this.t + dt);
    this.t = Math.abs(off) > 2.5 ? t : this.t + dt * (1 + Math.min(0.3, Math.max(-0.15, off / 1.2)));
    const { at: left, told } = seat;
    const all = seat.here().map((o) => ({ ...o, look: PLAIN, shirt: '#d8433b' }));
    const a = { all, t: this.t, dt, time: this.t, mine: seat.seat, left, told };
    const riders = this.watched.riders(a, this.what === 'mats' ? SEATS : 12, this.out);
    let drop = false;
    if (this.what === 'tower') {
      // (As `Hens.show` does.)
      if (this.t >= DROP_PHOTO - 0.45 && this.t < DROP_PHOTO + 1.5) {
        const { held } = heldOn(riders, DROP_PHOTO - 1);
        this.hens ??= held;
        this.kept = held;
      }
    } else if (this.what === 'mats') {
      this.race.to(this.t, riders);
      const { done } = this.race.sums;
      for (const o of done.slice(Math.min(this.heardOf, done.length))) {
        if (o.seat !== seat.seat || (o.what !== 'bop' && o.what !== 'home') || o.tick / 60 < this.t - 0.6) continue;
        if (o.what === 'bop') this.over++;
        drop = this.out;
      }
      this.heardOf = done.length;
    } else if (this.what === 'beds')
      this.ghosts.to(this.t, riders, (b) => {
        if (b.by !== seat.seat) return;
        this.over++;
        drop = this.out;
      });
    else if (this.what === 'cups')
      this.stir.to(this.t, riders, (c) => {
        if (c !== cupOf(seat.seat)) return;
        this.over++;
        drop = this.out;
      });
    else gallop.to(this.t, riders, dt, (s, what) => {
      this.news.push({ t: this.t, seat: s, what });
      if (what === 'kiss' ? s >> 1 === seat.seat >> 1 : what === 'crunch' && s === seat.seat) drop = true;
    }, { seat: seat.seat, out: this.out }); // prettier-ignore
    if (!drop) return;
    this.hands(false);
    seat.later(DROPS);
  }
  private hands(out: boolean): void {
    this.out = this.seat!.hands = out;
  }
}

/** A round with so many friends; `press` decides, frame by frame, who presses their button. */
function ride(
  seed: number,
  kinds: readonly Kind[],
  press: (p: Page, roll: () => number) => boolean,
  till: number = CAROUSEL.seconds - 0.5,
  what: What = 'horses',
) {
  const roll = dice(seed);
  const clock = new FakeClock();
  const post: { at: number; n: number; go: () => void }[] = [];
  let n = 0;
  // (What one connection carries comes in the order it was sent.)
  const quick = new Map<string, number>();
  const later = (who: string, ms: number, go: () => void) => {
    const at = Math.max(clock.now() + ms, quick.get(who) ?? 0);
    quick.set(who, at);
    post.push({ at, n: n++, go });
  };
  const pages: Page[] = [];
  const desk = new StreetDesk({ now: () => Math.floor(clock.now()) }, () =>
    pages.map((p) => ({
      id: p.id,
      send: (w: StreetNews) => {
        const line = JSON.stringify(w);
        later(`to ${p.id}`, p.kind.lag(), () => p.hears(JSON.parse(line) as StreetNews));
      },
    })),
  );
  const say = (p: Page, m: object) =>
    later(`from ${p.id}`, p.kind.lag(), () => {
      const c = cleanStreet(JSON.parse(JSON.stringify(m)) as Record<string, unknown>);
      if (c.t !== 'none') desk.message(p.id, c);
    });
  kinds.forEach((k, i) =>
    pages.push(
      new Page(
        i + 1,
        k,
        roll,
        () => clock.now(),
        say,
        () => kinds.length - 1,
        what,
      ),
    ),
  );
  const began = clock.now();
  while (!pages.every((p) => p.t > till)) {
    clock.advance(1);
    expect(clock.now() - began).toBeLessThan(200_000);
    for (const o of post.splice(0).sort((a, b) => a.at - b.at || a.n - b.n))
      if (o.at <= clock.now()) o.go();
      else post.push(o);
    for (const p of pages) {
      if (clock.now() < p.next) continue;
      p.next = clock.now() + p.kind.frame();
      if (!p.seat && clock.now() - began > 500 + p.kind.comes) p.sits();
      p.draws(!!p.seat && press(p, roll));
    }
  }
  return pages;
}

/** Lines and pages as there are: a quick computer, phones at home and on a bus, and one that is hot and slow. */
function mates(seed: number, count: number): Kind[] {
  const roll = dice(seed + 500);
  return Array.from({ length: count }, () => {
    const [line, shaky, pace] = [
      8 + roll() * 110,
      roll() * 25,
      [8.3, 16.7, 16.7, 33, 90][Math.floor(roll() * 5)]!,
    ];
    return {
      lag: () => line + roll() * shaky,
      frame: () => pace * (0.8 + roll() * 0.4),
      comes: roll() * 1500,
    };
  });
}

describe('a turn of somebody’s hands', () => {
  it('counts from the beat after the one it is said in, by the sender’s time and by the room’s', () => {
    const left = 1_700_000_000_123;
    for (let t = 0; t < 3 * BEAT; t += 7) {
      const at = sayable(left + t, left);
      expect(at).toBeGreaterThanOrEqual(left + t);
      expect(at - left - t).toBeLessThanOrEqual(BEAT - SAID.till + SAID.from);
      expect(sayable(at, left)).toBe(at);
      // However far out the sender was, as long as it is less than what is left of the beat on either side.
      for (const out of [-SAID.from, -40, 0, 20, 90, BEAT - SAID.till - 1])
        expect(beatOf(at + out, left)).toBe(beatOf(at, left));
    }
  });

  it('is told before a new one, however soon that comes, once something was taken from their hand', () => {
    const own = new Own();
    expect(own.says(true, 1210, 0, true)).toBe(false);
    expect(own.says(true, 1310, 0, true)).toBe(true);
    own.later(1400, DROPS);
    // They hold the next one out at once: the others hear that the hand was empty first, and then of that.
    const planned = own.turns(true, 1420, 0).map((o) => o.out);
    expect(planned).toEqual([true, false, true]);
    const heard: boolean[] = [];
    for (let t = 1401; t < 4000; t += 11) {
      const now = own.says(true, t, 0, true);
      if (now !== (heard.at(-1) ?? true)) heard.push(now);
      if (heard.length === 1) expect(t).toBeGreaterThanOrEqual(1400 + DROPS);
    }
    expect(heard).toEqual([false, true]);
  });

  it('is put at the time it was said, however long one word was on its way', () => {
    const h = new Heard();
    // (Their clock is 5,000 behind the room's, and their quickest word took 30.)
    h.hear([RIDE, 0, 900, 1, 0], 1000, 6030);
    h.hear([RIDE, 0, 900, 1, 1], 3000, 8400);
    h.hear([RIDE, 0, 900, 1, 0], 4000, 9041);
    expect(h.turns).toEqual([
      { at: 8030, out: true },
      { at: 9030, out: false },
    ]);
    // The next round, or another ride: all of that is over. And no more is kept than anybody needs.
    h.hear([RIDE, 0, 9900, 0, 0], 5000, 10_035);
    expect(h.turns).toEqual([]);
    for (let i = 0; i < 500; i++) h.hear([RIDE, 0, 9900, 1, i % 2], 6000 + i, 11_031 + i);
    expect(h.turns.length).toBeLessThan(60);
    h.hear(undefined, 7000, undefined);
    expect(h.turns).toEqual([]);
    expect(h.since).toBeUndefined();
  });
});

describe('two friends, and more of them', () => {
  /** Everybody plays with their button as they like: now a quick one, now for too long, now both at once. */
  const plays = (p: Page, roll: () => number) => {
    const { aims, neck } = p.gallop.mount(p.seat!.seat);
    const often = (every: number) => roll() < p.kind.frame() / 1000 / every;
    if (!p.out) return often(1.6);
    return aims ? often(0.45) : neck > 0.45 ? often(1.8) : often(6);
  };
  const story = (p: Page) => p.gallop.sums.done.map((o) => `${o.tick} ${o.seat} ${o.what}`);

  it('have the same bites, narrow escapes and kisses on all of their pages, at the same moment of the ride', () => {
    const all = { crunch: 0, kiss: 0, phew: 0 };
    let redone = 0;
    for (let seed = 0; seed < 60; seed++) {
      const pages = ride(seed, mates(seed, 2 + (seed % 3)), plays);
      const [first, ...rest] = pages;
      for (const p of rest) expect(story(p), `round ${seed}, page ${p.id}`).toEqual(story(first!));
      for (const o of first!.gallop.sums.done) all[o.what as keyof typeof all]++;
      redone += pages.reduce((n, p) => n + p.gallop.sums.redone, 0) / pages.length;
      // What a page has told its player of their own horse is what the others saw of it.
      for (const p of pages) {
        const { seat } = p.seat!;
        const told = p.news.filter((o) => o.seat === seat && o.what === 'crunch').length;
        expect(told, `round ${seed}, page ${p.id}`).toBe(
          first!.gallop.sums.done.filter((o) => o.seat === seat && o.what === 'crunch').length,
        );
      }
    }
    // (There was something to disagree about.)
    expect(all.crunch).toBeGreaterThan(40);
    expect(all.kiss).toBeGreaterThan(60);
    expect(all.phew).toBeGreaterThan(20);
    // It is reckoned again now and then, never all the time.
    expect(redone / 60).toBeLessThan(CAROUSEL.seconds * 60);
  });

  it('go on agreeing when somebody floats in half way round, and sits down opposite one of them', () => {
    for (let seed = 0; seed < 20; seed++) {
      const kinds = mates(seed, 3 + (seed % 2));
      const last = kinds.at(-1)!;
      last.comes = 16_000 + seed * 700;
      const pages = ride(seed, kinds, plays);
      const p = pages.at(-1)!;
      const on = (p.seat!.told!.since - p.seat!.at) / 1000;
      expect(on).toBeGreaterThan(8);
      // (What a guest did in their place is over; and a carrot that was out as they came is out before they sit.)
      const since = (q: Page) =>
        q.gallop.sums.done.filter((o) => o.tick / 60 > on + 6).map((o) => `${o.tick} ${o.seat} ${o.what}`);
      for (const q of pages) expect(since(q), `round ${seed}, page ${q.id}`).toEqual(since(pages[0]!));
      expect(since(p).length).toBeGreaterThan(2);
    }
  });

  it('kiss on both pages or on neither, whoever takes the carrot back at the very moment', () => {
    let [kissed, not] = [0, 0];
    for (let n = 0; n < 40; n++) {
      // One holds on; the other lets go a little later each time, across the moment their noses would meet.
      const lets = 9 + 2.2 + n * 0.09;
      const pages = ride(n % 5, mates(n % 5, 2), (p) => {
        const at = p.id === 1 ? [9] : [9, lets];
        const turns = p.news.filter((o) => o.what === 'kiss' || o.what === 'crunch').length;
        return !turns && (p.out ? p.id === 2 && p.t >= lets : p.t >= at[0]! && p.t < 9.3);
      }, lets + 5); // prettier-ignore
      const kisses = pages.map((p) => p.gallop.sums.done.filter((o) => o.what === 'kiss').length);
      expect(kisses[0], `${n}`).toBe(kisses[1]);
      expect(story(pages[0]!)).toEqual(story(pages[1]!));
      if (kisses[0]) kissed++;
      else not++;
    }
    expect(kissed).toBeGreaterThan(4);
    expect(not).toBeGreaterThan(4);
  });
});

describe('friends round one wheel', () => {
  /** Hands on it as soon as it lets them, more or less; and now and then somebody waves instead. */
  const turns = (p: Page, roll: () => number) => {
    const c = p.stir.cup(cupOf(p.seat!.seat));
    const often = (every: number) => roll() < p.kind.frame() / 1000 / every;
    if (p.out) return often(3.5);
    return !bubblesOver(c) && c.ago > OVER + SETTLES * roll() && often(0.5);
  };

  it('have their cup as far round, as full and as often over the rim on all of their pages', () => {
    let over = 0;
    let least = 99;
    for (let seed = 0; seed < 40; seed++) {
      const pages = ride(seed + 900, mates(seed + 900, 2 + (seed % 4)), turns, TEA.seconds - 0.5, 'cups');
      const [first] = pages;
      const story = (p: Page) => [
        ...p.stir.sums.done.map((o) => `${o.tick} ${o.seat} ${o.what}`),
        ...p.stir.sums.now.cups.map((c) => `${c.times} ${c.round.toFixed(6)}`),
      ];
      // (By now it stands: whatever page is a moment ahead of the others has nothing more to show for it.)
      for (const p of pages) {
        expect(story(p), `round ${seed}, page ${p.id}`).toEqual(story(first!));
        // Nobody is told twice, or left out.
        expect(p.over).toBe(
          first!.stir.sums.done.filter((o) => cupOf(o.seat) === cupOf(p.seat!.seat)).length,
        );
      }
      const { times } = first!.stir.cup(0);
      over += times;
      least = Math.min(least, times);
    }
    expect(over).toBeGreaterThan(80);
    expect(least).toBeGreaterThan(0);
  });
});

describe('friends in one bed, and the ghost in its box', () => {
  /** As quick on the cord as they can be; now and then somebody holds on for longer than they need to. */
  const pulls = (p: Page, roll: () => number) => {
    const often = (every: number) => roll() < p.kind.frame() / 1000 / every;
    return p.out ? often(6) : p.t > 5 && often(0.7);
  };

  it('let the same ghosts loose on the same noses on all of their pages, and are told so once', () => {
    let boos = 0;
    let least = 99;
    for (let seed = 0; seed < 40; seed++) {
      const pages = ride(seed + 300, mates(seed + 300, 2 + (seed % 4)), pulls, HAUNT.seconds - 0.5, 'beds');
      const [first] = pages;
      const story = (p: Page) => {
        const { gave, got, count } = p.ghosts.sums.now;
        return [...p.ghosts.sums.done.map((o) => `${o.tick} ${o.seat}`), `${gave}/${got}/${count}`];
      };
      for (const p of pages) {
        expect(story(p), `round ${seed}, page ${p.id}`).toEqual(story(first!));
        expect(p.over, `round ${seed}, page ${p.id}`).toBe(first!.ghosts.gave(p.seat!.seat));
      }
      const { count } = first!.ghosts.sums.now;
      boos += count;
      least = Math.min(least, count);
      // (Nobody is left out of it.)
      for (const p of pages) expect(bedOf(p.seat!.seat)).toBeLessThan(2);
      expect(Math.min(...pages.map((p) => first!.ghosts.got(p.seat!.seat)))).toBeGreaterThan(0);
    }
    expect(boos).toBeGreaterThan(240);
    expect(least).toBeGreaterThan(3);
  });
});

describe('friends on their mats, on the stairs and down the slide', () => {
  /** Bops as often as they can, and leans about as they please. */
  const leans = (p: Page, roll: () => number) => {
    const often = (every: number) => roll() < p.kind.frame() / 1000 / every;
    if (p.t < BOP.till) return p.out ? often(3) : p.t > BOP.from && often(0.8);
    return p.t > RACE.go - 0.5 && often(1.1);
  };

  it('come down in the same order, to the hundredth of a second, with the same bumps, on all of their pages', () => {
    const all: Record<string, number> = {};
    const winners = new Set<number>();
    for (let seed = 0; seed < 40; seed++) {
      const pages = ride(seed + 1300, mates(seed + 1300, 2 + (seed % 4)), leans, RACE.seconds - 0.5, 'mats');
      const [first] = pages;
      const story = (p: Page) => [
        ...p.race.sums.done.map((o) => `${o.tick} ${o.seat} ${o.what}`),
        ...p.race.now.mats.map((m) => `${m.place} ${m.done}`),
        `cat ${p.race.now.cat}`,
      ];
      for (const p of pages) expect(story(p), `round ${seed}, page ${p.id}`).toEqual(story(first!));
      for (const o of first!.race.sums.done) all[o.what] = (all[o.what] ?? 0) + 1;
      winners.add(first!.race.now.mats.findIndex((m) => m.place === 1));
      // A press is a bop, and is told as one.
      for (const p of pages) {
        const bops = first!.race.sums.done.filter((o) => o.what === 'bop' && o.seat === p.seat!.seat).length;
        expect(Math.abs(p.over - bops), `round ${seed}, page ${p.id}`).toBeLessThan(2);
      }
    }
    expect(all.bop).toBeGreaterThan(150);
    expect(all.bump! + all.nudge!).toBeGreaterThan(200);
    expect(all.cat).toBeGreaterThan(60);
    // (Whoever sits down first doesn't win because of it.)
    expect(winners.size).toBeGreaterThan(3);
  });

  it('go on agreeing when somebody comes while the others are out there', () => {
    for (let seed = 0; seed < 14; seed++) {
      const kinds = mates(seed + 1400, 3 + (seed % 2));
      kinds.at(-1)!.comes = 9000 + seed * 1100;
      const pages = ride(seed + 1400, kinds, leans, RACE.seconds - 0.5, 'mats');
      const end = (q: Page) => q.race.now.mats.map((m) => `${m.place} ${m.done}`);
      for (const q of pages) expect(end(q), `round ${seed}, page ${q.id}`).toEqual(end(pages[0]!));
    }
  });
});

describe('friends who put their hands up, or hold on', () => {
  it('get the hen on the same heads on all of their pages, from the moment it comes', () => {
    let [some, all, late] = [0, 0, 0];
    for (let seed = 0; seed < 40; seed++) {
      // (Up and down as they like, and most often just as it falls.)
      const press = (p: Page, roll: () => number) =>
        roll() < (Math.abs(p.t - DROP_PHOTO + 1) < 1.5 ? 1.4 : 0.2) * (p.kind.frame() / 1000);
      const pages = ride(seed + 1500, mates(seed + 1500, 2 + (seed % 4)), press, DROP_PHOTO + 2, 'tower');
      const [first] = pages;
      for (const p of pages) {
        expect(p.kept, `round ${seed}, page ${p.id}`).toEqual(first!.kept);
        if (p.hens!.join() !== p.kept.join()) late++;
      }
      if (first!.kept.length) some++;
      else all++;
      expect(first!.kept.length).toBeLessThan(pages.length);
    }
    expect(some).toBeGreaterThan(15);
    expect(all).toBeGreaterThan(3);
    // (A word that came late puts it right a moment later.)
    expect(late).toBeLessThan(4);
  });
});
