import { ROAD_TYPES } from '../../data/roads';
import { GRID_CELL, GRID_RES } from '../../data/world';
import type { Sim } from '../sim';
import { BState, footprint } from '../world/buildings';
import { civicOutput } from './utilities';
import { projectPower } from './region';
import { coverageOnSegment } from './services';
import { DMath } from '../dmath';
import { FALLOUT } from '../../data/atom';

/** Data maps (DESIGN §4): values in [0, 1] per raster cell, −1 where there is nothing to show. */
export type OverlayMap =
  | 'power'
  | 'water'
  | 'sewage'
  | 'garbage'
  | 'groundwater'
  | 'groundPollution'
  | 'landValue'
  | 'resources'
  | 'fire'
  | 'police'
  | 'health'
  | 'education'
  | 'park'
  | 'crime'
  | 'happiness'
  | 'wealth'
  | 'traffic'
  | 'airPollution'
  | 'eduLevel'
  | 'transit'
  | 'noise'
  | 'region'
  | 'radiation';

export interface OverlayResult {
  map: OverlayMap;
  values: Float32Array;
  /**
   * 'diverging' = bad (0) … good (1); 'sequential' = none (0) … lots (1); 'traffic' = free (0) … jammed (1);
   * 'hazard' = a haze in the air (0) … open ground with fallout … ground closed to building … the core (1).
   */
  ramp: 'diverging' | 'sequential' | 'traffic' | 'hazard';
  legend: [string, string];
}

function stampBuildings(
  sim: Sim,
  out: Float32Array,
  value: (b: import('../world/buildings').Building) => number | null,
): void {
  for (const b of sim.state.buildings.values()) {
    const v = value(b);
    if (v === null) continue;
    const r = footprint(b);
    const c = DMath.cos(r.angle);
    const s = DMath.sin(r.angle);
    for (let u = -r.hw + 4; u <= r.hw; u += 8) {
      for (let w = -r.hd + 4; w <= r.hd; w += 8) {
        const x = b.x + u * c - w * s;
        const z = b.z + u * s + w * c;
        const i = Math.floor(x / GRID_CELL);
        const j = Math.floor(z / GRID_CELL);
        if (i < 0 || j < 0 || i >= GRID_RES || j >= GRID_RES) continue;
        const k = j * GRID_RES + i;
        out[k] = out[k]! < 0 ? v : Math.min(out[k]!, v);
      }
    }
  }
}

function stampRoads(sim: Sim, out: Float32Array, value: (seg: number) => number | null): void {
  for (const seg of sim.state.net.segments.values()) {
    const v = value(seg.id);
    if (v === null) continue;
    const c = sim.net.curve(seg.id);
    for (let s = 0; s <= c.length; s += 6) {
      const p = c.pointAt(s);
      const i = Math.floor(p.x / GRID_CELL);
      const j = Math.floor(p.z / GRID_CELL);
      if (i < 0 || j < 0 || i >= GRID_RES || j >= GRID_RES) continue;
      const k = j * GRID_RES + i;
      if (out[k]! < 0) out[k] = v;
    }
  }
}

