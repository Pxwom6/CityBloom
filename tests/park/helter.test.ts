import { MeshBasicMaterial, PerspectiveCamera, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import { PLAIN } from '../../src/look/look';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import { HEAP, SKELTER } from '../../src/models/park/chute';
import recipe from '../../src/models/recipes/park/slide';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { Hands } from '../../src/seat/hands';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import type { Sat } from '../../src/seat/ridden';
import { HOPS, outAt, spot, theChute, whereIs, type Spot } from '../../src/seat/rides/climb';
import { HelterCarrier, HelterRide } from '../../src/seat/rides/helter';
import { ALWAYS, BOP, courseOf, lineOf, LONG, MAT, RACE, Race, SEATS, startOf } from '../../src/seat/rides/race'; // prettier-ignore
import { H, type Move, type Rider } from '../../src/seat/rides/replay';
import { seated } from '../../src/seat/sit';
import type { ParkThing } from '../../src/sim/park/plan';
import { eyeOn, seenBy } from './seen';

/** The helter-skelter, raced down (src/seat/rides): docs/plans/theme-park.md, "The helter-skelter". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'slide',
  design: 1,
});
const model = dressed(made);
const thing = { id: 9, kind: 'slide', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
function drawn() {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => model.turns!.map(() => 0),
    carry: (_: number, who: object, a: readonly number[] | null) =>
      void (a ? by.set(who, a) : by.delete(who)),
  } as unknown as ParkPicture;
  return { picture, by };
}
const sitter = (id: number, seat: number, hands = false): Sitter => ({
  ...{ id, seat, hands, look: PLAIN, shirt: '#d8433b' },
});
const NAMES: Record<number, string> = { 2: 'Sam', 3: 'Kit' };

const press = (t: number, out = true): Move => ({ tick: Math.round(t / H), said: Infinity, out });
/** Somebody who looks where they go: a round of them, with a thumb that takes its time. */
function plays(ride: number, seat: number, look = 0.9): Race {
  const race = new Race(courseOf(ride));
  const moves: Move[] = [];
  let was = false;
  for (let t = 0; t < RACE.seconds; t += 0.1) {
    race.to(t, new Map([[seat, { player: true, moves: [...moves] }]]));
    if (t < RACE.go) continue;
    const { s, v } = race.mat(seat);
    const p = race.course.patches.find((q) => q.what === 'soap' && q.till + 1 > s + v * look);
    const want: boolean = p ? p.line === 0 : was;
    if (want !== was) moves.push(press(t + 0.3, want));
    was = want;
  }
  return race;
}

describe('the race', () => {
  it('is over in time for a crown, whoever comes, and nobody is left out there', () => {
    expect(roundOf(thing)).toBe(RACE.seconds);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the helter-skelter');
    expect(theChute.long).toBeCloseTo(LONG, 1);
    for (let ride = 0; ride < 6; ride++)
      for (const seats of [[], [0], [0, 1], [0, 1, 2, 3, 4, 5, 6, 7]]) {
        const race = new Race(courseOf(ride));
        const all = new Map<number, Rider>();
        for (const s of seats) all.set(s, { player: true, moves: s % 3 ? [press(14 + s)] : [] });
        race.to(RACE.seconds, all);
        const { over, mats } = race.now;
        expect(over * H, `${ride}: ${seats.length}`).toBeGreaterThan(RACE.go + 13);
        expect(over * H, `${ride}: ${seats.length}`).toBeLessThan(RACE.back - 1.2);
        const places = mats.filter((m) => m.on).map((m) => m.place);
        expect(places.sort()).toEqual(places.map((_, i) => i + 1));
      }
  });

  it('is won by looking for the soap, not by luck', () => {
    let first = 0;
    for (let ride = 0; ride < 3; ride++)
      for (const seat of [0, 1, 2, 3]) {
        const race = plays(ride, seat);
        const lazy = new Race(courseOf(ride));
        lazy.to(RACE.seconds, new Map([[seat, { player: true, moves: [] }]]));
        expect(race.time(seat)!, `${ride}: ${seat}`).toBeLessThan(lazy.time(seat)! + 0.4);
        if (race.mat(seat).place === 1) first++;
      }
    expect(first).toBeGreaterThan(6);
  });

  it('has no two mats in one place, and nobody ever goes back up', () => {
    for (let ride = 0; ride < 3; ride++) {
      const race = new Race(courseOf(ride));
      const all = new Map<number, Rider>();
      for (let s = 4; s < SEATS; s++) all.set(s, { player: true, moves: Array.from({ length: 20 }, (_, i) => press(13.4 + i * 0.7 + s * 0.13, i % 2 === 0)) }); // prettier-ignore
      const was = Array.from({ length: SEATS }, startOf_);
      for (let t = 0; t < RACE.back; t += H) {
        race.to(t, all);
        const out = race.now.mats.filter((m) => !m.done);
        for (const m of out)
          for (const o of out)
            if (m !== o && Math.abs(m.s - o.s) < MAT.long - 0.08)
              expect(Math.abs(m.line - o.line), `${ride}: ${t}`).toBeGreaterThan(MAT.broad - 0.06);
        race.now.mats.forEach((m, k) => {
          expect(m.s).toBeGreaterThan(was[k]! - 0.12);
          was[k] = m.s;
        });
      }
    }
  });

  it('lets friends bop each other, whoever goes first, and one press is one bop', () => {
    const race = new Race(courseOf(0));
    const all = new Map<number, Rider>();
    all.set(0, { player: true, moves: [press(3), press(3.2, false), press(3.4), press(3.6, false), press(6)] }); // prettier-ignore
    all.set(1, { player: true, moves: [press(5), press(5.2, false), press(10.5)] });
    race.to(12, all);
    const bops = race.sums.done.filter((o) => o.what === 'bop' && o.seat < 2);
    expect(bops.map((o) => o.seat)).toEqual([0, 1, 0]);
    // (The first of the two goes up right behind the second, who turns round for it.)
    expect(lineOf(0)).toBe(lineOf(1) + 1);
    expect([race.mat(0).aims, race.mat(1).aims]).toEqual([1, 0]);
    // Of three in a row the one in the middle goes for whoever bopped them last.
    const three = new Race(courseOf(0));
    const row = new Map<number, Rider>([
      [0, { player: true, moves: [press(3)] }],
      [1, { player: true, moves: [press(4), press(4.4, false), press(7)] }],
      [2, { player: true, moves: [press(6)] }],
    ]);
    three.to(5, row);
    expect(three.mat(1).aims).toBe(0);
    three.to(8, row);
    expect(three.mat(1).aims).toBe(2);
    // Alone among guests it is the one before them.
    const alone = new Race(courseOf(0));
    alone.to(4, new Map([[0, { player: true, moves: [press(3)] }]]));
    expect(lineOf(alone.mat(0).aims)).toBe(lineOf(0) - 1);
    // And every guest has a go at it.
    alone.to(BOP.till, new Map());
    expect(new Set(alone.sums.done.filter((o) => o.what === 'bop').map((o) => o.seat)).size).toBeGreaterThan(2); // prettier-ignore
  });

  it('has one cat, that goes from head to head when two of them bump', () => {
    let changed = 0;
    for (let ride = 0; ride < 3; ride++)
      for (const seat of [0, 1, 2]) {
        const race = plays(ride, seat);
        const cats = race.sums.done.filter((o) => o.what === 'cat');
        cats.forEach((o, i) => {
          if (!i) return;
          expect(o.seat).not.toBe(cats[i - 1]!.seat);
          const met = race.sums.done.some((q) => q.tick === o.tick && (q.what === 'bump' || q.what === 'nudge')); // prettier-ignore
          expect(met).toBe(true);
          changed++;
        });
        expect(race.now.cat).toBe(cats.at(-1)?.seat ?? -1);
      }
    expect(changed).toBeGreaterThan(4);
  });
});
const startOf_ = (_: unknown, k: number) => startOf(k);

describe('where everybody is', () => {
  const round = (ride: number, seen: (t: number, spots: Spot[], race: Race) => void, step = 1 / 60) => {
    const race = new Race(courseOf(ride));
    const all = new Map<number, Rider>();
    for (let s = 4; s < SEATS; s++) all.set(s, { player: true, moves: s % 2 ? [press(15 + s)] : [] });
    for (let t = 0; t < RACE.seconds; t += step) {
      race.to(t, all);
      seen(t, race.now.mats.map((m, k) => whereIs(k, t, m, 0, spot())), race); // prettier-ignore
    }
  };

  it('nobody leaves the ride’s own place, goes through its floor, or anywhere at a leap', () => {
    for (let ride = 0; ride < 3; ride++) {
      let was: Spot[] | null = null;
      round(ride, (t, spots) => {
        spots.forEach((p, k) => {
          const [x, y, z] = p.at;
          expect(Math.abs(x) < 5.9 && Math.abs(z) < 5.9 && y > 0.05, `${t} ${k}: ${p.at.join(' ')}`).toBe(true); // prettier-ignore
          const q = was?.[k];
          if (q) expect(Math.hypot(x - q.at[0], y - q.at[1], z - q.at[2]), `${ride} ${t} ${k} ${p.how}`).toBeLessThan(0.17); // prettier-ignore
        });
        was = spots;
      });
      // It ends as it began: in the queue.
      const [from, to] = [0, RACE.seconds].map((t) => {
        const race = new Race(courseOf(ride));
        race.to(t, new Map());
        return whereIs(0, t, race.mat(0), 0, spot());
      }) as [Spot, Spot];
      from.at.forEach((v, i) => expect(to.at[i]).toBeCloseTo(v, 2));
    }
  });

  it('they go up inside, one behind the other, and are all on their mats when it starts', () => {
    for (let s = 0; s < ALWAYS; s++) expect(outAt(s) + HOPS).toBeLessThan(RACE.go);
    round(
      0,
      (t, spots) => {
        const up = spots.filter((p) => p.how === 'climbs');
        for (const p of up) {
          const r = Math.hypot(p.at[0], p.at[2]);
          // (Off the pole and off the wall, wherever there is one round them.)
          if (p.at[1] > 0.4 && p.at[1] < SKELTER.h) expect(r > 0.6 && r < theChute.wall(p.at[1]) - 0.45, `${t}: ${r}`).toBe(true); // prettier-ignore
        }
        for (const a of up)
        for (const b of up)
          if (a !== b && t < 9) expect(Math.hypot(...a.at.map((v, i) => v - b.at[i]!)), `${t}`).toBeGreaterThan(0.5); // prettier-ignore
      },
      0.1,
    );
  });

  it('they land in the cushions, each in a place of their own', () => {
    round(
      1,
      (t, spots) => {
        const in_ = spots.filter((p) => p.how === 'sinks' && p.into >= 1);
        for (const a of in_) {
          expect(Math.hypot(a.at[0] - HEAP.x, a.at[2] - HEAP.z)).toBeLessThan(HEAP.r - 0.3);
          for (const b of in_) if (a !== b) expect(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]), `${t}`).toBeGreaterThan(0.6); // prettier-ignore
        }
      },
      0.2,
    );
  });
});

