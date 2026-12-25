import { createHash } from 'node:crypto';
import { scatterPiers } from '../scripts/dev/ferries';
import { MAP_SIZE, type MapPreset } from '../src/data/world';
import { Rng, seedFromString } from '../src/sim/rng';
import { Sim } from '../src/sim/sim';
import type { FerryWay } from '../src/sim/systems/ferries';

/**
 * Bridges (by sea and try) that were refused, wrongly, when the seas were pinned, and can be built since: left
 * out, so that the boats go round the same bridges as they did then.
 */
const REFUSED_THEN = new Set(['highlands m1 577', 'islands m1 1125']);

/**
 * A busy sea to find ways over: a map with piers scattered along its shores, bridges here and there between
 * them, and on odd seeds a marina or two to go round.
 */
export function ferryMap(preset: MapPreset, seed: string, piers: number, bridges = 12): Sim {
  const sim = Sim.create({ seed, preset });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000_000 });
  const rng = new Rng(seedFromString(`${seed}:bridges`));
  const wet = (x: number, z: number) => sim.terrain.heightAt(x, z) < 0;
  let built = 0;
  for (let tries = 0; tries < 1500 && built < bridges; tries++) {
    const a = { x: 80 + rng.next() * (MAP_SIZE - 160), z: 80 + rng.next() * (MAP_SIZE - 160) };
    const t = rng.next() * Math.PI * 2;
    const d = 160 + rng.next() * 260;
    const at = (u: number) => ({ x: a.x + Math.cos(t) * d * u, z: a.z + Math.sin(t) * d * u });
    const b = at(1);
    if (b.x < 80 || b.z < 80 || b.x > MAP_SIZE - 80 || b.z > MAP_SIZE - 80) continue;
    if (wet(a.x, a.z) || wet(b.x, b.z) || !wet(at(0.5).x, at(0.5).z)) continue;
    const road = (['street', 'avenue', 'highway', 'rail'] as const)[rng.int(4)]!;
    if (REFUSED_THEN.has(`${preset} ${seed} ${tries}`)) continue;
    if (sim.dispatch({ type: 'buildRoad', road, points: [a, b] }).ok) built++;
  }
  scatterPiers(sim, piers, `${seed}:${piers}`);
  if (Number(seed.slice(-1)) % 2) for (const c of scatterPiers(sim, 2, `${seed}:marinas`)) c.def = 'marina';
  return sim;
}

/** Which piers, by which points, to the centimetre. */
export const waysHash = (ways: readonly FerryWay[]): string =>
  createHash('sha256')
    .update(JSON.stringify(ways.map((w) => [w.piers.map((p) => p.id), w.path, w.dist])))
    .digest('hex')
    .slice(0, 16);
