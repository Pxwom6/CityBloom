import type { Sim } from '../src/sim/sim';
import { buildTown, connectPoint, newSim, placeAlong, road, serveTown } from './helpers';

/** A served town with its stadium finished on an avenue to the north (City Life's season; the shape of M17's). */
export function stadiumTown(
  seed = 'season',
  opts: Parameters<typeof newSim>[0] = {},
): { sim: Sim; stadium: number; park: number } {
  const sim = newSim({ seed, disasters: false, ...opts });
  const { streets } = buildTown(sim);
  serveTown(sim);
  const park = placeAlong(sim, 'plaza', streets[1]!);
  const c = connectPoint(sim);
  for (const dz of [-330, -360, -300, -390]) {
    const pts = [
      { x: c.x + 40, z: c.z + dz },
      { x: c.x + 900, z: c.z + dz },
    ];
    if (!sim.preview({ type: 'buildRoad', road: 'avenue', points: pts }).ok) continue;
    road(sim, pts, 'avenue');
    road(
      sim,
      [
        { x: c.x + 96, z: c.z + dz },
        { x: c.x + 96, z: c.z - 160 },
      ],
      'street',
    );
    const longest = [...sim.state.net.segments.values()]
      .filter(
        (sg) => sg.type === 'avenue' && sim.isSegmentConnected(sg.id) && sg.id !== sim.state.highway.segment,
      )
      .sort((a, b) => sim.net.curve(b.id).length - sim.net.curve(a.id).length)[0]!;
    sim.state.progress.peak = 41_000;
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });
    const stadium = placeAlong(sim, 'stadium', longest.id);
    sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: stadium });
    return { sim, stadium, park };
  }
  throw new Error('no room for the stadium’s avenue');
}
