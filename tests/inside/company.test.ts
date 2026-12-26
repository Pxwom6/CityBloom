import { describe, expect, it } from 'vitest';
import type { RoomSpot, StreetPlace } from '../../relay/street';
import { cleanStreet, DOINGS } from '../../relay/street';
import { PLAIN } from '../../src/look/look';
import { Company, type FriendHere, type Party } from '../../src/inside/company';
import { Vector4 } from 'three';
import { Disco, tilesOf } from '../../src/inside/disco';
import { gather } from '../../src/inside/gather';
import { pretend } from '../../src/inside/pretend';
import { openSite } from '../../src/inside/site';
import { insidePlan } from '../../src/inside/plan';
import { RoomTeller, sampleIn, type Listening } from '../../src/inside/roomTeller';
import { Toybox, toyNumber, toyNumbers } from '../../src/inside/toybox';
import { Track, type Pose } from '../../src/street/mates/track';

/** Friends in one room, without a page: what is said of a walk about it, who is seen in it, and whose toys go. */
const rooms = gather(
  import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/*/*.ts', { eager: true }),
);
const open = (design: string) =>
  openSite(
    pretend({ design, seed: 3, when: { hour: 11, season: 'summer', weather: 'clear' } }),
    rooms.get(design) ?? null,
  );
/** Every room as it was built the first time it was asked for (they are only looked at). */
const built = new Map<string, ReturnType<typeof open>['built']>();
const builtOf = (design: string) => built.get(design) ?? built.set(design, open(design).built).get(design)!;
const LOOK = { cap: '#d8433b', car: null };
const DOOR = { x: 10, y: 1, z: 20, heading: 0 };
const pose = (p: Partial<Pose> = {}): Pose => ({
  ...{ x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' },
  ...p,
});

/** Several players in the same room, each with a page of their own; what one says the others hear 60 ms later. */
class House {
  now = 10_000;
  readonly pages: Page[] = [];
  /** Words in flight. */
  private air: { at: number; to: Page; from: number; m: StreetPlace }[] = [];
  /** Words that never arrive. */
  lose: (n: number) => boolean = () => false;
  sent = 0;

  constructor(readonly design = 'C001') {}
  add(id: number): Page {
    const p = new Page(this, id);
    this.pages.push(p);
    return p;
  }
  say(from: number, m: StreetPlace): void {
    // (As a real one goes: written, read again, and cleaned.)
    const clean = cleanStreet(JSON.parse(JSON.stringify(m)) as Record<string, unknown>) as StreetPlace;
    this.sent++;
    if (this.lose(this.sent)) return;
    for (const to of this.pages) if (to.id !== from) this.air.push({ at: this.now + 60, to, from, m: clean });
  }
  run(seconds: number, each: (t: number) => void = () => {}): void {
    const [dt, end] = [1 / 60, this.now + seconds * 1000];
    for (; this.now < end; this.now += dt * 1000) {
      each(this.now);
      this.air = this.air.filter((w) => w.at > this.now || (w.to.hear(w.from, w.m), false));
      for (const p of this.pages) p.company?.frame(this.now, dt, p.me);
    }
  }
}
type Known = { -readonly [K in keyof FriendHere]: FriendHere[K] };
class Page {
  readonly friends = new Map<number, Known>();
  company: Company | null = null;
  me = pose();
  /** Toys as they went off here, and what was heard. */
  readonly toys: [number, boolean][] = [];
  readonly heard: string[] = [];

  constructor(
    private readonly house: House,
    readonly id: number,
  ) {}
  hear(from: number, m: StreetPlace): void {
    const f = this.friends.get(from) ?? { id: from, shirt: '#2f7fd0', look: PLAIN, said: null };
    this.friends.set(from, f);
    f.said = { m, at: this.house.now };
    this.company?.hear(f, m, this.house.now);
  }
  enter(room: readonly [0 | 1, number, number] = [0, 7, 0]): Company {
    const { house } = this;
    const opened = open(house.design);
    const { start } = opened.ground;
    this.me = pose({ x: start.x, z: start.z });
    const c = new Company(
      room,
      opened,
      { toy: (i, on) => this.toys.push([i, on]), heard: (what) => this.heard.push(what) },
      false,
      house.now,
    );
    const others = () => house.pages.length - 1;
    const party: Party = {
      friends: this.friends,
      you: this.id,
      get others() {
        return others();
      },
      ...{ look: LOOK, door: DOOR, slow: false, time: () => house.now },
      send: (m) => house.say(this.id, m),
    };
    c.meet(party);
    return (this.company = c);
  }
  leave(): void {
    this.company = null;
    this.house.say(this.id, { t: 'st', s: [Math.round(this.house.now), 1000, 0, 2000, 0, 0, 0] });
  }
  see(id: number) {
    return this.company!.here.get(id);
  }
}

describe('two in a room', () => {
  it('see each other come in at the door, walk, sit, jump and wave, and go out by it', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    const room = ada.enter();
    house.run(1);
    expect(ada.see(2)).toBeUndefined();
    sam.enter();
    house.run(0.6);
    expect(ada.see(2)).toMatchObject({ state: 'in', seen: 1 });
    expect(ada.heard).toEqual(['in']);
    const { x, z } = ada.see(2)!.at;
    expect(Math.hypot(x - sam.me.x, z - sam.me.z)).toBeLessThan(0.05);
    // (And who was there before is there, and isn't heard coming in.)
    expect(sam.see(1)).toMatchObject({ state: 'in' });
    expect(sam.heard).toEqual([]);

    // A walk of two metres into the room and back: never far from where they are, and no jumps in it.
    let [far, jerk] = [0, 0];
    let was = { ...ada.see(2)!.at };
    const from = { ...sam.me };
    const t0 = house.now;
    house.run(4, (now) => {
      const t = (now - t0) / 1000;
      const v = t < 1 ? 2 : t < 2 ? -2 : 0;
      Object.assign(sam.me, {
        z: sam.me.z + v / 60,
        speed: Math.abs(v),
        heading: v < 0 ? -Math.PI / 2 : Math.PI / 2,
        doing: v ? 'walk' : 'stand',
      });
      const at = ada.see(2)!.at;
      far = Math.max(far, Math.hypot(at.x - sam.me.x, at.z - sam.me.z));
      jerk = Math.max(jerk, Math.hypot(at.x - was.x, at.z - was.z));
      was = { ...at };
    });
    expect(far).toBeLessThan(0.9);
    expect(jerk).toBeLessThan(0.12);
    expect(Math.abs(sam.me.z - from.z)).toBeLessThan(0.1);
    expect(Math.hypot(was.x - sam.me.x, was.z - sam.me.z)).toBeLessThan(0.05);

    const seat = open('C001').ground.places.find((p) => p.pose === 'sit')!;
    sam.me = pose({ x: seat.at[0], y: seat.at[1], z: seat.at[2], doing: 'sit' });
    house.run(1);
    expect(ada.see(2)!.shown.pose).toBe('sit');
    expect(room.taken(seat.at)).toBe(true);
    sam.company!.teller.wave();
    house.run(0.4);
    expect(ada.see(2)!.shown.wave).toBeGreaterThan(0);
    expect(ada.heard).toEqual(['in', 'wave']);
    sam.me = pose({ x: from.x, y: 0.4, z: from.z, doing: 'jump' });
    house.run(0.4);
    expect(ada.see(2)!.shown.pose).toBe('jump');
    sam.me = pose({ x: from.x, z: from.z });
    house.run(0.5);

    sam.leave();
    house.run(0.2);
    expect(ada.see(2)!.state).toBe('leaving');
    house.run(2.5);
    expect(ada.see(2)).toBeUndefined();
    expect(ada.heard).toEqual(['in', 'wave', 'out']);
    expect(room.others).toBe(0);
  });

  it('nothing more is said while they stand still, and nothing at all with nobody in the city', () => {
    const house = new House();
    const ada = house.add(1);
    ada.enter();
    house.run(20, () => (ada.me.x = Math.sin(house.now / 300) * 0.5));
    expect(house.sent).toBe(0);
    // Somebody comes into the city, and is elsewhere: which room it is, twice, however Ada walks about.
    const sam = house.add(2);
    house.run(20, () => (ada.me.x = Math.sin(house.now / 300) * 0.5));
    expect(house.sent).toBe(2);
    sam.enter();
    ada.me = pose();
    house.run(5);
    const before = house.sent;
    house.run(30);
    expect(house.sent).toBe(before);
  });

  it('a friend next door isn’t in this room', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    ada.enter([0, 7, 0]);
    sam.enter([0, 7, 1]);
    house.run(2);
    expect(ada.company!.others).toBe(0);
    expect(ada.heard).toEqual([]);
    // Then Sam comes over.
    sam.enter([0, 7, 0]);
    house.run(1);
    expect([ada.company!.others, sam.company!.others]).toEqual([1, 1]);
  });

  it('a phone put away fades out, comes back when it is taken up; one who has gone from the city is gone', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    ada.enter();
    sam.enter();
    house.run(1);
    const c = sam.company!;
    c.away(house.now);
    sam.company = null;
    house.run(0.3);
    expect(ada.see(2)!.seen).toBeGreaterThan(0.1);
    expect(ada.see(2)!.seen).toBeLessThan(0.95);
    house.run(1.5);
    expect(ada.see(2)).toMatchObject({ seen: 0, away: true, state: 'in' });
    expect(ada.company!.shown).toEqual([]);
    sam.company = c;
    c.teller.fresh();
    house.run(1);
    expect(ada.see(2)).toMatchObject({ seen: 1, away: false });
    sam.company = null;
    house.run(0.2);
    ada.company!.gone(2, true);
    house.run(0.3);
    expect(ada.see(2)!.state).toBe('gone');
    house.run(1.5);
    expect(ada.see(2)).toBeUndefined();
    // (Nobody went out of a door.)
    expect(ada.heard).toEqual(['in']);
  });

  it('nobody is shown outside the room, whatever their page says', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    ada.enter();
    sam.enter();
    house.run(1);
    const { walls } = open('C001').ground;
    for (const [x, y, z] of [
      [39, 0, 0],
      [-39, 19, 39],
      [0, -19, -39],
    ]) {
      sam.me = pose({ x, y, z, speed: 9 });
      house.run(1);
      const { at } = ada.see(2)!;
      expect(insidePlan(walls, at.x, at.z, 0.02), `${x},${z}`).toBe(true);
      expect(at.y).toBeGreaterThanOrEqual(0);
    }
  });

  it('two in one place make room; of two on one chair the lower number has it', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    ada.enter();
    sam.enter();
    house.run(1);
    const [a, b] = [ada.company!.apart(ada.me, 1 / 60), sam.company!.apart(sam.me, 1 / 60)];
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(a!.x * b!.x + a!.z * b!.z).toBeLessThan(0);
    ada.me = pose({ x: 1, y: 0.5, z: 1, doing: 'sit' });
    sam.me = pose({ x: 1, y: 0.5, z: 1, doing: 'sit' });
    house.run(1);
    expect(ada.company!.taken([1, 0.5, 1], true)).toBe(false);
    expect(sam.company!.taken([1, 0.5, 1], true)).toBe(true);
  });
});

