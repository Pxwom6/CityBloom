import { ALONG, type StreetPlace } from '../../../relay/street';
import type { OwnCar } from '../cars';
import { isGarageKind, VEHICLES } from '../garage';
import type { Lift, Offer } from '../parts';
import type { Street } from '../street';
import { JOBS, type Thrown } from '../jobs/types';
import type { CarModel } from '../toys';
import type { Friend } from './friend';
import type { Mates } from './mates';
import { toSample, type Pose } from './track';

/**
 * Two in one car (docs/plans/two-in-a-car.md). As on the coasters (`src/seat/together.ts`) nobody runs it: every page says
 * where its own player sits, and works out each frame from what the others say who sits in which car. So nobody can be
 * left in a car that is gone, and whoever comes later sees what everybody else sees.
 */

/** How near a car's side one stands to be asked in (m), how fast it may roll meanwhile (m/s), and on what other floor. */
const NEAR = { away: 3.5, speed: 3, floor: 2.5 };
/** What is said from a seat is said again this often, for a page or a room that hasn't it (ms); and what they wear. */
const AGAIN = 4000;
const LOOK = 30_000;
/** The least between two words from a seat, and between two of the driver's job (ms; `STREET_LIMITS.rate`). */
const APART = { word: 130, job: 250, slow: 1000, same: 1500 };
/** For how long after a throw every word says to whom it was (ms), in case one of them is lost on the way. */
const THROWN = 3000;
/** A line that drops holds them in the seat for so long (ms). */
const HOLDS = 6000;
/** This far from whoever drove them there, they are no longer at the same fire (m). */
const FIRE = { far: 70, job: JOBS.indexOf('fire') };

/** One who is along with this player, or with the same driver as they are. */
export interface Fellow {
  id: number;
  /** Which place in the car; -1: out at the fire. */
  seat: number;
  /** Their hose: none (0), into the air (1), on a flame (its place and two). */
  hose: number;
  at: Readonly<Pose>;
}

export class Along implements Lift {
  /** Whose car they sit in, and in which place. */
  private in_: { id: number; name: string; seat: number } | null = null;
  /** Whom they are out at a fire with. */
  private by: number | null = null;
  private throws = 0;
  /** To whom the last of them were (`StreetPlace.o`), and when the last one was. */
  private readonly out: number[] = [];
  private outAt = -Infinity;
  private waves = 0;
  /** This player's own hose, as `Fellow.hose`. */
  private hose_ = 0;
  /** Since when nothing is heard from the driver because the line is down (page clock, ms). */
  private lost: number | null = null;
  private sent: { key: string; at: number; look: string } | null = null;
  private lookAt = -Infinity;
  /** The driver's car has been moved on this frame already (`ride`). */
  private moved: Friend | null = null;
  /** The job the driver's page tells of, as last sent, and when. */
  private job: { key: string; at: number } | null = null;
  /** Who sits in the player's own car, and how often each of them has thrown something. */
  private readonly aboard = new Map<number, { seat: number; throws: number }>();
  private thrown: Thrown[] = [];

  constructor(private readonly m: Mates) {}

  private get street(): Street | null {
    return this.m.g.street;
  }
  private friend(id: number | undefined): Friend | null {
    return (id !== undefined && this.m.friends.get(id)) || null;
  }

  // ------------------------------------------------------------------ in somebody's car

  get car(): OwnCar | null {
    return this.friend(this.in_?.id)?.car ?? null;
  }
  get seat(): number {
    return this.in_?.seat ?? 0;
  }
  /** Whose car this player sits in; null: nobody's. */
  get driver(): number | null {
    return this.in_?.id ?? null;
  }
  /** Whom they are along with, in the car or at a fire. */
  get with(): number | null {
    return this.driver ?? this.by;
  }

  /** A friend's car right beside them that all but stands, with a place in it. */
  offer(): Offer | null {
    const { m, street: s } = this;
    if (!s || s.car || s.guest || !m.line.you || m.playing) return null;
    const { x, y, z } = s.self;
    let best: Offer | null = null;
    for (const [id, f] of m.friends) {
      const { car, at } = f;
      if (!car || !at || !drives(f) || f.inside || f.away || m.hides(id)) continue;
      if (Math.abs(at.speed) > NEAR.speed || Math.abs(at.y - y) > NEAR.floor) continue;
      const away = besides(car, at, x, z);
      if (away > (best?.away ?? NEAR.away) || this.free(id, car) === null) continue;
      best = {
        ...{ label: `Ride with ${m.name(id)}`, note: called(car.model), away },
        go: () => this.hopIn(id),
      };
    }
    return best;
  }

