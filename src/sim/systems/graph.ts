import { paceOf } from '../../data/highStreet';
import { ROAD_TYPES, isRail } from '../../data/roads';
import type { Network } from '../world/network';
import { highWays, type HighWays } from './highWays';

/**
 * Compact adjacency (CSR) of the road network with free-flow travel times, rebuilt whenever the
 * network changes, plus connected components. Used by the matcher, coverage and utilities.
 */
export class RoadGraph {
  readonly ids: number[] = [];
  readonly index = new Map<number, number>();
  start = new Int32Array(1);
  to = new Int32Array(0);
  /** Node each edge leaves from (edges are stored per source node). */
  from = new Int32Array(0);
  seg = new Int32Array(0);
  /** Free-flow seconds per edge. */
  cost = new Float64Array(0);
  length = new Float64Array(0);
  component = new Int32Array(0);
  /** Per-segment free-flow seconds and length, keyed by segment id. */
  readonly segSeconds = new Map<number, number>();
  /** Any one-way roads (M19)? Then the way back can differ from the way there. */
  hasOneWay = false;
  /** Edges by the node they arrive at (CSR, built only when there are one-way roads). */
  rstart = new Int32Array(1);
  redge = new Int32Array(0);
  /** The High Street closed to cars, or null in a town without one (`highWays.ts`). */
  readonly high: HighWays | null = null;
  /** `cost` to those on foot, whom it doesn't slow down. None without a High Street: theirs is `cost` then. */
  readonly onFoot: Float64Array | null = null;

  /**
   * `blocked` segments (damaged or flooded roads) are left out: nothing can drive along them. The
   * road graph leaves railways out, the rail graph (M20) has only them and the tram graph only the
   * roads with tram track.
   */
  constructor(
    net: Network,
    blocked?: ReadonlySet<number>,
    readonly kind: 'road' | 'rail' | 'tram' = 'road',
    /** The way into town, by node id: where a car must be able to come from and get home to (`highWays`). */
    hub?: number,
  ) {
    const nodes = [...net.st.nodes.keys()].sort((a, b) => a - b);
    nodes.forEach((id, i) => {
      this.ids.push(id);
      this.index.set(id, i);
    });
    const n = nodes.length;
    const deg = new Int32Array(n);
    const segs = [...net.st.segments.values()]
      .filter(
        (s) => !blocked?.has(s.id) && (kind === 'tram' ? !!s.tram : isRail(s.type) === (kind === 'rail')),
      )
      .sort((a, b) => a.id - b.id);
    for (const s of segs) {
      deg[this.index.get(s.a)!]!++;
      deg[this.index.get(s.b)!]!++;
    }
    this.start = new Int32Array(n + 1);
    for (let i = 0; i < n; i++) this.start[i + 1] = this.start[i]! + deg[i]!;
    const m = this.start[n]!;
    this.to = new Int32Array(m);
    this.from = new Int32Array(m);
    this.seg = new Int32Array(m);
    this.cost = new Float64Array(m);
    this.length = new Float64Array(m);
    const closed = kind === 'road' && segs.some((s) => s.high === 2);
    if (closed) this.onFoot = new Float64Array(m);
    const fill = new Int32Array(n);
    for (const s of segs) {
      const len = net.curve(s.id).length;
      const sec = len / (paceOf(s) / 3.6);
      this.segSeconds.set(s.id, sec);
      const a = this.index.get(s.a)!;
      const b = this.index.get(s.b)!;
      for (const [u, v] of [
        [a, b],
        [b, a],
      ] as const) {
        const k = this.start[u]! + fill[u]!++;
        this.to[k] = v;
        this.from[k] = u;
        this.seg[k] = s.id;
        // The wrong way along a one-way road (M19) can't be driven; pipes and cables (which use
        // `length`) still run both ways, and so does connectivity.
        const wrongWay = (s.oneway === 1 && u === b) || (s.oneway === -1 && u === a);
        this.cost[k] = wrongWay ? Infinity : sec;
        if (this.onFoot) this.onFoot[k] = wrongWay ? Infinity : len / (ROAD_TYPES[s.type].speed / 3.6);
        this.length[k] = len;
      }
      if (s.oneway) this.hasOneWay = true;
    }
    if (this.hasOneWay) this.indexArrivals();
    this.component = new Int32Array(n).fill(-1);
    let comp = 0;
    const stack: number[] = [];
    for (let i = 0; i < n; i++) {
      if (this.component[i]! >= 0) continue;
      this.component[i] = comp;
      stack.push(i);
      while (stack.length) {
        const u = stack.pop()!;
        for (let k = this.start[u]!; k < this.start[u + 1]!; k++) {
          const v = this.to[k]!;
          if (this.component[v]! < 0) {
            this.component[v] = comp;
            stack.push(v);
          }
        }
      }
      comp++;
    }
    if (closed) this.high = highWays(net, this, hub);
  }

