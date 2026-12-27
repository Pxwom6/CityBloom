import { Group, Vector3 } from 'three';
import { expect, vi } from 'vitest';
import { cleanStreet, StreetDesk, type StreetNews } from '../../relay/street';
import { FakeClock } from '../../relay/tests/harness';
import type { Game } from '../../src/game';
import { StreetBox, type StreetLine } from '../../src/net/streetLine';
import { CAROUSEL, Gallop, type News } from '../../src/seat/rides/gallop';
import { heldOn } from '../../src/seat/hens';
import { DROP, DROP_PHOTO } from '../../src/seat/rides/drop';
import { Ghosts } from '../../src/seat/rides/ghosts';
import { HAUNT } from '../../src/seat/rides/bedway';
import { courseOf, Race, RACE, SEATS } from '../../src/seat/rides/race';
import { Watched } from '../../src/seat/rides/replay';
import { cupOf, Stir, TEA } from '../../src/seat/rides/stir';
import { CARS, Dodge, DODGE, HATS_LATE } from '../../src/seat/rides/bump';
import { PLAIN } from '../../src/look/look';
import { GONE, Together } from '../../src/seat/together';
import { DROPS } from '../../src/seat/turns';
import { Mates } from '../../src/street/mates/mates';

/**
 * Friends' pages on the room's own desk, as in `sameEverywhere.test.ts`, each with its own clock, line and pace; but here
 * what hears and tells is `Mates` itself, with its `Friend`s and its `StreetBox`, for what is looked at is what happens to a
 * page: it is put out of sight for a while, it is closed, or the computer it is on sleeps.
 */
export const RIDE = 9;
type What = 'horses' | 'cups' | 'beds' | 'mats' | 'tower' | 'cars';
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
  /** Their page's clock goes this much slower than the room's (of 1). */
  slow?: number;
}

/** As much of a page's own elements as names over somebody use. */
const element = () => {
  const el = {
    ...{ className: '', textContent: '', hidden: false, offsetWidth: 96, children: [] as unknown[] },
    dataset: {} as Record<string, string>,
    style: { setProperty() {}, display: '', transform: '' },
    appendChild: (c: unknown) => el.children.push(c),
    insertBefore: (c: unknown) => el.children.push(c),
    remove() {},
  };
  return el;
};

/** Whose page it is that runs just now: there is one `performance`, one `document` and one `window` for all of them. */
let runs: Page | null = null;
const real = { now: performance.now.bind(performance), date: Date.now.bind(Date) };
/** Every page has its own time, and its own ears for what the browser tells it. */
export function browser(): void {
  vi.spyOn(performance, 'now').mockImplementation(() => runs?.own() ?? real.now());
  vi.spyOn(Date, 'now').mockImplementation(() => runs?.wall() ?? real.date());
  const ears = {
    addEventListener: (what: string, ear: () => void) => runs!.ears.set(what, ear),
    removeEventListener: (what: string) => runs!.ears.delete(what),
  };
  vi.stubGlobal('window', ears);
  vi.stubGlobal('document', {
    ...ears,
    createElement: element,
    body: element(),
    get visibilityState() {
      return runs?.hidden ? 'hidden' : 'visible';
    },
  });
}

/** What the ride they are on is on the map; and another they were on before. */
const THING = {
  cups: 'teacups',
  beds: 'haunted',
  mats: 'slide',
  tower: 'tower',
  horses: 'carousel',
  cars: 'dodgems',
} as const;

/** One player's page: what `ParkSeat` and the carousel do with it, and nothing to draw. */
export class Page {
  /** This page's own clock is so far off the room's (it began when the page did), and the device's own time by so much. */
  private zero: number;
  private readonly out_: number;
  readonly box: StreetBox;
  readonly mates: Mates;
  readonly ears = new Map<string, () => void>();
  /** The room has them on its list. */
  online = true;
  readonly gallop = new Gallop(RIDE);
  readonly stir = new Stir();
  readonly ghosts = new Ghosts();
  readonly race = new Race(courseOf(RIDE));
  readonly dodge = new Dodge();
  /** The dodgems: what their thumb does at a moment of the round. */
  thumb: (p: Page) => number = () => 0;
  /** Whose hats each car was seen with, a little late (`HATS_LATE`), at the end of every tenth. */
  readonly shown = new Map<number, string>();
  /** On whose heads the hen was as it came, and who kept it. */
  hens: number[] | null = null;
  kept: number[] = [];
  /** So much of the race this page has told its player of already. */
  private heardOf = 0;
  /** How often their own cup has bubbled over, as this page told them. */
  over = 0;
  private readonly watched = new Watched();
  seat: Together | null = null;
  rounds = 0;
  t = 0;
  out = false;
  next = 0;
  last = 0;
  hidden = false;
  /** Who hopped in and who got off, as this page says it. */
  readonly said: string[] = [];
  readonly news: { t: number; seat: number; what: News }[] = [];

