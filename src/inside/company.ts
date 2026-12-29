import type { RoomSpot, RoomToys, StreetLook, StreetPlace } from '../../relay/street';
import { DOINGS, roomKey } from '../../relay/street';
import type { Look } from '../look/look';
import { makeRoom, type Shape } from '../street/mates/apart';
import { Track, type Pose } from '../street/mates/track';
import { wayTo } from './crowd';
import type { Build } from './figure';
import { insidePlan } from './plan';
import { BODY, faceOf } from './roomPlace';
import { RoomTeller, sampleIn, type Listening, type RoomIs } from './roomTeller';
import type { Opened } from './site';
import { Toybox } from './toybox';
import type { Shown } from './view';

/**
 * Friends in the same room (docs/plans/mates-inside.md): each comes in by the door, goes about as they went a moment ago
 * (`Track`, as in the street), and goes out by it again; and what one of them sets going goes for all of them. This is
 * the room's end of it: who is where in the city, and the line to the others, is `Mates` (`src/street/mates`).
 */

/** A friend as the street knows them. */
export interface FriendHere {
  readonly id: number;
  readonly shirt: string;
  readonly look: Look;
  /** Where they last said they are, and when (page clock, ms); null: nothing yet. */
  readonly said: { m: StreetPlace; at: number } | null;
}

/** What the room asks of whoever has the line to the others. */
export interface Party {
  /** Everybody else down in the street or in a room. */
  readonly friends: ReadonlyMap<number, FriendHere>;
  /** This player's number there (0: the line is down), and how many others are in the city. */
  readonly you: number;
  readonly others: number;
  /** The player as the others see them. */
  readonly look: StreetLook;
  /** Where the door is out there. */
  readonly door: Readonly<{ x: number; y: number; z: number; heading: number }>;
  readonly slow: boolean;
  /** What time it is where they meet, at `at` of the page's clock (ms, `RoomClock`). */
  time(at: number): number;
  send(m: StreetPlace): void;
}

export interface CompanyEar {
  /**
   * Somebody else has set this going, or off, `ago` seconds since. `nth`: so many others before it, all told of in one word
   * (whoever runs over the keys of a piano is quicker than words are).
   */
  toy(i: number, on: boolean, ago: number, nth: number): void;
  /** Somebody came in by the door, went out by it, waved. */
  heard(what: 'in' | 'out' | 'wave', id: number): void;
}

/** Seconds: a wave (`WAVE` in the street), coming into sight, and out of it. */
const WAVE = 1.5;
const FADE = { in: 0.25, out: 0.9 };
/** On their way out: at a run, and at most so long (s). */
const OUT = { speed: 4.4, most: 1.7 };
/** Where they were when we came in is old: they are shown once they have said it again, or after this long (ms). */
const STALE = 1100;
/** What was said of a toy is worth another look for so long (ms), once something in the room was moved. */
const WORD = 4000;
/** How old everybody who plays looks beside the townspeople. */
const AGE = 16;