  /**
   * The same roads with ferry crossings (City Life) among them: link k is an edge each way between its two
   * nodes, with `seg` -1 - k, after the node's roads. Nothing drives along one (its free-flow `cost` is
   * Infinity: whoever may cross says what it costs them), and the components stay the roads' own. `moved` is
   * where each of the old edges is now.
   */
  static withFerries(
    g: RoadGraph,
    links: readonly { a: number; b: number }[],
  ): { g: RoadGraph; moved: Int32Array } {
    const n = g.size;
    const at = new Map<number, { link: number; to: number }[]>();
    const add = (u: number, link: number, to: number) => {
      const list = at.get(u);
      if (list) list.push({ link, to });
      else at.set(u, [{ link, to }]);
    };
    links.forEach((l, k) => {
      add(l.a, k, l.b);
      add(l.b, k, l.a);
    });
    const m = g.seg.length + 2 * links.length;
    const out = Object.assign(Object.create(RoadGraph.prototype) as RoadGraph, g);
    out.start = new Int32Array(n + 1);
    out.to = new Int32Array(m);
    out.from = new Int32Array(m);
    out.seg = new Int32Array(m);
    out.cost = new Float64Array(m);
    out.length = new Float64Array(m);
    const moved = new Int32Array(g.seg.length);
    let e = 0;
    for (let u = 0; u < n; u++) {
      out.start[u] = e;
      for (let k = g.start[u]!; k < g.start[u + 1]!; k++, e++) {
        moved[k] = e;
        out.to[e] = g.to[k]!;
        out.from[e] = u;
        out.seg[e] = g.seg[k]!;
        out.cost[e] = g.cost[k]!;
        out.length[e] = g.length[k]!;
      }
      for (const l of at.get(u) ?? []) {
        out.to[e] = l.to;
        out.from[e] = u;
        out.seg[e] = -1 - l.link;
        out.cost[e] = out.length[e] = Infinity;
        e++;
      }
    }
    out.start[n] = e;
    if (out.hasOneWay) out.indexArrivals();
    return { g: out, moved };
  }

  /** The edges by the node they arrive at, for searches backwards along one-way roads. */
  private indexArrivals(): void {
    const n = this.size;
    const m = this.to.length;
    this.rstart = new Int32Array(n + 1);
    for (let k = 0; k < m; k++) this.rstart[this.to[k]! + 1]!++;
    for (let i = 0; i < n; i++) this.rstart[i + 1] = this.rstart[i + 1]! + this.rstart[i]!;
    this.redge = new Int32Array(m);
    const rfill = new Int32Array(n);
    for (let k = 0; k < m; k++) {
      const v = this.to[k]!;
      this.redge[this.rstart[v]! + rfill[v]!++] = k;
    }
  }

  get size(): number {
    return this.ids.length;
  }

  componentOfNode(nodeId: number): number {
    const i = this.index.get(nodeId);
    return i === undefined ? -1 : this.component[i]!;
  }
}

/** Binary min-heap of (key, node) pairs with deterministic tie-breaking on node index. */
export class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];

  get size(): number {
    return this.keys.length;
  }

  clear(): void {
    this.keys.length = 0;
    this.vals.length = 0;
  }

  push(key: number, val: number): void {
    const k = this.keys;
    const v = this.vals;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p]! < key || (k[p] === key && v[p]! <= val)) break;
      k[i] = k[p]!;
      v[i] = v[p]!;
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }

  /** Pops the smallest; returns the node and writes its key into `out[0]`. */
  pop(out: number[]): number {
    const k = this.keys;
    const v = this.vals;
    const topK = k[0]!;
    const topV = v[0]!;
    const lastK = k.pop()!;
    const lastV = v.pop()!;
    if (k.length) {
      let i = 0;
      const n = k.length;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        let mk = lastK;
        let mv = lastV;
        if (l < n && (k[l]! < mk || (k[l] === mk && v[l]! < mv))) {
          m = l;
          mk = k[l]!;
          mv = v[l]!;
        }
        if (r < n && (k[r]! < mk || (k[r] === mk && v[r]! < mv))) {
          m = r;
        }
        if (m === i) break;
        k[i] = k[m]!;
        v[i] = v[m]!;
        i = m;
      }
      k[i] = lastK;
      v[i] = lastV;
    }
    out[0] = topK;
    return topV;
  }
}