describe('the toys', () => {
  const kinds = (design: string) => open(design).built.toys;
  const box = (x: number) => ({ min: [x, 0, 0], max: [x + 1, 1, 1] }) as (typeof toys)[number]['box'];
  const toys = [
    { name: 'the lamp', kind: 'switch', secs: 0, box: kinds('C001')[0]!.box },
    { name: 'the bell', kind: 'once', secs: 2, box: kinds('C001')[0]!.box },
  ] as ConstructorParameters<typeof Toybox>[0][number][];

  it('every toy of a room has a number of its own, the same on every page', () => {
    for (const [k, design] of [...rooms.keys()].entries()) {
      const a = toyNumbers(builtOf(design).toys);
      if (k % 12 === 0) expect(toyNumbers(open(design).built.toys)).toEqual(a);
      expect(new Set(a).size, design).toBe(a.length);
    }
    expect(toyNumber({ name: 'x', box: box(1) })).not.toBe(toyNumber({ name: 'x', box: box(2) }));
  });

  it('one goes for everybody a moment after it is pressed', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    ada.enter();
    sam.enter();
    house.run(1);
    ada.company!.touched(0, true, house.now);
    const pressed = house.now;
    let heard = 0;
    house.run(1, (now) => (heard ||= sam.toys.length ? now : 0));
    expect(sam.toys).toEqual([[0, true]]);
    expect(heard - pressed).toBeLessThan(300);
    // (And isn't set off again by the words that follow, on either side.)
    sam.me.x += 0.5;
    ada.me.x -= 0.5;
    house.run(3);
    expect([sam.toys.length, ada.toys.length]).toEqual([1, 0]);
  });

  it('two at once, words lost or the wrong way round: they end up the same', () => {
    let seed = 7;
    const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 60; round++) {
      const boxes = [new Toybox(toys), new Toybox(toys), new Toybox(toys)];
      const on = [false, false, false];
      let words: { to: number; y: number[] }[] = [];
      for (let k = 0; k < 40; k++) {
        const now = k * 100;
        const who = Math.floor(dice() * 3);
        if (dice() < 0.4) {
          on[who] = !on[who];
          boxes[who]!.touched(0, on[who]!, now);
        }
        const y = boxes[who]!.say(now, true);
        if (y) for (let to = 0; to < 3; to++) if (to !== who && dice() > 0.3) words.push({ to, y });
        words.sort(() => dice() - 0.5);
        for (const w of words.splice(0, 2)) for (const t of boxes[w.to]!.hear(w.y, now)) on[w.to] = t.on;
      }
      words = [];
      // The last words of all arrive, once round and once more.
      for (let k = 0; k < 2; k++)
        for (let from = 0; from < 3; from++)
          for (let to = 0; to < 3; to++)
            if (to !== from)
              for (const t of boxes[to]!.hear(boxes[from]!.say(9000, true) ?? [], 9000)) on[to] = t.on;
      expect(new Set(on).size, `round ${round}`).toBe(1);
    }
  });

  it('whoever comes in later finds on what is on, and what has rung is quiet', () => {
    const house = new House();
    const [ada, sam] = [house.add(1), house.add(2)];
    const all = ada.enter() && open('C001').built.toys;
    const stays = all.findIndex((t) => t.kind !== 'once' && !t.tread);
    const rings = all.findIndex((t) => t.kind === 'once');
    if (stays >= 0) ada.company!.touched(stays, true, house.now);
    if (rings >= 0) ada.company!.touched(rings, true, house.now);
    house.run(30);
    sam.enter();
    house.run(2);
    expect(sam.toys).toEqual(stays >= 0 ? [[stays, true]] : []);
    expect(stays + rings).toBeGreaterThan(-2);
  });

  it('numbers that are none of this room’s are nothing', () => {
    const b = new Toybox(toys);
    expect(b.hear([1, 1, 1, 2, 9, 0], 0)).toEqual([]);
    expect(b.say(0, true)).toBeNull();
  });

  it('three at the toys, one goes in the middle of it: the others play on', () => {
    const house = new House();
    const [ada, sam, mia] = [house.add(1), house.add(2), house.add(3)];
    for (const p of [ada, sam, mia]) p.enter();
    house.run(1);
    sam.company!.touched(0, true, house.now);
    house.run(0.05);
    // (Out of the door before the word of it has gone round.)
    sam.leave();
    house.run(1);
    expect(ada.toys).toEqual(mia.toys);
    ada.company!.touched(0, false, house.now);
    house.run(1);
    expect(mia.toys.at(-1)).toEqual([0, false]);
    expect(ada.company!.others).toBe(1);
  });
});