  /** The first of its places nobody has; null: it is full (or has none). */
  private free(driver: number, car: OwnCar): number | null {
    const taken = new Set(this.others(driver).map((o) => o.seat));
    const n = car.places.findIndex((_, k) => !taken.has(k));
    return n < 0 || n >= ALONG.seats ? null : n;
  }
  /** Everybody else in this one's car. */
  private others(driver: number): { id: number; seat: number }[] {
    return [...this.m.friends.values()].flatMap((f) =>
      f.rides === driver && f.id !== driver ? [{ id: f.id, seat: f.along![1] }] : [],
    );
  }

  hopIn(id: number): void {
    const { m, street: s } = this;
    const f = this.friend(id);
    const seat = f?.car ? this.free(id, f.car) : null;
    if (!s || !f || seat === null || this.in_) return;
    this.in_ = { id, name: m.name(id), seat };
    this.by = this.lost = null;
    this.hose_ = 0;
    s.along(this);
    // (They were in the air, or on their way through a door.)
    if (s.guest !== this) return void (this.in_ = null);
    this.fresh();
    s.say(`Along with ${this.in_.name}`);
  }

  ride(dt: number): Readonly<Pose> | null {
    const { m } = this;
    const { in_ } = this;
    const f = this.friend(in_?.id);
    if (!in_) return null;
    f?.show(performance.now(), dt, null, m.g.lessMotion);
    this.moved = f;
    const why = this.ends(f, in_.name);
    if (why === null) return f!.at;
    this.street?.say(why);
    // At a fire they get out together, and are still along: with a hose each.
    const out = !!f?.at && !f.inside && !f.away && this.lost === null && !drives(f);
    if (out && this.kind === FIRE.job) this.by = in_.id;
    else if (this.lost !== null) m.forget(in_.id);
    this.in_ = null;
    return null;
  }

  /** Why there is no riding on, in a few words; null: on they go. */
  private ends(f: Friend | null, name: string): string | null {
    const { m } = this;
    const { in_ } = this;
    if (!f?.at) {
      const here = m.line.others().some((p) => p.id === in_!.id);
      return here ? `${name} has gone up to the city` : `${name} has gone`;
    }
    if (this.lostLong) return 'You’re not connected just now.';
    if (f.away) return `${name} is away for a moment`;
    if (f.inside) return `${name} has gone in somewhere`;
    if (!drives(f)) return `${name} hopped out`;
    // Two in one seat: the lower number keeps it.
    const { you } = m.line;
    const car = f.car!;
    const clash = this.others(in_!.id).some((o) => o.seat === in_!.seat && o.id < you);
    if (!clash && car.places[in_!.seat]) return null;
    const seat = this.free(in_!.id, car);
    if (seat === null) return car.places.length ? 'It’s full!' : 'There’s only one seat in this one!';
    in_!.seat = seat;
    return null;
  }

  private get lostLong(): boolean {
    return this.lost !== null && performance.now() - this.lost > HOLDS;
  }

  toot(): void {
    const { m, street: s } = this;
    m.teller.beep();
    s?.sounds.play('hornSqueeze');
  }
  wave(): void {
    this.waves++;
  }
  /**
   * Something out of the window, to somebody who stood near enough on this page: the driver's page, where the car is a
   * moment further on, goes by that and not by where it is itself when it hears of it (`Delivery.caught`).
   */
  threw({ id, great }: Thrown): void {
    this.throws++;
    this.outAt = performance.now();
    this.out.push(id * 2 + +great);
    if (this.out.length > ALONG.thrown) this.out.shift();
  }

  over(): void {
    this.in_ = this.lost = null;
    this.moved = null;
    if (this.by === null) this.tellParts(null);
    this.m.teller.fresh();
    this.m.g.notify();
  }

  // ------------------------------------------------------------------ what is said

  /** Everything is said anew: somebody has come, or the line has. */
  fresh(): void {
    this.sent = this.job = null;
    this.lookAt = -Infinity;
  }

  /** From a seat it is this that says where they are. False: they are on their feet, or at their own wheel. */
  say(s: Street, now: number): boolean {
    const { in_, m } = this;
    if (!in_) return false;
    const w = m.worn(s);
    const look = JSON.stringify(w);
    const b = m.teller.toots;
    const key = [in_.id, in_.seat, this.throws, this.waves, b].join('/');
    const { sent } = this;
    const news = key !== sent?.key || look !== sent.look;
    if (sent && now - sent.at < (news ? APART.word : AGAIN)) return true;
    const wears = look !== sent?.look || now - this.lookAt > LOOK;
    if (wears) this.lookAt = now;
    this.sent = { key, at: now, look };
    this.words++;
    m.tellAll({
      ...{ t: 'st', s: toSample({ ...s.self, speed: 0, doing: 'inside' }, now) },
      a: [in_.id, in_.seat, this.throws, 0],
      ...(now - this.outAt < THROWN ? { o: [...this.out] } : {}),
      ...(this.waves ? { h: this.waves } : {}),
      ...(b ? { b } : {}),
      ...(wears ? { w } : {}),
    });
    return true;
  }
  /** Words so far (tests, and the network budget). */
  words = 0;

