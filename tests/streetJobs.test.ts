import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { ROAD_TYPES } from '../src/data/roads';
import { ZONE_R } from '../src/data/zones';
import { Sim } from '../src/sim/sim';
import { checksum } from '../src/sim/sync';
import { cleanPurse, earn, keepPurse, PURSE_KEY, readPurse } from '../src/street/jobs/best';
import { Chase } from '../src/street/jobs/chase';
import { doorsFrom, fareNear, fireFrom, shopNear } from '../src/street/jobs/choose';
import { CityMap, Follow } from '../src/street/jobs/cityMap';
import { Delivery } from '../src/street/jobs/delivery';
import { Fire } from '../src/street/jobs/fire';
import { aim, arc, meet, perches, type Flame } from '../src/street/jobs/hose';
import { Offers } from '../src/street/jobs/offers';
import { quickness, result, RULES, starsFor } from '../src/street/jobs/rules';
import { Taxi } from '../src/street/jobs/taxi';
import { JOBS, type Job, type JobEvent, type Me, type Stop } from '../src/street/jobs/types';
import { connectPoint, newSim, road } from './helpers';

function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

const NONE: ReadonlySet<number> = new Set();
const me = (at: { x: number; z: number }, o: Partial<Me> = {}): Me => ({
  ...{ x: at.x, z: at.z, heading: 0, speed: 0, driving: true, bump: 0, rough: false },
  ...o,
});

function open(file: string) {
  const sim = Sim.fromSave(
    decodeSave(new Uint8Array(readFileSync(file))) as Parameters<typeof Sim.fromSave>[0],
  );
  sim.testMode = true;
  const world = new ClientWorld(sim.snapshot());
  world.applyFrame(sim.collectFrame());
  return { sim, world, map: new CityMap(world) };
}
type Town = ReturnType<typeof open>;

/** The middle of where people live. */
function middle(world: ClientWorld) {
  const homes = [...world.buildings.values()].filter((b) => b.zone === ZONE_R);
  const n = homes.length || 1;
  return { x: homes.reduce((a, b) => a + b.x, 0) / n, z: homes.reduce((a, b) => a + b.z, 0) / n };
}

/**
 * Somebody who goes along the arrows at `v` metres a second and never misses: the jobs' own rules are what is tried
 * here, not the driving (`streetJobsDrive.test.ts`). Answers everything that was said on the way.
 */
function play(map: CityMap, job: Job, from: Me, v: number, each?: (m: Me, t: number) => void): JobEvent[] {
  const told: JobEvent[] = [];
  const dt = 1 / 20;
  const m = { ...from };
  let follow: Follow | null = null;
  let to: Stop | null = null;
  let gone = 0;
  const p = { x: 0, y: 0, z: 0, heading: 0 };
  for (let t = 0; t < 400 && !job.result; t += dt) {
    const goal = job.goals[0] ?? null;
    if (goal !== to) {
      to = goal;
      const way = goal && map.route(m, goal);
      if (goal) expect(way, `a way to ${goal.name}`).not.toBeNull();
      follow = way && new Follow(way);
      gone = 0;
    }
    if (follow && to) {
      if (Math.hypot(m.x - to.x, m.z - to.z) > 2) {
        gone += v * dt;
        m.speed = v;
        follow.at = 0;
        if (follow.ahead(gone, p)) Object.assign(m, { x: p.x, z: p.z, heading: p.heading });
        else Object.assign(m, { x: to.x, z: to.z });
      } else m.speed = 0;
    }
    each?.(m, t);
    job.step(m, dt);
    told.push(...job.told());
    // (Read every moment by what is over the view, to the very end and after it.)
    expect(job.line).toMatch(/\w/);
  }
  return told;
}

describe('the numbers', () => {
  it('pays all of a tip up to a little over par, and none of it at the end of the clock', () => {
    expect(quickness(30, 10, 20, 2)).toBe(30);
    expect(quickness(30, 21, 20, 2)).toBe(30);
    expect(quickness(30, 40, 20, 2)).toBe(0);
    expect(quickness(30, 90, 20, 2)).toBe(0);
    expect(quickness(30, 30, 20, 2)).toBeGreaterThan(8);
    expect(quickness(30, 30, 20, 2)).toBeLessThan(25);
  });

  it('a perfect go of any job is three stars, and is worth about a hundred', () => {
    const { taxi, delivery, fire, chase } = RULES;
    const most = {
      taxi: taxi.fare + taxi.quick + taxi.smooth,
      delivery: delivery.drops * (delivery.each + delivery.great) + delivery.quick,
      fire: fire.call + fire.quick + fire.each * fire.flames + fire.tidy,
      chase: chase.caught + chase.coins + chase.quick,
    };
    for (const k of JOBS) {
      expect(most[k], k).toBeGreaterThanOrEqual(95);
      expect(most[k], k).toBeLessThanOrEqual(120);
      expect(starsFor(most[k]), k).toBe(3);
    }
    expect(result('taxi', true, '', '', [{ label: 'a', coins: 0 }]).lines).toEqual([]);
    expect(result('chase', false, '', '', [{ label: 'a', coins: 90 }]).stars).toBe(1);
  });
});

