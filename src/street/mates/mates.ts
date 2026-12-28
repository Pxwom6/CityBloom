import { Group, type Vector3 } from 'three';
import type { GameKind, StreetGame } from '../../../relay/streetGame';
import { RoomClock } from './roomClock';
import { begun, GAME, looks, player } from '../../../relay/streetGame';
import {
  roomKey,
  type RideSpot,
  type RoomSpot,
  type StreetLook,
  type StreetMsg,
  type StreetPlace,
} from '../../../relay/street';
import { PLAYER_COLORS } from '../../../relay/protocol';
import { myColour } from '../../client/profile';
import { MATCH } from '../../data/match';
import { isRail, ROAD_TYPES } from '../../data/roads';
import type { Game } from '../../game';
import type { Company, Party } from '../../inside/company';
import { rideName, roundOf } from '../../seat/ridable';
import { Riders, type Seen } from '../../seat/riders';
import { BACK, riderOf, type Aboard, type Rider, type Together } from '../../seat/together';
import { accentOf, isPlain, listOf, myLook, PLAIN } from '../../look/look';
import type { StreetLine, StreetPerson, StreetWord } from '../../net/streetLine';
import { Blobs } from '../blobs';
import { Around, slide, type Moved } from '../body';
import { OwnCar } from '../cars';
import { doorstep } from '../doors';
import { Along } from './along';
import { beside, streetAt } from '../landing';
import { inThe } from '../inThe';
import { placeName } from '../placeName';
import type { Street } from '../street';
import { WALK } from '../walker';
import { course, Field, grid, type Facing, type Roads } from './course';
import { GameMarks } from './finish';
import { makeRoom, type Shape } from './apart';
import { Balloon, Friend } from './friend';
import { Tags, type TagWants, type Cover } from './tags';
import { Teller, type Watcher } from './teller';
import { toSample, type Pose } from './track';

/** A race's two lengths (m by road). */
export const RACES = { short: 450, long: 1100 } as const;
/** Home: this near the line (m). */
const HOME = 9;
/** Whoever joins from further off than this is brought beside whoever asked (m). */
const BESIDE = 30;

/** How it stands with me in a game, for the few words over the street. */
export interface Standing {
  /** Metres still to go (a race). */
  left: number;
  /** Hide and seek: how near the nearest one hiding is, for whoever looks, near the end. */
  warm: 'cold' | 'warm' | 'hot' | null;
  /** Too far off to be playing, and for how much longer (ms). */
  astray: number | null;
}

/** As far as the street's own floors are sure to be gathered round the player (m). */
const NEAR_FLOOR = 24;
/** How long a call stands on the screen (ms), and how often this player may call. */
const CALLS = { stands: 15_000, every: 4000 };
/** So long is looked for the door of a friend one wants to go in to (ms). */
const LOOK = 6000;
/** Names over one door, one over the other (px). */
const STACK = 30;

/** A road lies this much over its line (m): `roadStyle.ts`. */
const ASPHALT = 0.2;

/** What stands over the street: no friend's name lies under any of it. */
const OVER =
  '.street-view button, .street-view .jobs-line, .mates-line, .mates-chip, .mates-card, .mates-panel';

const NOWHERE: Standing = { left: 0, warm: null, astray: null };

/**
 * Friends down in the street of the city that is open, as this page shows them, and what it tells them of this player.
 * It is there while there is a line to them and somebody is down; it draws from above and from below, and plays this
 * player's part in the games. Nothing here is a command: the city never hears of it.
 */
export class Mates {
  readonly friends = new Map<number, Friend>();
  readonly teller = new Teller();
  /** The game there is, as the room last told it. */
  game: StreetGame | null = null;
  standing: Standing = NOWHERE;
  /** The panel of friends is open (over the street). */
  open = false;
  private readonly group = new Group();
  private readonly balloons = new Map<number, Balloon>();
  private readonly tags: Tags;
  private readonly marks = new GameMarks();
  private blobs: Blobs | null = null;
  private clock = new RoomClock();
  private down = false;
  private was: Street | null = null;
  /** Where this player is held till the off. */
  private held: Facing | null = null;
  private field: { key: string; field: Field } | null = null;
  private marked = '';
  private wayAt = 0;
  private wayBy = 0;
  private asked = { due: 0, done: 0, off: 0 };
  private others = new Set<number>();
  /** The room this player is in, while they are in one: it says where they are, and hears who else is in there. */
  private company: Company | null = null;
  /** The coaster this player sits on, while they do: it says where they are, and hears who else is on it. */
  private sits: {
    at: Facing & { y: number };
    ride: Together;
    heard: number;
    /** On a ride where they all go their own way: where a friend's name goes (the world's own metres). */
    over: ((id: number) => Readonly<Vector3> | null) | null;
  } | null = null;
  private readonly riders: Riders;
  /** Two in one car: the player in a friend's, and friends in theirs and each other's. */
  readonly along = new Along(this);
  /** Whose invitation onto a coaster was turned down, until they are off it. */
  private readonly passed = new Set<number>();
  /** Somebody calls: who, and since when (page clock, ms). */
  called: { id: number; at: number } | null = null;
  private calls = 0;
  private callAt = -Infinity;
  /** On the way in to a friend: whose door is still to be found. */
  private after: { room: RoomSpot; x: number; z: number; since: number; till: number } | null = null;
  private comings = 0;
  private counted = -1;
  private readonly lit = (l: Parameters<Friend['light']>[0]) => {
    for (const f of this.friends.values()) f.light(l, this.g.renderer.calm.soft);
  };

  constructor(
    readonly g: Game,
    readonly line: StreetLine,
  ) {
    const r = g.renderer;
    this.group.name = 'street-mates';
    this.group.add(this.marks.group);
    r.scene.add(this.group);
    r.lampsToo.add(this.lit);
    this.tags = new Tags(r.canvas);
    this.riders = new Riders(g.world, () => r.life.park.picture);
    this.group.add(this.riders.group);
    r.life.park.busy = this.riders.busy;
    line.box.listen((w, at) => this.hear(w, at));
    document.addEventListener('visibilitychange', this.seen);
    window.addEventListener('pagehide', this.shut);
  }

  // ------------------------------------------------------------------ who is there

  /** Everybody else there, with what this page knows of each. */
  people(): (StreetPerson & {
    down: boolean;
    hidden: boolean;
    inside: boolean;
    rides: string | null;
    beside: boolean;
    with: boolean;
    room: string | null;
    asleep: boolean;
    where: string | null;
    away: number | null;
  })[] {
    const me = this.g.street?.self;
    return this.line.others().map((p) => {
      const f = this.friends.get(p.id);
      const at = f && (this.along.spot(f)?.at ?? f.at);
      return {
        ...{ id: p.id, name: p.name, color: p.color, ...(p.owner ? { owner: true as const } : {}) },
        down: !!at,
        hidden: this.hides(p.id),
        inside: !!f?.inside && f.rides === null && !this.hides(p.id),
        // Whose car they sit in, in a few words.
        rides: f && !this.hides(p.id) ? this.along.whose(f) : null,
        beside: this.along.beside.includes(p.id),
        // In the same room as this player; and in which one they are, in a few words.
        with: this.withMe(p.id),
        room: this.roomWords(p.id),
        asleep: !!f?.away,
        where: at && !this.hides(p.id) ? streetAt(this.g.world, at) : null,
        away: at && me && !this.hides(p.id) ? Math.hypot(at.x - me.x, at.z - me.z) : null,
      };
    });
  }

