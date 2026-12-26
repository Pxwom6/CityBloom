import { describe, expect, it } from 'vitest';
import { Chase } from '../src/street/jobs/chase';
import { Delivery } from '../src/street/jobs/delivery';
import { fareNear, shopNear } from '../src/street/jobs/choose';
import { CityMap, type Follow } from '../src/street/jobs/cityMap';
import { after } from '../src/street/jobs/pilot';
import { RULES } from '../src/street/jobs/rules';
import { Taxi } from '../src/street/jobs/taxi';
import { Driver, DT } from './streetDriver';
import { CityPlace } from '../src/street/cityPlace';
import type { Place } from '../src/street/place';
import { Shoulder } from '../src/street/shoulder';
import { streetTown } from './streetTown';

/**
 * Whole taxi rides and chases driven in real towns: the street's own car, among the town's own traffic, at the hands of
 * a plain driver (`Pilot`). It is what the jobs' clocks are set by: a careful player must be able to earn all of a tip.
 */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
/** Nothing but level ground. */
const FIELD: Place = { floor: () => -1e3, walls: () => undefined, posts: () => undefined };
const TOWNS: [string, number][] = [
  ['Saves/Ashton.citybloom', 11],
  ['Saves/Town20k.citybloom', 12],
  ['Saves/legacy/v24-river.citybloom', 14],
];

