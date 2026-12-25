import { isRail, ROAD_TYPES } from '../../data/roads';
import type { Network, NetworkState } from '../../sim/world/network';

export interface Spot {
  x: number;
  z: number;
}
export interface Facing extends Spot {
  /** (cos, sin) of it is (x, z). */
  heading: number;
}
/** A place on a road: which, and how far along it (for its height). */
export interface OnRoad extends Facing, On {}

/** Where a race starts and ends, and how far that is by road (m). */
export interface Course {
  from: Facing;
  to: Spot;
  length: number;
  /** The street the finish is in. */
  street: string | null;
}

/** The roads as a race has them: any way round, one-way streets too, over bridges and along the highway. */
export interface Roads {
  net: Network;
  state: NetworkState;
}
const drives = (r: Roads) => (id: number) => {
  const s = r.state.segments.get(id);
  return !!s && !isRail(s.type);
};
/** A street with pavements, on the ground: where a race may start and end. */
const street = (r: Roads) => (id: number) => {
  const s = r.state.segments.get(id);
  return !!s && !isRail(s.type) && ROAD_TYPES[s.type].access && !s.deck;
};

interface On {
  seg: number;
  s: number;
}

/** How far every junction is from one place by road, and by which street one gets nearer to it. */
export class Field {
  private readonly far = new Map<number, number>();
  private readonly by = new Map<number, number>();
  private readonly at: On | null;

  constructor(
    private readonly roads: Roads,
    readonly to: Spot,
  ) {
    const { net, state } = roads;
    const hit = net.nearestSegment(to, 40, drives(roads));
    this.at = hit && { seg: hit.seg, s: hit.s };
    if (!hit) return;
    const seg = state.segments.get(hit.seg)!;
    const long = net.curve(hit.seg).length;
    const open: [number, number, number][] = [
      [hit.s, seg.a, seg.id],
      [long - hit.s, seg.b, seg.id],
    ];
    const ok = drives(roads);
    while (open.length) {
      let k = 0;
      for (let i = 1; i < open.length; i++) if (open[i]![0] < open[k]![0]) k = i;
      const [d, node, via] = open[k]!;
      open[k] = open.at(-1)!;
      open.pop();
      if (this.far.has(node)) continue;
      this.far.set(node, d);
      this.by.set(node, via);
      for (const id of net.adj.get(node) ?? []) {
        if (!ok(id)) continue;
        const s = state.segments.get(id)!;
        const next = s.a === node ? s.b : s.a;
        if (!this.far.has(next)) open.push([d + net.curve(id).length, next, id]);
      }
    }
  }

  /** Metres by road from a junction (undefined: there is no way). */
  node(id: number): number | undefined {
    return this.far.get(id);
  }
  /** The street by which a junction is reached from there. */
  via(id: number): number | undefined {
    return this.by.get(id);
  }
  get nodes(): Iterable<[number, number]> {
    return this.far;
  }

  /** From a road, which end to make for, and how far that way is. */
  private on(at: On): { end: 'a' | 'b' | 'here'; d: number } | null {
    const { net, state } = this.roads;
    if (!this.at) return null;
    if (at.seg === this.at.seg) return { end: 'here', d: Math.abs(at.s - this.at.s) };
    const seg = state.segments.get(at.seg)!;
    const a = (this.far.get(seg.a) ?? Infinity) + at.s;
    const b = (this.far.get(seg.b) ?? Infinity) + net.curve(at.seg).length - at.s;
    const d = Math.min(a, b);
    return d < Infinity ? { end: a <= b ? 'a' : 'b', d } : null;
  }

  /** How far it still is from there (m): by road, and to the road first; null: there is no way. */
  toGo(p: Spot): number | null {
    const straight = Math.hypot(p.x - this.to.x, p.z - this.to.z);
    const hit = this.roads.net.nearestSegment(p, 60, drives(this.roads));
    const on = hit && this.on(hit);
    if (!hit || !on) return straight;
    return Math.max(straight, on.d + Math.max(0, hit.d - 8));
  }