  constructor(
    readonly id: number,
    readonly kind: Kind,
    roll: () => number,
    private readonly room: () => number,
    private readonly say: (p: Page, m: object) => void,
    private readonly others: () => readonly Page[],
    private readonly what: What,
  ) {
    this.zero = room() - Math.floor(roll() * 9e6);
    // (What time this device thinks it is: out by a little, and one in eight was set by hand.)
    this.out_ = roll() < 0.125 ? 90_000 * (roll() - 0.5) : 160 * (roll() - 0.5);
    this.box = new StreetBox();
    this.mates = this.does(() => new Mates(this.game(), this.line()));
  }
  /** As this page: by its clock, and with its ears. */
  does<T>(what: () => T): T {
    const was = runs;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    runs = this;
    try {
      return what();
    } finally {
      runs = was;
    }
  }
  own(): number {
    return (this.room() - this.zero) * (1 - (this.kind.slow ?? 0));
  }
  wall(): number {
    return this.room() + this.out_;
  }
  /** The friends' time as this page has it. */
  now(): number {
    return this.does(() => this.box.clock.now());
  }

  /** The city that is open here: a park with this ride in it, and nobody in the street. */
  private game(): Game {
    const things = new Map([
      [RIDE, { id: RIDE, kind: THING[this.what] }],
      [RIDE + 1, { id: RIDE + 1, kind: 'slide' }],
    ]);
    const nothing = () => {};
    return {
      ...{ street: null, seat: null, photo: null, lessMotion: false, settings: { shadows: true } },
      world: { park: { things }, ground: { h: () => 0 }, net: { segHash: { queryPoint: () => [] } } },
      renderer: {
        ...{ scene: new Group(), lampsToo: new Set(), canvas: { ...element(), parentElement: element() } },
        ...{ life: { park: { picture: null, busy: null } }, calm: { soft: false } },
        ...{ camera: { position: new Vector3(0, 500, 0) }, traffic: { flow: { strangers: [] } } },
        home: { deep: () => 0 },
      },
      ...{ notify: nothing, drawNow: nothing },
    } as unknown as Game;
  }
  private line(): StreetLine {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const page = this;
    return {
      ...{ kind: 'room', box: this.box, color: this.id, comings: 0 },
      get you() {
        return page.online ? page.id : 0;
      },
      others: () => page.others().map((p) => ({ id: p.id, name: `Friend ${p.id}`, color: p.id })),
      eye: () => null,
      send: (m) => page.say(page, m),
      cheer: () => false,
    };
  }

