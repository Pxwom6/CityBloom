/**
 * Friends down in the street of one city (docs/plans/street-mates.md): where each of them is, passed on to the others,
 * and the game they play. It is presence, not commands: nothing here is ordered, written down or known to the sim, and
 * a room whose players all stay above never makes a desk. A shared city has one (`relay/room.ts`), and in a region each
 * city somebody is visiting has one (`relay/region.ts`).
 *
 * What a page sends is not to be trusted: every number is cleaned, whatever makes no sense is dropped (never worth a
 * connection: a fault in the street mustn't cost a friend the city), and rates are capped by player and by room.
 */
import { MAP_SIZE } from '../src/data/world';
import { TokenBucket } from './limits';
import {
  GAME,
  GAME_KINDS,
  gameAct,
  gameBack,
  gameDue,
  gameLost,
  gameMoved,
  gameTick,
  makeGame,
  type GameAct,
  type GameRoom,
  type StreetGame,
} from './streetGame';

/**
 * (`inside`: behind the door of a building there. What follows is only done in a room; `away`: their page isn't in front
 * of them. New ones go at the end: they are sent as places in this.)
 */
export const DOINGS = [
  ...(['stand', 'walk', 'run', 'jump', 'wave', 'drive', 'inside'] as const),
  ...(['sit', 'lie', 'dance', 'away'] as const),
] as const;
export type Doing = (typeof DOINGS)[number];

/**
 * Where somebody is, in whole numbers: the sender's own clock (ms), x, y and z (cm), the way they face (thousandths of
 * a radian), how fast they go along it (cm/s), and what they are doing (a place in `DOINGS`).
 */
export type StreetSample = [number, number, number, number, number, number, number];

/**
 * Where in a room (docs/plans/mates-inside.md), beside `inside`: a building that grew (0) or one of the city's own (1), its
 * number, which of its doors; then as a sample has it, but in the room's own centimetres: x, y and z, the way they face,
 * how fast they go, and what they are doing. Its time is the sample's.
 */
export type RoomSpot = [
  kind: number,
  id: number,
  door: number,
  x: number,
  y: number,
  z: number,
  heading: number,
  speed: number,
  doing: number,
];
/** What has been set going in there: a thing's own number, how often it has been touched, and whether it is on. */
export type RoomToys = number[];
/** At most this many things in a word, and touches of one that are believed. */
export const ROOM_TOYS = { most: 16, touches: 60_000 } as const;

/**
 * On a coaster of the city's theme park (docs/plans/theme-park.md, "Riding together"), beside `inside`: its number, which
 * seat (0 and 1 are the front row), when the train they sit in leaves or left (the room's clock, ms), whether it waits (0),
 * has gone (1) or is back (2), and whether their hands are up. Nothing is said of where the train is: every page knows the
 * track, and what time it is.
 */
export type RideSpot = [coaster: number, seat: number, at: number, state: number, hands: number];
/**
 * Seats in a train, and how far from now it may leave or have left (ms) for a word of it to be believed. (One that has
 * gone hasn't left later than now, but for how far out a page's clock may be: others wait for it to come round.)
 */
export const RIDES = { seats: 10, ahead: 300_000, ago: 600_000, slip: 5000 } as const;

/**
 * Along with a friend who drives (docs/plans/two-in-a-car.md): whose car, which place in it (0 is beside them), how often
 * they have thrown something out of it, and their hose: none (0), into the air (1), on a flame (its place in the job's
 * list and two). In a seat it goes with `inside`, as a coaster's does: whoever can't make sense of it draws nobody in the
 * street. Out of the car with the driver, at a fire, the place is -1, and they do whatever they do.
 */
export type AlongSpot = [driver: number, seat: number, throws: number, hose: number];
/** Places in a car besides the driver's; and as much of a job as whoever rides along is told (whole numbers). */
export const ALONG = { seats: 3, hose: 14, job: 64, most: 1e7, thrown: 3 } as const;

/**
 * How somebody drives a dodgem (docs/plans/theme-park.md, "The dodgems"), beside `k`: which way their thumb pushed in each
 * tenth of a second of the round, a letter each, from the one numbered `from` on. With a `seat` it is what was heard of
 * somebody who has got off since, said for whoever has only just come. What the letters mean is for the pages.
 */
