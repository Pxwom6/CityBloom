import { describe, expect, it } from 'vitest';
import { Chase } from '../src/street/jobs/chase';
import { fareNear } from '../src/street/jobs/choose';
import { CityMap, Follow } from '../src/street/jobs/cityMap';
import { RULES } from '../src/street/jobs/rules';
import { Taxi } from '../src/street/jobs/taxi';
import { Driver, DT } from './streetDriver';
import { streetTown } from './streetTown';

/**
 * Whole taxi rides and chases driven in real towns: the street's own car, among the town's own traffic, at the hands of
 * a plain driver (`Pilot`). It is what the jobs' clocks are set by: a careful player must be able to earn all of a tip.
 */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
const TOWNS: [string, number][] = [
  ['Saves/Ashton.citybloom', 11],
  ['Saves/Town20k.citybloom', 12],
  ['Saves/legacy/v24-river.citybloom', 14],
];

describe('driven for real', () => {
  for (const [file, seed] of TOWNS)
    it(`${file}: rides across town end where they should, and a careful driver has time enough`, async () => {
      const town = await streetTown(file, seed);
      const map = new CityMap(town.world);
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
        let took = 0;
        for (let t = 0; t < 240 && !job.result; t += DT) {
          d.step(job.goals[0]!);
          if (d.me.bump > 1.5) bumps++;
          job.step(d.me, DT);
          if (job.aboard) took += DT;
        }
        expect(
          job.result,
          `ride ${n} to ${job.to.name}, now at ${d.car.x.toFixed(0)},${d.car.z.toFixed(0)}`,
        ).not.toBeNull();
        rows.push({ par: job.of / RULES.taxi.slack, took, coins: job.result!.coins, bumps });
      }
      console.log(
        file,
        rows.map((r) => `${r.took.toFixed(0)}/${r.par.toFixed(0)}s ${r.coins}c ${r.bumps}b`).join('  '),
      );
      const share = rows.map((r) => r.took / r.par).sort((a, b) => a - b);
      // Half the rides inside par or near it, and none so late that nothing is left of the tip but bad luck.
      expect(share[3]).toBeLessThan(1.25);
      expect(share[3]).toBeGreaterThan(0.45);
      expect(rows.reduce((a, r) => a + r.coins, 0) / rows.length).toBeGreaterThan(65);
      d.done();
    }, 300_000);

  it('a robber hops over the traffic, and somebody who keeps after him tags him', async () => {
    const town = await streetTown('Saves/Town20k.citybloom', 5);
    const map = new CityMap(town.world);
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
          const on = map.on(p.x, p.z, 20);
          const spot = on && { ...map.kerb(on.seg, on.s, 1), x: p.x, z: p.z, r: 1 };
          const way = spot && map.route(d.car, { ...spot, kind: 'street', id: on.seg, name: '' });
          next = way && new Follow(way);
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