describe('the purse', () => {
  it('keeps the best of each job, adds up the coins, and calls only a second best a record', () => {
    let p = cleanPurse(null);
    const go = (coins: number) => result('taxi', true, '', '', [{ label: 'Fare', coins }]);
    let e = earn(p, go(50));
    expect(e.record).toBe(false);
    p = e.purse;
    e = earn(p, go(40));
    expect(e).toMatchObject({
      record: false,
      purse: { coins: 90, best: { taxi: { coins: 50 } }, goes: { taxi: 2 } },
    });
    e = earn(e.purse, go(80));
    expect(e).toMatchObject({ record: true, purse: { coins: 170, best: { taxi: { coins: 80, stars: 3 } } } });
  });

  it('survives nonsense, a full disk and a browser that keeps nothing', () => {
    expect(
      cleanPurse({ coins: 'lots', best: { taxi: 7, fire: { coins: -4 }, chase: { coins: 1e9, stars: 99 } } }),
    ).toEqual({ coins: 0, best: { chase: { coins: 999, stars: 3 } }, goes: {} });
    const store = new Map([[PURSE_KEY, '{oh no']]);
    expect(readPurse({ getItem: (k) => store.get(k) ?? null }).coins).toBe(0);
    expect(readPurse(null).coins).toBe(0);
    const no = () => {
      throw new Error('quota');
    };
    expect(() => keepPurse({ setItem: no }, cleanPurse(null))).not.toThrow();
    expect(readPurse({ getItem: no }).coins).toBe(0);
  });
});

describe('the hose', () => {
  const wall = [0, 0, 0, 0, 10, 0, 0, 0, 10, 0, 10, 0, 0, 10, 10, 0, 0, 10];
  it('meets the nearest wall, and says which way it faces: towards whoever looks', () => {
    const hit = meet(wall, { x: 5, y: 2, z: 5 }, { x: -1, y: 0, z: 0 }, 30)!;
    expect(hit.t).toBeCloseTo(5);
    expect(hit.nx).toBeCloseTo(1);
    expect(meet(wall, { x: 5, y: 2, z: 5 }, { x: 1, y: 0, z: 0 }, 30)).toBeNull();
    expect(meet(wall, { x: 5, y: 2, z: 5 }, { x: -1, y: 0, z: 0 }, 4)).toBeNull();
  });

  it('finds places for flames on a front, apart from each other and off the ground', () => {
    const same = (x: number, z: number) => ({ x, z });
    const at = perches(wall, { x: 9, y: 1.6, z: 5 }, { x: 0, z: 5 }, same, same, 0, 6, dice(3));
    expect(at.length).toBe(6);
    for (const f of at) {
      expect(f.x).toBeCloseTo(0);
      expect(f.y).toBeGreaterThan(1.1);
      expect(f.nx).toBeCloseTo(1);
      for (const o of at) if (o !== f) expect(Math.hypot(o.y - f.y, o.z - f.z)).toBeGreaterThan(1.6);
    }
  });

  it('finds the flame one looks at, a little off as well, never one that is out or behind', () => {
    const f = (x: number, y: number, z: number, heat = 1): Flame => ({ x, y, z, heat, nx: 1, nz: 0 });
    const eye = { x: 0, y: 2, z: 0 };
    const look = (x: number, y: number, z: number) => {
      const n = Math.hypot(x, y, z);
      return { x: x / n, y: y / n, z: z / n };
    };
    const flames = [f(10, 4, 0), f(10, 4, 4), f(-10, 4, 0)];
    expect(aim(eye, look(10, 2, 0.5), flames, 27).hit).toBe(0);
    expect(aim(eye, look(10, 2, 3.7), flames, 27).hit).toBe(1);
    expect(aim(eye, look(10, -4, -9), flames, 27).hit).toBe(-1);
    expect(aim(eye, look(10, 2, 0), [f(10, 4, 0, 0)], 27).hit).toBe(-1);
    const p = arc({ x: 0, y: 1, z: 0 }, { x: 10, y: 5, z: 0 }, 1, { x: 0, y: 0, z: 0 });
    expect(p).toMatchObject({ x: 10, y: 5, z: 0 });
  });
});