export type DriveWord = [from: number, letters: string, seat?: number];
/**
 * Tenths there are in a round, letters there may be, and as many as go into one word: a whole round is said in three. (A
 * region reads nothing of the street that is as long as 600 characters, `streetWords`, and a look goes along now and then.)
 */
export const DRIVES = { beats: 750, most: 250, letters: /^[A-Za-z0-9_.-]+$/ } as const;

/**
 * What they wear and drive: the colour one remembers them by, their car (a kind this page doesn't know is drawn as the
 * plain one), and what they have on, as places in the wardrobe's lists (`src/look/look.ts`). A room only sees to it that
 * those are a few small numbers; what a page can't make sense of there it draws as the plain person's. None: the plain one.
 */
export interface StreetLook {
  cap: string;
  car: [string, string] | null;
  l?: number[];
}
/** The most numbers in a look, and how big one may be. */
export const LOOK = { slots: 24, most: 99 } as const;

/**
 * Where somebody is. In a room besides (`s` is its door then): `r` where in there, `y` what they have set going, `h` how
 * often they have waved; on a coaster `k`, which and in what seat (`s` is its station), and on the dodgems `d`, how they
 * drive; in a friend's car `a`, whose, with `h` as in a room (`s` is where the car was when they last said something) and
 * `o`, the last things they threw out of it; from whoever drives one `j`, the job they are on, for those who ride along;
 * from anywhere `c`, how often they have called the others over; and out of doors `g`, what they have just done with their
 * hands to something that has parts to it (docs/plans/the-dig.md): how often in all, and which parts the last few times,
 * the newest last.
 */
export interface StreetPlace {
  t: 'st';
  s: StreetSample;
  w?: StreetLook;
  b?: number;
  r?: RoomSpot;
  k?: RideSpot;
  d?: DriveWord;
  a?: AlongSpot;
  /** To whom, the newest last: the home's number twice, and one more for a great throw. The driver's page judges it. */
  o?: number[];
  j?: number[];
  y?: RoomToys;
  h?: number;
  c?: number;
  g?: number[];
}
/** So many of the last things their hands have done go with a word, of so many parts. */
export const HANDS = { last: 4, parts: 63 } as const;

export type StreetMsg =
  /** Down in the street, there. `w`: how they look, when it is news; `b`: how often they have sounded their horn. */
  | StreetPlace
  /** Back up. */
  | { t: 'st'; up: true }
  /** A game: asked for, joined, left, won. */
  | ({ t: 'sg' } & GameAct);

/** To the others' pages. */
export type StreetNews =
  /** (`at`: what time it is here, ms, with a word from in a room or a train: they dance, and ride, in time by it.) */
  | (StreetPlace & { from: number; at?: number })
  | { t: 'st'; from: number; up: true }
  /** The game as it stands (null: there is none), and the room's clock, which its times are on. */
  | { t: 'sg'; game: StreetGame | null; now: number }
  /** The room has passed on a great deal today: a word a second does from here on. */
  | { t: 'st'; slow: true };

/** A street message that makes no sense. */
export interface NoMsg {
  t: 'none';
}

export const STREET_LIMITS = {
  /** What a player may send a second, and at once: a page sends five at the most (`Teller`). */
  rate: 7,
  burst: 16,
  /** What the whole room takes. */
  roomRate: 40,
  roomBurst: 80,
  /** What a player may ask of a game, a second and at once, and how often a new one (ms). */
  asks: 2,
  asksBurst: 8,
  makeEvery: 4_000,
  /** How often a call goes to everybody (ms; a page lets its player call every four seconds). */
  callEvery: 3_500,
  /** How often what they look like does, a second and at once: the others' pages make them anew each time. */
  looks: 1,
  looksBurst: 4,
  /** Far from whoever hears of it, a friend's place is passed on this often (ms); a good way off, this often. */
  far: 1_000,
  mid: 450,
  /** Within this far of them (m) every word of it is; and this is a good way off. */
  near: 120,
  middle: 400,
  /** Words a day before the room asks everybody to be brief (a fifth of what the free plan has for the lot). */
  day: 400_000,
} as const;