  name(id: number): string {
    return id === this.line.you ? 'You' : (this.line.others().find((p) => p.id === id)?.name ?? 'Somebody');
  }

  colour(id: number): string {
    const c = id === this.line.you ? this.line.color : this.line.others().find((p) => p.id === id)?.color;
    return PLAYER_COLORS[c ?? 0] ?? '#2f7fd0';
  }

  private roomOf(id: number): RoomSpot | null {
    const m = this.friends.get(id)?.said?.m;
    return (!this.hides(id) && m?.r) || null;
  }

  /** "in the chocolate works"; null: they aren't in anywhere. */
  private roomWords(id: number): string | null {
    const r = this.roomOf(id);
    const ride = this.rideOf(id);
    if (ride) return `on ${this.coaster(ride[0])}`;
    if (this.friends.get(id)?.rides != null) return null;
    if (!r) return this.friends.get(id)?.inside && !this.hides(id) ? 'indoors' : null;
    const key = roomKey(r)!;
    // (Asked for every frame, for the name over the door.)
    if (this.words.get(id)?.key !== key)
      this.words.set(id, { key, words: inThe(placeName(this.g, r[0] ? 'civic' : 'building', r[1])) });
    return this.words.get(id)!.words;
  }
  private readonly words = new Map<number, { key: string; words: string }>();

  // ------------------------------------------------------------------ on a ride of the park's

  /**
   * The coaster a friend sits on, or another ride, and in which seat; null: they aren't on one (or nobody may tell). Whoever
   * puts their phone away in the middle of a round stays on it till it is over, as on their own page; anywhere else on a
   * ride, theirs is an empty seat for as long as nobody looks at it.
   */
  private rideOf(id: number): RideSpot | null {
    const f = this.friends.get(id);
    const k = f && (f.away ? f.rode : f.said?.m.k);
    const seconds = k ? roundOf(this.g.world.park?.things.get(k[0])) : null;
    if (!k || seconds === null || this.hides(id)) return null;
    return f.away && this.line.box.clock.now() > k[2] + seconds * 1000 ? null : k;
  }
  private coaster(id: number): string {
    return rideName(this.g.world.park?.things.get(id), true);
  }
  /** What a friend has on, for whoever draws them somewhere else than in the street. */
  wearing(id: number): Pick<Seen, 'look' | 'shirt'> {
    return { look: this.friends.get(id)?.look ?? PLAIN, shirt: this.colour(id) };
  }

  /** What a seat asks of the line to the others (`Together`). */
  readonly aboard: Aboard = this.seatLine();
  private seatLine(): Aboard {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const mates = this;
    const riders = (coaster: number): Rider[] =>
      [...this.friends.keys()].flatMap((id) => {
        const k = this.rideOf(id);
        const f = this.friends.get(id)!;
        return k?.[0] === coaster
          ? [{ ...riderOf(id, k), ...f.turns.all, drove: f.dodges.now, away: f.away }]
          : [];
      });
    return {
      get you() {
        return mates.sits ? mates.line.you : 0;
      },
      get others() {
        return mates.line.others().length;
      },
      get sure() {
        return !!mates.sits && mates.line.box.clock.heard > mates.sits.heard;
      },
      riders,
      now: () => this.line.box.clock.now(),
      get way() {
        return mates.line.box.clock.way;
      },
      get slow() {
        return mates.teller.slow;
      },
      tell: (k, look, d) => {
        const { sits } = this;
        if (!sits) return;
        const s = toSample({ ...sits.at, speed: 0, doing: 'inside' }, performance.now());
        this.tellAll({ t: 'st', s, ...(look ? { w: this.worn(this.g.street) } : {}), k, ...(d ? { d } : {}) }); // prettier-ignore
      },
    };
  }

  /** The player sat down on a coaster, whose station is `at`; null: they are off it. */
  sit(at: null): void;
  sit(at: Facing & { y: number }, ride: Together, over?: (id: number) => Readonly<Vector3> | null): void;
  sit(
    at: (Facing & { y: number }) | null,
    ride?: Together,
    over?: (id: number) => Readonly<Vector3> | null,
  ): void {
    if (!at || !ride) {
      if (!this.sits) return;
      this.sits = null;
      this.teller.fresh();
      return;
    }
    this.sits = { at, ride, heard: this.line.box.clock.heard, over: over ?? null };
    // (Any word about a game is answered with what time it is there: the train goes by that.)
    if (!this.line.you || !this.line.others().length) return;
    this.line.send({ t: 'sg', a: 'due' });
    this.asks = performance.now();
  }

  /** When the room was asked what time it is (page clock, ms): how long the answer takes is how long the line is. */
  private asks: number | null = null;

  /** A friend to ride with, who is in the station or on the way round: for the card that asks. */
  get ride(): { id: number; coaster: number; name: string; where: string } | null {
    if (this.g.seat) return null;
    const now = this.line.box.clock.now();
    for (const id of this.friends.keys()) {
      const k = this.rideOf(id);
      // (Nobody is asked along by somebody who isn't looking.)
      const calls = !this.friends.get(id)!.away && !this.passed.has(id);
      if (!k) this.passed.delete(id);
      else if (calls && this.catches(k, now))
        return { id, coaster: k[0], name: this.name(id), where: this.coaster(k[0]) };
    }
    return null;
  }
  /** A friend on this one, for its own button. */
  rider(coaster: number): string | null {
    const by = [...this.friends.values()].find((f) => !f.away && this.rideOf(f.id)?.[0] === coaster);
    return by ? this.name(by.id) : null;
  }
  /** Is there still time to sit down for the next one with them? (Long back, they are only looking at their photo.) */
  private catches(k: RideSpot, now: number): boolean {
    const seconds = roundOf(this.g.world.park!.things.get(k[0]));
    return seconds !== null && (k[3] !== BACK || now < k[2] + seconds * 1000 + 15_000);
  }
  /** Not now: neither with this one nor with anybody else who is on it. */
  passOn(id: number): void {
    const on = this.rideOf(id)?.[0];
    for (const f of this.friends.keys()) if (this.rideOf(f)?.[0] === on) this.passed.add(f);
    this.g.notify();
  }

  /** Where a train with friends in it is just now (tests and pictures). */
  get trainAt(): { x: number; y: number; z: number } | null {
    for (const id of this.friends.keys()) {
      const at = this.riders.spot(id);
      if (at) return { x: at.x, y: at.y, z: at.z };
    }
    return null;
  }