for (const file of ['Saves/Ashton.citybloom', 'Saves/Town20k.citybloom', 'Saves/legacy/v34-coast.citybloom'])
  describe(`in ${file}`, () => {
    let town: Town;
    beforeAll(() => {
      town = open(file);
    }, 120_000);

    it('lays ways over the roads: whole, on the road, and ending in the ring', () => {
      const { map, world } = town;
      const roll = dice(5);
      const at = middle(world);
      const stops = map
        .near(at.x, at.z, 700, roll, 60)
        .map((id) => map.stopAt(id))
        .filter((s) => !!s);
      expect(stops.length).toBeGreaterThan(20);
      let ways = 0;
      for (let k = 0; k + 1 < stops.length; k += 2) {
        const [a, b] = [stops[k]!, stops[k + 1]!];
        const reach = map.reach(a.x, a.z, 900)!;
        const way = map.route(a, b);
        expect(!!way).toBe(reach.seconds(b) < Infinity);
        if (!way) continue;
        ways++;
        const { pts } = way;
        const n = pts.length / 3;
        for (let i = 1; i < n; i++) {
          const gap = Math.hypot(pts[i * 3]! - pts[i * 3 - 3]!, pts[i * 3 + 2]! - pts[i * 3 - 1]!);
          expect(gap, `${a.name} to ${b.name}, point ${i}`).toBeLessThan(4);
        }
        for (let i = 0; i < n; i += 5) {
          const on = map.on(pts[i * 3]!, pts[i * 3 + 2]!, 30);
          expect(on, 'on a road').not.toBeNull();
        }
        expect(Math.hypot(pts[n * 3 - 3]! - b.x, pts[n * 3 - 1]! - b.z)).toBeLessThanOrEqual(0.51);
        // (Never much shorter than the straight line, nor its seconds out of all proportion.)
        expect(way.metres).toBeGreaterThan(Math.hypot(a.x - b.x, a.z - b.z) - 12);
        expect(way.metres / way.seconds).toBeGreaterThan(1);
        expect(way.metres / way.seconds).toBeLessThan(26);
      }
      expect(ways).toBeGreaterThan(5);
    });

    it('stands people on the pavement in front of the real building, the road before them', () => {
      const { map, world } = town;
      const roll = dice(8);
      const at = middle(world);
      for (const id of map.near(at.x, at.z, 500, roll, 60)) {
        const s = map.stopAt(id);
        if (!s) continue;
        const b = world.buildings.get(id) ?? world.civics.get(id)!;
        expect(Math.hypot(s.px - b.x, s.pz - b.z), s.name).toBeLessThan(150);
        expect(Math.hypot(s.x - s.px, s.z - s.pz)).toBeLessThan(6);
        expect(map.stands(s)).toBe(true);
        const ahead = { x: s.px + Math.cos(s.faces) * 3, z: s.pz + Math.sin(s.faces) * 3 };
        expect(Math.hypot(ahead.x - s.x, ahead.z - s.z)).toBeLessThan(
          Math.hypot(s.px - s.x, s.pz - s.z) + 0.6,
        );
      }
    });

    it('a taxi ride: fetch them, take them, be paid; quick and smooth pays best', () => {
      const { map, world } = town;
      const at = middle(world);
      const coins: number[] = [];
      for (const [v, bump] of [
        [14, 0],
        [4.2, 0],
        [14, 9],
      ] as const) {
        const roll = dice(21);
        const fare = fareNear(map, at.x, at.z, NONE, roll)!;
        expect(fare).not.toBeNull();
        const job = Taxi.make(map, fare, NONE, roll)!;
        expect(job.to.id).not.toBe(fare.id);
        const told = play(map, job, me(map.kerb(map.on(at.x, at.z, 200)!.seg, 20, 1)), v, (m, t) => {
          m.bump = bump && Math.floor(t * 20) % 60 === 0 ? bump : 0;
        });
        expect(told.map((e) => e.what)).toEqual(
          expect.arrayContaining(['start', 'aboard', 'say', 'away', 'done']),
        );
        expect(job.result!.won).toBe(true);
        expect(job.goals).toEqual([]);
        coins.push(job.result!.coins);
      }
      const [good, slow, bumpy] = coins as [number, number, number];
      expect(good).toBe(100);
      expect(slow).toBeLessThan(good);
      expect(slow).toBeGreaterThanOrEqual(RULES.taxi.fare);
      expect(bumpy).toBeLessThan(good);
    });

    it('a round of deliveries: three doors, each thrown to, all in time; a snail gets what they managed', () => {
      const { map, world } = town;
      const at = middle(world);
      const round = (v: number, throws: boolean) => {
        const roll = dice(4);
        const shop = shopNear(map, at.x, at.z, NONE, roll)!;
        const job = Delivery.make(map, shop.stop, shop.goods, roll)!;
        expect(job.all).toBe(3);
        const told = play(map, job, me(shop.stop), v, (m) => {
          if (throws && job.inReach(m)) expect(job.throwTo(m)).not.toBeNull();
        });
        return { job, told };
      };
      const quick = round(13, true);
      expect(quick.job.given).toBe(3);
      expect(quick.job.result!.won).toBe(true);
      expect(quick.job.result!.coins).toBeGreaterThan(80);
      expect(quick.told.filter((e) => e.what === 'thrown' && e.good).length).toBeGreaterThan(0);
      // Stopping at each door without the button works too.
      expect(round(13, false).job.result!.won).toBe(true);
      const snail = round(1.1, true);
      expect(snail.job.result!.won).toBe(false);
      expect(snail.job.left).toBe(0);
      expect(snail.job.given).toBeLessThan(3);
      expect(snail.job.result!.coins).toBe(snail.job.given * RULES.delivery.each);
    });

    it('a robber keeps to the roads, never jumps about, tires, and is caught by anybody who keeps at it', () => {
      const { map, world } = town;
      const at = middle(world);
      const on = map.on(at.x, at.z, 200)!;
      const start = map.kerb(on.seg, on.s, 1);
      for (const seed of [1, 2, 3]) {
        const job = Chase.make(map, me(start), NONE, dice(seed))!;
        expect(job).not.toBeNull();
        const m = me(start);
        const { pos } = job.way;
        let last = { ...pos };
        let caught = 0;
        for (let t = 0; t < 100 && !job.result; t += 1 / 30) {
          // Somebody on his tracks at an even eleven metres a second: slower than he is while he is fresh.
          const d = Math.hypot(pos.x - m.x, pos.z - m.z);
          const v = Math.min(11, d * 30);
          m.x += ((pos.x - m.x) / (d || 1)) * v * (1 / 30);
          m.z += ((pos.z - m.z) / (d || 1)) * v * (1 / 30);
          m.speed = v;
          job.step(m, 1 / 30);
          const leap = Math.hypot(pos.x - last.x, pos.z - last.z);
          expect(leap, `seed ${seed} at ${t.toFixed(1)}`).toBeLessThan(1.6);
          expect(map.on(pos.x, pos.z, 14), 'on a road').not.toBeNull();
          last = { ...pos };
          caught = t;
        }
        expect(job.result?.won, `seed ${seed}`).toBe(true);
        expect(caught).toBeGreaterThan(6);
        expect(caught).toBeLessThan(80);
        expect(job.picked).toBeGreaterThan(3);
      }
      // Nobody after him: he gets away, and nobody has lost anything.
      const job = Chase.make(map, me(start), NONE, dice(9))!;
      for (let t = 0; t < 95; t += 1 / 20) job.step(me(start), 1 / 20);
      expect(job.result).toMatchObject({ won: false, title: 'Got away!' });
    });

    it('a robber stays in town: never on to a highway, and among the houses most of the way', () => {
      const { map, world } = town;
      const at = middle(world);
      const streets = [...world.netState.segments.values()].filter(
        (o) => map.drivable(o.id) && ROAD_TYPES[o.type].access,
      );
      const from = (o: { id: number }) => {
        const p = map.middle(o.id);
        return Math.hypot(p.x - at.x, p.z - at.z);
      };
      streets.sort((p, q) => from(p) - from(q));
      let [built, all] = [0, 0];
      for (let seed = 0; seed < 24; seed++) {
        const o = streets[seed * Math.max(1, Math.floor(streets.length / 60))]!;
        if (!o) break;
        const job = Chase.make(map, me(map.middle(o.id)), NONE, dice(seed + 40))!;
        const { pos } = job.way;
        const far = me({ x: 0, z: 0 });
        for (let t = 0; t < 90 && !job.result; t += 0.25) {
          // (Somebody keeps so far behind him that he never dawdles for them.)
          Object.assign(far, {
            x: pos.x - Math.cos(pos.heading) * 30,
            z: pos.z - Math.sin(pos.heading) * 30,
          });
          job.step(far, 0.25);
          const on = map.on(pos.x, pos.z, 14)!;
          expect(ROAD_TYPES[world.netState.segments.get(on.seg)!.type].access, `seed ${seed}`).toBe(true);
          all++;
          if (map.near(pos.x, pos.z, 45, dice(1), 1).length) built++;
        }
      }
      console.log(file, 'the robber among houses', (built / all).toFixed(2));
      expect(built / all).toBeGreaterThan(0.6);
    });

    it('looks for places without counting the whole city over', () => {
      const { map, world } = town;
      const at = middle(world);
      const roll = dice(2);
      const t0 = performance.now();
      for (let k = 0; k < 10; k++) fareNear(map, at.x, at.z, NONE, roll);
      console.log(file, 'finding a fare:', ((performance.now() - t0) / 10).toFixed(2), 'ms');
    });
  });