describe('driven for real', () => {
  for (const [file, seed] of TOWNS)
    it(`${file}: rides across town end where they should, and a careful driver has time enough`, async () => {
      const town = await streetTown(file, seed);
      const map = new CityMap(town.world, town.flow.movers);
      const roll = dice(seed);
      const middle = [...town.world.buildings.values()].reduce(
        (a, b, _, l) => ({ x: a.x + b.x / l.length, z: a.z + b.z / l.length }),
        { x: 0, z: 0 },
      );
      for (let k = 0; k < 400; k++) town.step(1);
      const at = map.on(middle.x, middle.z, 400)!;
      const start = map.kerb(at.seg, at.s, 1);
      const d = new Driver(town, map, { x: start.x, z: start.z, heading: start.faces + Math.PI / 2 });
      const rows: { par: number; took: number; coins: number; bumps: number }[] = [];
      const lately = new Set<number>();
      for (let n = 0; n < 7; n++) {
        const fare = fareNear(map, d.car.x, d.car.z, lately, roll)!;
        expect(fare, 'a fare').not.toBeNull();
        const job = Taxi.make(map, fare, lately, roll)!;
        lately.add(fare.id).add(job.to.id);
        let bumps = 0;
        for (let t = 0; t < 240 && !job.result; t += DT) {
          d.step(job.goals[0]!);
          if (d.me.bump > 1.5) bumps++;
          job.step(d.me, DT);
        }
        expect(
          job.result,
          `ride ${n} to ${job.to.name}, now at ${d.car.x.toFixed(0)},${d.car.z.toFixed(0)}`,
        ).not.toBeNull();
        // (By the job's own clock, which waits in a queue.)
        rows.push({
          par: job.of / RULES.taxi.slack,
          took: job.of - job.left!,
          coins: job.result!.coins,
          bumps,
        });
      }
      console.log(
        file,
        rows.map((r) => `${r.took.toFixed(0)}/${r.par.toFixed(0)}s ${r.coins}c ${r.bumps}b`).join('  '),
      );
      const share = rows.map((r) => r.took / r.par).sort((a, b) => a - b);
      // Half the rides inside par or near it, and none so late that nothing is left of the tip but bad luck.
      expect(share[3]).toBeLessThan(1.15);
      expect(share[3]).toBeGreaterThan(0.45);
      expect(rows.reduce((a, r) => a + r.coins, 0) / rows.length).toBeGreaterThan(65);
      d.done();
    }, 300_000);

  it('a round of deliveries is a race a careful driver wins, but not with half the time to spare', async () => {
    const town = await streetTown('Saves/Town20k.citybloom', 4);
    const map = new CityMap(town.world, town.flow.movers);
    const roll = dice(4);
    for (let k = 0; k < 400; k++) town.step(1);
    const all = [...town.world.buildings.values()];
    const mean = (of: (b: (typeof all)[number]) => number) => all.reduce((n, b) => n + of(b), 0) / all.length;
    const at = map.on(
      mean((b) => b.x),
      mean((b) => b.z),
      400,
    )!;
    const start = map.kerb(at.seg, at.s, 1);
    const d = new Driver(town, map, { x: start.x, z: start.z, heading: start.faces + Math.PI / 2 });
    const used: number[] = [];
    const lately = new Set<number>();
    for (let n = 0; n < 6; n++) {
      const shop = shopNear(map, d.car.x, d.car.z, lately, roll)!;
      const job = Delivery.make(map, shop.stop, shop.goods, roll)!;
      lately.add(shop.stop.id);
      // (Its clock starts with the parcels aboard; getting to them out of a jam may take this driver minutes.)
      for (let t = 0; t < 900 && !job.result; t += DT) {
        d.step(job.goals[0]!);
        job.step(d.me, DT);
        if (job.inReach(d.me)) job.throwTo(d.me);
      }
      expect(job.result, `round ${n}`).not.toBeNull();
      used.push(1 - job.left! / job.of);
    }
    d.done();
    console.log(used.map((u) => u.toFixed(2)).join('  '));
    used.sort((a, b) => a - b);
    expect(used[3]).toBeGreaterThan(0.38);
    expect(used[3]).toBeLessThan(0.8);
    expect(used.filter((u) => u < 1).length).toBeGreaterThanOrEqual(5);
  }, 300_000);

  it('the camera looks over a queue behind somebody with a hose, and minds no car that drives past', async () => {
    const town = await streetTown('Saves/Town20k.citybloom', 4);
    for (let k = 0; k < 400; k++) town.step(1);
    const place = new CityPlace(town.city);
    const cars = town.flow.movers.filter((m) => m.kind === 'car' && !m.gone && m.size === 1);
    const queue = cars.filter((m) => m.v === 0).slice(0, 12);
    expect(queue.length).toBe(12);
    for (const m of cars.filter((o) => o.v > 1).slice(0, 12))
      if (cars.every((o) => o === m || Math.hypot(o.x - m.x, o.z - m.z) > 6))
        expect(place.roof(m.x, m.z)).toBe(-Infinity);
    for (const m of queue) {
      place.look(m.x, m.z);
      expect(place.roof(m.x, m.z)).toBeCloseTo(m.y + 1.75, 5);
      // Somebody beside it who looks up at a window over the way, the car behind them.
      const side = m.heading + Math.PI / 2;
      const who = {
        x: m.x + Math.cos(side) * 2.4,
        y: m.y,
        z: m.z + Math.sin(side) * 2.4,
        heading: side,
        speed: 0,
      };
      const view = new Shoulder();
      view.set(who, false);
      view.pitch = 0.35;
      for (let k = 0; k < 90; k++) view.follow(FIELD, who, 1 / 30, 0, place.roof);
      if (place.roof(view.x, view.z) > -Infinity) expect(view.y).toBeGreaterThan(m.y + 1.75);
    }
  }, 120_000);

  it('whoever waits stands on the pavement as the street has it, and the arrows lie on the road', async () => {
    const town = await streetTown('Saves/Ashton.citybloom', 3);
    const map = new CityMap(town.world, town.flow.movers);
    const place = new CityPlace(town.city);
    let seen = 0;
    for (const b of town.world.buildings.values()) {
      if (b.id % 5) continue;
      const s = map.stopAt(b.id);
      if (!s) continue;
      place.look(s.px, s.pz);
      const y = map.top(s.px, s.pz);
      expect(Math.abs(place.floor(s.px, s.pz, y + 0.6)! - y), `feet at ${s.name}`).toBeLessThan(0.08);
      const way = map.route(
        { x: s.x, z: s.z },
        map.streetStop(s.seg, () => 0.9)!,
      );
      const pts = way?.pts ?? [];
      for (let i = 0; i < Math.min(pts.length, 24); i += 3) {
        const road = place.floor(pts[i]!, pts[i + 2]!, pts[i + 1]! + 0.6)!;
        expect(Math.abs(road - pts[i + 1]!), `arrows at ${s.name}`).toBeLessThan(0.2);
      }
      seen++;
    }
    expect(seen).toBeGreaterThan(20);
  }, 120_000);

  it('a robber hops over the traffic, and somebody who keeps after him tags him', async () => {
    const town = await streetTown('Saves/Town20k.citybloom', 5);
    const map = new CityMap(town.world, town.flow.movers);
    const middle = [...town.world.buildings.values()].reduce(
      (a, b, _, l) => ({ x: a.x + b.x / l.length, z: a.z + b.z / l.length }),
      { x: 0, z: 0 },
    );
    for (let k = 0; k < 400; k++) town.step(1);
    const said: string[] = [];
    let caught = 0;
    for (const seed of [1, 2, 3, 4]) {
      const at = map.on(middle.x + seed * 60, middle.z - seed * 40, 400)!;
      const start = map.kerb(at.seg, at.s, 1);
      const d = new Driver(town, map, { x: start.x, z: start.z, heading: start.faces + Math.PI / 2 });
      const job = Chase.make(map, d.me, new Set(), dice(seed))!;
      const roof = (x: number, z: number) => {
        for (const m of town.flow.movers) {
          if (m.gone || m.size < 0.6 || Math.abs(m.x - x) > 8 || Math.abs(m.z - z) > 8) continue;
          const [c, s] = [Math.cos(m.heading), Math.sin(m.heading)];
          const [dx, dz] = [x - m.x, z - m.z];
          if (Math.abs(dx * c + dz * s) < m.half + 0.4 && Math.abs(dz * c - dx * s) < 1.3)
            return m.kind === 'bus' || m.kind === 'tram' ? 3.1 : m.kind === 'service' ? 2.6 : 1.6;
        }
        return 0;
      };
      job.roof = roof;
      let into = 0;
      let boings = 0;
      let next: Follow | null = null;
      let ask = 0;
      let t = 0;
      for (; t < 95 && !job.result; t += DT) {
        // After him over the roads, asked again a few times a second as the arrows are.
        const p = job.way.pos;
        if ((ask -= DT) <= 0) {
          ask = 0.4;
          next = after(map, d.car, p);
        }
        d.step(null, next);
        job.step(d.me, DT);
        if (roof(p.x, p.z) > job.up + 0.35) into++;
        boings += job.told().filter((e) => e.what === 'boing').length;
      }
      said.push(
        `${job.result?.won ? 'caught' : 'away'} at ${t.toFixed(0)}s, ${job.picked} coins, ${boings} boings, ${into} in a car`,
      );
      if (job.result?.won) caught++;
      expect(into, 'frames inside a car').toBeLessThan(12);
      d.done();
    }
    console.log(said.join('\n'));
    expect(caught).toBeGreaterThanOrEqual(2);
  }, 300_000);
});