  /** The trains with friends in them, but for the one this player is in. */
  private trains(dt: number): void {
    const { g, sits } = this;
    const all = [...this.friends.keys()].flatMap((id): Seen[] => {
      const k = this.rideOf(id);
      const { turns, dodges } = this.friends.get(id)!;
      return k
        ? [{ ...riderOf(id, k), ...turns.all, drove: dodges.now, coaster: k[0], ...this.wearing(id) }]
        : [];
    });
    if (!all.length && !this.riders.busy.size) return;
    const mine = sits && {
      coaster: sits.ride.coaster,
      with: new Set(sits.ride.here().map((o) => o.id)),
    };
    this.riders.frame(all, this.line.box.clock.now(), dt, g.renderer.camera.position, mine);
  }

  /** Is this one in the room that this player is in? */
  withMe(id: number): boolean {
    return this.company?.here.get(id)?.state === 'in';
  }

  /** Who of them is in this building (`door`: behind this one of its doors). */
  within(kind: 'building' | 'civic', id: number, door?: number): number[] {
    return [...this.friends.keys()].filter((f) => {
      const r = this.roomOf(f);
      return r && r[0] === (kind === 'civic' ? 1 : 0) && r[1] === id && (door === undefined || r[2] === door);
    });
  }

  /** "Sam is in here", by a door with a friend behind it; null: nobody is. */
  hereWords(kind: 'building' | 'civic', id: number, door?: number): string | null {
    const all = this.within(kind, id, door).map((f) => this.name(f));
    if (!all.length) return null;
    if (all.length > 2) return `${all.length} friends are in here`;
    return `${all.join(' and ')} ${all.length > 1 ? 'are' : 'is'} in here`;
  }

  /** Is this one hiding from me? Then nothing on the page gives them away. */
  hides(id: number): boolean {
    const g = this.game;
    if (g?.kind !== 'hide' || (g.phase !== 'go' && g.phase !== 'ready')) return false;
    const me = player(g, this.line.you);
    const it = player(g, id);
    return !!me && looks(g, me) && it?.state === 'in' && id !== g.seeker;
  }

  /** Is anybody of them down in the street? */
  get anyDown(): boolean {
    return this.friends.size > 0;
  }

  private hear(w: StreetWord, at: number): void {
    if (w.t === 'gone') {
      // (Whoever drives the player is thought to go on for a moment: lines drop, and come back.)
      const keep = this.along.dropped();
      for (const id of [...this.friends.keys()]) if (id !== keep) this.forget(id);
      this.company?.dropped();
      this.company?.teller.fresh();
      this.called = null;
      // (A game that is on goes on for them till the line is back: their own watch says when they are home.)
      if (this.me && this.on) this.alone ??= at + GAME.grace;
      else this.over();
      this.teller.fresh();
      this.g.notify();
      return;
    }
    if (w.t === 'cheer') return void this.cheered(w.from, w.e);
    if (w.t === 'notice') return void this.g.street?.say(w.text);
    if (w.t === 'sg') {
      const took = at - (this.asks ?? -Infinity);
      this.asks = null;
      if (took >= 0 && took < 1500) this.line.box.clock.trip(took);
      return this.told(w.game, w.now, at);
    }
    if ('slow' in w) return void (this.teller.slow = true);
    if (w.from === this.line.you) return;
    let f = this.friends.get(w.from);
    if ('up' in w) {
      if (!f) return;
      this.friends.delete(w.from);
      // (Up in the city, or gone from it: the first goes out by the door.)
      this.company?.gone(w.from, !this.line.others().some((p) => p.id === w.from));
      if (this.called?.id === w.from) this.called = null;
      this.drop(f);
      return this.g.drawNow();
    }
    if (!f) {
      f = new Friend(w.from, this.colour(w.from));
      this.friends.set(w.from, f);
      this.group.add(f.group);
      this.g.drawNow();
    }
    const did = f.hear(w, at);
    this.company?.hear(f, w, at);
    this.along.hear(f, w);
    if (did === 'call') this.calledBy(f);
    else if (did && (!f.inside || f.rides !== null)) this.sound(did, f);
  }

  /** Nothing is known of this one any more. */
  forget(id: number): void {
    const f = this.friends.get(id);
    this.friends.delete(id);
    if (f) this.drop(f);
  }

  private drop(f: Friend): void {
    const { strangers } = this.g.renderer.traffic.flow;
    const i = strangers.indexOf(f.stranger);
    if (i >= 0) strangers.splice(i, 1);
    f.dispose();
  }

  /** What a friend does is heard from where they are: nearer is louder. */
  private sound(what: 'horn' | 'wave', f: Friend): void {
    const { street } = this.g;
    const p = this.along.spot(f)?.at ?? f.track.last;
    if (!street || !p) return;
    const at = { x: p.x, z: p.z };
    if (what === 'horn' && f.rides !== null) street.sounds.play('hornSqueeze', { at });
    else if (what === 'horn') street.sounds.horn(f.car?.model ?? 'hatch', at);
    else street.sounds.play('wave', { at });
  }

  /** "Come here!" from one of them: it stands on the screen for a while, with the way there. */
  private calledBy(f: Friend): void {
    if (this.hides(f.id) || this.withMe(f.id)) return;
    this.called = { id: f.id, at: performance.now() };
    const { street, audio } = this.g;
    if (street) street.sounds.play('hail');
    else audio?.play('alert');
    this.g.notify();
    this.g.drawNow();
  }
  /** The call that stands now, if one does. */
  get call(): { id: number; words: string } | null {
    const { called } = this;
    if (!called || performance.now() - called.at > CALLS.stands || !this.friends.has(called.id)) return null;
    const p = this.people().find((o) => o.id === called.id);
    if (!p || p.with || p.hidden) return null;
    return { id: p.id, words: p.room ?? p.where ?? 'in the street' };
  }
  answered(): void {
    this.called = null;
    this.g.notify();
  }

  /** The bells of a game: a count, the off, somebody found. */
  private ring(what: 'tick' | 'go' | 'found' | 'won'): void {
    const sounds = this.g.street?.sounds;
    if (!sounds) return;
    if (what === 'tick') sounds.play('countTick');
    else if (what === 'go') sounds.play('countGo');
    else if (what === 'found') sounds.play('hail');
    else sounds.play('wellDone');
  }

  /** One of the set reactions, from a friend or from this player: over whoever sent it. False: they aren't on show. */
  cheered(id: number, e: number): boolean {
    const what = MATCH.emotes[e];
    if (!what) return false;
    const in_ = this.company;
    if (in_ && (id === this.line.you || this.withMe(id))) {
      in_.emotes.set(id === this.line.you ? 'you' : `mate:${id}`, { what, at: performance.now() });
      return true;
    }
    if (id === this.line.you) {
      if (!this.g.street) return false;
      this.g.street.say(what);
      return true;
    }
    if (!this.friends.has(id) && !this.balloons.has(id)) return false;
    return this.tags.emote(id, what, performance.now());
  }