/** Six flames up a front, for want of a picture of it. */
const perch = (s: Stop): Flame[] =>
  [0, 1, 2, 3, 4, 5].map((k) => ({ x: s.px, y: 2 + k, z: s.pz, heat: 1, nx: 1, nz: 0 }));

describe('facing the wrong way', () => {
  it('turns about in an empty road, and goes on round the block when the other lane is full', () => {
    const { world, map } = open('Saves/Town20k.citybloom');
    const roll = dice(12);
    const at = middle(world);
    const stops = map
      .near(at.x, at.z, 600, roll, 120)
      .map((id) => map.stopAt(id))
      .filter((s) => !!s);
    const back = (full: number) => {
      let turns = 0;
      for (let k = 0; k + 1 < stops.length; k += 2) {
        const [a, b] = [stops[k]!, stops[k + 1]!];
        world.segVC = (seg) => (seg === a.seg ? full : 0);
        const way = (r: { pts: Float32Array }) => Math.atan2(r.pts[14]! - r.pts[2]!, r.pts[12]! - r.pts[0]!);
        const free = map.route(a, b);
        if (!free || free.metres < 40) continue;
        const heading = way(free) + Math.PI;
        const r = map.route({ ...a, heading }, b)!;
        expect(r.seconds).toBeGreaterThanOrEqual(free.seconds);
        if (Math.cos(way(r) - heading) < 0) turns++;
      }
      return turns;
    };
    const [empty, full] = [back(0), back(1.2)];
    expect(empty).toBeGreaterThan(15);
    // (The rest have no block to go round, or a long one.)
    expect(full).toBeLessThanOrEqual(empty - 10);
  });
});

