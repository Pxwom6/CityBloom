import { ROAD_TYPES } from '../../data/roads';
import { GRID_CELL, GRID_RES, MAP_SIZE } from '../../data/world';
import { DMath } from '../dmath';
import { pointRectDistance, type Vec2 } from '../geom';
import type { Sim } from '../sim';
import { BState, footprint } from '../world/buildings';
import { civicDef, civicRect } from '../world/civic';

/**
 * The way a giant duck picks through a town (docs/plans/silly-disasters.md): the easiest over the raster's cells,
 * along the streets and the open ground where it can, over a house where it must, and hardly ever over a tower.
 * Whole numbers throughout and ties broken by the cell's number, so every page walks it the same way.
 */
const COST = { open: 10, road: 9, water: 9, low: 11, mid: 26, high: 150, civic: 160, edge: 400 };

const cellOf = (p: Vec2): number => {
  const at = (v: number) => Math.min(GRID_RES - 1, Math.max(0, Math.floor(v / GRID_CELL)));
  return at(p.z) * GRID_RES + at(p.x);
};
const middle = (k: number): Vec2 => ({
  x: ((k % GRID_RES) + 0.5) * GRID_CELL,
  z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL,
});

/** What each cell costs to cross. */
function going(sim: Sim): Uint16Array {
  const s = sim.state;
  const cost = new Uint16Array(GRID_RES * GRID_RES).fill(COST.open);
  const water = sim.waterDist();
  for (let k = 0; k < cost.length; k++) if (water[k] === 0) cost[k] = COST.water;
  for (const seg of s.net.segments.values()) {
    if (!ROAD_TYPES[seg.type] || seg.type === 'highway') continue;
    const c = sim.net.curve(seg.id);
    for (let at = 0; at <= c.length; at += 8) {
      const p = c.pointAt(at);
      if (p.x < 0 || p.z < 0 || p.x >= MAP_SIZE || p.z >= MAP_SIZE) continue;
      const k = cellOf(p);
      if (water[k] !== 0) cost[k] = COST.road;
    }
  }
  // A building weighs on every cell a corner or the middle of its lot is in.
  const stands = (r: { x: number; z: number; hw: number; hd: number; angle: number }, v: number) => {
    const [c, z] = [DMath.cos(r.angle), DMath.sin(r.angle)];
    for (const u of [-0.7, 0, 0.7])
      for (const w of [-0.7, 0, 0.7]) {
        const k = cellOf({ x: r.x + c * u * r.hw - z * w * r.hd, z: r.z + z * u * r.hw + c * w * r.hd });
        if (cost[k]! < v) cost[k] = v;
      }
  };
  for (const b of s.buildings.values())
    if (b.state !== BState.Rubble) stands(footprint(b), [COST.low, COST.mid, COST.high][b.density]!);
  for (const c of s.civics.values()) if (civicDef(c).category !== 'parks') stands(civicRect(c), COST.civic);
  for (let i = 0; i < GRID_RES; i++)
    for (const k of [i, (GRID_RES - 1) * GRID_RES + i, i * GRID_RES, i * GRID_RES + GRID_RES - 1])
      cost[k] = COST.edge;
  return cost;
}

/** The easiest way from one spot to another, as a line with its corners rubbed off. */
export function duckWay(sim: Sim, from: Vec2, to: Vec2): Vec2[] {
  const cost = going(sim);
  const [start, goal] = [cellOf(from), cellOf(to)];
  const best = new Float64Array(cost.length).fill(Infinity);
  const back = new Int32Array(cost.length).fill(-1);
  // A binary heap of cells, by cost so far and then by number.
  const heap: number[] = [];
  const less = (a: number, b: number) => best[a]! < best[b]! || (best[a] === best[b] && a < b);
  const at = new Int32Array(cost.length).fill(-1);
  const put = (i: number, k: number) => {
    heap[i] = k;
    at[k] = i;
  };
  const up = (i: number) => {
    const k = heap[i]!;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!less(k, heap[p]!)) break;
      put(i, heap[p]!);
      i = p;
    }
    put(i, k);
  };
  const down = (i: number) => {
    const k = heap[i]!;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= heap.length) break;
      if (c + 1 < heap.length && less(heap[c + 1]!, heap[c]!)) c++;
      if (!less(heap[c]!, k)) break;
      put(i, heap[c]!);
      i = c;
    }
    put(i, k);
  };
  best[start] = 0;
  put(0, start);
  while (heap.length) {
    const k = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      put(0, last);
      down(0);
    }
    at[k] = -2;
    if (k === goal) break;
    const [i, j] = [k % GRID_RES, Math.floor(k / GRID_RES)];
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const [ni, nj] = [i + di, j + dj];
        if ((!di && !dj) || ni < 0 || nj < 0 || ni >= GRID_RES || nj >= GRID_RES) continue;
        const n = nj * GRID_RES + ni;
        if (at[n] === -2) continue;
        const c = best[k]! + (cost[k]! + cost[n]!) * (di && dj ? 7 : 5);
        if (c >= best[n]!) continue;
        best[n] = c;
        back[n] = k;
        if (at[n]! < 0) {
          heap.push(n);
          at[n] = heap.length - 1;
        }
        up(at[n]!);
      }
  }
  const cells: number[] = [];
  for (let k = goal; k >= 0 && k !== start; k = back[k]!) cells.push(k);
  const line = [from, ...cells.reverse().slice(0, -1).map(middle), to];
  for (let pass = 0; pass < 3; pass++) {
    const was = line.map((p) => ({ ...p }));
    for (let i = 1; i < line.length - 1; i++)
      line[i] = {
        x: (was[i - 1]!.x + 2 * was[i]!.x + was[i + 1]!.x) / 4,
        z: (was[i - 1]!.z + 2 * was[i]!.z + was[i + 1]!.z) / 4,
      };
  }
  return line;
}

