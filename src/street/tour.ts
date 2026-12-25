import type { ClientWorld } from '../client/world';
import { ROAD_TYPES, isRail } from '../data/roads';
import { footOffset } from '../render/footways';

/**
 * A way through the streets of a city for the street view's measurements and tests: from the middle of town along
 * a pavement (or the right-hand lane), on into the next street at every junction, never straight back, by a seed.
 */
export interface TourPoint {
  x: number;
  y: number;
  z: number;
}

/** Points every two metres, `length` metres of them. */
export function tour(
  world: ClientWorld,
  o: { seed: number; length: number; by: 'foot' | 'lane'; at?: { x: number; z: number } },
): TourPoint[] {
  let state = (o.seed * 2654435761) >>> 0 || 1;
  const roll = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  const segs = [...world.netState.segments.values()].filter(
    (s) => !isRail(s.type) && ROAD_TYPES[s.type].access,
  );
  if (!segs.length) return [];
  const at = o.at ?? middle(world);
  const far = (s: (typeof segs)[number]) => Math.hypot(s.cx - at.x, s.cz - at.z);
  let seg = segs.reduce((a, b) => (far(b) < far(a) ? b : a));
  let fwd = roll() < 0.5;
  const out: TourPoint[] = [];
  let left = o.length;
  while (left > 0) {
    const c = world.net.curve(seg.id);
    const off = o.by === 'foot' ? footOffset(world, seg.id) : ROAD_TYPES[seg.type].width / 4;
    const clear = Math.min(c.length / 3, 6);
    for (let t = clear; t < c.length - clear && left > 0; t += 2, left -= 2) {
      const s = fwd ? t : c.length - t;
      const p = c.pointAt(s);
      const tan = c.tangentAt(s);
      const d = fwd ? 1 : -1;
      const x = p.x - tan.z * d * off;
      const z = p.z + tan.x * d * off;
      out.push({ x, y: world.roadHeight(seg.id, s, x, z), z });
    }
    const node = fwd ? seg.b : seg.a;
    const ways = world.net
      .segmentsAt(node)
      .map((id) => world.netState.segments.get(id)!)
      .filter((s) => !isRail(s.type) && ROAD_TYPES[s.type].access);
    const on = ways.filter((s) => s.id !== seg.id);
    const next = on.length ? on[Math.floor(roll() * on.length)]! : seg;
    fwd = next.a === node && (next !== seg || !fwd);
    seg = next;
  }
  return out;
}

/** The middle of where people live and work. */
function middle(world: ClientWorld): { x: number; z: number } {
  let x = 0;
  let z = 0;
  let n = 0;
  for (const b of world.buildings.values()) {
    x += b.x;
    z += b.z;
    n++;
  }
  return n ? { x: x / n, z: z / n } : { x: 2048, z: 2048 };
}

/** Where along a tour one is after `m` metres, and which way it goes there. */
export function along(path: readonly TourPoint[], m: number): TourPoint & { heading: number } {
  const last = path.length - 1;
  let i = 0;
  let left = m;
  for (; i < last - 1; i++) {
    const d = Math.hypot(path[i + 1]!.x - path[i]!.x, path[i + 1]!.z - path[i]!.z);
    if (left <= d) break;
    left -= d;
  }
  const a = path[i]!;
  const b = path[Math.min(last, i + 1)]!;
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const k = Math.min(1, left / d);
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k,
    heading: Math.atan2(b.x - a.x, b.z - a.z),
  };
}