  /** With a word of their own on foot, or at the wheel: whom they are at a fire with, and their job for whoever rides. */
  more(now: number): Pick<StreetPlace, 'a' | 'j'> {
    const j = this.due(now);
    return {
      ...(this.by !== null ? { a: [this.by, -1, this.throws, this.hose_] } : {}),
      ...(j ? { j } : {}),
    };
  }
  /** It has gone. */
  told({ j }: Pick<StreetPlace, 'j'>, now: number): void {
    if (j) this.job = { key: keyOf(j), at: now };
  }

  /** The player's job, where it is news to whoever is along with them. */
  private due(now: number): number[] | null {
    const { job, m } = this;
    if (![...m.friends.values()].some((f) => f.along?.[0] === m.line.you)) return (this.job = null);
    const j = this.street?.parts.map((p) => p.tells?.()).find((w) => !!w) ?? [];
    if (!job) return j;
    const since = now - job.at;
    if (since < (m.teller.slow ? APART.slow : APART.job)) return null;
    return since > APART.same || keyOf(j) !== job.key ? j : null;
  }

  // ------------------------------------------------------------------ what is heard

  /** A word of a friend's: the driver's job is in some of them. */
  hear(f: Friend, w: StreetPlace): void {
    if (f.id !== this.with) return;
    this.lost = null;
    if (w.j) this.tellParts(w.j);
  }
  private kind = -1;
  private tellParts(j: readonly number[] | null): void {
    this.kind = j?.[0] ?? -1;
    for (const p of this.street?.parts ?? []) p.hears?.(j);
  }

  /**
   * The line went: whoever drives them, or came to a fire with them, is still thought to be there, for a while. And a
   * room forgets whoever's line goes: they say everything again once there is one.
   */
  dropped(): number | null {
    if (this.with !== null) this.lost ??= performance.now();
    this.fresh();
    return this.with;
  }

  /** Whatever they were along at is over: they have gone up, or are off by themselves. */
  leaves(): void {
    if (this.by === null) return;
    if (this.lost !== null) this.m.forget(this.by);
    this.by = this.lost = null;
    this.hose_ = 0;
    this.tellParts(null);
    this.m.teller.fresh();
  }

  /** This player's hose, for the others to see and the driver's page to go by. */
  set hose(n: number) {
    if (n === this.hose_ || this.by === null) return;
    this.hose_ = Math.min(ALONG.hose, n);
    this.m.teller.nudge();
  }

  /** What was thrown out of the player's own car since last asked. */
  takeThrows(): Thrown[] {
    return this.thrown.splice(0);
  }

  /** Who is along with this player, or with the same driver as they are; and that driver, at a fire. */
  get fellows(): Fellow[] {
    const { m } = this;
    const lead = this.with ?? m.line.you;
    return [...m.friends.values()].flatMap((f): Fellow[] => {
      const a = f.along;
      if (!f.at || a?.[0] !== lead) return [];
      return [{ id: f.id, seat: a[1], hose: a[3], at: f.at }];
    });
  }
  /** Does somebody sit in the player's own car? (On a delivery the throwing is theirs.) */
  get full(): boolean {
    return this.aboard.size > 0;
  }
  /** Where whoever drove them here stands now. */
  get lead(): Readonly<Pose> | null {
    return this.friend(this.with ?? undefined)?.at ?? null;
  }

  // ------------------------------------------------------------------ a frame

  /** Has this one's car been moved on this frame, by whoever rides in it? */
  shown(f: Friend): boolean {
    return this.moved === f;
  }

  /** Once the friends are where they are: everybody who sits in a car is put into it. */
  frame(dt: number): void {
    const { m, street: s } = this;
    const still = m.g.lessMotion;
    this.moved = null;
    const { you } = m.line;
    const taken = new Set<string>();
    if (this.in_) taken.add(`${this.in_.id}/${this.in_.seat}`);
    for (const f of [...m.friends.values()].sort((p, q) => p.id - q.id)) {
      const { rides } = f;
      const seat = f.along?.[1] ?? 0;
      const key = `${rides}/${seat}`;
      const car = rides === null || !f.inside || taken.has(key) ? null : this.carOf(rides);
      f.sitIn(car, seat, dt, still);
      if (car) taken.add(key);
    }
    this.watch(you);
    if (this.by !== null && this.apart(s)) this.leaves();
  }

