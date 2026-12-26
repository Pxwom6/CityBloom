import { expect } from 'vitest';
import { cleanStreet, DOINGS, StreetDesk, type StreetNews, type StreetPlace } from '../../relay/street';
import { FakeClock } from '../../relay/tests/harness';
import { RoomClock } from '../../src/net/roomClock';
import { CAROUSEL, Gallop, type News } from '../../src/seat/rides/gallop';
import { heldOn } from '../../src/seat/hens';
import { DROP, DROP_PHOTO } from '../../src/seat/rides/drop';
import { Ghosts } from '../../src/seat/rides/ghosts';
import { HAUNT } from '../../src/seat/rides/bedway';
import { courseOf, Race, RACE, SEATS } from '../../src/seat/rides/race';
import { Watched } from '../../src/seat/rides/replay';
import { cupOf, Stir, TEA } from '../../src/seat/rides/stir';
import { PLAIN } from '../../src/look/look';
import { GONE, riderOf, Together, type Aboard } from '../../src/seat/together';
import { DROPS, Heard } from '../../src/seat/turns';

/**
 * The pages of `sameEverywhere.test.ts` (the real desk, each with its own clock, line and pace), with two more things that
 * happen to a page: it is put out of sight for a while, and the computer it is on sleeps.
 */
export const RIDE = 9;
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

export interface Kind {
  /** Milliseconds of its line, one way, now; and of a frame of it. */
  lag: () => number;
  frame: () => number;
  /** When it gets on (ms). */
  comes: number;
  /** Out of sight, by the round's own time (s): from, and till. */
  away?: readonly [number, number];
}

/** One player's page: what `ParkSeat`, `Friend` and the carousel do with it, and nothing to draw. */
export class Page {
  /** This page's own clock is so far off the room's (it began when the page did). */
  zero: number;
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
  /** A word of its own, outside a ride; and the friends' time as it has it. */
  say2(m: object): void {
    this.say(this, m);
  }
  now2(): number {
    return this.clock.now(this.own());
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
  /** As `Mates.unseen` and `Mates.seen` do: an empty seat for the others, and the word said again. */
  hidden = false;
  hides(yes: boolean): void {
    if (yes === this.hidden) return;
    this.hidden = yes;
    if (yes) this.say(this, { t: 'st', s: [Math.round(this.own()), 0, 0, 0, 0, 0, DOINGS.indexOf('away')] });
    else this.seat!.fresh();
  }
  /** So long this page's own clock stood still, and the time of day did not (ms): its computer slept. */
  sleeps(ms: number): void {
    this.zero += ms;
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
export function ride(
  seed: number,
  kinds: readonly Kind[],
  press: (p: Page, roll: () => number) => boolean,
  till: number = CAROUSEL.seconds - 0.5,
  what: What = 'horses',
  /** What there was before they sat down. */
  before?: (pages: readonly Page[], pass: (ms: number) => void) => void,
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
  const arrives = () => {
    for (const o of post.splice(0).sort((a, b) => a.at - b.at || a.n - b.n))
      if (o.at <= clock.now()) o.go();
      else post.push(o);
  };
  before?.(pages, (ms) => {
    for (let k = 0; k < ms; k += 5) {
      clock.advance(5);
      arrives();
    }
  });
  const began = clock.now();
  while (!pages.every((p) => p.t > till)) {
    clock.advance(1);
    expect(clock.now() - began).toBeLessThan(200_000);
    arrives();
    for (const p of pages) {
      const { away } = p.kind;
      if (away && p.seat?.state === GONE) {
        const t = (p.clock.now(p.own()) - p.seat.at) / 1000;
        p.hides(t >= away[0] && t < away[1]);
        if (p.hidden) continue;
      }
      if (clock.now() < p.next) continue;
      p.next = clock.now() + p.kind.frame();
      if (!p.seat && clock.now() - began > 500 + p.kind.comes) p.sits();
      p.draws(!!p.seat && press(p, roll));
    }
  }
  return pages;
}

/** Lines and pages as there are: a quick computer, phones at home and on a bus, and one that is hot and slow. */
export function mates(seed: number, count: number): Kind[] {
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