describe('a real fire and a pretend one', () => {
  const hose = (job: Fire, m: Me) => {
    m.driving = !job.hosing;
    if (job.spraying) job.soak(job.flames.findIndex((f) => f.heat > 0));
  };

  it('goes to what really burns, puts out only its own flames, and leaves the city as it was', () => {
    const { sim, world, map } = open('Saves/Ashton.citybloom');
    const at = middle(world);
    const homes = [...world.buildings.values()].filter((b) => map.stopAt(b.id));
    const far = (b: { x: number; z: number }) => Math.hypot(b.x - at.x, b.z - at.z);
    const b = homes.sort((p, q) => far(p) - far(q))[4]!;
    expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: b.id }).ok).toBe(true);
    sim.advance(1);
    world.applyFrame(sim.collectFrame());
    expect(world.buildings.get(b.id)!.fire).toBeGreaterThan(0);
    const before = checksum(sim);
    const call = fireFrom(map, at.x, at.z, NONE, dice(1))!;
    expect(call).toMatchObject({ real: true, stop: { id: b.id } });
    const from = map.kerb(map.on(at.x, at.z, 200)!.seg, 30, 1);
    const job = Fire.make(map, me(from), NONE, dice(1), perch)!;
    const told = play(map, job, me(from), 12, (m) => hose(job, m));
    expect(job.result).toMatchObject({ won: true });
    expect(job.result!.words).toContain('fire service');
    expect(told.filter((e) => e.what === 'out').length).toBe(6);
    expect(checksum(sim)).toBe(before);
    expect(world.buildings.get(b.id)!.fire).toBeGreaterThan(0);

    // The fire service gets there first: thanked for coming all the same.
    const late = Fire.make(map, me(from), NONE, dice(1), perch)!;
    late.step(me(from), 0.1);
    world.buildings.get(b.id)!.fire = 0;
    late.step(me(from), 0.1);
    expect(late.result).toMatchObject({ won: true, title: 'Already out!' });

    // And with nothing on fire it is a practice somewhere else.
    expect(fireFrom(map, at.x, at.z, NONE, dice(1))).toMatchObject({ real: false });
  });

  it('a flame left alone comes back a little, and nobody sprays from the driving seat', () => {
    const { world, map } = open('Saves/Ashton.citybloom');
    const at = middle(world);
    const job = Fire.make(map, me(at), NONE, dice(6), perch)!;
    const there = me(job.to);
    for (let t = 0; t < 1; t += 0.1) job.step(there, 0.1);
    expect(job.hosing).toBe(true);
    expect(job.spraying).toBe(false);
    expect(job.line).toMatch(/hop out/i);
    const foot = me({ x: job.to.px, z: job.to.pz }, { driving: false });
    job.step(foot, 0.05);
    job.soak(0);
    job.step(foot, 0.3);
    const low = job.flames[0]!.heat;
    expect(low).toBeLessThan(1);
    job.step(foot, 1);
    expect(job.flames[0]!.heat).toBeGreaterThan(low);
    expect(job.result).toBeNull();
  });

  it('is over when a friend clears the house from under the flames', () => {
    const { sim, world, map } = open('Saves/Ashton.citybloom');
    const at = middle(world);
    const job = Fire.make(map, me(at), NONE, dice(6), perch)!;
    for (let t = 0; t < 1; t += 0.1) job.step(me(job.to), 0.1);
    expect(job.hosing).toBe(true);
    // (Something else changes: they spray on.)
    job.changed();
    expect(job.result).toBeNull();
    const kind = world.civics.has(job.to.id) ? 'civic' : 'building';
    expect(sim.dispatch({ type: 'bulldoze', target: { kind, id: job.to.id } }).ok).toBe(true);
    sim.advance(1);
    world.applyFrame(sim.collectFrame());
    map.refresh();
    job.changed();
    expect(job.result).toMatchObject({ won: true });
    expect(job.burningLeft).toBe(0);
  });
});

