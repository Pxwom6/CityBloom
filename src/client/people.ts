/**
 * Residents with names (City Life, feature 1; docs/plans/city-life-parts.md): the people of the city on this
 * page, `game.life.people`. Who lives where is worked out (`peopleWho.ts`), and so is what they do and think
 * (`peopleLife.ts`); nobody costs anything until someone looks. Only the residents the player follows are
 * kept, with their diaries (`peopleDiary.ts`), beside the city in its save (`SaveMeta.life.people`).
 *
 * Nothing here reaches the sim, a room or a region: all it asks the sim is the read-only `home` query, at
 * most one a second for all the followed together, and once in a while for a home that is on screen.
 */
import type { Game } from '../game';
import { FOLLOW } from '../data/people';
import { lifeReady } from '../data/cityLife';
import { ZONE_R } from '../data/zones';
import type { FrameDiff } from '../sim/protocol';
import type { HomeFacts } from '../sim/systems/homeFacts';
import type { TripSample } from '../sim/systems/traffic';
import { hourOfDay } from '../sim/time';
import { BState } from '../sim/world/buildings';
import type { SaveMeta } from '../sim/save';
import type { LifeMeta, LifePart } from './cityLife';
import { clearest } from './clearView';
import {
  begin as beginDiary,
  cleanFollowed,
  diaryText,
  hear,
  knownOf,
  monthOf,
  newMonth,
  review,
  watch,
  type Followed,
  type Remembered,
} from './peopleDiary';
import {
  AWAY,
  doingOf,
  errandOf,
  isResidents,
  mindOf,
  Outings,
  placeName,
  placeOf,
  roleWords,
  stageOf,
  streetOf,
  strangerOn,
  whereWords,
  type Doing,
  type Household,
  type Mind,
  type Town,
} from './peopleLife';
import {
  fullName,
  personKey,
  personOf,
  residentAt,
  samePerson,
  type Person,
  type PersonId,
} from './peopleWho';

export { cleanFollowed, diaryText, type DiaryEntry, type Followed } from './peopleDiary';
export { personOf, residentsOf, samePerson, type Face, type Person, type PersonId } from './peopleWho';

/** What the test API's `getPeople` tells (`report`). */
export interface PeopleReport {
  ready: boolean;
  open: boolean;
  followed: (Followed & { name: string; age: number; role: string; where: string | null; lines: string[] })[];
  /** Who is out on the streets in view, of those followed: the walker or car each is. */
  out: { name: string; kind: 'walker' | 'car'; id: number }[];
  /** `home` queries asked so far. */
  asked: number;
}

/** Somebody out on the street: which walker or car, and who. */
export interface Sighting {
  kind: 'walker' | 'car';
  id: number;
  person: Person;
}

interface Home {
  facts: HomeFacts | null;
  at: number;
  asking: boolean;
}

/** A home on screen is asked again this long after its last answer (ms), one of the followed's in the panel this long. */
const STALE_MS = 2_000;
const OLD_MS = 10_000;
const HOMES_KEPT = 60;
const MET_KEPT = 400;
/** Homes whose people out and about are remembered: more than there are trips in a round (`TRAFFIC.samples`). */
const OUT_KEPT = 500;
/** As many of a home may be out at once, while it hasn't said how many live there. */
const UNKNOWN_OUT = 2;
/** How far apart the doors are that the player is introduced at, where the town has the streets for it (m). */
const APART = 220;
/** Between questions for the followed (ms). */
const ASK_MS = 1_000;
/** Hours somebody is at work, and at school. */
export const AT_WORK = [8, 17] as const;
export const AT_SCHOOL = [8, 15] as const;