const whole = (v: unknown, lo: number, hi: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : null;
const real = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const HEX = /^#[0-9a-f]{6}$/i;
const KIND = /^[a-z][a-z0-9-]{0,15}$/i;
/** Metres: no city is wider than this, and nothing in one higher or deeper. */
const WIDE = 10_000;
const HIGH = 600;
/** Where a game may start and end: in the city. */
const inTown = (v: unknown): v is number => real(v, 0, MAP_SIZE);

/** A place in the street, or null for anything that isn't one. */
export function cleanSample(v: unknown): StreetSample | null {
  if (!Array.isArray(v) || v.length !== 7) return null;
  const out = [
    whole(v[0], 0, 1e11),
    whole(v[1], -WIDE * 100, WIDE * 100),
    whole(v[2], -HIGH * 100, HIGH * 100),
    whole(v[3], -WIDE * 100, WIDE * 100),
    whole(v[4], -7000, 7000),
    whole(v[5], -3000, 6000),
    whole(v[6], 0, DOINGS.length - 1),
  ];
  return out.every((n) => n !== null) ? (out as StreetSample) : null;
}

/** No room is wider or higher than this (m), and a home has no more doors. */
const ROOM = { wide: 40, high: 20, doors: 999 };
/** A place in a room, or null for anything that isn't one. */
export function cleanRoom(v: unknown): RoomSpot | null {
  if (!Array.isArray(v) || v.length !== 9) return null;
  const out = [
    ...[whole(v[0], 0, 1), whole(v[1], 0, 1e9), whole(v[2], 0, ROOM.doors)],
    whole(v[3], -ROOM.wide * 100, ROOM.wide * 100),
    whole(v[4], -ROOM.high * 100, ROOM.high * 100),
    whole(v[5], -ROOM.wide * 100, ROOM.wide * 100),
    ...[whole(v[6], -7000, 7000), whole(v[7], -1000, 1000), whole(v[8], 0, DOINGS.length - 1)],
  ];
  return out.every((n) => n !== null) ? (out as RoomSpot) : null;
}

/** What is going in a room: threes of small whole numbers, or null. */
export function cleanToys(v: unknown): RoomToys | null {
  if (!Array.isArray(v) || !v.length || v.length % 3 || v.length > ROOM_TOYS.most * 3) return null;
  const most = [65_535, ROOM_TOYS.touches, 1];
  return v.every((n, k) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= most[k % 3]!)
    ? (v as RoomToys)
    : null;
}

/** What somebody's hands have done, or null for anything that isn't that. */
export function cleanHands(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length < 2 || v.length > HANDS.last + 1) return null;
  const out = v.map((n, k) => whole(n, 1, k ? HANDS.parts : 1e6));
  return out.every((n) => n !== null) ? out : null;
}

/** A seat on a coaster, or null for anything that isn't one. */
export function cleanRide(v: unknown): RideSpot | null {
  if (!Array.isArray(v) || v.length !== 5) return null;
  const out = [
    ...[whole(v[0], 1, 1e9), whole(v[1], 0, RIDES.seats - 1), whole(v[2], 0, 1e14)],
    ...[whole(v[3], 0, 2), whole(v[4], 0, 1)],
  ];
  return out.every((n) => n !== null) ? (out as RideSpot) : null;
}

/** Along with whom, or null for anything that isn't that. */
export function cleanAlong(v: unknown): AlongSpot | null {
  if (!Array.isArray(v) || v.length !== 4) return null;
  const out = [
    ...[whole(v[0], 1, 1e6), whole(v[1], -1, ALONG.seats - 1)],
    ...[whole(v[2], 0, 1e6), whole(v[3], 0, ALONG.hose)],
  ];
  return out.every((n) => n !== null) ? (out as AlongSpot) : null;
}
/** What was thrown out of a car, and to whom: a few whole numbers, or null. */
export function cleanThrown(v: unknown): number[] | null {
  if (!Array.isArray(v) || !v.length || v.length > ALONG.thrown) return null;
  const fine = (n: unknown) =>
    Number.isInteger(n) && (n as number) >= 0 && (n as number) <= ALONG.most * 2 + 1;
  return v.every(fine) ? (v as number[]) : null;
}
/** A driver's job, for whoever rides along: whole numbers, and only so many. What they mean is for the page to judge. */
export function cleanJob(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length > ALONG.job) return null;
  return v.every((n) => Number.isInteger(n) && Math.abs(n as number) <= ALONG.most) ? (v as number[]) : null;
}
/** Whose car somebody sits in; null: nobody's. */
export const ridesWith = (a: Readonly<AlongSpot> | undefined | null): number | null =>
  a && a[1] >= 0 ? a[0] : null;

