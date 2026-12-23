import { CIVIC } from '../../src/data/civic';
import type { Rng } from '../../src/sim/rng';
import type { Sim } from '../../src/sim/sim';
import { roadEndPose, roadsidePose } from '../../src/sim/world/civic';

/** A place by the water where one of the shore's buildings would go (`fuzz.ts`), or null after a few looks. */
export function landingsOf(sim: Sim, def: string, r: Rng) {
  const d = CIVIC.get(def)!;
  const wd = sim.waterDist();
  const n = Math.round(Math.sqrt(wd.length));
  const near = [...sim.state.net.segments.values()].filter((g) => {
    const c = sim.net.curve(g.id);
    const p = c.pointAt(c.length / 2);
    const i = Math.min(n - 1, Math.max(0, Math.floor((p.x / 2048) * n)));
    const j = Math.min(n - 1, Math.max(0, Math.floor((p.z / 2048) * n)));
    return wd[j * n + i]! < 90 && g.type !== 'highway' && g.type !== 'mainline';
  });
  for (let k = 0; k < 24 && near.length; k++) {
    const g = r.pick(near);
    const end = r.pick([0, 1] as const);
    const pose = r.chance(0.4)
      ? roadEndPose(sim.net, g.id, end, d.d)
      : roadsidePose(sim.net, g.id, sim.net.curve(g.id).length * r.next(), r.pick([1, -1] as const), d.d);
    if (sim.preview({ type: 'placeBuilding', def, ...pose }).ok) return pose;
  }
  return null;
}