/** The people of the city on this page. */
export class People implements LifePart {
  followed: Followed[] = [];
  asked = 0;
  /** Whose diary the panel has open (`personKey`), or null: everybody's cards. */
  showing: string | null = null;
  /** Whoever the player was just introduced to: their home's inspector opens on them. */
  introduced: PersonId | null = null;
  /** Homes introductions have been to, so that each is to a new door. */
  private called = new Set<number>();
  /** The walker or car last looked at, and its trip: they may arrive while the player is reading. */
  lastTrip: {
    kind: 'walker' | 'car';
    id: number;
    trip: TripSample;
    back: boolean;
    who?: PersonId | number;
  } | null = null;
  /** The name on the map under a pointer, and whose it is (the page's name tags say; none while none are up). */
  tagAt: (x: number, y: number) => { kind: 'walker' | 'car'; id: number } | null = () => null;
  /** A city of the player's own is open: a lesson's town, or a match's, keeps no diaries. */
  live = false;
  /** The tick each diary was last read up to, this session. */
  private read = new Map<string, number>();

  private homes = new Map<number, Home>();
  /** Where people met on their way to work were going: they work there from then on, as far as this page goes. */
  private met = new Map<string, number>();
  private mem = new Map<string, Remembered>();
  private monthNow = -1;
  private askedAt = -Infinity;
  /** The followed whose home is still to be asked this month. */
  private due = new Set<string>();
  private doings = new WeakMap<HomeFacts, Map<string, Doing>>();
  /** Who of each home is on which of its trips, for as long as that stands (`outings`). */
  private out = new Map<number, { of: string; outings: Outings }>();
  private round: { version: number; trips: Map<number, TripSample[]> } = { version: -1, trips: new Map() };
  private readonly town: Town;

  constructor(private readonly game: Game) {
    this.town = {
      get world() {
        return game.world;
      },
      street: (x, z) => {
        const hit = game.world.net.nearestSegment({ x, z }, 60);
        return hit ? game.names.street(hit.seg) : 'the edge of town';
      },
    };
  }

  private get tick(): number {
    return this.game.world.stats.tick;
  }

  /** A city has opened (or been founded): the residents its save says are followed. */
  begin(meta: SaveMeta | null): void {
    this.live = true;
    this.followed = cleanFollowed(meta?.life?.people);
    this.homes.clear();
    this.met.clear();
    this.mem.clear();
    this.out.clear();
    this.round.version = -1;
    this.monthNow = monthOf(this.tick);
    this.due = new Set(this.followed.map((f) => personKey(f.id)));
    this.showing = this.introduced = this.lastTrip = null;
    this.called.clear();
    this.read = new Map(this.followed.map((f) => [personKey(f.id), this.tick]));
  }

  /** Whether somebody has written since their diary was last open. */
  unread(f: Followed): boolean {
    // (One that is open is being read as it is written.)
    if (this.showing === personKey(f.id) && this.game.panel === 'people') {
      this.read.set(personKey(f.id), this.tick);
      return false;
    }
    return (f.diary.at(-1)?.tick ?? 0) > (this.read.get(personKey(f.id)) ?? 0);
  }

  /** Open somebody's diary in the panel, or go back to everybody (null). */
  show(id: PersonId | null): void {
    this.showing = id && personKey(id);
    if (id) this.read.set(personKey(id), this.tick);
    if (id && this.game.panel !== 'people') this.game.openPanel('people');
    else this.game.drawNow();
  }

  /** What goes in the save beside the city. */
  save(meta: LifeMeta): void {
    if (this.followed.length) meta.life = { ...meta.life, people: this.followed };
  }

  /** A frame: what it tells of the followed's homes, work and town goes in their diaries. */
  frame(diff: FrameDiff): void {
    if (!this.followed.length) return;
    const { tick } = diff;
    const count = this.entries();
    for (const f of this.followed) {
      const here = !f.gone;
      watch(this.town, f, tick, this.memory(f), this.followed);
      if (here && f.gone) this.sayGone(f);
    }
    if (diff.events) hear(this.town, this.followed, diff.events, tick, (f) => this.memory(f));
    const month = monthOf(tick);
    if (month > this.monthNow) {
      this.monthNow = month;
      for (const f of this.followed) {
        const here = !f.gone;
        newMonth(this.town, f, tick, this.followed);
        if (here && f.gone) this.sayGone(f);
        this.due.add(personKey(f.id));
      }
    }
    this.askNext();
    if (this.entries() !== count) this.game.notify();
  }