export function computeOverlay(sim: Sim, map: OverlayMap): OverlayResult {
  const n = GRID_RES * GRID_RES;
  const values = new Float32Array(n).fill(-1);
  const s = sim.state;
  switch (map) {
    case 'power':
    case 'water':
    case 'sewage': {
      stampBuildings(sim, values, (b) => (b.state === BState.Active ? b[map] : null));
      // Roads carry supply where a producer shares their network.
      const g = sim.graph();
      const supplied = new Set<number>();
      for (const c of s.civics.values()) {
        if (!c.access || civicOutput(sim, c, map) <= 0) continue;
        const seg = s.net.segments.get(c.access.seg);
        if (seg) supplied.add(g.componentOfNode(seg.a));
      }
      // Power or water bought from a neighbour comes in along the highway (M23), as does the city's share of
      // the region's great work.
      if (
        (map === 'power' && projectPower(sim) > 0) ||
        s.region.deals.some((d) => d.resource === map && d.direction === 'buy' && d.delivered > 0)
      )
        supplied.add(g.componentOfNode(s.highway.connect));
      stampRoads(sim, values, (id) => {
        const seg = s.net.segments.get(id)!;
        if (!ROAD_TYPES[seg.type].access) return null;
        return supplied.has(g.componentOfNode(seg.a)) ? 1 : 0;
      });
      return {
        map,
        values,
        ramp: 'diverging',
        legend: map === 'sewage' ? ['Sewage backing up', 'Drained'] : ['No supply', 'Supplied'],
      };
    }
    case 'garbage':
      stampBuildings(sim, values, (b) => (b.state === BState.Active ? Math.min(1, b.garbage / 60) : null));
      return { map, values, ramp: 'sequential', legend: ['Clean', 'Piling up'] };
    case 'groundwater':
    case 'resources':
      for (let k = 0; k < n; k++) {
        const v =
          map === 'groundwater'
            ? sim.terrain.groundwater[k]! / 255
            : Math.max(sim.terrain.ore[k]!, sim.terrain.oil[k]!) / 255;
        values[k] = v > 0.02 ? v : -1;
      }
      return {
        map,
        values,
        ramp: 'sequential',
        legend: map === 'groundwater' ? ['Dry', 'Plenty of water'] : ['None', 'Rich deposits'],
      };
    case 'groundPollution':
      for (let k = 0; k < n; k++)
        values[k] = s.groundPollution[k]! > 0.01 ? Math.min(1, s.groundPollution[k]!) : -1;
      return { map, values, ramp: 'sequential', legend: ['Clean', 'Polluted'] };
    case 'airPollution':
      for (let k = 0; k < n; k++)
        values[k] = s.airPollution[k]! > 0.01 ? Math.min(1, s.airPollution[k]! * 2.5) : -1;
      return { map, values, ramp: 'sequential', legend: ['Clean air', 'Smog'] };
    case 'eduLevel':
      stampBuildings(sim, values, (b) =>
        b.state === BState.Active && b.zone === 1 ? Math.min(1, b.edu / 2) : null,
      );
      return { map, values, ramp: 'sequential', legend: ['Little schooling', 'High school and up'] };
    case 'landValue':
      for (let k = 0; k < n; k++) values[k] = s.landValue[k]!;
      return { map, values, ramp: 'sequential', legend: ['Low', 'High'] };
    case 'fire':
    case 'police':
    case 'health':
    case 'education':
    case 'park': {
      const cov = sim.coverage;
      // Coverage follows the roads: stamp each road cell with its interpolated coverage.
      for (const seg of s.net.segments.values()) {
        if (!ROAD_TYPES[seg.type].access) continue;
        const c = sim.net.curve(seg.id);
        for (let d = 0; d <= c.length; d += 6) {
          const p = c.pointAt(d);
          const i = Math.floor(p.x / GRID_CELL);
          const j = Math.floor(p.z / GRID_CELL);
          if (i < 0 || j < 0 || i >= GRID_RES || j >= GRID_RES) continue;
          const v = coverageOnSegment(cov, map, seg.id, d, c.length);
          const k = j * GRID_RES + i;
          values[k] = Math.max(values[k]!, v);
        }
      }
      const key = {
        fire: 'covFire',
        police: 'covPolice',
        health: 'covHealth',
        education: 'covEdu',
        park: 'covPark',
      } as const;
      stampBuildings(sim, values, (b) => (b.state === BState.Active ? b[key[map]] : null));
      return { map, values, ramp: 'diverging', legend: ['Not covered', 'Well covered'] };
    }
    case 'noise': {
      const noise = sim.noise();
      for (let k = 0; k < n; k++) values[k] = noise[k]! > 0.03 ? noise[k]! : -1;
      return { map, values, ramp: 'sequential', legend: ['Quiet', 'Loud'] };
    }
    case 'radiation':
      radiationValues(sim, values);
      return { map, values, ramp: 'hazard', legend: ['Thin haze', 'Heavy fallout'] };
    case 'region':
      // Drawn on the roads by the client: traffic to and from the neighbours and visitors (M23).
      return { map, values, ramp: 'sequential', legend: ['Little', 'Busy with the region'] };
    case 'crime':
      for (let k = 0; k < n; k++) values[k] = s.crime[k]! > 0.01 ? Math.min(1, s.crime[k]!) : -1;
      return { map, values, ramp: 'sequential', legend: ['Safe', 'High crime'] };
    case 'happiness':
      stampBuildings(sim, values, (b) => (b.state === BState.Active ? b.happiness : null));
      return { map, values, ramp: 'diverging', legend: ['Unhappy', 'Happy'] };
    case 'traffic':
      // Drawn on the roads by the client (volumes and the hour are mirrored there).
      return { map, values, ramp: 'traffic', legend: ['Flowing', 'Jammed'] };
    case 'wealth':
      stampBuildings(sim, values, (b) => (b.state === BState.Active && b.zone !== 3 ? b.wealth / 2 : null));
      return { map, values, ramp: 'sequential', legend: ['Low wealth', 'High wealth'] };
    case 'transit':
      // Ridership (M20): drawn by the client over the roads and track, each line by how full it runs
      // and each stop or station by how many use it.
      return { map, values, ramp: 'sequential', legend: ['Few riders', 'Many riders'] };
  }
}

/**
 * The radiation map (M40): three bands along the hazard ramp, so the air reads lighter than the
 * ground. Air with nothing on the ground under it is a pale haze (0.1 to 0.25); ground with fallout
 * below the ban is amber (0.3 to 0.55); ground at or above the ban is red to dark (0.68 to 1), the
 * edge of the closed ground drawn darkest as an outline. -1 where there is nothing.
 */
function radiationValues(sim: Sim, values: Float32Array): void {
  const f = sim.state.fallout;
  if (!f) return;
  const R = GRID_RES;
  const ban = FALLOUT.ban;
  const closed = (k: number) => f.ground[k]! >= ban;
  for (let k = 0; k < values.length; k++) {
    const g = f.ground[k]!;
    const a = f.air[k]!;
    if (g >= ban) {
      const i = k % R;
      const j = Math.floor(k / R);
      const rim =
        i === 0 ||
        j === 0 ||
        i === R - 1 ||
        j === R - 1 ||
        !closed(k - 1) ||
        !closed(k + 1) ||
        !closed(k - R) ||
        !closed(k + R);
      values[k] = rim ? 1 : 0.6 + 0.4 * Math.min(1, g);
    } else if (g >= 0.02) values[k] = 0.3 + (0.25 * g) / ban;
    else if (a >= 0.01) values[k] = 0.1 + 0.15 * Math.min(1, a * 4);
  }
}