/**
 * Reusable Dijkstra over a RoadGraph. `run` calls `visit(node, cost)` in increasing cost order
 * until `visit` returns false or `maxCost` is exceeded.
 */
export class Dijkstra {
  private dist = new Float64Array(0);
  private stamp = new Int32Array(0);
  private done = new Int32Array(0);
  private epoch = 0;
  private heap = new MinHeap();
  private out = [0];
  /** With `track`: the edge each settled node was reached by (−1 for sources)... */
  pred = new Int32Array(0);
  /** ...and the settled nodes in order (the first `settledCount` entries). */
  settled = new Int32Array(0);
  settledCount = 0;

  run(
    g: RoadGraph,
    sources: { node: number; cost: number }[],
    maxCost: number,
    visit: (node: number, cost: number) => boolean,
    edgeCost?: ((k: number) => number) | Float64Array,
    track = false,
  ): void {
    const n = g.size;
    if (this.dist.length < n) {
      this.dist = new Float64Array(n);
      this.stamp = new Int32Array(n);
      this.done = new Int32Array(n);
      this.pred = new Int32Array(n);
      this.settled = new Int32Array(n);
      this.epoch = 0;
    }
    this.settledCount = 0;
    const costArr = edgeCost instanceof Float64Array ? edgeCost : null;
    const costFn = typeof edgeCost === 'function' ? edgeCost : null;
    this.epoch++;
    const ep = this.epoch;
    const heap = this.heap;
    heap.clear();
    for (const s of sources) {
      if (this.stamp[s.node] !== ep || s.cost < this.dist[s.node]!) {
        this.stamp[s.node] = ep;
        this.dist[s.node] = s.cost;
        if (track) this.pred[s.node] = -1;
        heap.push(s.cost, s.node);
      }
    }
    while (heap.size) {
      const u = heap.pop(this.out);
      const du = this.out[0]!;
      if (this.done[u] === ep) continue;
      if (du > this.dist[u]!) continue;
      this.done[u] = ep;
      if (du > maxCost) break;
      if (track) this.settled[this.settledCount++] = u;
      if (!visit(u, du)) break;
      for (let k = g.start[u]!; k < g.start[u + 1]!; k++) {
        const v = g.to[k]!;
        const nd = du + (costArr ? costArr[k]! : costFn ? costFn(k) : g.cost[k]!);
        if (nd === Infinity) continue;
        if (this.stamp[v] !== ep || nd < this.dist[v]!) {
          this.stamp[v] = ep;
          this.dist[v] = nd;
          if (track) this.pred[v] = k;
          heap.push(nd, v);
        }
      }
    }
  }
  /**
   * Like `run`, but along the edges into each node (needs `g.hasOneWay`): costs from every node *to*
   * the sources, for the way home on a network with one-way roads (M19). With `track`, `pred[v]` is
   * the edge leaving v on its way to a source.
   */
  runReverse(
    g: RoadGraph,
    sources: { node: number; cost: number }[],
    maxCost: number,
    visit: (node: number, cost: number) => boolean,
    edgeCost: Float64Array,
    track = false,
  ): void {
    const n = g.size;
    if (this.dist.length < n) {
      this.dist = new Float64Array(n);
      this.stamp = new Int32Array(n);
      this.done = new Int32Array(n);
      this.pred = new Int32Array(n);
      this.settled = new Int32Array(n);
      this.epoch = 0;
    }
    this.settledCount = 0;
    this.epoch++;
    const ep = this.epoch;
    const heap = this.heap;
    heap.clear();
    for (const s of sources) {
      if (this.stamp[s.node] !== ep || s.cost < this.dist[s.node]!) {
        this.stamp[s.node] = ep;
        this.dist[s.node] = s.cost;
        if (track) this.pred[s.node] = -1;
        heap.push(s.cost, s.node);
      }
    }
    while (heap.size) {
      const u = heap.pop(this.out);
      const du = this.out[0]!;
      if (this.done[u] === ep) continue;
      if (du > this.dist[u]!) continue;
      this.done[u] = ep;
      if (du > maxCost) break;
      if (track) this.settled[this.settledCount++] = u;
      if (!visit(u, du)) break;
      for (let r = g.rstart[u]!; r < g.rstart[u + 1]!; r++) {
        const k = g.redge[r]!;
        const v = g.from[k]!;
        const nd = du + edgeCost[k]!;
        if (nd === Infinity) continue;
        if (this.stamp[v] !== ep || nd < this.dist[v]!) {
          this.stamp[v] = ep;
          this.dist[v] = nd;
          if (track) this.pred[v] = k;
          heap.push(nd, v);
        }
      }
    }
  }
}