  /** One of the followed has left: said once, quietly, since the player chose to know them. */
  private sayGone(f: Followed): void {
    const p = this.person(f.id);
    this.game.notice(
      `people:${personKey(f.id)}`,
      `${fullName(p)} has moved away from ${f.gone!.from}.`,
      'info',
      f.at,
    );
  }

  private entries(): number {
    return this.followed.reduce((n, f) => n + f.diary.length + (f.gone ? 1000 : 0), 0);
  }

  private memory(f: Followed): Remembered {
    const key = personKey(f.id);
    let m = this.mem.get(key);
    if (!m) this.mem.set(key, (m = {}));
    return m;
  }

  /** The next of the followed whose home is due a question: one a second between them. */
  private askNext(): void {
    if (!this.due.size) return;
    const now = performance.now();
    if (now - this.askedAt < ASK_MS) return;
    const f = this.followed.find((x) => this.due.has(personKey(x.id)));
    if (!f) return this.due.clear();
    this.askedAt = now;
    this.due.delete(personKey(f.id));
    void this.ask(f.id.home).then(
      (facts) => {
        // (Let go of, or another city, by the time the answer came.)
        if (!this.followed.includes(f)) return;
        const here = !f.gone;
        review(this.town, f, facts, this.tick, this.followed);
        if (here && f.gone) this.sayGone(f);
        this.game.notify();
        // (No word from their home: it is asked again in its turn.)
      },
      () => undefined,
    );
  }

  private async ask(id: number): Promise<HomeFacts | null> {
    let h = this.homes.get(id);
    if (!h) this.homes.set(id, (h = { facts: null, at: -Infinity, asking: false }));
    h.asking = true;
    this.asked++;
    try {
      const facts = await this.game.client.query<HomeFacts | null>({ type: 'home', id });
      h.facts = facts;
    } finally {
      h.asking = false;
      h.at = performance.now();
    }
    if (this.homes.size > HOMES_KEPT) this.homes.delete(this.homes.keys().next().value!);
    return h.facts;
  }

  /** What the home of somebody followed said of itself last; asked again in its turn once that is old. */
  factsOf(f: Followed): HomeFacts | null {
    const h = this.homes.get(f.id.home);
    if (!h || performance.now() - h.at > OLD_MS) {
      this.due.add(personKey(f.id));
      this.askNext();
    }
    return h?.facts ?? null;
  }

  /** What a home says of itself: its last answer, asked again when that is a little old. Null until it comes. */
  home(id: number): HomeFacts | null {
    const h = this.homes.get(id);
    // (The last looked at are the last to be forgotten.)
    if (h && this.homes.delete(id)) this.homes.set(id, h);
    if (!h || (!h.asking && performance.now() - h.at > STALE_MS))
      void this.ask(id).then(
        () => this.game.notify(),
        () => undefined,
      );
    return h?.facts ?? null;
  }

  /** The followed of a home, and still in it. */
  private of(facts: Pick<HomeFacts, 'id' | 'born'>): Followed[] {
    return this.followed.filter((f) => !f.gone && f.id.home === facts.id && f.id.born === facts.born);
  }