/** How they drive, or null for anything that isn't that. */
export function cleanDrive(v: unknown): DriveWord | null {
  if (!Array.isArray(v) || (v.length !== 2 && v.length !== 3)) return null;
  const from = whole(v[0], 0, DRIVES.beats - 1);
  const letters: unknown = v[1];
  if (from === null || typeof letters !== 'string' || !DRIVES.letters.test(letters)) return null;
  if (letters.length > DRIVES.most || from + letters.length > DRIVES.beats) return null;
  if (v.length === 2) return [from, letters];
  const seat = whole(v[2], 0, RIDES.seats - 1);
  return seat === null ? null : [from, letters, seat];
}

/** Which room it is, to hold against another's; null: none. */
export const roomKey = (r: Readonly<RoomSpot> | undefined | null): string | null =>
  r ? `${r[0]}/${r[1]}/${r[2]}` : null;

/** How somebody looks: what can't be read is left at the plain one, never refused. */
export function cleanLook(v: unknown): StreetLook {
  const o = (v && typeof v === 'object' ? v : {}) as { cap?: unknown; car?: unknown; l?: unknown };
  const hex = (c: unknown, or: string) => (typeof c === 'string' && HEX.test(c) ? c.toLowerCase() : or);
  const car = Array.isArray(o.car) ? (o.car as unknown[]) : null;
  const l: unknown[] | null = Array.isArray(o.l) && o.l.length <= LOOK.slots ? o.l : null;
  const fine =
    !!l?.length && l.every((n) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= LOOK.most);
  return {
    cap: hex(o.cap, '#d8433b'),
    car: car && [typeof car[0] === 'string' && KIND.test(car[0]) ? car[0] : 'hatch', hex(car[1], '#d8433b')],
    ...(fine ? { l: l as number[] } : {}),
  };
}

/** A street message as it may be passed on; `none` for one that makes no sense. */
export function cleanStreet(m: Record<string, unknown>): StreetMsg | NoMsg {
  const none: NoMsg = { t: 'none' };
  if (m.t === 'st') {
    if (m.up === true) return { t: 'st', up: true };
    const s = cleanSample(m.s);
    if (!s) return none;
    const times = (v: unknown) => (v === undefined ? null : whole(v, 0, 1e6));
    const [b, c] = [times(m.b), times(m.c)];
    // (What is said of a room counts only from somebody who is in one.)
    const r = DOINGS[s[6]] === 'inside' ? cleanRoom(m.r) : null;
    const within = DOINGS[s[6]] === 'inside';
    // (Behind a door, in a train or in a friend's car: one of them. Beside it at a fire they are in none.)
    const k = within && !r ? cleanRide(m.k) : null;
    // (Nobody drives a dodgem before it has set out.)
    const d = k?.[3] ? cleanDrive(m.d) : null;
    const along = r || k ? null : cleanAlong(m.a);
    const a = along && along[1] >= 0 === within ? along : null;
    const [y, h] = [r && cleanToys(m.y), r || a ? times(m.h) : null];
    const j = DOINGS[s[6]] === 'away' || within ? null : cleanJob(m.j);
    const o = a && within ? cleanThrown(m.o) : null;
    const g = within ? null : cleanHands(m.g);
    return {
      t: 'st',
      s,
      ...(m.w !== undefined ? { w: cleanLook(m.w) } : {}),
      ...(b !== null ? { b } : {}),
      ...(r ? { r } : {}),
      ...(k ? { k } : {}),
      ...(d ? { d } : {}),
      ...(a ? { a } : {}),
      ...(o ? { o } : {}),
      ...(j ? { j } : {}),
      ...(y ? { y } : {}),
      ...(h !== null ? { h } : {}),
      ...(c !== null ? { c } : {}),
      ...(g ? { g } : {}),
    };
  }
  if (m.t !== 'sg') return none;
  switch (m.a) {
    case 'join':
    case 'leave':
    case 'start':
    case 'again':
    case 'due':
      return { t: 'sg', a: m.a };
    case 'done':
      return real(m.ms, 0, 3_600_000) ? { t: 'sg', a: 'done', ms: Math.round(m.ms) } : none;
    case 'make': {
      const kind = GAME_KINDS.find((k) => k === m.kind);
      const at = m.at;
      if (!kind || !Array.isArray(at) || at.length !== 4) return none;
      if (!inTown(at[0]) || !real(at[1], -HIGH, HIGH) || !inTown(at[2])) return none;
      if (!real(at[3], -7, 7)) return none;
      const from: [number, number, number, number] = [tenth(at[0]), tenth(at[1]), tenth(at[2]), at[3]];
      if (kind === 'hide') return { t: 'sg', a: 'make', kind, at: from };
      const to = m.to;
      if (!Array.isArray(to) || to.length !== 2 || !to.every(inTown)) return none;
      if (!real(m.len, ...GAME.length)) return none;
      return {
        ...{ t: 'sg', a: 'make', kind, at: from },
        ...{ to: [tenth(to[0] as number), tenth(to[1] as number)], len: Math.round(m.len) },
      };
    }
  }
  return none;
}
const away = (r: RoomSpot) => DOINGS[r[8]] === 'away';
const tenth = (v: number) => Math.round(v * 10) / 10;