  cheer(e: number): void {
    if (this.line.cheer(e)) this.cheered(this.line.you, e);
  }

  // ------------------------------------------------------------------ a frame

  /** After the player has moved and before the city is drawn; `dt` in seconds. */
  frame(dt: number): void {
    const { g, line } = this;
    const now = performance.now();
    const r = g.renderer;
    const s = g.street;
    if (s !== this.was) this.changeOver(s);
    if (line.you) this.you = line.you;
    const others = line.others();
    const ids = new Set(others.map((p) => p.id));
    // (Somebody new, or the line is: a room that slept meanwhile has forgotten who is where.)
    if (line.comings !== this.comings || [...ids].some((id) => !this.others.has(id))) {
      this.teller.fresh();
      this.company?.teller.fresh();
      this.sits?.ride.fresh();
      this.along.fresh();
    }
    this.comings = line.comings;
    this.others = ids;
    this.say(s, now);
    this.trains(dt);
    if (this.after) this.goAfter(s, now);

    const near = !!s && s.phase !== 'up';
    const cam = r.camera.position;
    const still = g.lessMotion;
    if (this.blobs) {
      // (A phone goes over to shadows of the sun's when it has the time for them: `Street.shift`.)
      this.blobs.mesh.visible = !r.lighting.sun.castShadow;
      this.blobs.begin();
    }
    const { strangers } = r.traffic.flow;
    const tags: TagWants[] = [];
    this.named = g.photo ? [] : tags;
    const doors = new Map<string, number>();
    // (Whoever sits in the train with them, or in the car, needs no name over the hat; on the dodgems one looks for them.)
    const beside = new Set(this.sits?.ride.here().map((o) => o.id));
    for (const id of this.along.beside) beside.add(id);
    for (const [id, f] of this.friends) {
      const last = f.track.last;
      const far =
        near && s.phase === 'on' ? null : last && Math.hypot(cam.x - last.x, cam.y - last.y, cam.z - last.z);
      if (!this.along.shown(f)) f.show(now, dt, far, still);
      if (near && f.at && !f.car && s.lens?.past) f.stand(s.lens.past(f.at.x, f.at.z));
      if (this.blobs) f.shade(this.blobs);
      const { at } = f;
      if (!at) continue;
      // (In the mayor's pond they stand in the water, and not on it.)
      if (!f.car) f.group.position.y -= this.g.renderer.home.deep(at.x, at.y, at.z);
      const there = strangers.indexOf(f.stranger);
      const seen = !f.inside && !f.away;
      if (!seen && there >= 0) strangers.splice(there, 1);
      else if (seen && there < 0) strangers.push(f.stranger);
      if (this.hides(id)) continue;
      if (beside.has(id)) {
        // (Nor does whoever sits in the same car have a ride to ask.)
        const p = this.sits?.over?.(id);
        const by = { note: null, edge: false, dim: false, off: 0 };
        if (p) tags.push({ id, name: this.name(id), colour: this.colour(id), x: p.x, y: p.y, z: p.z, ...by });
        continue;
      }
      const rides = this.riders.spot(id);
      if (rides) {
        const { x, y, z, nth } = rides;
        const off = near ? Math.hypot(x - s.self.x, z - s.self.z) : 0;
        const note = nth || off ? null : this.roomWords(id);
        const by = { edge: near, dim: off > 260, off, up: nth * STACK };
        tags.push({ id, name: this.name(id), colour: this.colour(id), x, y, z, note, ...by });
        continue;
      }
      const seat = this.along.spot(f);
      if (seat) {
        // (Over the car, one over the other.)
        const { x, y, z } = seat.at;
        const off = near ? Math.hypot(x - s.self.x, z - s.self.z) : 0;
        const by = { edge: false, dim: off > 260, off, up: seat.nth * STACK };
        const what = { id, name: this.name(id), colour: this.colour(id) };
        tags.push({ ...what, x, y: y + seat.tall, z, note: null, ...by });
        continue;
      }
      const off = near ? Math.hypot(at.x - s.self.x, at.z - s.self.z) : 0;
      const room = this.roomWords(id);
      // (Several behind one door: their names one over the other.)
      const key = room ? `${Math.round(at.x)}/${Math.round(at.z)}` : '';
      const up = key ? (doors.get(key) ?? 0) : 0;
      if (key) doors.set(key, up + 1);
      tags.push({
        ...{ id, name: this.name(id), colour: this.colour(id), x: at.x, y: at.y + f.tall, z: at.z },
        ...{ note: f.away ? 'away' : (room ?? (near && off > 14 ? metres(off) : null)) },
        ...{ edge: near, dim: off > 260 || f.away, off, up: up * STACK },
      });
    }
    this.blobs?.end();
    this.along.frame(dt);
    if (s?.phase === 'on' && !s.indoors.busy && !s.guest && !this.held) this.room(s, dt);
    if (near) this.above(others, tags, dt, still);
    else this.clearBalloons();
    this.play(s, now, dt);
  }

  /** Two friends in one place: this player makes room, as the other does on their own page, but never into a wall. */
  private room(s: Street, dt: number): void {
    const { car, walker } = s;
    const me = car?.body ?? walker;
    const size = car ? car.body.size : { half: 0.4, wide: 0.4 };
    const there: Shape[] = [];
    for (const [id, f] of this.friends)
      if (f.at && !f.inside && !f.away && Math.abs(f.at.y - me.y) < 2)
        there.push({ ...f.stranger, id, drives: !!f.car });
    const { x, z, heading } = me;
    const go = makeRoom({ id: this.line.you, x, z, heading, ...size, drives: !!car }, there, dt);
    if (!go) return;
    this.around.gather(s.place, x, z, size.wide + 1, me.y + 0.5, me.y + 1.4);
    slide(this.around, me, go.x, go.z, size.wide, this.moved);
    me.x = this.moved.x;
    me.z = this.moved.z;
  }
  private readonly around = new Around();
  private readonly moved: Moved = { x: 0, z: 0, nx: 0, nz: 0, hit: false };

  private named: TagWants[] = [];
  /** Once the camera stands where it will: the names over them. */
  names(): void {
    const { canvas, camera } = this.g.renderer;
    const { w, h } = this.g.screenFit.size;
    const now = performance.now();
    if (this.named.length && now - this.looked > 200) {
      this.looked = now;
      this.covers = coversOn(canvas, w);
      const of = canvas.getBoundingClientRect();
      this.tags.around = [...document.querySelectorAll(OVER)].map((e) => coverOf(e, of));
    }
    this.tags.update(this.named, camera, w, h, now, this.covers);
  }
  /** What there is on the screen for their names to keep out from under: looked for now and then. */
  private covers: Cover[] = [];
  private looked = 0;