/** A street off the highway's end with a handful of cottages, and hardly anything else. */
function hamlet(homes: number) {
  const sim = newSim();
  const c = connectPoint(sim);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
  const seg = road(sim, [
    { x: c.x, z: c.z },
    { x: c.x + 170, z: c.z },
  ]).created![0]!;
  if (homes) {
    expect(sim.dispatch({ type: 'zone', zone: 'R', area: { kind: 'segment', id: seg } }).ok).toBe(true);
    const up = () => [...sim.state.buildings.values()].filter((b) => b.state === 1);
    for (let k = 0; k < 60 && up().length < homes; k++) sim.advance(240);
    for (const b of [...sim.state.buildings.values()])
      if (!up().slice(0, homes).includes(b))
        sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
  }
  const world = new ClientWorld(sim.snapshot());
  world.applyFrame(sim.collectFrame());
  return { sim, world, map: new CityMap(world), c };
}

describe('a town with three houses', () => {
  it('has a ride, a round of cakes, a fire and a robber', () => {
    const { world, map, c } = hamlet(3);
    expect([...world.buildings.values()].filter((b) => b.state === 1).length).toBe(3);
    const at = { x: c.x + 60, z: c.z };
    const roll = dice(3);
    const offers = new Offers(map, roll, () => []);
    for (const k of JOBS) expect(offers.able(k, me(at)), k).toBe(true);
    const fare = fareNear(map, at.x, at.z, NONE, roll)!;
    const ride = Taxi.make(map, fare, NONE, roll)!;
    play(map, ride, me(at), 9);
    expect(ride.result?.won).toBe(true);
    const shop = shopNear(map, at.x, at.z, NONE, roll)!;
    expect(shop.goods).toBe('cake');
    const doors = doorsFrom(map, shop.stop, roll);
    expect(doors.length).toBeGreaterThan(0);
    expect(doors.length).toBeLessThan(3);
    const round = Delivery.make(map, shop.stop, shop.goods, roll)!;
    play(map, round, me(at), 9);
    expect(round.result?.won).toBe(true);
    // (As many coins to be had as in a town with a door on every corner.)
    expect(round.result!.coins).toBeGreaterThan(75);
  }, 120_000);

  it('with no houses at all there is nobody to serve, and nothing breaks', () => {
    const { map, c } = hamlet(0);
    const at = me({ x: c.x + 60, z: c.z });
    const offers = new Offers(map, dice(3), () => []);
    expect(offers.able('delivery', at)).toBe(false);
    expect(offers.able('fire', at)).toBe(false);
    for (const k of ['delivery', 'fire'] as const) expect(offers.make(k, at, null)).toBeNull();
    for (let k = 0; k < 40; k++) offers.step(at, 1);
    for (const o of offers.list) expect(['taxi', 'chase']).toContain(o.kind);
    // Out in the country, with no road in sight.
    const lost = me({ x: 3000, z: 3000 });
    for (const k of JOBS) expect(offers.make(k, lost, null)?.kind ?? null, k).toBeNull();
  });
});