/** Somebody the desk can tell things. */
export interface StreetPeer {
  id: number;
  send(m: StreetNews): void;
}

export interface StreetEnv {
  now(): number;
  later?(ms: number, fn: () => void): () => void;
}

interface Down {
  s: StreetSample;
  w?: StreetLook;
  r?: RoomSpot;
  k?: RideSpot;
  a?: AlongSpot;
  /** How often they have called. */
  c: number;
  x: number;
  y: number;
  z: number;
}

/** What the desk keeps of a player who has said anything. */
interface Known {
  /** Null: up above. */
  down: Down | null;
  /** Where the camera of one above looks, and how far it sees them from (m). */
  eye: { x: number; z: number; far: number } | null;
  all: TokenBucket;
  asks: TokenBucket;
  made: number;
  /** How often they have called, by their own count and by the room's, and when it last let a call through. */
  calls: { theirs: number | null; ours: number; at: number };
  looks: TokenBucket;
  /** What they look like now, not passed on yet: they had changed too often. */
  owed?: StreetLook;
  /** When each of the others was last passed on to them. */
  told: Map<number, number>;
}

export class StreetDesk {
  game: StreetGame | null = null;
  private readonly known = new Map<number, Known>();
  private readonly room: TokenBucket;
  private readonly rules: GameRoom;
  private games = 0;
  private timer: (() => void) | null = null;
  private timerAt = Infinity;
  private day = 0;
  private words = 0;

  constructor(
    private readonly env: StreetEnv,
    /** Whoever is connected now. */
    private readonly peers: () => Iterable<StreetPeer>,
    roll: () => number = Math.random,
    private readonly limits: typeof STREET_LIMITS = STREET_LIMITS,
  ) {
    this.room = new TokenBucket(limits.roomRate, limits.roomBurst, env.now());
    this.rules = {
      spot: (id) => {
        const d = this.spot(this.known.get(id)?.down);
        return d ? { x: d.x, y: d.y, z: d.z, drives: DOINGS[d.s[6]] === 'drive' } : null;
      },
      roll,
    };
  }

  private of(id: number): Known {
    let k = this.known.get(id);
    if (!k) {
      const now = this.env.now();
      const l = this.limits;
      k = {
        ...{ down: null, eye: null, made: -Infinity, told: new Map<number, number>() },
        all: new TokenBucket(l.rate, l.burst, now),
        asks: new TokenBucket(l.asks, l.asksBurst, now),
        calls: { theirs: null, ours: 0, at: -Infinity },
        looks: new TokenBucket(l.looks, l.looksBurst, now),
      };
      this.known.set(id, k);
    }
    return k;
  }

  /** Where somebody is: in a friend's car, where that is, however long ago they said anything themselves. */
  private spot(d: Down | null | undefined): Down | null {
    const by = ridesWith(d?.a);
    return (by !== null && this.known.get(by)?.down) || d || null;
  }

  /** Who is down now (tests, and a region's list of who is there). */
  isDown(id: number): boolean {
    return !!this.known.get(id)?.down;
  }

  /** The camera of a player above is there now. */
  saw(id: number, x: number, z: number, far: number): void {
    this.of(id).eye = { x, z, far };
  }

