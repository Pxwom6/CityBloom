import { Color, Mesh, MeshLambertMaterial } from 'three';
import type { ClientWorld } from '../../client/world';
import { DIG } from '../../data/dig';
import { ROAD_TYPES } from '../../data/roads';
import type { CivicData } from '../../sim/protocol';
import { buildingYaw } from '../buildings';
import { Drape } from '../drape';
import { GeoBuffer, mergeChunks } from '../geoBuffer';
import { toCity } from './hole';
import { cellsOf } from './pit';

/**
 * The path to a dig that lies behind the houses, from the road's edge to its way down, and later to its hall's front
 * garden (docs/plans/the-dig.md): trodden, not laid, so it wanders a little. One beside its road has none.
 */

/** From so far on (m) there is a path, and it is this wide (half, m), in steps of so much. */
const PATH = { from: 7, half: 0.95, step: 2.4, lift: 0.07 };
const TRODDEN = new Color('#a98359');
const GRAVEL = new Color('#c9bda4');

/** The path as it is drawn, and whether a place lies on it. */
export interface Path {
  mesh: Mesh;
  on(x: number, z: number): boolean;
}

export function pathTo(world: ClientWorld, c: CivicData): Path | null {
  const at = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
  const hall = c.def !== 'dig';
  const gate = toCity(at, 0, -DIG.d / 2);
  const { segments } = world.netState;
  const to = world.net.nearestSegment(gate, DIG.path + 12, (id) => {
    const s = segments.get(id);
    return !!s && ROAD_TYPES[s.type].access;
  });
  if (!to) return null;
  const kerb = world.net.halfWidth(to.seg);
  if (to.d - kerb < PATH.from) return null;
  // (Up to the way down, wherever that is in this state; to a hall's garden path, in its middle.)
  const ramp = cellsOf(c.dig!.state)[0]!;
  const end = hall ? gate : toCity(at, (ramp.x0 + ramp.x1) / 2, ramp.z0 - 1);
  const start = { x: to.x + ((gate.x - to.x) * kerb) / to.d, z: to.z + ((gate.z - to.z) * kerb) / to.d };
  const [dx, dz] = [end.x - start.x, end.z - start.z];
  const long = Math.hypot(dx, dz);
  const n = Math.max(2, Math.round(long / PATH.step));
  const [ux, uz] = [-dz / long, dx / long];
  const buf = new GeoBuffer(1024);
  const lay = new Drape(buf, world.ground);
  // (It keeps to its ends, and wanders between them.)
  const wander = (t: number) =>
    Math.sin(t * Math.PI) * (Math.sin(t * 7 + c.id) * 0.9 + Math.sin(t * 17) * 0.35);
  const side = (k: number, s: 1 | -1) => {
    const t = k / n;
    const off = wander(t) + s * PATH.half * (hall ? 1 : 1 + 0.22 * Math.sin(k * 2.7 + s));
    return lay.pt(start.x + dx * t + ux * off, start.z + dz * t + uz * off);
  };
  for (let k = 0; k < n; k++)
    lay.face([side(k, 1), side(k + 1, 1), side(k + 1, -1), side(k, -1)], PATH.lift, hall ? GRAVEL : TRODDEN);
  if (!buf.n) return null;
  const mesh = new Mesh(mergeChunks([buf.trimmed()]), new MeshLambertMaterial({ vertexColors: true }));
  mesh.name = 'dig-path';
  mesh.receiveShadow = true;
  const on = (x: number, z: number): boolean => {
    const t = ((x - start.x) * dx + (z - start.z) * dz) / (long * long);
    if (t < 0 || t > 1) return false;
    return Math.abs((x - start.x) * ux + (z - start.z) * uz - wander(t)) < PATH.half * 1.25;
  };
  return { mesh, on };
}