describe('the road goes away in the middle of it', () => {
  const cut = (t: Town, seg: number) => {
    expect(t.sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: seg } }).ok).toBe(true);
    t.sim.advance(1);
    t.world.applyFrame(t.sim.collectFrame());
    expect(t.map.refresh()).toBe(true);
    expect(t.map.refresh()).toBe(false);
  };

  it('a passenger thinks of somewhere else, and is still taken there', () => {
    const t = open('Saves/Ashton.citybloom');
    const at = middle(t.world);
    const roll = dice(12);
    const job = Taxi.make(t.map, fareNear(t.map, at.x, at.z, NONE, roll)!, NONE, roll)!;
    const was = job.to;
    let done = false;
    const told = play(t.map, job, me(job.fare), 11, () => {
      if (!job.aboard || done || job.goals[0]!.seg !== was.seg) return;
      done = true;
      cut(t, was.seg);
      job.changed();
      expect(job.to.seg).not.toBe(was.seg);
      expect(t.map.stands(job.to)).toBe(true);
    });
    expect(done).toBe(true);
    expect(told.some((e) => e.what === 'changed')).toBe(true);
    expect(job.result).toMatchObject({ won: true });
  });

  it('a door that goes is swapped for another, a robber finds another road', () => {
    const t = open('Saves/Ashton.citybloom');
    const at = middle(t.world);
    const roll = dice(7);
    const shop = shopNear(t.map, at.x, at.z, NONE, roll)!;
    const job = Delivery.make(t.map, shop.stop, shop.goods, roll)!;
    const m = me(shop.stop);
    for (let k = 0; k < 10; k++) job.step(m, 0.1);
    expect(job.loaded).toBe(true);
    const robber = Chase.make(t.map, me(shop.stop), NONE, roll)!;
    for (let k = 0; k < 60; k++) robber.step(me(shop.stop), 0.05);
    const gone = job.goals[1]!;
    if (gone.seg === shop.stop.seg) throw new Error('the test wants a door on another street');
    cut(t, gone.seg);
    job.changed();
    expect(job.goals.every((d) => t.map.stands(d) && d.seg !== gone.seg)).toBe(true);
    expect(job.goals.length).toBeGreaterThan(1);
    robber.changed();
    const was = { ...robber.way.pos };
    for (let k = 0; k < 40; k++) robber.step(me({ x: was.x + 20, z: was.z }), 0.05);
    expect(robber.result ?? t.map.on(robber.way.pos.x, robber.way.pos.z, 14)).not.toBeNull();
  });

  it('with no road left at all, everything ends kindly', () => {
    const { sim, world, map, c } = hamlet(3);
    const at = { x: c.x + 60, z: c.z };
    const roll = dice(3);
    const ride = Taxi.make(map, fareNear(map, at.x, at.z, NONE, roll)!, NONE, roll)!;
    const on = me(ride.fare);
    for (let k = 0; k < 10; k++) ride.step(on, 0.1);
    expect(ride.aboard).toBe(true);
    const shop = shopNear(map, at.x, at.z, NONE, roll)!;
    const round = Delivery.make(map, shop.stop, shop.goods, roll)!;
    for (let k = 0; k < 10; k++) round.step(me(shop.stop), 0.1);
    for (const s of [...sim.state.net.segments.values()])
      sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: s.id } });
    sim.advance(1);
    world.applyFrame(sim.collectFrame());
    map.refresh();
    for (const job of [ride, round]) {
      job.changed();
      expect(job.result, job.kind).not.toBeNull();
      expect(job.result!.title).toBe('Change of plan');
    }
    // (The highway itself stands: what is left of it may still be driven.)
  }, 120_000);
});

describe('up in the city for a while in the middle of a job', () => {
  it('it goes on from wherever they come down, with time enough from there, and is finished as ever', () => {
    const { world, map } = open('Saves/Ashton.citybloom');
    const at = middle(world);
    const roll = dice(12);
    const on = map.on(at.x + 420, at.z + 300, 400)!;
    const far = map.kerb(on.seg, on.s, 1);
    const ride = Taxi.make(map, fareNear(map, at.x, at.z, NONE, roll)!, NONE, roll)!;
    // Nobody aboard yet: they wait where they waited.
    ride.back(me(far));
    expect(ride.told().at(-1)).toMatchObject({ what: 'say', words: `${ride.who} is still waiting for you!` });
    for (let k = 0; k < 10; k++) ride.step(me(ride.fare), 0.1);
    expect(ride.aboard).toBe(true);
    // Down again where they were, a moment later: the clock is as it was.
    const left = ride.left!;
    ride.back(me(ride.fare));
    expect(Math.abs(ride.left! - left)).toBeLessThan(1);
    // The tip's time nearly up, and down at the other end of town: time for the way from there.
    for (let k = 0; k < (ride.of - 3) * 10; k++) ride.step(me(ride.fare), 0.1);
    expect(ride.left).toBeLessThan(5);
    ride.back(me(far));
    expect(ride.left).toBeGreaterThan(map.route(me(far), ride.to)!.seconds);
    play(map, ride, me(far), 12);
    expect(ride.result!.won).toBe(true);

    const shop = shopNear(map, at.x, at.z, NONE, roll)!;
    const round = Delivery.make(map, shop.stop, shop.goods, roll)!;
    round.back(me(far));
    expect(round.told().at(-1)).toMatchObject({ what: 'say' });
    for (let k = 0; k < 10; k++) round.step(me(shop.stop), 0.1);
    expect(round.loaded).toBe(true);
    for (let k = 0; k < (round.left! - 2) * 10; k++) round.step(me(shop.stop), 0.1);
    expect(round.result).toBeNull();
    const n = round.goals.length;
    round.back(me(far));
    expect(round.goals.length).toBe(n);
    expect(round.left).toBeGreaterThan(20);

    const fire = Fire.make(map, me(at), NONE, roll, perch)!;
    for (let k = 0; k < (fire.of - 1) * 10; k++) fire.step(me(far), 0.1);
    fire.back(me(far));
    expect(fire.left).toBeGreaterThan(map.route(me(far), fire.to)!.seconds);

    // The robber comes by where they are now, and can be caught.
    const robber = Chase.make(map, me(at), NONE, roll)!;
    for (let k = 0; k < 700; k++) robber.step(me(at), 0.1);
    robber.back(me(far));
    expect(Math.hypot(robber.way.pos.x - far.x, robber.way.pos.z - far.z)).toBeLessThan(40);
    expect(robber.left).toBeGreaterThanOrEqual(45);
    robber.step(me(robber.way.pos), 0.1);
    expect(robber.tagged).toBe(true);
  }, 60_000);
});