/** A stretch of road a vehicle drives: along `seg` from arc length s0 to s1 (s1 < s0 = backwards). */
export interface Leg {
  seg: number;
  s0: number;
  s1: number;
}

/**
 * Shortest route (by travel time) between two points on the road network, as legs.
 * `edgeCost(k)` defaults to free-flow seconds; `segSpeed(seg)` gives m/s for partial legs. `backs`: it may
 * back up a one-way street to a place behind it there; without, it goes round the block or not at all.
 */
export function routeBetween(
  g: RoadGraph,
  net: {
    segment(id: number): { a: number; b: number; oneway?: 1 | -1 };
    curve(id: number): { length: number };
  },
  from: { seg: number; s: number },
  to: { seg: number; s: number },
  segSpeed: (seg: number) => number,
  edgeCost?: (k: number) => number,
  maxCost = Infinity,
  backs = true,
): Leg[] | null {
  // (Behind it on a one-way street is round the block: out at its end and in again at its start. Not for a metre.)
  if (from.seg === to.seg && (backs || (to.s - from.s) * (net.segment(from.seg).oneway ?? 0) > -1))
    return [{ seg: from.seg, s0: from.s, s1: to.s }];
  const sa = net.segment(from.seg);
  const ta = net.segment(to.seg);
  const lenA = net.curve(from.seg).length;
  const lenB = net.curve(to.seg).length;
  const va = segSpeed(from.seg);
  const vb = segSpeed(to.seg);
  const n = g.size;
  const dist = new Float64Array(n).fill(Infinity);
  const pred = new Int32Array(n).fill(-1);
  const done = new Uint8Array(n);
  const heap = new MinHeap();
  const ia = g.index.get(sa.a)!;
  const ib = g.index.get(sa.b)!;
  // Along a one-way road (M19) a vehicle leaves, and arrives, only the way it runs.
  dist[ia] = sa.oneway === 1 ? Infinity : from.s / va;
  dist[ib] = Math.min(dist[ib]!, sa.oneway === -1 ? Infinity : (lenA - from.s) / va);
  if (dist[ia]! < Infinity) heap.push(dist[ia]!, ia);
  if (dist[ib]! < Infinity) heap.push(dist[ib]!, ib);
  const tA = g.index.get(ta.a)!;
  const tB = g.index.get(ta.b)!;
  const endCost = (node: number) =>
    node === tA && ta.oneway !== -1
      ? to.s / vb
      : node === tB && ta.oneway !== 1
        ? (lenB - to.s) / vb
        : Infinity;
  let best = Infinity;
  let bestNode = -1;
  const out = [0];
  while (heap.size) {
    const u = heap.pop(out);
    const du = out[0]!;
    if (done[u]) continue;
    done[u] = 1;
    if (du >= best || du > maxCost) break;
    const e = endCost(u);
    if (du + e < best) {
      best = du + e;
      bestNode = u;
    }
    for (let k = g.start[u]!; k < g.start[u + 1]!; k++) {
      if (g.seg[k] === from.seg || g.seg[k] === to.seg) continue;
      const v = g.to[k]!;
      const nd = du + (edgeCost ? edgeCost(k) : g.cost[k]!);
      if (nd === Infinity) continue;
      if (nd < dist[v]!) {
        dist[v] = nd;
        pred[v] = k;
        heap.push(nd, v);
      }
    }
  }
  if (bestNode < 0) return null;
  // Walk back to a source node.
  const edges: number[] = [];
  let cur = bestNode;
  while (pred[cur]! >= 0) {
    const k = pred[cur]!;
    edges.push(k);
    // Find the edge's origin: the node u with to[k] = cur.
    let u = 0;
    for (let lo = 0, hi = n; lo < hi;) {
      const m = (lo + hi) >> 1;
      if (g.start[m + 1]! <= k) lo = m + 1;
      else hi = m;
      u = lo;
    }
    cur = u;
  }
  edges.reverse();
  const legs: Leg[] = [];
  const startNode = cur;
  legs.push({ seg: from.seg, s0: from.s, s1: g.ids[startNode] === sa.a ? 0 : lenA });
  let at = startNode;
  for (const k of edges) {
    const segId = g.seg[k]!;
    const seg = net.segment(segId);
    const len = g.length[k]!;
    const forward = g.ids[at] === seg.a;
    legs.push({ seg: segId, s0: forward ? 0 : len, s1: forward ? len : 0 });
    at = g.to[k]!;
  }
  legs.push({ seg: to.seg, s0: g.ids[at] === ta.a ? 0 : lenB, s1: to.s });
  return legs.filter((l) => Math.abs(l.s1 - l.s0) > 0.01 || legs.length === 1);
}