  /** `most` residents of a home from its `from`th on; whoever the player follows keeps their place there. */
  residents(facts: HomeFacts, from = 0, most = Infinity): Person[] {
    if (!facts.lived) return [];
    const { seed } = this.game.world.options;
    const slots = Array.from({ length: Math.min(most, Math.max(0, facts.pop - from)) }, (_, k) => from + k);
    const out = slots.map((slot) => residentAt(seed, facts, slot, this.tick));
    const ours = this.of(facts);
    for (const f of ours) {
      const same = out.findIndex((p) => p.id.slot === f.id.slot);
      if (same >= 0) out[same] = this.person(f.id);
      // (Beyond the last who live there now: somebody else of the house has gone instead.)
      else if (f.id.slot >= facts.pop && from + out.length >= facts.pop) {
        const last = out.findLastIndex((p) => !ours.some((o) => samePerson(o.id, p.id)));
        if (last >= 0) out[last] = this.person(f.id);
      }
    }
    return out;
  }

  /** Somebody by who they are, as they are now. */
  person(id: PersonId): Person {
    return personOf(this.game.world.options.seed, id, this.tick);
  }

  /** Those of somebody's household who live there now, themselves first. */
  household(p: Person, facts: HomeFacts): Person[] {
    const all = this.residents(facts, p.household[0], p.household.length);
    return [p, ...all.filter((o) => !samePerson(o.id, p.id) && o.family === p.family)];
  }

  followedAs(id: PersonId): Followed | undefined {
    return this.followed.find((f) => samePerson(f.id, id));
  }

  follows(id: PersonId): boolean {
    return !!this.followedAs(id);
  }

  get full(): boolean {
    return this.followed.length >= FOLLOW.most;
  }

  /** What somebody does. */
  doing(p: Person, facts: HomeFacts): Doing {
    let known = this.doings.get(facts);
    if (!known) this.doings.set(facts, (known = new Map()));
    const key = personKey(p.id);
    const f = this.followedAs(p.id);
    const met = this.met.get(key);
    const at = `${key}:${f?.work}:${f?.school}:${met}`;
    let d = known.get(at);
    if (!d) {
      const still = met !== undefined && (met === AWAY || !!placeOf(this.town, met));
      d = doingOf(this.town, p, facts, f ? knownOf(f) : still ? { work: met } : {});
      known.set(at, d);
    }
    return d;
  }

  mind(p: Person, facts: HomeFacts): Mind {
    return mindOf(this.town, p, this.doing(p, facts), facts, monthOf(this.tick), !!this.game.world.battle);
  }

  role(d: Doing): string {
    return roleWords(d);
  }

  where(d: Doing): string | null {
    return whereWords(this.town, d);
  }

  /** "corner shop on Mill Lane", or null when the building has gone. */
  place(id: number): string | null {
    const name = placeName(this.town, id);
    return name && `${name} on ${streetOf(this.town, id)}`;
  }

  street(at: { x: number; z: number }): string {
    return this.town.street(at.x, at.z);
  }

  /** The residents' trips of this round of traffic, by the home they set out from. */
  private tripsFrom(home: number): readonly TripSample[] {
    const { world } = this.game;
    if (this.round.version !== world.trafficVersion) {
      this.round = { version: world.trafficVersion, trips: new Map() };
      for (const t of world.trips)
        if (isResidents(world, t)) {
          const from = this.round.trips.get(t.from);
          if (from) from.push(t);
          else this.round.trips.set(t.from, [t]);
        }
    }
    return this.round.trips.get(home) ?? [];
  }

  /**
   * Who of a home is on which of its trips: worked out once a round. From the home as that round found it, the
   * same on every page of a room; one nobody of was sampled (they walk to a festival) is as it says itself.
   */
  private outings(at: Pick<Household, 'id' | 'born'>, facts?: HomeFacts | null): Outings | null {
    const { world } = this.game;
    const was = world.tripHomes.get(at.id);
    const home = was ? { ...was, lived: true } : facts;
    if (!home) return null;
    // (In a shared city nobody goes first for being followed: each player follows their own.)
    const ours = this.game.net ? [] : this.of(home);
    const of = [world.trafficVersion, monthOf(this.tick), home.born, home.pop, home.workers, home.employed]
      .concat(ours.map((f) => `${f.id.slot}.${f.id.turn ?? 0}.${f.work}`) as never[])
      .join();
    let o = this.out.get(home.id);
    if (o?.of !== of) {
      o = { of, outings: new Outings(this.town, home, this.tripsFrom(home.id), this.tick, ours) };
      this.out.delete(home.id);
      this.out.set(home.id, o);
      if (this.out.size > OUT_KEPT) this.out.delete(this.out.keys().next().value!);
    }
    return o.outings;
  }

