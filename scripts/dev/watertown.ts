/**
 * A town with everything on its water (City Life, feature 4), grown headlessly for pictures: homes and shops
 * along the shore, two or three ferry piers, a marina, a fishing pier and as much beach as there is sand.
 *
 *   npx tsx scripts/dev/watertown.ts out.citybloom [coast|river|lakes|islands] [seed] [months=16]
 * On the islands (seed isle72 or isle38) it is a town on two of them with a ferry between (`islandTown`).
 *
 * Then `node scripts/dev/watershot.mjs out.citybloom <dir>` (after `npm run build:test`).
 */
import { writeFileSync } from 'node:fs';
import { gzipSync, strToU8 } from 'fflate';
import { CIVIC } from '../../src/data/civic';
import { roadsidePose } from '../../src/sim/world/civic';
import type { MapPreset } from '../../src/data/world';
import { GRID_CELL, GRID_RES, MAP_SIZE, SHORE_HEIGHT } from '../../src/data/world';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { Sim } from '../../src/sim/sim';
import type { Command } from '../../src/sim/commands';
import type { Vec2 } from '../../src/sim/geom';
import { beachCells, sandyCell } from '../../src/sim/systems/waterLeisure';
import { connectPoint } from '../../tests/helpers';
import { islandTown, placeOnShore } from '../../tests/waterTown';

const [out = 'water.citybloom', preset = 'coast', seed = 'port', months = '16'] = process.argv.slice(2);
const sim = Sim.create({ seed, preset: preset as MapPreset, disasters: false, cityName: 'Saltmarsh' });
const go = (cmd: Command) => sim.dispatch(cmd);
const road = (a: Vec2, b: Vec2, type: 'street' | 'avenue' = 'street') =>
  go({ type: 'buildRoad', road: type, points: [a, b] });
go({ type: 'cheat', cheat: 'unlockAll' });
go({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });

if (preset === 'islands') {
  const town = islandTown(sim);
  sim.advance(5 * TICKS_PER_MONTH);
  town.piers();
  for (let k = 0; k < GRID_RES * GRID_RES; k++)
    if (sandyCell(sim, k) && k % 7 < 5) {
      const at = { x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL };
      if (at.x < 1_300)
        go({ type: 'paintBeach', on: true, area: { kind: 'brush', points: [at], radius: 8 } });
    }
  finish(Number(months) - 5);
  process.exit(0);
}
const c = connectPoint(sim);
/** The first water east of the highway at `z`. */
const shore = (z: number): number => {
  for (let x = 60; x < MAP_SIZE - 20; x += 2) if (sim.terrain.heightAt(x, z) < SHORE_HEIGHT) return x;
  return -1;
};
const W = shore(c.z);
if (W < 0) throw new Error('no water in front of the highway');
road(c, { x: W - 34, z: c.z }, 'avenue');
// The front: a street along the shore, a pier's length back from the water, and further back by the beach.
const reach = 480;
const front: Vec2[] = [];
for (let dz = -reach; dz <= reach; dz += 60) {
  const z = Math.max(40, Math.min(MAP_SIZE - 40, c.z + dz));
  const x = shore(z);
  const beach = dz >= 0 && dz <= 300;
  if (x > 0) front.push({ x: x - (beach ? 58 : 27), z });
}
for (let i = 0; i + 1 < front.length; i++) road(front[i]!, front[i + 1]!);
// Streets behind it, and across.
for (const back of [90, 180, 270])
  for (let i = 0; i + 1 < front.length; i++)
    road({ x: front[i]!.x - back, z: front[i]!.z }, { x: front[i + 1]!.x - back, z: front[i + 1]!.z });
for (let i = 0; i < front.length; i += 2) road(front[i]!, { x: front[i]!.x - 270, z: front[i]!.z });
const zone = (z: 'R' | 'C' | 'I', a: Vec2, b: Vec2, radius: number) =>
  go({ type: 'zone', zone: z, area: { kind: 'brush', points: [a, b], radius } });
for (let i = 0; i + 1 < front.length; i++) {
  const [a, b] = [front[i]!, front[i + 1]!];
  const off = (p: Vec2, d: number) => ({ x: p.x - d, z: p.z });
  zone(Math.abs(i - front.length / 2) < 2 ? 'C' : 'R', off(a, 40), off(b, 40), 40);
  zone('R', off(a, 135), off(b, 135), 45);
  zone(i < 3 ? 'I' : 'R', off(a, 225), off(b, 225), 45);
}
// What a town needs, well inland along the avenue, the dirty end furthest off.
const inland = (def: string, x: number) => {
  const seg = sim.net.nearestSegment({ x, z: c.z }, 20);
  if (!seg) return;
  for (let d = 0; d < 400; d += 12)
    for (const s of [-1, 1])
      for (const side of [1, -1] as const) {
        const hit = sim.net.nearestSegment({ x: x + s * d, z: c.z }, 20);
        if (!hit) continue;
        const pose = roadsidePose(sim.net, hit.seg, hit.s, side, CIVIC.get(def)!.d);
        if (go({ type: 'placeBuilding', def, ...pose }).ok) return;
      }
};
for (const def of ['coal', 'coal', 'landfill', 'treatment', 'treatment']) inland(def, 260);
for (const def of [
  'pump',
  'pump',
  'pump',
  'pump',
  'pump',
  'firestation',
  'police',
  'clinic',
  'primary',
  'highschool',
])
  inland(def, W - 560);
sim.advance(TICKS_PER_MONTH);
// The water's own.
const put = (def: string, at: Vec2) => {
  try {
    placeOnShore(sim, def, at, 400);
  } catch (e) {
    console.log(`${def}: ${(e as Error).message}`);
  }
};
const at = (k: number) => front[Math.max(0, Math.min(front.length - 1, Math.round(k * (front.length - 1))))]!;
put('ferrypier', at(0.06));
put('ferrypier', at(0.94));
put('marina', at(0.25));
put('fishingpier', at(0.42));
// (BEACH=0: all but the beach, for pictures of painting one.)
for (let i = 0; i + 1 < front.length && process.env.BEACH !== '0'; i++)
  go({
    type: 'paintBeach',
    on: true,
    area: {
      kind: 'brush',
      points: [front[i]!, front[i + 1]!].map((p) => ({ x: p.x + 24, z: p.z })),
      radius: 40,
    },
  });
finish(Number(months) - 1);

/** Played on for so many months, told of, and saved. */
function finish(more: number): void {
  sim.advance(more * TICKS_PER_MONTH);
  console.log(
    `${preset} ${seed}: ${sim.state.totals.population} residents, ${beachCells(sim.state.beach)} cells of beach, ` +
      `${
        sim
          .lines()
          .filter((l) => l.mode === 'ferry')
          .map((l) => `ferry ${l.stops.length} piers ${l.buses} boats`)
          .join(', ') || 'no ferry'
      }, ` +
      `riders ${[...sim.state.transit.riders.values()].join('+') || 0}`,
  );
  writeFileSync(out, gzipSync(strToU8(JSON.stringify(sim.save()))));
}