  /** Those who are up over the city, each a balloon where they look. */
  private above(others: readonly StreetPerson[], tags: TagWants[], dt: number, still: boolean): void {
    const seen = new Set<number>();
    for (const p of others) {
      if (this.friends.has(p.id)) continue;
      const eye = this.line.eye(p.id);
      let b = this.balloons.get(p.id);
      if (!eye) continue;
      if (!b) {
        b = new Balloon(this.colour(p.id));
        this.balloons.set(p.id, b);
        this.group.add(b.group);
      }
      seen.add(p.id);
      const ground = Math.max(0, this.g.world.ground.h(eye.x, eye.z));
      b.show(eye.x, eye.z, ground, eye.far, dt, still);
      const { x, z } = b.group.position;
      tags.push({
        ...{ id: p.id, name: p.name, colour: this.colour(p.id), x, y: b.name, z },
        ...{ note: 'up above', edge: false, dim: true, off: Infinity },
      });
    }
    for (const [id, b] of this.balloons)
      if (!seen.has(id)) {
        b.dispose();
        this.balloons.delete(id);
      }
  }

  private clearBalloons(): void {
    for (const b of this.balloons.values()) b.dispose();
    this.balloons.clear();
  }

  /** The player went down, or came back up. */
  private changeOver(s: Street | null): void {
    this.was = s;
    this.open = false;
    this.held = null;
    if (this.blobs) {
      this.blobs.mesh.removeFromParent();
      this.blobs.dispose();
      this.blobs = null;
    }
    if (!s) return;
    this.teller.fresh();
    if (!this.g.settings.shadows) {
      this.blobs = new Blobs();
      this.group.add(this.blobs.mesh);
    }
  }

  /** Where this player is, when that is news to somebody. */
  private say(s: Street | null, now: number): void {
    const { line } = this;
    // (In a room, the room says it; on a coaster, the seat.)
    if (this.company || this.sits) return;
    const here = !!s && s.phase !== 'up' && !!line.you;
    if (!here) {
      if (this.down && line.you) line.send({ t: 'st', up: true });
      this.down = false;
      return;
    }
    // (In a friend's car it is said from the seat.)
    if (this.along.say(s, now)) return;
    const others = line.others();
    const watching: Watcher[] = [];
    for (const p of others) {
      const f = this.friends.get(p.id);
      const at = f && (this.along.spot(f)?.at ?? f.at);
      if (at) watching.push({ x: at.x, z: at.z, reach: 0 });
      else {
        const eye = line.eye(p.id);
        if (eye) watching.push({ x: eye.x, z: eye.z, reach: eye.far * 0.6 });
        // (A region says nothing of where its own player looks: as from a good way off.)
        else if (line.kind !== 'room') watching.push({ x: s.self.x, z: s.self.z + 200, reach: 0 });
      }
    }
    const more = this.along.more(now);
    if (more.j && now - this.teller.at > 250) this.teller.nudge();
    const m = this.teller.next(s.self, this.worn(s), others.length ? watching : null, now);
    if (!m) return;
    this.along.told(more, now);
    this.tellAll({ ...(m as StreetPlace), ...more });
  }

  /** What they look like, as the others are told. */
  worn(s: Street | null): StreetLook {
    const on = s ? s.self.look : myLook();
    const car = s?.self.car;
    return {
      cap: s ? s.self.colours.cap : accentOf(on, myColour(this.line.color)),
      car: car ? [car.model, car.colour] : null,
      ...(isPlain(on) ? {} : { l: listOf(on) }),
    };
  }

  /** (A page that is out of sight says so once, and then nothing.) */
  private asleep = false;

  tellAll(m: StreetPlace): void {
    if (this.asleep) return;
    this.down = true;
    this.line.send(this.calls ? { ...m, c: this.calls } : m);
  }

  // ------------------------------------------------------------------ in a room

  /** This player is in a room now (null: out of it again), by its door out there. */
  indoors(company: Company | null, door = NO_DOOR): void {
    if (company === this.company) return;
    this.company = company;
    this.teller.fresh();
    if (!company) return;
    const { line, g } = this;
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const mates = this;
    const party: Party = {
      friends: this.friends,
      get you() {
        return line.you;
      },
      get others() {
        return line.others().length;
      },
      get look() {
        return mates.worn(g.street);
      },
      door,
      get slow() {
        return mates.teller.slow;
      },
      time: (at) => line.box.clock.now(at),
      send: (m) => this.tellAll(m),
    };
    company.meet(party);
  }

  /** Their page is out of sight, or in it again: the others see them fade, and come back. */
  private readonly seen = () => {
    if (document.visibilityState === 'hidden') return this.unseen();
    this.asleep = false;
    this.teller.fresh();
    this.company?.teller.fresh();
    this.sits?.ride.fresh();
    this.along.fresh();
  };
  private readonly unseen = () => {
    if (this.asleep) return;
    const now = performance.now();
    if (!this.down || !this.line.you || !this.line.others().length) return;
    const s = this.g.street;
    if (this.company) this.company.away(now);
    // (`rideOf`: an empty seat for as long as nobody looks at it, but not in the middle of a round.)
    else if (this.sits)
      this.tellAll({ t: 'st', s: toSample({ ...this.sits.at, speed: 0, doing: 'away' }, now) });
    else if (s) this.tellAll({ t: 'st', s: toSample({ ...s.self, speed: 0, doing: 'away' }, now) });
    this.asleep = true;
  };
  /** Their page is closed, and nobody comes back to that seat: they are off the ride first, and then out of sight. */
  private readonly shut = () => {
    if (this.sits && this.line.you && this.line.others().length) {
      this.asleep = false;
      this.tellAll({
        t: 'st',
        s: toSample({ ...this.sits.at, speed: 0, doing: 'inside' }, performance.now()),
      });
    }
    this.unseen();
  };

  /** They have done something with their hands to something out there: which part of it, 1 to 63 (`HANDS`). */
  did(part: number): void {
    this.teller.did(part, performance.now());
  }

  /** The horn: with the next word. */
  honk(): void {
    this.teller.beep();
  }

  // ------------------------------------------------------------------ getting about