  /**
   * Who a walker or a car just setting out on a trip is (`PedestrianRenderer.who`, `TrafficRenderer.who`): the
   * first of those of the home on it who isn't out already. A number: their home hasn't said who lives there, and
   * this is the how-manieth of them out. Null: they all are, so nobody sets out. Undefined: somebody from out of
   * town, whom there is no end of.
   */
  setsOut(trip: TripSample, driving: boolean): PersonId | number | null | undefined {
    const { world, renderer } = this.game;
    if (!isResidents(world, trip)) return undefined;
    const out: (PersonId | number)[] = [];
    for (const list of [renderer.pedestrians.walkers, renderer.traffic.cars])
      for (const o of list) if (o.trip.from === trip.from && o.who !== undefined) out.push(o.who);
    const outings = this.outings({ id: trip.from, born: 0 });
    for (let n = 0; n <= out.length; n++) {
      if (!outings) {
        if (n >= UNKNOWN_OUT) return null;
        if (!out.includes(n)) return n;
        continue;
      }
      const p = outings.who(trip, driving, n);
      if (!p) return null;
      if (!out.some((o) => typeof o === 'object' && samePerson(o, p.id))) return p.id;
    }
    return null;
  }

  /**
   * Who a walker's or a car's trip is, and whether they live here: null until their home has answered.
   * `facts`: what is known of the home already, for whoever isn't to ask again. `who`: who set out on it
   * (`setsOut`): they stay who they are, whatever the next round of traffic brings.
   */
  onTrip(
    trip: TripSample,
    driving: boolean,
    facts: HomeFacts | null = isResidents(this.game.world, trip) ? this.home(trip.from) : null,
    who?: PersonId | number,
  ): { person: Person; facts: HomeFacts | null } | null {
    if (!isResidents(this.game.world, trip))
      return { person: strangerOn(this.town, trip, this.tick), facts: null };
    if (!facts?.lived || facts.pop < 1) return null;
    const person =
      typeof who === 'object'
        ? this.person(who)
        : (this.outings(facts, facts)?.who(trip, driving, who ?? 0) ?? null);
    if (!person) return null;
    // Met on the way to work: that is where they work.
    if (trip.purpose !== 'shop' && trip.purpose !== 'event' && !this.follows(person.id)) {
      this.met.set(personKey(person.id), trip.purpose === 'outcommute' ? AWAY : trip.to);
      if (this.met.size > MET_KEPT) this.met.delete(this.met.keys().next().value!);
    }
    return { person, facts };
  }

  /** Follow somebody. False when they are followed already, there are `FOLLOW.most`, or their home hasn't answered. */
  follow(id: PersonId): boolean {
    if (!this.live || this.follows(id) || this.full) return false;
    const facts = this.homes.get(id.home)?.facts;
    if (!facts?.lived || facts.born !== id.born) return false;
    const met = this.met.get(personKey(id));
    this.followed = [
      ...this.followed,
      beginDiary(
        this.town,
        this.person(id),
        facts,
        this.tick,
        met === undefined ? {} : { work: met },
        this.followed,
      ),
    ];
    this.read.set(personKey(id), this.tick);
    this.game.notify();
    return true;
  }

  unfollow(id: PersonId): void {
    if (this.showing === personKey(id)) this.showing = null;
    this.followed = this.followed.filter((f) => !samePerson(f.id, id));
    this.mem.delete(personKey(id));
    this.game.notify();
  }