describe('what is said of a room', () => {
  const said = (who: Listening, seconds: number, go: (t: number) => Partial<Pose>) => {
    const t = new RoomTeller([0, 7, 0]);
    const words: StreetPlace[] = [];
    for (let k = 0; k < seconds * 60; k++) {
      const m = t.next(pose(go(k / 60)), DOOR, LOOK, who, null, 10_000 + k * 16.67);
      if (m) words.push(m);
    }
    return words;
  };

  it('to those elsewhere which room it is, and to nobody nothing', () => {
    const walk = (t: number) => ({ x: Math.sin(t) * 2, speed: 2, doing: 'walk' as const });
    expect(said('nobody', 10, walk)).toEqual([]);
    const two = said('elsewhere', 60, walk);
    expect(two).toHaveLength(2);
    expect(two[0]).toMatchObject({ w: LOOK });
    expect(two[0]!.r!.slice(0, 3)).toEqual([0, 7, 0]);
    expect(two[1]).not.toHaveProperty('w');
    // The street knows them by the door.
    expect(two[0]!.s.slice(1, 4)).toEqual([1000, 100, 2000]);
    expect(DOINGS[two[0]!.s[6]]).toBe('inside');
  });

  it('to those in here enough to draw the way they went', () => {
    const go = (t: number) => ({
      x: Math.sin(t * 0.8) * 2,
      z: Math.cos(t * 0.8) * 2,
      heading: Math.atan2(-Math.sin(t * 0.8), Math.cos(t * 0.8)),
      speed: 1.6,
      doing: 'walk' as const,
    });
    const words = said('here', 20, go);
    expect(words.length).toBeLessThan(20 * 5.5);
    const track = new Track();
    let k = 0;
    let far = 0;
    for (let f = 0; f < 19 * 60; f++) {
      const now = 10_060 + f * 16.67;
      while (words[k] && words[k]!.s[0] + 60 <= now) {
        track.hear(sampleIn(words[k]!.s, words[k]!.r as RoomSpot), now);
        k++;
      }
      const at = track.at(now, 1 / 60);
      const was = go((now - 10_000 - 220) / 1000);
      if (f > 60 && at) far = Math.max(far, Math.hypot(at.x - was.x, at.z - was.z));
    }
    expect(far).toBeLessThan(0.25);
  });
});