  /**
   * The nearest friend on foot out in the street, and awake, no further than `reach` (m) from there; null: nobody. (Not
   * whoever is racing, who would have somebody in the way; nor whoever hides, who would be given away.)
   */
  near(at: { x: number; z: number }, reach: number): number | null {
    let best: number | null = null;
    for (const [id, f] of this.friends) {
      const p = f.track.last;
      if (!p || f.car || f.inside || f.away || this.hides(id) || this.rideOf(id)) continue;
      if (this.on && player(this.game, id)?.state === 'in') continue;
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d <= reach) [best, reach] = [id, d];
    }
    return best;
  }

  /** Where a friend is by the last that was heard: in somebody's car, where that is. */
  private placeOf(id: number): Pose | null {
    const f = this.friends.get(id);
    return (f && (this.along.spot(f)?.at ?? f.track.last)) || null;
  }

  /** Down beside a friend, from above; or across town to them. */
  async goTo(id: number): Promise<void> {
    const p = this.placeOf(id);
    if (!p || this.hides(id)) return;
    this.open = false;
    if (this.called?.id === id) this.called = null;
    const { g } = this;
    // (With them already.)
    if (this.withMe(id)) return g.notify();
    const ride = this.rideOf(id);
    if (ride && !g.seat) return void (await g.rideCoaster(ride[0]));
    g.street?.indoors.drop();
    // (A room gone into by its building's card: nobody stands at its door out there.)
    if (g.screen === 'inside') await g.insideLeave?.();
    if (!g.street && !(await g.goDown({ x: p.x, z: p.z }))) return;
    const s = g.street as Street | null;
    const now = this.placeOf(id) ?? p;
    if (!s) return;
    // Behind a door: in after them, once the way down is over and the houses round it are there.
    const room = this.roomOf(id);
    const since = performance.now();
    this.after = room && { room, x: now.x, z: now.z, since, till: since + LOOK };
    this.put(s, beside(g.world, now, g.renderer.controller.goal.yaw), now.y + 1.2);
  }

  /** In at the door of the friend they are after, from its step. */
  private goAfter(s: Street | null, now: number): void {
    const { room, x, z, till, since } = this.after!;
    if (!s || now > Math.min(till, since + LOOK * 5) || this.hiding) return void (this.after = null);
    // (Still on their way down, or out of another room: the looking hasn't begun.)
    if (s.phase !== 'on' || s.indoors.busy || this.g.screen) return void (this.after!.till = now + LOOK);
    if (s.car) return s.controls.press('act');
    const kind = room[0] ? 'civic' : 'building';
    const { world } = this.g;
    const lot = room[0] ? world.civics.get(room[1]) : world.buildings.get(room[1]);
    s.place.look(lot?.x ?? x, lot?.z ?? z);
    const b = s.place.buildings.find((o) => o.kind === kind && o.id === room[1]);
    if (!b) return;
    this.after = null;
    const doors = s.place.doors(b);
    const far = (d: { x: number; z: number }) => Math.hypot(d.x - x, d.z - z);
    const door = doors.reduce((best, d, k) => (far(d) < far(doors[best]!) ? k : best), 0);
    const at = doors[door] && doorstep(s.place, doors[door], WALK.r);
    if (!at) return;
    this.put(s, { ...at, heading: at.heading + Math.PI }, at.y + 0.6);
    s.indoors.enter(b, door, room[2]);
  }

  /** "Come here!": a card on the others' screens with the way to here. False: too soon. */
  callAll(): boolean {
    const now = performance.now();
    const s = this.g.street;
    if (now - this.callAt < CALLS.every || !this.line.others().length || !(s || this.company)) return false;
    this.callAt = now;
    this.calls++;
    this.teller.nudge();
    this.company?.teller.nudge();
    this.along.fresh();
    if (this.company) this.company.emotes.set('you', { what: 'Come here!', at: now });
    else s?.say('Come here!');
    this.open = false;
    return true;
  }

  /** Set the player down there, on foot or in what they drive: on the highest floor under `up` (m). */
  put(s: Street, at: Facing, up: number): void {
    s.alight();
    s.place.look(at.x, at.z);
    if (s.car) {
      s.car.body.put(s.place, at.x, at.z, up, at.heading);
      s.view.set({ ...s.car.body, speed: 0 }, true);
    } else {
      s.walker.put(s.place, at.x, at.z, up, at.heading);
      s.view.set(s.walker, false);
    }
  }

  // ------------------------------------------------------------------ the games

  private get roads(): Roads {
    return { net: this.g.world.net, state: this.g.world.netState };
  }

  /** The room's clock now (ms). */
  now(): number {
    return this.clock.at(performance.now());
  }

  get me() {
    return player(this.game, this.line.you || this.you);
  }

  /** Has the game begun, and is it not over yet? */
  private get on(): boolean {
    return this.game?.phase === 'ready' || this.game?.phase === 'go';
  }

  /** Are they in a round of hide and seek? (Nobody goes indoors then: they would never be found.) */
  get hiding(): boolean {
    const { game: g } = this;
    return g?.kind === 'hide' && g.phase !== 'over' && this.me?.state === 'in';
  }

  /** Are they in a game that has begun? */
  get playing(): boolean {
    const { game: g } = this;
    return (g?.phase === 'ready' || g?.phase === 'go') && this.me?.state === 'in';
  }

  /** Ask the others for a game from here. Null, or why not. */
  ask(kind: GameKind, long = false): string | null {
    const s = this.g.street;
    if (!s || !this.line.you) return 'You’re not connected just now.';
    if (!this.line.others().length) return 'Nobody else is here yet.';
    if (this.game && this.game.phase !== 'over') return 'There’s a game on already.';
    const { self } = s;
    const at: [number, number, number, number] = [self.x, self.y, self.z, self.heading];
    this.tell(s);
    if (kind === 'hide') this.line.send({ t: 'sg', a: 'make', kind, at });
    else {
      const c = course(this.roads, self, long ? RACES.long : RACES.short, Math.random());
      if (!c) return 'A race needs a street here and somewhere to go.';
      const y = Math.max(0, this.g.world.ground.h(c.from.x, c.from.z));
      this.line.send({
        ...{ t: 'sg', a: 'make', kind, at: [c.from.x, y, c.from.z, c.from.heading] },
        ...{ to: [c.to.x, c.to.z], len: c.length },
      });
    }
    this.open = false;
    return null;
  }

  act(a: 'join' | 'leave' | 'start' | 'again'): void {
    const { game: g } = this;
    if (!g) return;
    if (a === 'leave' && !this.me) return this.dismiss();
    const s = this.g.street;
    if (a === 'join' && !s) {
      // Down beside whoever asked first; the room is told once they are there.
      void this.g.goDown({ x: g.at[0], z: g.at[2] }).then((ok) => ok && (this.joining = g.id));
      return;
    }
    if (s) this.tell(s);
    this.line.send({ t: 'sg', a });
    if (a === 'leave') this.held = null;
  }
  private joining = 0;

  /** A result, or an invitation not wanted, is put away on this page. */
  dismiss(): void {
    this.waved = this.game?.id ?? 0;
    this.g.drawNow();
  }
  private waved = 0;
  get dismissed(): boolean {
    return !!this.game && this.waved === this.game.id;
  }

  /** The room must know where this player is before it hears what they ask. */
  private tell(s: Street): void {
    this.teller.fresh();
    this.say(s, performance.now());
  }

  /** The line went in the middle of a game: until when the room waits for them (page clock). */
  private alone: number | null = null;
  /** Their number there, while the line is down too. */
  private you = 0;
  private over(): void {
    this.alone = null;
    this.game = null;
    this.clock = new RoomClock();
  }

  private told(said: StreetGame | null, room: number, at: number): void {
    // (Home while the line was down: said again at once, while the room still takes their watch's word for it.)
    if (this.alone !== null && this.asked.done) this.asked.done = -Infinity;
    this.alone = null;
    this.clock.hear(room, at);
    this.become(said && begun(said, this.now()));
  }

  /** The game as it is now, from the room or by the clock. */
  private become(g: StreetGame | null): void {
    const was = this.game;
    this.game = g;
    const s = this.g.street;
    const me = this.me;
    if (g && me && s && s.phase !== 'up') {
      if (g.id !== was?.id || !player(was, me.id)) this.asked.done = 0;
      if (was?.id !== g.id || was.phase !== g.phase) {
        // (The word that it begins may come after the off, on a poor line: to the grid first, all the same.)
        const late = g.phase === 'go' && (was?.id !== g.id || was.phase === 'gather');
        if (late && g.kind === 'race') this.phase(s, { ...g, phase: 'ready' });
        this.phase(s, g);
      }
      if (was && was.id === g.id)
        for (const p of g.players) {
          const before = player(was, p.id);
          if (before?.state === 'in' && p.state === 'found') {
            this.ring('found');
            s.say(this.foundWords(p.id, p.by ?? 0));
          }
        }
    }
    if (!g || g.phase !== 'ready') this.held = null;
    this.g.notify();
    this.g.drawNow();
  }

  private foundWords(id: number, by: number): string {
    const you = this.line.you;
    if (!by) return id === you ? 'Too far away: you’re found' : `${this.name(id)} went too far`;
    if (id === you) return `${this.name(by)} found you! Help look`;
    return by === you ? `You found ${this.name(id)}!` : `${this.name(by)} found ${this.name(id)}`;
  }

  /** The game goes from one thing to the next. */
  private phase(s: Street, g: StreetGame): void {
    const you = this.me!.id;
    this.counted = -1;
    // (It begins in the street, for whoever is still indoors or on a ride too.)
    if (g.phase === 'ready') {
      s.indoors.drop();
      this.g.seat?.leave();
    }
    // (Nor does anybody race by the arrows of the job they were on.)
    if (g.phase === 'ready') for (const p of s.parts) p.called?.();
    // (And everybody plays for themselves: out of whoever's car they were in.)
    if (g.phase === 'ready') s.alight();
    if (g.phase === 'ready' && g.kind === 'race') {
      // On the grid, at the wheel: whoever is on foot is given a car in their colour, so that nobody runs for it.
      const slot = grid(
        this.roads,
        face(g),
        Math.max(
          0,
          g.players.findIndex((p) => p.id === you),
        ),
      );
      if (!s.car) s.board(new OwnCar('hatch', this.colour(you)), false);
      this.put(s, slot, this.land(slot) + 2);
      this.held = slot;
    } else if (g.phase === 'ready') {
      const start = face(g);
      const off = Math.hypot(s.self.x - start.x, s.self.z - start.z);
      this.bring = you === g.seeker || off > BESIDE;
      this.beside(s, g);
    } else if (g.phase === 'go') {
      this.ring('go');
      s.say(
        g.kind === 'race' ? 'Go!' : you === g.seeker ? 'Ready or not, here you come!' : 'They’re coming!',
      );
    } else if (g.phase === 'over') this.ring('won');
  }

  /** Hide and seek starts on foot, everybody beside whoever counts: first out of the car, and then over there. */
  private beside(s: Street, g: StreetGame): void {
    if (s.car) return s.controls.press('act');
    if (!this.bring) return;
    this.bring = false;
    const you = this.me!.id;
    const seeks = you === g.seeker;
    const a = you * 2.4;
    const off = seeks ? 0 : 2.5;
    const at = { x: g.at[0] + Math.cos(a) * off, z: g.at[2] + Math.sin(a) * off, heading: g.at[3] };
    this.put(s, at, g.at[1] + 1.2);
    const { x, z, heading } = s.walker;
    if (seeks) this.held = { x, z, heading };
  }
  private bring = false;

  /** This player's part in the game, and what it puts in the street. */
  private play(s: Street | null, now: number, dt: number): void {
    // (On a poor line the word that it is off may be seconds late: it is off for everybody at the same moment.)
    if (this.alone !== null && now > this.alone) {
      this.over();
      this.g.notify();
    }
    const due = this.game && begun(this.game, this.now());
    if (due !== this.game) this.become(due);
    const { game: g, asked } = this;
    this.standing = NOWHERE;
    const down = s && s.phase !== 'up' ? s : null;
    if (this.joining && down?.phase === 'on') {
      if (g?.id === this.joining && g.phase === 'gather') this.act('join');
      this.joining = 0;
    }
    this.mark(g, !!down);
    this.marks.frame(dt, down?.self ?? this.g.renderer.camera.position, GAME.area);
    if (!g) return;
    const room = this.now();
    // Nothing heard though it is time (a room without a timer, or one that slept): it is asked to look.
    if (room > g.until + 1200 && now - asked.due > 2500) {
      asked.due = now;
      this.line.send({ t: 'sg', a: 'due' });
    }
    const me = this.me;
    if (!down || !me) return;
    if (g.phase === 'ready' || g.phase === 'go') {
      const left = Math.ceil((g.until - room) / 1000);
      if (left !== this.counted && left > 0 && left <= (g.phase === 'ready' ? 3 : 5)) this.ring('tick');
      this.counted = left;
    }
    if (g.phase === 'ready') return this.hold(down, g);
    if (g.phase !== 'go') return;
    if (g.kind === 'race') this.race(down, g, room, now);
    else this.seek(down, g, room);
  }

  /** Till the off they stand where they were put. */
  private hold(s: Street, g: StreetGame): void {
    if (g.kind === 'hide') this.beside(s, g);
    const at = this.held;
    if (!at) return;
    s.controls.stick.x = s.controls.stick.y = 0;
    if (s.car && g.kind === 'race') {
      // (Put there anew each time: a car that is only held thinks it is stuck, and backs out of it at the off.)
      const b = s.car.body;
      b.put(s.place, at.x, at.z, b.y + 1, at.heading);
    } else if (!s.car) Object.assign(s.walker, { x: at.x, z: at.z, vx: 0, vz: 0 });
  }

  private race(s: Street, g: StreetGame, room: number, now: number): void {
    const to = { x: g.to![0], z: g.to![1] };
    const f = this.fieldTo(to);
    const crow = Math.hypot(s.self.x - to.x, s.self.z - to.z);
    this.standing = { ...NOWHERE, left: Math.max(0, f.toGo(s.self) ?? crow) };
    if (this.me?.state !== 'in') return this.marks.way([]);
    if (crow < HOME) {
      if (now - this.asked.done > 1500) {
        const first = !this.asked.done;
        if (first) this.asked.off = room - g.began;
        this.asked.done = now;
        this.tell(s);
        this.line.send({ t: 'sg', a: 'done', ms: Math.max(0, Math.round(this.asked.off)) });
        if (first) {
          this.ring('won');
          s.say('You’re home!');
        }
      }
      return this.marks.way([]);
    }
    if (now - this.wayAt < 250) return;
    this.wayAt = now;
    // The arrows stay where they lie on the road as one drives over them: the first is at a whole step from the end.
    const gap = 11;
    const first = this.standing.left % gap;
    const way = f.way(s.self, 95, gap, first < 5 ? first + gap : first);
    this.marks.way(way.map((p) => ({ ...p, y: this.surface(p) })));
    this.wayBy = way.length;
  }

  private seek(s: Street, g: StreetGame, room: number): void {
    // On foot, all of them: a car is no place to hide and no way to look.
    if (s.car) s.controls.press('act');
    const me = this.me!;
    let warm: Standing['warm'] = null;
    if (looks(g, me) && g.until - room < 75_000) {
      let near = Infinity;
      for (const p of g.players) {
        if (p.state !== 'in' || p.id === g.seeker) continue;
        const at = this.friends.get(p.id)?.at;
        if (at) near = Math.min(near, Math.hypot(at.x - s.self.x, at.z - s.self.z));
      }
      if (near < Infinity) warm = near < 14 ? 'hot' : near < 38 ? 'warm' : 'cold';
    }
    const astray = me.astray === undefined ? null : Math.max(0, me.astray + GAME.astray - room);
    this.standing = { left: 0, warm, astray };
  }

  /** Tests and pictures: `m` metres short of the finish, by road, facing it. */
  short(m: number): boolean {
    const s = this.g.street;
    const to = this.game?.to;
    if (!s || !to) return false;
    const way = this.fieldTo({ x: to[0], z: to[1] }).way(s.self, 1e5, 2);
    const at = way[way.length - 1 - Math.round(m / 2)];
    if (at) this.put(s, at, this.g.world.roadHeight(at.seg, at.s, at.x, at.z) + 1.2);
    return !!at;
  }

  private land(p: { x: number; z: number }): number {
    return Math.max(0, this.g.world.ground.h(p.x, p.z));
  }

  /** How high a road's own surface is drawn there. */
  private surface(p: { x: number; z: number; seg: number; s: number }): number {
    return this.g.world.roadHeight(p.seg, p.s, p.x, p.z) + ASPHALT;
  }

  private fieldTo(to: { x: number; z: number }): Field {
    const key = `${to.x}/${to.z}/${this.g.world.roadsVersion}`;
    if (this.field?.key !== key) this.field = { key, field: new Field(this.roads, to) };
    return this.field.field;
  }

  /** The finish and the edge of the hiding place, while there is such a game and somebody down to see them. */
  private mark(g: StreetGame | null, down: boolean): void {
    const on = g && down && g.phase !== 'over' && (g.kind === 'race' || !!this.me);
    const key = on ? `${g.id}/${g.kind}` : '';
    if (key === this.marked) return;
    this.marked = key;
    if (!on) return this.marks.clear();
    if (g.kind === 'hide') return this.marks.area(g.at[0], g.at[1], g.at[2], GAME.area);
    const { world } = this.g;
    const to = { x: g.to![0], z: g.to![1] };
    const hit = world.net.nearestSegment(to, 20, (id) => !isRail(world.netState.segments.get(id)!.type));
    if (!hit) return this.marks.finish({ ...to, y: Math.max(0, world.ground.h(to.x, to.z)), heading: 0 }, 9);
    const t = world.net.curve(hit.seg).tangentAt(hit.s);
    this.marks.finish(
      {
        ...{ x: hit.x, z: hit.z, y: this.surface(hit) },
        heading: Math.atan2(t.z, t.x),
      },
      ROAD_TYPES[world.netState.segments.get(hit.seg)!.type].width,
    );
  }

  /** For tests and tools. */
  report() {
    const g = this.game;
    return {
      ...{ kind: this.line.kind, you: this.line.you, open: this.open },
      sent: this.teller.count + (this.company?.teller.count ?? 0) + this.along.words,
      along: this.along.report(),
      call: this.call,
      ...{ held: !!this.held, standing: this.standing, arrows: this.wayBy, tags: this.tags.shown() },
      others: this.people(),
      friends: [...this.friends].map(([id, f]) => ({
        // The floor this page has under them (null: too far off to know), to hold their height against.
        floor: f.at && this.floorUnder(f.at),
        ...{ id, at: f.at && { ...f.at }, scale: f.scale, car: f.car?.model ?? null, heard: f.heard },
        look: listOf(f.look),
        ...{ room: roomKey(f.said?.m.r), away: f.away, rides: f.rides, seat: f.along?.[1] ?? null },
        last: f.track.last && { ...f.track.last },
      })),
      balloons: [...this.balloons.keys()],
      game: g && { ...g, left: Math.round(g.until - this.now()) },
    };
  }

  private floorUnder(p: { x: number; y: number; z: number }): number | null {
    const s = this.g.street;
    if (!s || Math.hypot(p.x - s.self.x, p.z - s.self.z) > NEAR_FLOOR) return null;
    return s.place.floor(p.x, p.z, p.y + 0.7);
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.seen);
    window.removeEventListener('pagehide', this.shut);
    if (this.down && this.line.you) this.line.send({ t: 'st', up: true } satisfies StreetMsg);
    this.line.box.listen(null);
    for (const f of this.friends.values()) this.drop(f);
    this.friends.clear();
    this.clearBalloons();
    if (this.blobs) {
      this.blobs.mesh.removeFromParent();
      this.blobs.dispose();
    }
    this.tags.dispose();
    this.riders.dispose();
    this.marks.dispose();
    this.g.renderer.lampsToo.delete(this.lit);
    this.group.removeFromParent();
  }
}

