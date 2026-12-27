import { GRID_CELL, GRID_RES } from '../../data/world';
import { HIGH, highShare } from '../../data/highStreet';
import { DMath } from '../dmath';
import type { Sim } from '../sim';
import type { RoadGraph } from './graph';

/**
 * What a town has of its High Street (docs/plans/high-street.md): a little of everything. Homes a short walk away are a bit more
 * cheerful, the land beside it is worth a bit more, its shops have more customers, and some people come only to look. All
 * of it by how many steps are paid for; with the cars back on it, no more than its flags are worth.
 *
 * Nothing of this is saved: it follows from the roads and the step. A town without one has none of it, to the bit.
 */
interface Gains {
  /** For which roads and which step this was worked out. (Any mark on a road makes the graph anew.) */
  graph: RoadGraph;
  step: number;
  share: number;
  segs: ReadonlySet<number>;
  /** By raster cell: a home's cheer, and what the land is worth more. */
  mood: Float32Array;
  value: Float32Array;
}
const kept = new WeakMap<Sim, Gains>();

function gains(sim: Sim): Gains | null {
  const high = sim.state.highStreet;
  if (!high) return null;
  const graph = sim.graph();
  const had = kept.get(sim);
  if (had && had.graph === graph && had.step === high.step) return had;
  const segs = new Set<number>();
  for (const s of sim.state.net.segments.values()) if (s.high) segs.add(s.id);
  const shut = !!graph.high && !graph.high.needed;
  const share = highShare(high.step, shut);
  const mood = new Float32Array(GRID_RES * GRID_RES);
  const value = new Float32Array(GRID_RES * GRID_RES);
  const { gain } = HIGH;
  const far = Math.max(gain.reach, gain.valueReach);
  // All of it as far as `full` from the street, and evenly less out to `reach`.
  const by = (d: number, full: number, reach: number) =>
    Math.max(0, Math.min(1, (reach - d) / (reach - full)));
  for (const id of segs) {
    const curve = sim.net.curve(id);
    const n = Math.max(1, Math.ceil(curve.length / GRID_CELL));
    for (let k = 0; k <= n; k++) {
      const p = curve.pointAt((curve.length * k) / n);
      const cell = (v: number) => Math.max(0, Math.min(GRID_RES - 1, Math.floor(v / GRID_CELL)));
      for (let j = cell(p.z - far); j <= cell(p.z + far); j++)
        for (let i = cell(p.x - far); i <= cell(p.x + far); i++) {
          const d = DMath.hypot((i + 0.5) * GRID_CELL - p.x, (j + 0.5) * GRID_CELL - p.z);
          const c = j * GRID_RES + i;
          mood[c] = Math.max(mood[c]!, gain.mood * share * by(d, gain.full, gain.reach));
          value[c] = Math.max(value[c]!, gain.value * share * by(d, gain.valueFull, gain.valueReach));
        }
    }
  }
  const now = { graph, step: high.step, share, segs, mood, value };
  kept.set(sim, now);
  return now;
}

/** The lift to a home's mood from the High Street round the corner (`happinessFactors`), or 0. */
export function highMood(sim: Sim, b: { x: number; z: number }): number {
  const g = gains(sim);
  if (!g) return 0;
  const cell = (v: number) => Math.max(0, Math.min(GRID_RES - 1, Math.floor(v / GRID_CELL)));
  return g.mood[cell(b.z) * GRID_RES + cell(b.x)]!;
}

/** What it adds to each raster cell's land value (`updateLandValue`), or null for nothing. */
export const highValue = (sim: Sim): Float32Array | null => gains(sim)?.value ?? null;

/** How many times the customers its shops have, by the piece of road they stand on (1: as many as ever). */
export function highCustomers(sim: Sim): ((block: number) => number) | null {
  const g = gains(sim);
  if (!g) return null;
  const more = 1 + HIGH.gain.shops * g.share;
  return (block) => {
    const seg = sim.state.net.blocks.get(block)?.seg;
    return seg !== undefined && g.segs.has(seg) ? more : 1;
  };
}

/** People who come from out of town, and only to look. */
export const highVisitors = (sim: Sim): number => HIGH.gain.visitors * (gains(sim)?.share ?? 0);