  /** The followed who are out where they can be seen, and who a walker or a car is (`also`) if it was picked. */
  sightings(also?: { kind: 'walker' | 'car'; id: number } | null): Sighting[] {
    const homes = new Set(this.followed.filter((f) => !f.gone).map((f) => f.id.home));
    if (!homes.size && !also) return [];
    const out: Sighting[] = [];
    const look = (
      kind: 'walker' | 'car',
      list: readonly { id: number; trip: TripSample; who?: PersonId | number }[],
    ) => {
      for (const o of list) {
        const picked = also?.kind === kind && also.id === o.id;
        if (!picked && !homes.has(o.trip.from)) continue;
        if (!picked && !isResidents(this.game.world, o.trip)) continue;
        if (typeof o.who === 'object' && !picked && !this.follows(o.who)) continue;
        const who = this.onTrip(o.trip, kind === 'car', this.homes.get(o.trip.from)?.facts ?? null, o.who);
        if (!who || !(picked || this.follows(who.person.id))) continue;
        if (out.some((s) => samePerson(s.person.id, who.person.id))) continue;
        out.push({ kind, id: o.id, person: who.person });
      }
    };
    const r = this.game.renderer;
    if (also)
      look(
        also.kind,
        [also.kind === 'car' ? r.traffic.car(also.id) : r.pedestrians.walker(also.id)].filter((o) => !!o),
      );
    look('walker', r.pedestrians.walkers);
    look('car', r.traffic.cars);
    return out;
  }

  /**
   * Go and find somebody: in the street if they are out and about in view, or else where they would be at
   * this hour. Says where that was, in a few words.
   */
  find(f: Followed): string | null {
    const g = this.game;
    const seen = this.sightings().find((s) => samePerson(s.person.id, f.id));
    const { first } = this.person(f.id);
    const say = (words: string) => {
      g.toast(words, 'info', 3500);
      return words;
    };
    if (seen) {
      const o =
        seen.kind === 'car' ? g.renderer.traffic.car(seen.id) : g.renderer.pedestrians.walker(seen.id);
      if (o) {
        this.goTo(o, 70);
        g.select({ kind: seen.kind, id: seen.id });
        return say(`There’s ${first}, ${seen.kind === 'car' ? 'behind the wheel' : 'out for a walk'}.`);
      }
    }
    const hour = hourOfDay(g.world.displayTick);
    const facts = this.homes.get(f.id.home)?.facts ?? null;
    const d = facts && this.doing(this.person(f.id), facts);
    const hours = d?.kind === 'pupil' || d?.kind === 'student' ? AT_SCHOOL : AT_WORK;
    const at = d?.at !== undefined && hour >= hours[0] && hour < hours[1] ? placeOf(this.town, d.at) : null;
    if (d && at && d.at !== undefined) {
      this.goTo(at, 150);
      g.select({ kind: g.world.buildings.has(d.at) ? 'building' : 'civic', id: d.at });
      return say(`${first} is at the ${this.place(d.at)}.`);
    }
    const home = g.world.buildings.get(f.id.home);
    if (!home) return null;
    this.goTo(home, 130, home.id);
    g.select({ kind: 'building', id: home.id });
    return say(
      hour >= 22 || hour < 6
        ? `${first} is at home, fast asleep.`
        : `${first} is at home on ${this.street(home)}.`,
    );
  }

  /** To somebody, or (`home`) to a door: looking as the player was, or from the first side nothing is in front of. */
  private goTo(at: { x: number; z: number }, distance: number, home?: number): void {
    // (`flyTo` clears a phone's sheets out of the way; the view goes closer than it would.)
    this.game.flyTo({ x: at.x, z: at.z });
    const { controller } = this.game.renderer;
    const { yaw, tilt } = controller.goal;
    const round = [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI].map((turn) => yaw + turn);
    // (Low down, as it is left after watching fireworks, the houses in front hid the one gone to.)
    const low = Math.max(tilt, 0);
    controller.setPose(clearest(this.game.world, at, round, distance, { low, but: home }), false);
  }