describe('from a mat', () => {
  /** A round of it for the player in this seat, `at` those moments, as the seat itself does it. */
  function ride(o: { seat?: number; mates?: Sitter[]; calm?: boolean; id?: number; aspect?: number }) {
    const { picture, by } = drawn();
    const { seat = 0, mates = [], calm = false, aspect = 844 / 390 } = o;
    const on = new HelterRide({ ...thing, id: o.id ?? 9 }, picture);
    const sat = { seat, mates, up: 0, handsUp: false, clock: 0, speed: 0, calm, soft: false, nameOf: (id: number) => NAMES[id]! }; // prettier-ignore
    const hands = new Hands('#2f86c9', '#e0a968');
    const legs = seated(PLAIN, '#2f86c9');
    let cam = new PerspectiveCamera(60, aspect, 0.12, 400);
    const lines: string[] = [];
    let t = 0;
    const go = (to: number, dt = 1 / 30) => {
      for (; t < to; t += dt) {
        const s = sat as unknown as Sat;
        on.place({ all: mates, t, dt, time: t, mine: seat, eyes: true, out: true });
        const line = on.tells();
        if (line) lines.push(line);
        if (on.drops()) sat.handsUp = false;
        sat.up += ((sat.handsUp ? 1 : 0) - sat.up) * Math.min(1, dt * 9);
        sat.clock = t;
        cam = eyeOn(on, s, dt, aspect);
        on.feet(legs, s);
        on.holds(s, hands);
      }
    };
    return { on, sat, go, cam: () => cam, lines, by, hands, legs, t: () => t };
  }

  it('the player bops somebody they can see, is told so, and has a hand free for the next one', () => {
    const r = ride({ mates: [sitter(2, 1)] });
    r.go(3);
    r.sat.handsUp = true;
    r.go(3.6);
    expect(r.lines).toContain('You bopped Sam!');
    expect(r.sat.handsUp).toBe(false);
    const sam = new Vector3();
    r.on.carrier.over(1, sam).sub(r.cam().position).normalize();
    expect(sam.dot(r.cam().getWorldDirection(new Vector3()))).toBeGreaterThan(0.6);
    // Sam bops back.
    r.sat.mates.splice(0, 1, sitter(2, 1, true));
    r.go(5);
    expect(r.lines).toContain('Sam bopped you!');
  });

  it('there is a way to see ahead all the way: over the chute, and never out of a wall or into a head', () => {
    for (const aspect of [844 / 390, 390 / 844])
      for (const [seat, steady] of [[0], [1], [4], [0, true], [1, true]] as [number, boolean?][]) {
        const r = ride({ seat, aspect });
        r.on.steady = !!steady;
        const v = new Vector3();
        for (let t = RACE.go + 0.3; t < RACE.go + 13; t += 0.7) {
          r.go(t);
          const { x, y, z } = r.cam().position;
          expect(Math.hypot(x, z), `${t}`).toBeGreaterThan(theChute.wall(y) + 0.14);
          for (const k of [0, 1, 2, 3])
            if (k !== seat) expect(r.on.carrier.over(k, v).setY(v.y - 0.65).distanceTo(r.cam().position), `${aspect} ${seat} ${t}: ${k}`).toBeGreaterThan(0.33); // prettier-ignore
          // It looks where it goes, and down at it.
          const { way } = r.on.carrier.spots[seat]!;
          const look = r.cam().getWorldDirection(v);
          expect(look.x * Math.cos(way) + look.z * Math.sin(way), `${t}`).toBeGreaterThan(0.55);
          expect(look.y).toBeLessThan(0.12);
        }
      }
  });

  it('“Dizzy?”: no bob, no jolt, no lean, and the slide to look at instead of the town; the race stays as it is', () => {
    const goes = (steady: boolean) => {
      const r = ride({ seat: 1, mates: [sitter(2, 0, true)] });
      r.on.steady = steady;
      const v = new Vector3();
      const ys: number[] = [];
      let [leans, looks, n] = [0, 0, 0];
      for (let t = 5; t < RACE.go + 12; t += 1 / 30) {
        // (From one line to the other and back.)
        if (t > RACE.go) r.sat.handsUp = t % 4 > 2;
        r.go(t);
        r.cam().updateMatrixWorld();
        const m = r.cam().matrixWorld.elements;
        if (t < BOP.till) ys.push(m[13]!);
        if (t < RACE.go + 1) continue;
        leans = Math.max(leans, Math.abs(m[1]!));
        looks += r.cam().getWorldDirection(v).y;
        n++;
      }
      const jerks = ys.slice(2).reduce((sum, y, i) => sum + Math.abs(y - 2 * ys[i + 1]! + ys[i]!), 0);
      const sees = r.on.view(r.sat as unknown as Sat, 844 / 390);
      return { jerks, leans, down: looks / n, sees, race: JSON.stringify(r.on.carrier.race.now.mats) };
    };
    const [a, b] = [goes(false), goes(true)];
    expect(a.leans).toBeGreaterThan(0.02);
    expect(b.leans).toBeLessThan(1e-6);
    expect(b.jerks).toBeLessThan(a.jerks * 0.5);
    expect(b.down).toBeLessThan(a.down - 0.08);
    expect(b.sees).toBeLessThan(a.sees - 7);
    expect(b.race).toBe(a.race);
  });

  it('“Dizzy?” comes and goes gently, half way down too', () => {
    const r = ride({ seat: 1 });
    const [was, now] = [new Vector3(), new Vector3()];
    r.go(RACE.go + 4);
    r.cam().getWorldDirection(was);
    let most = 0;
    for (let i = 1; i < 90; i++) {
      r.on.steady = i > 30 && i < 60;
      r.go(RACE.go + 4 + i / 30);
      r.cam().getWorldDirection(now);
      most = Math.max(most, now.angleTo(was));
      was.copy(now);
    }
    expect(most).toBeLessThan(0.075);
  });

  it('the photo has the player in it, in the air, whoever sat down there before them', () => {
    const r = ride({ mates: [sitter(2, 1), sitter(3, 2)] });
    r.go(RACE.go + 5);
    while (r.on.photoAt > RACE.back && r.t() < RACE.back) r.go(r.t() + 0.05);
    r.go(r.on.photoAt);
    const me = seated(PLAIN, '#2f86c9');
    r.on.pose(me, r.sat as unknown as Sat);
    r.on.carrier.show({ all: r.sat.mates, t: r.on.photoAt, dt: 0, time: 5, mine: 0, eyes: true });
    expect(r.on.carrier.spots[0]!.how).toBe('flies');
    const cam = new PerspectiveCamera(60, 4 / 3, 0.12, 400);
    const [look, up] = [new Vector3(), new Vector3()];
    cam.fov = r.on.photographer(r.sat as unknown as Sat, cam, look, up);
    cam.up.copy(up);
    cam.lookAt(look.add(cam.position));
    const people = r.on.carrier.group.children.find((o) => o.name === 'people') as Object3D;
    const s = seenBy(cam, [['me', me.group], ['others', people]], 90); // prettier-ignore
    expect(s.part('me')).toBeGreaterThan(0.015);
    expect(r.on.caption()).toMatch(/^(1st|2nd|3rd|4th) of 4 · 1\d\.\d s/);
  });

  it('is the same with the fewest frames there are, and gives the city its own back', () => {
    const [a, b] = [ride({}), ride({})];
    a.go(RACE.back, 1 / 60);
    b.go(RACE.back, 1 / 9);
    const story = (r: typeof a) => r.on.carrier.race.sums.done.filter((o) => o.tick * H < 30).map((o) => `${o.tick} ${o.seat} ${o.what}`); // prettier-ignore
    expect(story(a)).toEqual(story(b));
    expect(a.by.size).toBe(1);
    a.on.dispose();
    expect(a.by.size).toBe(0);
    expect(a.on.carrier.group.children.some((o) => o.name === 'machine')).toBe(false);
  });

  it('a mate who watches from the map sees them on the slide, and nothing of the stairs', () => {
    const { picture } = drawn();
    const c = new HelterCarrier(thing, picture);
    const all = [sitter(2, 0), sitter(3, 1)];
    for (let t = 0; t < 20; t += 0.1) c.show({ all, t, dt: 0.1, time: t });
    const cam = new PerspectiveCamera(50, 1.5, 0.1, 100);
    cam.position.set(9, 9, -11);
    cam.lookAt(0, 5, 0);
    expect(c.group.children.find((o) => o.name === 'stairs')!.visible).toBe(false);
    expect(seenBy(cam, [['people', c.group.children.find((o) => o.name === 'people')!]], 200).part('people')).toBeGreaterThan(0.0005); // prettier-ignore
    const at = c.over(0, new Vector3());
    expect(at.y).toBeGreaterThan(1.5);
    c.dispose();
  });
});
