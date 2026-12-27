import { ZONE_C } from '../src/data/zones';
import type { Vec2 } from '../src/sim/geom';
import type { Sim } from '../src/sim/sim';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, connectPoint, newSim, road, serveTown } from './helpers';

/**
 * A town with a street to be its High Street: the tests' own (`buildTown`), an avenue out from the highway with four
 * streets across it, shops along it and homes behind. On one side its works and services stand on a road that joins the
 * four, on the other a lane does (`lane`): so there is a way round, on both.
 */
export function highTown(seed = 'citybloom', months = 6): Sim {
  const sim = newSim({ seed, disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 3_000_000 });
  buildTown(sim);
  serveTown(sim);
  road(sim, lane(sim));
  sim.advance(months * TICKS_PER_MONTH);
  return sim;
}
/** The lane behind the houses, from the first street across to the last. */
export function lane(sim: Sim): Vec2[] {
  const c = connectPoint(sim);
  return [
    { x: c.x + 96, z: c.z - 160 },
    { x: c.x + 384, z: c.z - 160 },
  ];
}

const middle = (sim: Sim, id: number): Vec2 => sim.net.curve(id).pointAt(sim.net.curve(id).length / 2);
/** The avenue's pieces, from the highway outwards. */
export const avenue = (sim: Sim): number[] =>
  [...sim.state.net.segments.values()]
    .filter((s) => s.type === 'avenue')
    .sort((a, b) => middle(sim, a.id).x - middle(sim, b.id).x)
    .map((s) => s.id);
/** Pieces of road whose middle is about here, by how far from the way in. */
export function pieceAt(sim: Sim, x: number, z: number): number {
  const c = connectPoint(sim);
  const hit = sim.net.nearestSegment({ x: c.x + x, z: c.z + z }, 12);
  if (!hit) throw new Error(`no road at ${x}, ${z}`);
  return hit.seg;
}
export const shopsAlong = (sim: Sim, seg: number): number =>
  [...sim.state.buildings.values()].filter(
    (b) => b.zone === ZONE_C && sim.state.net.blocks.get(b.block)?.seg === seg,
  ).length;