  /** A word of its own, outside a ride. */
  tells(m: object): void {
    this.say(this, m);
  }
  hears(w: StreetNews): void {
    this.does(() => this.box.hear(w));
  }
  sits(): void {
    const round = {
      cups: TEA.seconds * 1000,
      beds: HAUNT.seconds * 1000,
      mats: RACE.seconds * 1000,
      tower: DROP.seconds * 1000,
      cars: DODGE.seconds * 1000,
      horses: ROUND,
    }[this.what];
    this.does(() => {
      const says = (id: number, came: boolean) => this.said.push(`${id} ${came ? 'came' : 'left'}`);
      this.seat = new Together(RIDE, round, () => this.mates.aboard, says, undefined, true);
      this.seat.beats = true;
      if (this.what === 'cars') this.seat.drive = this.dodge.driven;
      this.mates.sit({ x: 0, y: 0, z: 0, heading: 0 }, this.seat);
    });
  }
  /** "Again!", with the photo before them. */
  again(): void {
    this.does(() => this.seat!.again(this.box.clock.now()));
  }
  /** "Get off". */
  getsOff(): void {
    this.seat = null;
    this.does(() => this.mates.sit(null));
  }
  /** Out of sight, or in it again: the browser tells the page so, and draws nothing of it meanwhile. */
  hides(yes: boolean): void {
    if (yes === this.hidden) return;
    this.hidden = yes;
    this.does(() => this.ears.get('visibilitychange')!());
  }
  /** Closed, as the browser does it: this page has a moment for a last word. */
  closes(): void {
    this.does(() => this.ears.get('pagehide')!());
    this.hidden = true;
  }
  /** So long this page's own clock stood still, and the time of day did not (ms): its computer slept. */
  sleeps(ms: number): void {
    this.zero += ms;
  }
  /** Its line is gone, as `RoomSession` tells the street. */
  cut(): void {
    this.does(() => this.box.hear({ t: 'gone' }));
  }
  /** A frame of it. `press`: they press the button. */
  draws(press: boolean): void {
    this.does(() => {
      this.mates.frame(this.kind.frame() / 1000);
      this.rides(press);
    });
  }
  private rides(press: boolean): void {
    const { seat, gallop } = this;
    if (!seat) return;
    const now = this.box.clock.now();
    const dt = (this.own() - this.last) / 1000;
    this.last = this.own();
    if (press && seat.state === GONE) this.hands(!this.out);
    // (As `ParkSeat.stay` does, and every ride once its time is back at the start.)
    if (seat.frame(now, true, this.own())) {
      this.t = seat.here().length ? Math.max(0, now - seat.at) / 1000 : 0;
      this.hands(false);
      if (this.rounds++) {
        for (const o of [this.gallop, this.stir, this.ghosts, this.race, this.watched, this.dodge]) o.again();
        this.heardOf = 0;
      }
    }
    if (seat.state !== GONE) return;
    const t = (now - seat.at) / 1000;
    // (As `ParkSeat.further` does: a little quicker or slower until it is where the others are.)
    const off = t - (this.t + dt);
    this.t = Math.abs(off) > 2.5 ? t : this.t + dt * (1 + Math.min(0.3, Math.max(-0.15, off / 1.2)));
    const { at: left, told } = seat;
    // (Home, and the photo.)
    if (this.t >= seat.round / 1000) {
      this.t = 0;
      return seat.back();
    }
    const all = seat.here().map((o) => ({ ...o, look: PLAIN, shirt: '#d8433b' }));
    if (this.what === 'cars') {
      this.dodge.play(this.t, all, left, seat.seat, this.thumb(this));
      const { bump } = this.dodge;
      const piles = Array.from({ length: CARS }, (_, i) => bump.pile(i, HATS_LATE).join(' '));
      this.shown.set(Math.floor(bump.n / 4), piles.join('/'));
      return;
    }
    const a = { all, t: this.t, dt, time: this.t, mine: seat.seat, left, told };
    const riders = this.watched.riders(a, this.what === 'mats' ? SEATS : 12, this.out);
    let drop = false;
    if (this.what === 'tower') {
      // (As `Hens.show` does.)
      if (this.t >= DROP_PHOTO - 0.45 && this.t < DROP_PHOTO + 1.5) {
        for (const s of riders.keys()) if (s !== seat.seat && !all.some((o) => o.seat === s)) riders.delete(s);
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

/** A city with so many friends in it, and what their pages say to each other. */
export function city(seed: number, kinds: readonly Kind[], what: What) {
  browser();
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
  const there = () => pages.filter((p) => p.online);
  const desk = new StreetDesk({ now: () => Math.floor(clock.now()) }, () =>
    there().map((p) => ({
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
      if (c.t !== 'none' && p.online) desk.message(p.id, c);
    });
  kinds.forEach((k, i) =>
    pages.push(
      new Page(
        i + 1,
        k,
        roll,
        () => clock.now(),
        say,
        () => there().filter((p) => p.id !== i + 1),
        what,
      ),
    ),
  );
  const step = (ms: number) => {
    clock.advance(ms);
    for (const o of post.splice(0).sort((a, b) => a.at - b.at || a.n - b.n))
      if (o.at <= clock.now()) o.go();
      else post.push(o);
  };
  /** Every page that is due for one draws a frame. */
  const draw = (press: (p: Page) => boolean = () => false) => {
    for (const p of pages) {
      const { away } = p.kind;
      if (away && p.seat?.state === GONE) {
        const t = (p.now() - p.seat.at) / 1000;
        p.hides(t >= away[0] && t < away[1]);
      }
      if (p.hidden || clock.now() < p.next) continue;
      p.next = clock.now() + p.kind.frame();
      p.draws(!!p.seat && press(p));
    }
  };
  return {
    ...{ pages, roll, clock, step, draw },
    /** So long nothing happens but what they say. */
    pass(ms: number, every = 5): void {
      for (let k = 0; k < ms; k += every) step(every);
    },
    /** So long they all sit there and look, or until something is so. */
    waits(ms: number, is: () => boolean = () => false): boolean {
      for (let k = 0; k < ms; k++) {
        if (is()) return true;
        step(1);
        draw();
      }
      return is();
    },
    /** The room has no line to them any more. */
    drops(p: Page): void {
      p.online = false;
      desk.left(p.id);
    },
    /** And has one again: that page was told as it went (`RoomSession`), and hears now who is where (`Room`). */
    returns(p: Page): void {
      p.online = true;
      desk.came(p.id);
    },
  };
}

/** A round with so many friends; `press` decides, frame by frame, who presses their button. */
export function ride(
  seed: number,
  kinds: readonly Kind[],
  press: (p: Page, roll: () => number) => boolean,
  till: number = CAROUSEL.seconds - 0.5,
  what: What = 'horses',
  /** What there was before they sat down. */
  before?: (pages: readonly Page[], pass: (ms: number, every?: number) => void) => void,
) {
  const c = city(seed, kinds, what);
  before?.(c.pages, c.pass);
  const began = c.clock.now();
  while (!c.pages.every((p) => p.t > till)) {
    c.step(1);
    const t = c.clock.now() - began;
    expect(t).toBeLessThan(200_000);
    for (const p of c.pages) if (!p.seat && t > 500 + p.kind.comes) p.sits();
    c.draw((p) => press(p, c.roll));
  }
  return c.pages;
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