  /** The way there: a place on the road every `gap` metres for `metres`, each facing on along it. */
  way(p: Spot, metres: number, gap: number, first = gap): OnRoad[] {
    const { net, state } = this.roads;
    const out: OnRoad[] = [];
    const hit = net.nearestSegment(p, 60, drives(this.roads));
    if (!hit || !this.at) return out;
    let at: On = hit;
    let go = this.on(at);
    let next = first;
    let gone = 0;
    for (let guard = 0; go && guard < 200 && gone < metres; guard++) {
      const curve = net.curve(at.seg);
      const end = go.end === 'here' ? this.at.s : go.end === 'a' ? 0 : curve.length;
      const way = Math.sign(end - at.s) || 1;
      const long = Math.abs(end - at.s);
      while (next <= gone + long && next <= metres) {
        const s = at.s + way * (next - gone);
        const q = curve.pointAt(s);
        const t = curve.tangentAt(s);
        out.push({ x: q.x, z: q.z, heading: Math.atan2(t.z * way, t.x * way), seg: at.seg, s });
        next += gap;
      }
      gone += long;
      if (go.end === 'here') return out;
      const seg = state.segments.get(at.seg)!;
      const node = go.end === 'a' ? seg.a : seg.b;
      const via = this.by.get(node);
      if (via === undefined) return out;
      // On along the street that leads there, to its other end (or to the place itself, if it is in it).
      const starts = state.segments.get(via)!.a === node;
      at = { seg: via, s: starts ? 0 : net.curve(via).length };
      go = { end: via === this.at.seg ? 'here' : starts ? 'b' : 'a', d: 0 };
    }
    return out;
  }
}

/**
 * A race from about here: along the nearest street, to somewhere about `want` metres away by road (as far as the roads
 * go, if that is less). `roll`, 0 to 1, picks one of the places there are. Null: no street near, or none long enough.
 */
export function course(roads: Roads, from: Spot, want: number, roll: number): Course | null {
  const { net, state } = roads;
  const hit = net.nearestSegment(from, 120, street(roads));
  if (!hit) return null;
  const long = net.curve(hit.seg).length;
  // (Room behind the line for whoever starts further back.)
  const edge = Math.min(16, long / 2);
  const s = Math.max(edge, Math.min(long - edge, hit.s));
  const at = net.curve(hit.seg).pointAt(s);
  const field = new Field(roads, at);
  const ends: { to: Spot; d: number; seg: number }[] = [];
  const ok = street(roads);
  for (const [node, far] of field.nodes) {
    const seg = field.via(node)!;
    if (!ok(seg) || seg === hit.seg) continue;
    const curve = net.curve(seg);
    // Short of the junction, on the street that leads to it.
    const back = Math.min(18, curve.length / 2);
    const to = curve.pointAt(state.segments.get(seg)!.a === node ? back : curve.length - back);
    ends.push({ to: { x: to.x, z: to.z }, d: far - back, seg });
  }
  const most = Math.max(0, ...ends.map((e) => e.d));
  if (most < 100) return null;
  const goal = Math.min(want, most);
  const near = ends
    .filter(
      (e) => e.d > goal * 0.72 && e.d < goal * 1.3 && Math.hypot(e.to.x - at.x, e.to.z - at.z) > goal * 0.3,
    )
    .sort((a, b) => Math.abs(a.d - goal) - Math.abs(b.d - goal) || a.seg - b.seg)
    .slice(0, 6);
  const pick = near[Math.min(near.length - 1, Math.floor(roll * near.length))];
  if (!pick) return null;
  const to = { x: Math.round(pick.to.x * 10) / 10, z: Math.round(pick.to.z * 10) / 10 };
  const first = new Field(roads, to).way(at, 4, 1)[0];
  if (!first) return null;
  return {
    from: { x: at.x, z: at.z, heading: first.heading },
    to,
    length: Math.round(pick.d),
    street: state.segments.get(pick.seg)?.name ?? null,
  };
}

/** Where the one in place `k` stands on the grid: two abreast behind the line, along the road they are on. */
export function grid(roads: Roads, from: Facing, k: number): Facing {
  const back = 4 + (k >> 1) * 6.5;
  const aside = (k % 2 ? 1 : -1) * 1.7;
  const hit = roads.net.nearestSegment(from, 12, drives(roads));
  if (!hit) return place(from, -back, aside);
  const curve = roads.net.curve(hit.seg);
  const t = curve.tangentAt(hit.s);
  const way = Math.cos(from.heading) * t.x + Math.sin(from.heading) * t.z >= 0 ? 1 : -1;
  const s = hit.s - way * back;
  const at = Math.max(0, Math.min(curve.length, s));
  const p = curve.pointAt(at);
  const u = curve.tangentAt(at);
  // (Where the road stops short they stand on behind its end.)
  return place({ x: p.x, z: p.z, heading: Math.atan2(u.z * way, u.x * way) }, -Math.abs(s - at), aside);
}

function place(at: Facing, on: number, aside: number): Facing {
  const c = Math.cos(at.heading);
  const s = Math.sin(at.heading);
  return { x: at.x + c * on - s * aside, z: at.z + s * on + c * aside, heading: at.heading };
}