export class Friend {
  readonly key: string;
  readonly track = new Track();
  /** In here; on their way out of the door; gone out of sight (their page isn't in front of them, or the line went). */
  state: 'in' | 'leaving' | 'gone' = 'in';
  /** Their page isn't in front of them. */
  away = false;
  /** 0 to 1: how much of them there is. */
  seen = 0;
  wave = -1;
  shown: Shown;
  private waves: number | null = null;
  private phase = 0;
  private way: [number, number, number][] = [];
  private left = 0;
  private known: Look | null = null;
  /** Where they are now. */
  at: Pose = { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' };

  constructor(
    readonly of: FriendHere,
    /** When this page came in, if they were here before it. */
    private readonly since: number | null,
  ) {
    this.key = `mate:${of.id}`;
    this.shown = { key: this.key, build: this.build(), at: [0, 0, 0], face: 0, pose: 'stand', seen: 0 };
  }

  private build(): Build {
    this.known = this.of.look;
    return {
      face: { skin: 1, hair: 1, cut: 0, hat: 0, shirt: 0, glasses: false },
      age: AGE,
      outfit: { look: this.of.look, mine: this.of.shirt },
    };
  }

  hear(m: StreetPlace & { r: RoomSpot }, now: number): 'wave' | null {
    this.track.hear(sampleIn(m.s, m.r), now);
    this.away = this.track.last?.doing === 'away';
    const waves = m.h ?? 0;
    // (The first word's count is of those before we met.)
    const waved = this.waves !== null && waves > this.waves;
    this.waves = Math.max(waves, this.waves ?? 0);
    if (waved) this.wave = 0;
    return waved ? 'wave' : null;
  }

  /** Out by the door, from wherever they are. */
  leave(way: [number, number, number][]): void {
    this.state = 'leaving';
    this.way = way;
    this.left = 0;
  }

  /** A frame. False: there is nothing left of them. */
  step(now: number, dt: number, calm: boolean): boolean {
    const p = this.track.at(now, dt);
    if (this.state === 'in' && p) Object.assign(this.at, p);
    if (this.state === 'leaving') this.walkOut(dt);
    const old = this.since !== null && this.heard < this.since && now - this.since < STALE;
    const there = this.state === 'in' && !this.away && !old;
    // (Whoever goes out by the door is seen to the sill.)
    const to = there || (this.state === 'leaving' && this.way.length) ? 1 : 0;
    const by = calm ? 1 : dt / (to ? FADE.in : this.state === 'leaving' ? 0.15 : FADE.out);
    this.seen += Math.max(-by, Math.min(by, to - this.seen));
    if (this.wave >= 0 && (this.wave += dt) > WAVE) this.wave = -1;
    this.draw(dt);
    return this.state === 'in' || this.seen > 0;
  }

  private get heard(): number {
    return this.of.said?.at ?? -Infinity;
  }

  private walkOut(dt: number): void {
    const { at, way } = this;
    let go = OUT.speed * dt;
    this.left += dt;
    if (this.left > OUT.most) way.length = 0;
    Object.assign(at, { speed: OUT.speed, doing: 'run' });
    while (go > 0 && way.length) {
      const [x, y, z] = way[0]!;
      const [dx, dz] = [x - at.x, z - at.z];
      const d = Math.hypot(dx, dz);
      if (d > 1e-3) at.heading = Math.atan2(dz, dx);
      const k = d <= go ? 1 : go / d;
      Object.assign(at, { x: at.x + dx * k, y: at.y + (y - at.y) * k, z: at.z + dz * k });
      if (k === 1) way.shift();
      go -= d * k;
    }
  }

  private draw(dt: number): void {
    const { at, shown: s } = this;
    if (this.known !== this.of.look) this.shown = { ...s, build: this.build() };
    const v = Math.abs(at.speed);
    this.phase += v * dt;
    const still = at.doing === 'sit' || at.doing === 'lie' || (at.doing === 'dance' && v < 0.3);
    Object.assign(this.shown, {
      ...{ at: [at.x, at.y, at.z], face: faceOf(at.heading), seen: this.seen, wave: this.wave },
      pose: still || at.doing === 'jump' ? at.doing : 'stand',
      ...{ walk: still || at.doing === 'jump' ? 0 : Math.min(1, v / 3.2), phase: this.phase },
    });
  }
}

/** The toys' numbers, who is here, and what is said: for as long as this player is in the room. */
export class Company {
  readonly teller: RoomTeller;
  readonly here = new Map<number, Friend>();
  readonly key: string;
  /** What somebody has just sent or called, over their head (`you`: this player's). */
  readonly emotes = new Map<string, { what: string; at: number }>();
  private box: Toybox;
  /** What each friend last said of the toys, and when. */
  private readonly words = new Map<number, [y: RoomToys, at: number]>();
  private me: Pose = { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' };
  private party: Party | null = null;
  private readonly came: number;
  /** Until when all that is on is told of (page clock, ms): somebody has just come in. */
  private tellAll = -Infinity;

  constructor(
    readonly room: RoomIs,
    private opened: Opened,
    private readonly ear: CompanyEar,
    private readonly calm = false,
    now = performance.now(),
  ) {
    this.key = room.join('/');
    this.teller = new RoomTeller(room);
    this.box = new Toybox(opened.built.toys);
    this.came = now;
  }

  /** Something in the room was moved: whoever is in it stays, and so does all that is on (`was`: `Toybox.carry`). */
  refurnished(opened: Opened, was: readonly number[], now = performance.now()): void {
    this.opened = opened;
    const box = new Toybox(opened.built.toys);
    box.carry(this.box, was);
    this.box = box;
    // (A friend's page had it moved already, and they have touched it where it stands now: that is understood only here.)
    for (const [y, at] of this.words.values()) if (now - at < WORD) this.toys(y, at, (now - at) / 1000);
  }
  private toys(y: RoomToys, at: number, late = 0): void {
    this.box.hear(y, at).forEach(({ i, on, ago }, nth) => this.ear.toy(i, on, ago + late, nth));
  }

  /** What time it is where the friends meet, at `at` of the page's clock (ms); this device's own, if there is no line. */
  time(at: number): number {
    return this.party?.time(at) ?? Date.now();
  }

  /** The line to the others is there: who is in here already. */
  meet(party: Party): void {
    this.party = party;
    this.teller.fresh();
    for (const f of party.friends.values()) {
      const m = f.said?.m;
      if (!m || roomKey(m.r) !== this.key) continue;
      const one = this.add(f, this.came);
      one.hear(m as StreetPlace & { r: RoomSpot }, f.said!.at);
    }
  }

  private add(f: FriendHere, since: number | null): Friend {
    const one = new Friend(f, since);
    this.here.set(f.id, one);
    this.teller.fresh();
    return one;
  }

  /** A word of somebody's, from wherever they are. */
  hear(f: FriendHere, m: StreetPlace, at: number): void {
    let one = this.here.get(f.id);
    if (roomKey(m.r) !== this.key) {
      if (one?.state === 'in') this.out(one);
      return;
    }
    if (one?.state !== 'in') {
      one = this.add(f, null);
      this.tellAll = at + 3000;
      if (m.r![8] !== AWAY) this.ear.heard('in', f.id);
    }
    if (one.hear(m as StreetPlace & { r: RoomSpot }, at)) this.ear.heard('wave', f.id);
    if (!m.y) return;
    this.words.set(f.id, [m.y, at]);
    this.toys(m.y, at);
  }

  /** Back up in the city, or gone from it. */
  gone(id: number, left: boolean): void {
    const one = this.here.get(id);
    if (!one || one.state !== 'in') return;
    if (left) one.state = 'gone';
    else this.out(one);
  }

  /** The line dropped: nobody is known to be anywhere. */
  dropped(): void {
    for (const f of this.here.values()) f.state = 'gone';
  }

  private out(one: Friend): void {
    const { ground } = this.opened;
    const { door, start } = ground;
    const { x, y, z } = one.at;
    // (With less motion, and from where there is no way, they are simply gone.)
    const way = this.calm || !one.seen ? null : wayTo(ground, [x, y, z], [start.x, 0, start.z]);
    one.leave(way ? [...way, [door.x, 0, door.z]] : []);
    if (one.seen) this.ear.heard('out', one.of.id);
  }

  /** This player has set something going. */
  touched(i: number, on: boolean, now = performance.now()): void {
    this.box.touched(i, on, now);
    if (this.others) this.teller.nudge();
  }

  /** How many friends are in here (whose page is in front of them, or not). */
  get others(): number {
    let n = 0;
    for (const f of this.here.values()) if (f.state === 'in') n++;
    return n;
  }

  /** Each frame, once this player has moved. */
  frame(now: number, dt: number, me: Readonly<Pose>): void {
    Object.assign(this.me, me);
    for (const [id, f] of this.here) {
      if (!f.step(now, dt, this.calm)) this.here.delete(id);
      else this.keepIn(f.at);
    }
    const { party } = this;
    if (!party?.you) return;
    const who: Listening = this.others ? 'here' : party.others ? 'elsewhere' : 'nobody';
    this.teller.slow = party.slow;
    const toys: RoomToys | null = who === 'here' ? this.box.say(now, now < this.tellAll) : null;
    const m = this.teller.next(me, party.door, party.look, who, toys, now);
    if (m) party.send(m);
  }

  /** (Their room may be another size, or what they say is nonsense: nobody is shown out in the dark.) */
  private keepIn(at: Pose): void {
    const { walls } = this.opened.ground;
    const r = 0.1;
    if (!Number.isFinite(at.x + at.y + at.z)) Object.assign(at, { x: 0, y: 0, z: 0 });
    for (const w of walls) {
      const off = (at.x - w.mid[0]) * w.n[0] + (at.z - w.mid[1]) * w.n[1];
      if (off >= r || insidePlan(walls, at.x, at.z)) continue;
      at.x += w.n[0] * (r - off);
      at.z += w.n[1] * (r - off);
    }
    at.y = Math.max(0, Math.min(this.opened.built.h, at.y));
  }

  /** The page is out of sight. */
  away(now: number): void {
    const { party } = this;
    if (party?.you && party.others) party.send(this.teller.away(this.me, party.door, now));
  }

  /** Two in one place make room, each page its own player: how far, or null. */
  apart(me: Readonly<Pose>, dt: number): { x: number; z: number } | null {
    const size = { half: BODY.r, wide: BODY.r, drives: false };
    const there: Shape[] = [];
    for (const f of this.here.values()) {
      const { x, y, z, heading, doing } = f.at;
      if (f.state !== 'in' || f.away || doing === 'sit' || doing === 'lie' || Math.abs(y - me.y) > 1)
        continue;
      there.push({ id: f.of.id, x, z, heading, ...size });
    }
    if (!there.length) return null;
    return makeRoom({ id: this.party?.you ?? 0, x: me.x, z: me.z, heading: me.heading, ...size }, there, dt);
  }

  /** Is somebody sitting, or lying, there? Of two who sat down at once, the one with the lower number has it. */
  taken(at: readonly number[], mine = false): boolean {
    for (const f of this.here.values()) {
      const { x, z, doing } = f.at;
      if (f.state !== 'in' || (doing !== 'sit' && doing !== 'lie')) continue;
      if (Math.hypot(x - at[0]!, z - at[2]!) < 0.3 && (!mine || f.of.id < (this.party?.you ?? 0)))
        return true;
    }
    return false;
  }

  get shown(): Shown[] {
    return [...this.here.values()].filter((f) => f.seen > 0).map((f) => f.shown);
  }
}

const AWAY = DOINGS.indexOf('away');