/** Where in the picture the bar at the top is, a card that asks the player something, and what the city has to say. */
function coversOn(canvas: HTMLElement, w: number): Cover[] {
  const { left, top } = canvas.getBoundingClientRect();
  const out: Cover[] = [];
  for (const el of document.querySelectorAll(
    '.topbar, .mates-card, .seat-home, .toasts > *, .street-sign, .street-big',
  )) {
    const c = el.getBoundingClientRect();
    if (!c.width || !c.height) continue;
    // (Beside the bar is the edge of the screen, with a phone's notch: always below it.)
    const bar = el.classList.contains('topbar');
    const [a, b] = bar ? [0, w] : [c.left - left, c.right - left];
    const thumb = el.classList.contains('street-big');
    // (The small ones along the top are above where any name goes.)
    if (thumb && c.top - top < 60) continue;
    out.push({ left: a, right: b, top: (bar ? 0 : c.top) - top, bottom: c.bottom - top, thumb });
  }
  return out;
}

/** Where in the picture (`of`) something of the page's stands. */
function coverOf(e: Element, of: DOMRect): Cover {
  const r = e.getBoundingClientRect();
  return { left: r.left - of.left, top: r.top - of.top, right: r.right - of.left, bottom: r.bottom - of.top };
}

const NO_DOOR = { x: 0, y: 0, z: 0, heading: 0 };

const face = (g: StreetGame): Facing => ({ x: g.at[0], z: g.at[2], heading: g.at[3] });

/** "120 m", "1.4 km". */
export const metres = (m: number): string =>
  m < 995
    ? `${Math.max(1, Math.round(m / (m < 100 ? 1 : 10)) * (m < 100 ? 1 : 10))} m`
    : `${(m / 1000).toFixed(1)} km`;