describe('a paused city', () => {
  it('a job goes on by the player’s own clock: nothing in it asks the city for the time', () => {
    const t = open('Saves/Ashton.citybloom');
    const at = middle(t.world);
    const roll = dice(31);
    const before = checksum(t.sim);
    const job = Taxi.make(t.map, fareNear(t.map, at.x, at.z, NONE, roll)!, NONE, roll)!;
    play(t.map, job, me(job.fare), 12);
    expect(job.result!.won).toBe(true);
    // (And no time at all goes by in a frame of none, as when the page is hidden.)
    const idle = Taxi.make(t.map, fareNear(t.map, at.x, at.z, NONE, roll)!, NONE, roll)!;
    for (let k = 0; k < 10; k++) idle.step(me(idle.fare), 0.1);
    const left = idle.left;
    for (let k = 0; k < 50; k++) idle.step(me(idle.fare), 0);
    expect(idle.left).toBe(left);
    expect(checksum(t.sim)).toBe(before);
  });
});

describe('a queue', () => {
  it('stops the clock of all four while they stand behind somebody, and lets it go on after', () => {
    const { world, map } = open('Saves/Ashton.citybloom');
    const at = middle(world);
    const roll = dice(8);
    const taxi = Taxi.make(map, fareNear(map, at.x, at.z, NONE, roll)!, NONE, roll)!;
    const shop = shopNear(map, at.x, at.z, NONE, roll)!;
    const round = Delivery.make(map, shop.stop, shop.goods, roll)!;
    const fire = Fire.make(map, me(at), NONE, roll, perch)!;
    const robber = Chase.make(map, me(at), NONE, roll)!;
    for (let k = 0; k < 10; k++) {
      taxi.step(me(taxi.fare), 0.1);
      round.step(me(shop.stop), 0.1);
    }
    // (Out in the fields, where nothing else happens to them.)
    const off = { x: at.x + 900, z: at.z };
    for (const job of [taxi, round, fire, robber]) {
      job.step(me(off), 0.1);
      const left = job.left!;
      expect(left, job.kind).toBeGreaterThan(5);
      for (let k = 0; k < 50; k++) job.step({ ...me(off), held: true }, 0.1);
      expect(job.left, job.kind).toBe(left);
      job.step(me(off), 1);
      expect(job.left, job.kind).toBeCloseTo(left - 1, 5);
    }
  });
});

describe('who waits by the kerb', () => {
  it('up to three at once, one of a kind, near by; left far behind they go, and a place isn’t asked twice running', () => {
    const { world, map } = open('Saves/Ashton.citybloom');
    const at = middle(world);
    const offers = new Offers(map, dice(17), () => []);
    for (let k = 0; k < 20; k++) offers.step(me(at), 1);
    expect(offers.list.length).toBe(3);
    expect(new Set(offers.list.map((o) => o.kind)).size).toBe(3);
    for (const o of offers.list) expect(Math.hypot(o.stop.x - at.x, o.stop.z - at.z)).toBeLessThan(230);
    const taxi = offers.find('taxi', at)!;
    const job = offers.make('taxi', me(at), taxi)! as Taxi;
    expect(job.fare.id).toBe(taxi.stop.id);
    for (let k = 0; k < 12; k++) {
      const o = offers.find('taxi', at);
      if (o) expect([taxi.stop.id, job.to.id]).not.toContain(o.stop.id);
    }
    offers.step(me({ x: at.x + 4000, z: at.z }), 2);
    expect(offers.list.length).toBe(0);
  });
});