  /** `quiet`: somebody the host has muted, who neither calls nor sounds a horn. */
  message(from: number, m: StreetMsg, quiet = false): void {
    const now = this.env.now();
    const me = this.of(from);
    if (m.t === 'sg') return this.ask(from, me, m, now);
    if ('up' in m) {
      if (!me.down) return;
      me.down = null;
      this.tell({ t: 'st', from, up: true }, from);
      // (Whoever goes up leaves the game; one whose line dropped is waited for: `left`.)
      if (this.game) this.set(gameAct(this.game, from, { a: 'leave' }, now, this.rules), now);
      return;
    }
    if (!me.all.take(now) || !this.room.take(now)) return;
    m = this.mannered(me, m, now, quiet);
    const w = m.w ?? me.down?.w;
    const was = me.down;
    // (Nobody rides with themselves.)
    const { r } = m;
    const a = m.a && m.a[0] !== from ? m.a : undefined;
    // (A train that leaves in an hour, or left last week, is no train: they are only somewhere inside then.)
    const till = now + (m.k?.[3] ? RIDES.slip : RIDES.ahead);
    const k = m.k && m.k[2] < till && m.k[2] > now - RIDES.ago ? m.k : undefined;
    const c = m.c ?? was?.c ?? 0;
    me.down = {
      ...{ s: m.s, x: m.s[1] / 100, y: m.s[2] / 100, z: m.s[3] / 100, c },
      ...(w ? { w } : {}),
      ...(r ? { r } : {}),
      ...(k ? { k } : {}),
      ...(a ? { a } : {}),
    };
    // In at a door or into a friend's car, out of it, gone from their page and back, or a call: news to everybody.
    const news =
      roomKey(r) !== roomKey(was?.r) ||
      (r && was?.r && away(r) !== away(was.r)) ||
      (!!was && c !== was.c) ||
      a?.[0] !== was?.a?.[0] ||
      a?.[1] !== was?.a?.[1];
    const { k: _, a: __, d, j, o, ...rest } = m;
    const said = { ...rest, ...(k ? { k } : {}), ...(k && d ? { d } : {}), ...(a ? { a } : {}) };
    const here = this.spot(me.down)!;
    for (const p of this.peers()) {
      if (p.id === from) continue;
      const to = this.of(p.id);
      const wait = news ? 0 : r ? this.within(r, to) : this.wait(here, to);
      // (What they look like is never left out, nor that they have stopped in the street.)
      if (!m.w && (r || a || m.s[5] !== 0) && now - (to.told.get(from) ?? -Infinity) < wait) continue;
      to.told.set(from, now);
      // (The job is for those who are along with them and for nobody else: it is most of the word.)
      const job = j && to.down?.a?.[0] === from ? { j } : {};
      // (And what they throw is for whoever drives them: that page says whether it was caught.)
      const out = o && a?.[0] === p.id ? { o } : {};
      p.send({ ...said, ...job, ...out, from, ...(r || k ? { at: now } : {}) });
    }
    if (this.game) this.set(gameMoved(this.game, from, now, this.rules), now);
    this.count(now);
  }

  /**
   * What goes to everybody at once wherever they are, a card and a bell on their screens or somebody made anew, goes no
   * oftener than a page would send it, whatever this one says: the room counts the calls for itself.
   */
  private mannered(me: Known, m: StreetPlace, now: number, quiet: boolean): StreetPlace {
    const { w, c, b, g, ...rest } = m;
    const { calls } = me;
    // (Calls from before this room knew them, or it has slept, are over: their count holds, and rings nowhere.)
    const more = calls.theirs !== null && (c ?? 0) > calls.theirs;
    if (calls.theirs === null) calls.ours = c ?? 0;
    calls.theirs = c ?? 0;
    if (more && !quiet && now - calls.at >= this.limits.callEvery) {
      calls.at = now;
      calls.ours = Math.min(calls.ours + 1, 1e6);
    }
    const look = w ?? me.owed;
    const worn = look && me.looks.take(now);
    me.owed = worn ? undefined : look;
    return {
      ...rest,
      ...(worn ? { w: look } : {}),
      ...(b !== undefined && !quiet ? { b } : {}),
      ...(g && !quiet ? { g } : {}),
      ...(c !== undefined && calls.ours ? { c: calls.ours } : {}),
    };
  }

