import type { Sim } from '../sim';
import { WATERFRONT, berth, civicDef, civicOnline, type Civic } from '../world/civic';
import type { BusLine } from './transit';

/**
 * Ferries (City Life, feature 4; docs/plans/city-life-parts.md): a transit mode of their own.
 *
 * Nothing of theirs is saved beside what trains have. A pier is a civic building (`CivicDef.ferry`), its
 * lines are worked out from the piers and the water as a train's are from its stations (`trainLines`), and
 * the riders of a line go in `TransitState.riders` and `load` under its first pier's id. A line has no road
 * under it: `legs` is empty and `path` is its way over the water, which `stopDist` is measured along.
 */

/** Piers in service, in id order, each with the water its boats call at. */
export function ferryPiers(sim: Sim): { civic: Civic; landing: { x: number; z: number } }[] {
  const out: { civic: Civic; landing: { x: number; z: number } }[] = [];
  for (const c of [...sim.state.civics.values()].sort((a, b) => a.id - b.id)) {
    if (!civicDef(c).ferry || !civicOnline(c)) continue;
    const landing = berth(sim, c, WATERFRONT.pier);
    if (landing) out.push({ civic: c, landing });
  }
  return out;
}

/**
 * Ferry lines, after the trains' in `computeLines`. Feature 4 writes it: none run yet. (The way over the
 * water is dear to find and changes only with the ground and the piers, while lines are worked out again
 * every round of traffic: keep it by `sim.terrainEdits` and the piers' ids.)
 */
export function ferryLines(_sim: Sim): BusLine[] {
  return [];
}