/** How long a line is (m). */
export function lineLength(line: readonly Vec2[]): number {
  let d = 0;
  for (let i = 1; i < line.length; i++)
    d += DMath.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z);
  return d;
}

/** A line as even steps, x and z in turn, ending `short` metres before its end (always two points or more). */
export function stretch(line: readonly Vec2[], step: number, short: number): number[] {
  const end = line[line.length - 1]!;
  const out = [line[0]!.x, line[0]!.z];
  let left = step;
  for (let i = 1; i < line.length; i++) {
    let p = line[i - 1]!;
    const q = line[i]!;
    let d = DMath.hypot(q.x - p.x, q.z - p.z);
    while (d >= left) {
      p = { x: p.x + ((q.x - p.x) * left) / d, z: p.z + ((q.z - p.z) * left) / d };
      d -= left;
      left = step;
      if (short && DMath.hypot(p.x - end.x, p.z - end.z) < short) return paired(out, end);
      out.push(p.x, p.z);
    }
    left -= d;
  }
  return paired(out, end);
}

/** The same steps, swaying from side to side as a duck does, but for the first few and the last. */
export function waddle(way: number[], sway: number, phase: number): number[] {
  const n = way.length / 2;
  const out = way.slice();
  for (let i = 2; i < n - 2; i++) {
    const [dx, dz] = [way[i * 2 + 2]! - way[i * 2 - 2]!, way[i * 2 + 3]! - way[i * 2 - 1]!];
    const d = DMath.hypot(dx, dz) || 1;
    const off = sway * DMath.sin(i * 0.62 + phase) * Math.min(1, (i - 1) / 3, (n - 2 - i) / 3);
    out[i * 2] = way[i * 2]! - (dz / d) * off;
    out[i * 2 + 1] = way[i * 2 + 1]! + (dx / d) * off;
  }
  return out;
}

/** One point is no way to go anywhere: a shuffle on the spot, towards where it is wanted. */
function paired(out: number[], end: Vec2): number[] {
  if (out.length > 2) return out;
  const [dx, dz] = [end.x - out[0]!, end.z - out[1]!];
  const d = DMath.hypot(dx, dz);
  return [out[0]!, out[1]!, out[0]! + (d ? dx / d : 1), out[1]! + (d ? dz / d : 0)];
}

/**
 * How far a floating duck's middle keeps from the edge of a bridge or a pier (m): it is 45 m long, and swims in a
 * small ring. And how much farther than the nearest water it goes for that much room.
 */
const SWIM = { room: 30, farther: 400 };

/** Is there nothing over the water here that would stick out of a duck? */
function roomy(sim: Sim, p: Vec2): boolean {
  for (const id of sim.net.segHash.queryPoint(p.x, p.z, SWIM.room))
    if (sim.net.curve(id).project(p).d < SWIM.room + sim.net.halfWidth(id)) return false;
  for (const id of sim.civHash.queryPoint(p.x, p.z, SWIM.room))
    if (pointRectDistance(p, civicRect(sim.state.civics.get(id)!)) < SWIM.room) return false;
  return true;
}

/**
 * The nearest water wide enough for it to swim in, no farther than `most`; else null. Clear of bridges and piers
 * where there is any such water about: it came up through the road, and floated there for months.
 */
export function nearestWater(sim: Sim, at: Vec2, most: number): Vec2 | null {
  const wd = sim.waterDist();
  let found = -1;
  let away = most;
  let clear = -1;
  let clearAway = most;
  for (let j = 2; j < GRID_RES - 2; j++)
    for (let i = 2; i < GRID_RES - 2; i++) {
      const k = j * GRID_RES + i;
      if (wd[k] !== 0) continue;
      const p = middle(k);
      const d = DMath.hypot(p.x - at.x, p.z - at.z);
      if (d >= clearAway) continue;
      let wet = true;
      for (let dj = -1; dj <= 1 && wet; dj++)
        for (let di = -1; di <= 1 && wet; di++) wet = wd[k + dj * GRID_RES + di] === 0;
      if (!wet) continue;
      if (d < away) [found, away] = [k, d];
      if (roomy(sim, p)) [clear, clearAway] = [k, d];
    }
  if (clear >= 0 && clearAway <= away + SWIM.farther) return middle(clear);
  return found < 0 ? null : middle(found);
}

/** Where one comes down by parachute: the nearest spot to `at` with nothing much under it. */
export function landing(sim: Sim, at: Vec2): Vec2 {
  const cost = going(sim);
  let found = at;
  let away = Infinity;
  for (let j = 3; j < GRID_RES - 3; j++)
    for (let i = 3; i < GRID_RES - 3; i++) {
      const p = middle(j * GRID_RES + i);
      const d = DMath.hypot(p.x - at.x, p.z - at.z);
      if (d >= away) continue;
      let open = true;
      for (let dj = -1; dj <= 1 && open; dj++)
        for (let di = -1; di <= 1 && open; di++) open = cost[(j + dj) * GRID_RES + i + di]! <= COST.open;
      if (!open) continue;
      found = p;
      away = d;
    }
  return found;
}
