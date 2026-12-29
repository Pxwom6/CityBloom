import { FUNFAIR, PARK, PARK_NAMES, PARK_THING } from '../../data/park';
import { MAP_SIZE } from '../../data/world';
import { emptyPark, isCalled, isLook, type ParkState } from '../systems/themePark';
import { FINE_SIZE, LAND_SIZE, landOf, type ParkThing } from './frame';
import { billOf, coasterOf, siteOfRing } from './plan';
import { readRing } from './ring';

/** A theme park out of a save, which may have been edited by hand or by a stranger. */

const int = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;

/** A thing as a save has it, brought into range; null when it is none. */
function readThing(v: unknown): ParkThing | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as ParkThing;
  const num = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (!int(o.id, 1, 1e9) || !num(o.y) || Math.abs(o.y) > 1000 || !int(o.turn, 0, 3)) return null;
  if (!int(o.u, -256, 256) || !int(o.v, 0, 512) || !num(o.cost) || o.cost < 0 || !int(o.born, 0, 1e9))
    return null;
  const base = { id: o.id, u: o.u, v: o.v, turn: o.turn, y: o.y, born: o.born };
  if (o.kind === 'gate') {
    const at = o.at;
    if (!at || ![at.x, at.z, at.angle].every(num)) return null;
    if (at.x < 0 || at.z < 0 || at.x > MAP_SIZE || at.z > MAP_SIZE) return null;
    return {
      ...base,
      kind: 'gate',
      cost: o.gift === true ? FUNFAIR.gate : PARK.cost,
      ...(o.gift === true ? { gift: true as const } : {}),
      at: { x: at.x, z: at.z, angle: at.angle },
      price: int(o.price, PARK.price.least, PARK.price.most) ? o.price : PARK.price.first,
      open: o.open !== false,
      name: int(o.name, 0, PARK_NAMES.length - 1) ? o.name : 0,
    };
  }
  if (o.kind === 'coaster') {
    const ring = readRing(o.ring);
    if (!ring || coasterOf(ring).say) return null;
    const least = siteOfRing(ring);
    return {
      ...base,
      kind: 'coaster',
      ring,
      look: isLook(o.look) ? o.look : 'noodle',
      called: isCalled(o.called) ? o.called : [0, 0],
      rev: int(o.rev, 0, 1e9) ? o.rev : 0,
      w: int(o.w, 8, 512) ? o.w : least.w,
      d: int(o.d, 8, 512) ? o.d : least.d,
      ...billOf(ring),
    };
  }
  const info = PARK_THING.get(o.kind);
  if (info?.id === FUNFAIR.ride && o.gift === true) return { ...base, kind: info.id, cost: 0, gift: true };
  return info ? { ...base, kind: info.id, cost: info.cost } : null;
}

/** A save's own park, or nothing if it isn't one (`repairState`). */
export function repairPark(v: unknown): ParkState | undefined {
  const o = v as ParkState | null;
  if (!o || typeof o !== 'object' || !(o.things instanceof Map)) return undefined;
  if (!(o.land instanceof Uint8Array && o.land.length === LAND_SIZE)) return undefined;
  if (!(o.paths instanceof Uint8Array && o.paths.length === FINE_SIZE)) return undefined;
  const park = emptyPark();
  for (let k = 0; k < LAND_SIZE; k++) park.land[k] = o.land[k] ? 1 : 0;
  for (let k = 0; k < FINE_SIZE; k++) park.paths[k] = o.paths[k] && park.land[landOf(k)] ? 1 : 0;
  let gates = 0;
  let coasters = 0;
  for (const [id, raw] of o.things) {
    const t = readThing(raw);
    if (!t || t.id !== id || park.things.size > PARK.things) continue;
    if (t.kind === 'gate' && gates++) continue;
    if (t.kind === 'coaster' && coasters++ >= PARK.coasters) continue;
    park.things.set(id, t);
  }
  if (!gates) return undefined;
  const n = o.now;
  if (n && [n.guests, n.tickets, n.stalls, n.open].every((x) => int(x, 0, 1e9)) && Number.isFinite(n.fun))
    park.now = { guests: n.guests, tickets: n.tickets, stalls: n.stalls, open: n.open, fun: n.fun };
  if (int(o.opened, 0, 1e9)) park.opened = o.opened;
  return park;
}