  /** The car this one drives, if it is there to be sat in. */
  private carOf(id: number): OwnCar | null {
    const { m, street: s } = this;
    if (id === m.line.you) return s?.car ?? null;
    const f = this.friend(id);
    return f?.at && !f.inside && !f.away ? f.car : null;
  }

  /** Out at a fire with somebody: until they have gone off, or this player has. */
  private apart(s: Street | null): boolean {
    const f = this.friend(this.by!);
    if (!s || !f?.at || f.away || s.car || this.kind !== FIRE.job || this.lostLong) return true;
    return Math.hypot(f.at.x - s.self.x, f.at.z - s.self.z) > FIRE.far;
  }

  /** Who gets into the player's own car, who gets out, and what they throw. */
  private watch(you: number): void {
    const { m, aboard, street: s } = this;
    const mine = s?.car ? this.others(you) : [];
    for (const id of [...aboard.keys()])
      if (!mine.some((o) => o.id === id)) {
        aboard.delete(id);
        if (s?.car && m.friends.has(id)) this.says(s, `${m.name(id)} hopped out`);
      }
    for (const { id, seat } of mine) {
      const f = this.friend(id)!;
      const throws = f.along![2];
      const was = aboard.get(id);
      if (!was) this.says(s!, `${m.name(id)} hopped in!`);
      else if (throws > was.throws)
        for (const n of f.thrown.slice(was.throws - throws))
          this.thrown.push({ id: n >> 1, great: n % 2 > 0 });
      aboard.set(id, { seat, throws });
    }
    this.thrown.splice(0, this.thrown.length - ALONG.thrown * ALONG.seats);
  }
  private says(s: Street, words: string): void {
    s.say(words);
    s.sounds.play('carShut');
  }

  // ------------------------------------------------------------------ for the names over them, and the panel

  /** Where somebody who rides along is just now, and how many sit before them; null: they are in no car on show. */
  spot(f: Friend): { at: Readonly<Pose>; tall: number; nth: number; mine: boolean } | null {
    const { rides } = f;
    const { m } = this;
    if (rides === null) return null;
    const { you } = m.line;
    const s = this.street;
    const d = rides === you ? null : this.friend(rides);
    const at = d ? d.at : rides === you && s?.car ? { ...s.self, doing: 'drive' as const } : null;
    if (!at) return null;
    const nth = 1 + this.others(rides).filter((o) => o.seat < f.along![1]).length;
    const mine = rides === you || rides === this.driver;
    return { at, tall: d?.tall ?? 2.4, nth, mine };
  }

  /** "in Sam’s car", "in your car", for the panel and the name. */
  whose(f: Friend): string | null {
    const { rides } = f;
    if (f.id === this.driver) return 'at the wheel beside you';
    if (rides === null) return null;
    return rides === this.m.line.you ? 'in your car' : `in ${this.m.name(rides)}’s car`;
  }

  /** Who sits in the same car as this player: they need no name over them. */
  get beside(): number[] {
    const { driver, m } = this;
    const lead = driver ?? m.line.you;
    return [...(driver === null ? [] : [driver]), ...this.others(lead).map((o) => o.id)];
  }

  /** For tests and tools. */
  report() {
    const { in_, by } = this;
    return {
      ...{ driver: in_?.id ?? null, seat: in_?.seat ?? null, fire: by, words: this.words },
      aboard: [...this.aboard].map(([id, o]) => ({ id, seat: o.seat })),
      full: this.full,
    };
  }
}

/** At the wheel, by what they last said of themselves (what they look like may come a moment later). */
const drives = (f: Friend): boolean => !!f.car && f.at?.doing === 'drive';

/** What the four everyday cars are called; the garage's have names of their own. */
const EVERYDAY = { sedan: 'Car', hatch: 'Little car', van: 'Van', truck: 'Lorry' } as const;
const called = (m: CarModel): string => (isGarageKind(m) ? VEHICLES[m].name : EVERYDAY[m]);

/** How far (x, z) is from a car's sides, where it is shown (m). */
function besides(car: OwnCar, at: Readonly<Pose>, x: number, z: number): number {
  const { half, wide } = car.body.size;
  const [c, s] = [Math.cos(at.heading), Math.sin(at.heading)];
  const [dx, dz] = [x - at.x, z - at.z];
  return Math.hypot(
    Math.max(0, Math.abs(dx * c + dz * s) - half),
    Math.max(0, Math.abs(dz * c - dx * s) - wide),
  );
}

/** A job's words without how long is left, which every page counts for itself. */
const keyOf = (j: readonly number[]): string => j.map((n, k) => (k === 2 ? 0 : n)).join('/');