  /**
   * A lived-in home near a spot, for somebody to say hello to: the nearest that isn't one of the followed's.
   * `apart`: and at least this far (m) from everybody met so far.
   */
  homeNear(at: { x: number; z: number }, apart = 0): number | null {
    const w = this.game.world;
    const taken = new Set([...this.called, ...this.followed.map((f) => f.id.home)]);
    const met = apart
      ? [...[...this.called].map((id) => w.buildings.get(id)), ...this.followed.map((f) => f.at)].filter(
          (x) => !!x,
        )
      : [];
    for (const reach of [120, 400, 1_500, 12_000]) {
      let best: number | null = null;
      let bd = Infinity;
      for (const id of w.bldHash.queryPoint(at.x, at.z, reach)) {
        const b = w.buildings.get(id)!;
        if (b.zone !== ZONE_R || b.state !== BState.Active || taken.has(id)) continue;
        const d = Math.hypot(b.x - at.x, b.z - at.z);
        if (d >= bd || met.some((m) => Math.hypot(b.x - m.x, b.z - m.z) < apart)) continue;
        [best, bd] = [id, d];
      }
      if (best !== null) return best;
    }
    return null;
  }

  /** Somebody of the nearest home to a spot (a grown-up, if one is in); null when nobody lives in town yet. */
  private async someoneNear(
    at: { x: number; z: number },
    apart = 0,
  ): Promise<{ person: Person; facts: HomeFacts } | null> {
    // (A town of one street is all next door.)
    const id = this.homeNear(at, apart) ?? this.homeNear(at);
    if (id === null) return null;
    const facts = this.homes.get(id)?.facts ?? (await this.ask(id));
    if (!facts?.lived) return null;
    const list = this.residents(facts, 0, 8);
    const person = list.find((x) => stageOf(x.age) === 'adult') ?? list[0];
    return person ? { person, facts } : null;
  }

  /**
   * Be introduced to somebody near the view, which goes to their door. Null when nobody lives in town yet.
   * The next is from another part of town: the nearest door each time was the next door along, and all six
   * lived on one street.
   */
  async introduce(): Promise<Person | null> {
    const spot = this.game.renderer.controller.current;
    let who = await this.someoneNear(spot, APART);
    // (Every door in town has been knocked on: round again.)
    if (!who && this.called.size) {
      this.called.clear();
      who = await this.someoneNear(spot);
    }
    if (!who) return null;
    this.called.add(who.facts.id);
    this.goTo(who.facts, 130, who.facts.id);
    this.introduced = who.person.id;
    this.game.select({ kind: 'building', id: who.facts.id });
    return who.person;
  }

  /** Somebody who lived round the corner from one who has moved away. */
  async neighbour(f: Followed): Promise<{ person: Person; facts: HomeFacts } | null> {
    return f.at ? this.someoneNear(f.at) : null;
  }

  /** What a trip to the shops is for. */
  errand(trip: TripSample): string {
    return errandOf(this.town, trip);
  }

  report(): PeopleReport {
    return {
      ready: lifeReady('people'),
      open: this.game.panel === 'people',
      followed: this.followed.map((f) => {
        const p = this.person(f.id);
        const facts = this.homes.get(f.id.home)?.facts;
        const d = facts && this.doing(p, facts);
        return {
          ...structuredClone(f),
          name: fullName(p),
          age: p.age,
          role: d ? this.role(d) : '',
          where: d ? this.where(d) : null,
          lines: f.diary.map(diaryText).filter((t): t is string => !!t),
        };
      }),
      out: this.sightings().map((s) => ({ name: fullName(s.person), kind: s.kind, id: s.id })),
      asked: this.asked,
    };
  }
}
