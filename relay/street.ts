/**
 * Friends down in the street of one city (docs/plans/street-mates.md): where each of them is, passed on to the others,
 * and the game they play. It is presence, not commands: nothing here is ordered, written down or known to the sim, and
 * a room whose players all stay above never makes a desk. A shared city has one (`relay/room.ts`), and in a region each
 * city somebody is visiting has one (`relay/region.ts`).
 *
 * What a page sends is not to be trusted: every number is cleaned, whatever makes no sense is dropped (never worth a
 * connection: a fault in the street mustn't cost a friend the city), and rates are capped by player and by room.
 */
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

/** (`inside`: behind the door of a building there. New ones go at the end: they are sent as places in this.) */
export const DOINGS = ['stand', 'walk', 'run', 'jump', 'wave', 'drive', 'inside'] as const;
export type Doing = (typeof DOINGS)[number];

/**
 * Where somebody is, in whole numbers: the sender's own clock (ms), x, y and z (cm), the way they face (thousandths of
 * a radian), how fast they go along it (cm/s), and what they are doing (a place in `DOINGS`).
 */
export type StreetSample = [number, number, number, number, number, number, number];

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

export type StreetMsg =
  /** Down in the street, there. `w`: how they look, when it is news; `b`: how often they have sounded their horn. */
  | { t: 'st'; s: StreetSample; w?: StreetLook; b?: number }
  /** Back up. */
  | { t: 'st'; up: true }
  /** A game: asked for, joined, left, won. */
  | ({ t: 'sg' } & GameAct);

/** To the others' pages. */
export type StreetNews =
  | { t: 'st'; from: number; s: StreetSample; w?: StreetLook; b?: number }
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
    const b = m.b === undefined ? null : whole(m.b, 0, 1e6);
    return {
      t: 'st',
      s,
      ...(m.w !== undefined ? { w: cleanLook(m.w) } : {}),
      ...(b !== null ? { b } : {}),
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
      if (!real(at[0], -WIDE, WIDE) || !real(at[1], -HIGH, HIGH) || !real(at[2], -WIDE, WIDE)) return none;
      if (!real(at[3], -7, 7)) return none;
      const from: [number, number, number, number] = [tenth(at[0]), tenth(at[1]), tenth(at[2]), at[3]];
      if (kind === 'hide') return { t: 'sg', a: 'make', kind, at: from };
      const to = m.to;
      if (!Array.isArray(to) || to.length !== 2 || !to.every((v) => real(v, -WIDE, WIDE))) return none;
      if (!real(m.len, ...GAME.length)) return none;
      return {
        ...{ t: 'sg', a: 'make', kind, at: from },
        ...{ to: [tenth(to[0] as number), tenth(to[1] as number)], len: Math.round(m.len) },
      };
    }
  }
  return none;
}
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
        const d = this.known.get(id)?.down;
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
      };
      this.known.set(id, k);
    }
    return k;
  }

  /** Who is down now (tests, and a region's list of who is there). */
  isDown(id: number): boolean {
    return !!this.known.get(id)?.down;
  }

  /** The camera of a player above is there now. */
  saw(id: number, x: number, z: number, far: number): void {
    this.of(id).eye = { x, z, far };
  }

  message(from: number, m: StreetMsg): void {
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
    const w = m.w ?? me.down?.w;
    me.down = { s: m.s, x: m.s[1] / 100, y: m.s[2] / 100, z: m.s[3] / 100, ...(w ? { w } : {}) };
    for (const p of this.peers()) {
      if (p.id === from) continue;
      const to = this.of(p.id);
      const wait = this.wait(me.down, to);
      // (What they look like is never left out, nor that they have stopped.)
      if (!m.w && m.s[5] !== 0 && now - (to.told.get(from) ?? -Infinity) < wait) continue;
      to.told.set(from, now);
      p.send({ ...m, from });
    }
    if (this.game) this.set(gameMoved(this.game, from, now, this.rules), now);
    this.count(now);
  }

  /** How long to leave between two words of somebody there, for somebody who is where `to` is. */
  private wait(at: Down, to: Known): number {
    const l = this.limits;
    const from = to.down ?? to.eye;
    // (A page that hasn't said where it looks, as a region's never do: as if a good way off.)
    if (!from) return l.mid;
    const reach = to.down ? 0 : to.eye!.far * 0.6;
    const d = Math.hypot(at.x - from.x, at.z - from.z) - reach;
    return d < l.near ? 0 : d < l.middle ? l.mid : l.far;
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
          p.send({ t: 'st', from, s: k.down.s, ...(k.down.w ? { w: k.down.w } : {}) });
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