  /** How long to leave between two words of somebody there, for somebody who is where `to` is. */
  private wait(at: Down, to: Known): number {
    const l = this.limits;
    const from = this.spot(to.down) ?? to.eye;
    // (A page that hasn't said where it looks, as a region's never do: as if a good way off.)
    if (!from) return l.mid;
    const reach = to.down ? 0 : to.eye!.far * 0.6;
    const d = Math.hypot(at.x - from.x, at.z - from.z) - reach;
    return d < l.near ? 0 : d < l.middle ? l.mid : l.far;
  }

  /** What they do in a room is for whoever is in it too, and for nobody else (who has heard which room it is). */
  private within(r: RoomSpot, to: Known): number {
    return roomKey(r) === roomKey(to.down?.r) ? 0 : Infinity;
  }

  /** A room that has passed on more than its share of the free plan's day asks for less. */
  private count(now: number): void {
    const day = Math.floor(now / 86_400_000);
    if (day !== this.day) [this.day, this.words] = [day, 0];
    if (++this.words === this.limits.day) for (const p of this.peers()) p.send({ t: 'st', slow: true });
  }

  private ask(from: number, me: Known, m: Extract<StreetMsg, { t: 'sg' }>, now: number): void {
    if (!me.asks.take(now)) return;
    if (m.a === 'make') {
      const busy = this.game && this.game.phase !== 'over';
      if (busy || !me.down || now - me.made < this.limits.makeEvery) return this.say(from, now);
      me.made = now;
      const made = makeGame(++this.games, from, m, now);
      if (made) this.set(made, now);
      return;
    }
    // (A game this room has never heard of: it slept, or is a new one. The page puts its own away.)
    if (!this.game) return this.say(from, now);
    const next = gameAct(this.game, from, m, now, this.rules);
    this.games = Math.max(this.games, next?.id ?? 0);
    if (next === this.game) this.say(from, now);
    else this.set(next, now);
  }

  /** One player is told how the game stands. */
  private say(to: number, now: number): void {
    for (const p of this.peers()) if (p.id === to) p.send({ t: 'sg', game: this.game, now });
  }

  private set(next: StreetGame | null, now: number): void {
    if (next === this.game) return;
    this.game = next;
    this.tell({ t: 'sg', game: next, now });
    this.watch(now);
  }

  /** The room looks again when something is due, if it has timers; a page whose own clock says so asks it to anyway. */
  private watch(now: number): void {
    const { later } = this.env;
    if (!later) return;
    const at = this.game ? gameDue(this.game) : Infinity;
    if (at === this.timerAt) return;
    this.timer?.();
    this.timer = null;
    this.timerAt = at;
    if (at === Infinity) return;
    this.timer = later(Math.max(20, at - now), () => {
      this.timer = null;
      this.timerAt = Infinity;
      if (!this.game) return;
      const t = this.env.now();
      this.set(gameTick(this.game, t, this.rules), t);
      this.watch(t);
    });
  }

  private tell(m: StreetNews, except = 0): void {
    for (const p of this.peers()) if (p.id !== except) p.send(m);
  }

  /** Somebody has come (or come back): they are told who is down there, and what is being played. */
  came(id: number): void {
    const now = this.env.now();
    if (this.game) this.set(gameBack(this.game, id), now);
    for (const p of this.peers()) {
      if (p.id !== id) continue;
      for (const [from, k] of this.known)
        if (k.down && from !== id)
          p.send({
            ...{ t: 'st', from, s: k.down.s },
            ...(k.down.w ? { w: k.down.w } : {}),
            ...(k.down.r ? { r: k.down.r } : {}),
            ...(k.down.k ? { k: k.down.k, at: now } : {}),
            ...(k.down.a ? { a: k.down.a } : {}),
            ...(k.down.c ? { c: k.down.c } : {}),
          });
      if (this.game) p.send({ t: 'sg', game: this.game, now });
    }
  }

  /** Their connection went. */
  left(id: number): void {
    const now = this.env.now();
    const k = this.known.get(id);
    this.known.delete(id);
    for (const o of this.known.values()) o.told.delete(id);
    if (k?.down) this.tell({ t: 'st', from: id, up: true }, id);
    if (this.game) this.set(gameLost(this.game, id, now), now);
  }

  /** Nobody is left: nothing is kept, and no timer holds the room awake. */
  close(): void {
    this.timer?.();
    this.timer = null;
    this.game = null;
    this.known.clear();
  }
}