describe('the dance floor', () => {
  it('its squares lie inside the walls of every room, and there is room to dance in most', () => {
    let small = 0;
    for (const design of rooms.keys()) {
      const room = builtOf(design);
      const tiles = tilesOf(room);
      for (const [x, z] of tiles) expect(insidePlan(room.walls, x, z), design).toBe(true);
      if (tiles.length < 30) small++;
    }
    expect(small).toBeLessThan(rooms.size / 10);
  });

  it('the light comes with a dancer, a party with two, and it all goes with the last of them', () => {
    const light = { uBall: { value: new Vector4() }, uSpin: { value: 0 } };
    const d = new Disco(open('C001').built, light);
    const step = (n: number, s: number, calm = false) => {
      const who = Array.from({ length: n }, (_, i) => ({ key: `${i}`, x: i, z: 0 }));
      let on = true;
      for (let k = 0; k < s * 60 && on; k++) on = d.frame(1 / 60, k / 60, who, false, calm);
      return on;
    };
    expect(step(1, 2)).toBe(true);
    expect(d.party).toBe(0);
    step(2, 2);
    const two = d.party;
    expect(two).toBeGreaterThan(0.5);
    expect(light.uBall.value.w).toBe(two);
    expect(light.uSpin.value).toBeGreaterThan(0);
    step(4, 2);
    expect(d.party).toBeGreaterThan(two);
    // (Somebody who wants less movement: nothing turns.)
    const spin = light.uSpin.value;
    step(4, 1, true);
    expect(light.uSpin.value).toBe(spin);
    expect(step(0, 3)).toBe(false);
    expect(light.uBall.value.w).toBe(0);
    d.dispose();
  });
});
