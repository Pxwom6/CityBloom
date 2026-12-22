import { readFileSync } from 'node:fs';
import { decodeSave } from '../src/client/saves';
import { CIVIC } from '../src/data/civic';
import { FESTIVAL_IDS } from '../src/data/festivals';
import { GRID_CELL, GRID_RES } from '../src/data/world';
import type { Command } from '../src/sim/commands';
import { DMath } from '../src/sim/dmath';
import type { Vec2 } from '../src/sim/geom';
import { Sim } from '../src/sim/sim';
import { beachCells, sandyCell } from '../src/sim/systems/waterLeisure';
import { roadsidePose } from '../src/sim/world/civic';
import { placeOnShore } from './waterTown';

/**
 * A saved town with all of City Life in it: a stadium whose team the city backs, every festival chosen, the
 * whole of its sand a beach, a marina, a fishing pier, ferries if its water has two banks to join, and a bus
 * line. For the tests, benchmarks and pictures that ask what happens with everything on at once.
 */
export interface LifeTown {
  sim: Sim;
  stadium: number | null;
  plaza: number | null;
  /** The ferry piers that found a road by the water, and the water's other buildings. */
  piers: number[];
  shore: number[];
  beach: number;
}

export function openSave(file: string): Sim {
  const sim = Sim.fromSave(decodeSave(readFileSync(file)));
  sim.testMode = true;
  return sim;
}

/** Put a building down as near `at` as a street will take it, clearing homes that stand there. */
export function placeInTown(
  sim: Sim,
  def: string,
  at: Vec2,
  roads: readonly string[] = ['street', 'avenue'],
): number | null {
  const d = CIVIC.get(def)!;
  const segs = [...sim.state.net.segments.values()]
    .filter((s) => roads.includes(s.type) && sim.isSegmentConnected(s.id))
    .map((s) => {
      const p = sim.net.curve(s.id).pointAt(sim.net.curve(s.id).length / 2);
      return { id: s.id, far: DMath.hypot(p.x - at.x, p.z - at.z) };
    })
    .sort((a, b) => a.far - b.far || a.id - b.id);
  for (const { id } of segs) {
    const len = sim.net.curve(id).length;
    // (Its middle too, for a short street a wide building overhangs at both ends.)
    const spots = [len / 2];
    for (let s = d.w / 2 + 6; s < len - d.w / 2 - 6; s += 8) spots.push(s);
    for (const s of spots)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, id, s, side, d.d);
        // (Homes in the way go; another of the city's own buildings doesn't.)
        const r = sim.dispatch({ type: 'placeBuilding', def, ...pose });
        if (!r.ok) continue;
        const civic = r.created![0]!;
        if (sim.state.civics.get(civic)!.build) sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic });
        return civic;
      }
  }
  return null;
}

/** The middle of the town's homes and shops. */
export function middleOf(sim: Sim): Vec2 {
  let x = 0;
  let z = 0;
  for (const b of sim.state.buildings.values()) {
    x += b.x;
    z += b.z;
  }
  const n = Math.max(1, sim.state.buildings.size);
  return { x: x / n, z: z / n };
}

/** Brush strokes over every sandy cell of the map. */
export function allTheSand(sim: Sim): Command[] {
  const out: Command[] = [];
  for (let k = 0; k < GRID_RES * GRID_RES; k++)
    if (sandyCell(sim, k))
      out.push({
        type: 'paintBeach',
        on: true,
        area: {
          kind: 'brush',
          points: [
            { x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL },
          ],
          radius: 8,
        },
      });
  return out;
}

export function lifeTown(file = 'Saves/Town20k.citybloom'): LifeTown {
  const sim = openSave(file);
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
  const mid = middleOf(sim);
  const stadium = placeInTown(sim, 'stadium', mid, ['avenue', 'boulevard', 'street']);
  const plaza = placeInTown(sim, 'plaza', mid);
  const shore: number[] = [];
  const put = (def: string, at: Vec2, reach: number): number | null => {
    try {
      return placeOnShore(sim, def, at, reach);
    } catch {
      return null;
    }
  };
  // Piers wherever a road comes near the water, far enough apart to be worth a boat.
  const piers: number[] = [];
  for (let k = 0; k < 40 && piers.length < 4; k++) {
    const at = { x: 200 + ((k * 7) % 9) * 200, z: 200 + ((k * 4) % 9) * 200 };
    const near = piers.some((id) => {
      const c = sim.state.civics.get(id)!;
      return DMath.hypot(c.x - at.x, c.z - at.z) < 350;
    });
    if (near) continue;
    const id = put('ferrypier', at, 170);
    if (id !== null) piers.push(id);
  }
  for (const def of ['marina', 'fishingpier']) {
    const id = put(def, mid, 1400);
    if (id !== null) shore.push(id);
  }
  for (const cmd of allTheSand(sim)) sim.dispatch(cmd);
  placeInTown(sim, 'busdepot', mid);
  const streets = [...sim.state.net.segments.values()].filter(
    (s) => s.type === 'street' || s.type === 'avenue',
  );
  for (let k = 0; k < streets.length; k += Math.max(1, Math.floor(streets.length / 14))) {
    const c = sim.net.curve(streets[k]!.id);
    const p = c.pointAt(c.length / 2);
    sim.dispatch({ type: 'placeStop', x: p.x, z: p.z });
  }
  for (const festival of FESTIVAL_IDS) sim.dispatch({ type: 'setFestival', festival, size: 'big' });
  sim.dispatch({ type: 'setClub', size: 'big' });
  return { sim, stadium, plaza, piers, shore, beach: beachCells(sim.state.beach) };
}
