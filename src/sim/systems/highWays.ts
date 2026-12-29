import { HIGH } from '../../data/highStreet';
import type { SimState } from '../state';
import type { Network } from '../world/network';
import type { RoadGraph } from './graph';

/**
 * What a High Street closed to cars does to the roads (docs/plans/high-street.md). It stays in the graph: pipes and
 * cables run under it, engines and dustcarts drive along it (the tables hop aside), and nothing on it is ever cut off.
 * Cars go round. Whoever lives, works or shops there leaves theirs at the nearest corner and walks, and so do the goods.
 *
 * It is closed only as long as there is a way round. Take that away (a bulldozed back street, a flood, an arrow turned
 * round) and cars go along it again until there is one: nobody has to see to it. All of it is worked out from the roads
 * as they are, with every graph, and kept nowhere.
 *
 * (The graph itself needs this file, so it needs none of the town's: where a car is left at a house is `kerbs.ts`.)
 */
export interface HighWays {
  /** The pieces no car drives along. None while it is needed. */
  shut: ReadonlySet<number>;
  /** Cars go along it all the same: without it somewhere could not be driven to. */
  needed: boolean;
  /** From each of its ends and crossings (by node id), the nearest corner a car can stand at. */
  corner: ReadonlyMap<number, Corner>;
  /** Those of the closed pieces an engine can only turn round in. */
  nowhere: Nowhere;
}
interface Corner {
  /** As the graph has it. */
  node: number;
  /** How far one walks to it, along the street (m). */
  walk: number;
  /** Where the car stands: round the corner, on a road that is open to it. */
  seg: number;
  s: number;
}

/** The High Street's pieces, in id order. */
export const highPieces = (s: Pick<SimState, 'net'>): number[] =>
  [...s.net.segments.values()]
    .filter((x) => x.high)
    .map((x) => x.id)
    .sort((a, b) => a - b);

type Roads = Pick<Network, 'st' | 'curve'>;

/** The nodes where these pieces meet a road that is none of them. */
export function corners(net: Roads, g: RoadGraph, shut: ReadonlySet<number>): number[] {
  const out = new Set<number>();
  for (const id of [...shut].sort((a, b) => a - b)) {
    const seg = net.st.segments.get(id);
    for (const n of seg ? [seg.a, seg.b] : []) {
      const u = g.index.get(n);
      if (u === undefined) continue;
      for (let k = g.start[u]!; k < g.start[u + 1]!; k++) if (!shut.has(g.seg[k]!)) out.add(u);
    }
  }
  return [...out].sort((a, b) => a - b);
}

/** Which of `to` can be driven to from a node, by the arrows, and without these pieces. */
function reached(
  g: RoadGraph,
  from: number,
  to: readonly number[],
  without: ReadonlySet<number>,
): Set<number> {
  const want = new Set(to);
  const seen = new Uint8Array(g.size);
  const out = new Set<number>();
  // (Outwards, the near ones first: the way round is seldom longer than a block.)
  let edge = [from];
  seen[from] = 1;
  while (edge.length && out.size < want.size) {
    const next: number[] = [];
    for (const u of edge) {
      if (want.has(u)) out.add(u);
      for (let k = g.start[u]!; k < g.start[u + 1]!; k++) {
        const v = g.to[k]!;
        if (seen[v] || g.cost[k] === Infinity || without.has(g.seg[k]!)) continue;
        seen[v] = 1;
        next.push(v);
      }
    }
    edge = next;
  }
  return out;
}

const NONE: ReadonlySet<number> = new Set();

/**
 * Can cars go round these pieces of road? From each corner of theirs to every other that could be driven to with them
 * open: then whoever drove through drives round, wherever they came from. Where not, the two corners (graph nodes) that
 * nothing else joins.
 */
export function noWayRound(net: Roads, g: RoadGraph, shut: ReadonlySet<number>): [number, number] | null {
  const ends = corners(net, g, shut);
  for (const u of ends) {
    const round = reached(g, u, ends, shut);
    if (round.size === ends.length) continue;
    const through = reached(g, u, ends, NONE);
    for (const v of ends) if (through.has(v) && !round.has(v)) return [u, v];
  }
  return null;
}

/** Of a piece of road: does it lead nowhere at its start, and at its end? */
export type Nowhere = ReadonlyMap<number, readonly [boolean, boolean]>;
const LEADS: Nowhere = new Map();

/**
 * Which of these pieces lead nowhere, at which end: from there the way to the highway is back through the piece itself. An
 * engine that comes in at one end of a piece drives out at the other (`onward`, vehicles.ts), for it can't turn round
 * between the tables; at such an end it can, and room for that stays free (`HIGH.turn`).
 */
export function leadsNowhere(
  net: Roads,
  g: RoadGraph,
  pieces: Iterable<number>,
  hub: number | undefined,
): Nowhere {
  const home = hub === undefined ? undefined : g.index.get(hub);
  const out = new Map<number, readonly [boolean, boolean]>();
  if (home === undefined) return out;
  const back = (id: number, node: number): boolean => {
    const u = g.index.get(node);
    if (u === undefined || reached(g, u, [home], new Set([id])).size) return false;
    return !!reached(g, u, [home], NONE).size;
  };
  for (const id of [...pieces].sort((a, b) => a - b)) {
    const seg = net.st.segments.get(id);
    if (!seg) continue;
    const ends = [back(id, seg.a), back(id, seg.b)] as const;
    if (ends[0] || ends[1]) out.set(id, ends);
  }
  return out;
}

/** The High Street in a graph being made, or null where none is closed. */
export function highWays(net: Roads, g: RoadGraph, hub?: number): HighWays | null {
  const shut = new Set<number>();
  for (const s of net.st.segments.values()) if (s.high === 2) shut.add(s.id);
  if (!shut.size) return null;
  const ends = corners(net, g, shut);
  if (!ends.length || noWayRound(net, g, shut))
    return { shut: NONE, needed: true, corner: new Map(), nowhere: LEADS };
  // Where a car can come to and get home from. (One-way streets: some corners can be driven to and never left.)
  const home = hub === undefined ? undefined : g.index.get(hub);
  const come = home === undefined ? null : reached(g, home, ends, shut);
  const good = ends.filter((u) => come?.has(u) && reached(g, u, [home!], shut).size);
  // Outwards from the corners along the street, on foot.
  const walks = new Map<number, { node: number; walk: number }>();
  const pieces = [...shut].sort((a, b) => a - b).map((id) => net.st.segments.get(id)!);
  // (Then the same for a half of it that has only the others: cut off from the highway, its people still drive about.)
  for (const some of [good, ends]) {
    for (const u of some) if (!walks.has(g.ids[u]!)) walks.set(g.ids[u]!, { node: u, walk: 0 });
    for (let again = true; again;) {
      again = false;
      for (const p of pieces) {
        const long = net.curve(p.id).length;
        for (const [x, y] of [
          [p.a, p.b],
          [p.b, p.a],
        ] as const) {
          const from = walks.get(x);
          if (!from || from.walk + long >= (walks.get(y)?.walk ?? Infinity) - 1e-6) continue;
          walks.set(y, { node: from.node, walk: from.walk + long });
          again = true;
        }
      }
    }
  }
  const corner = new Map<number, Corner>();
  for (const [id, w] of [...walks].sort((a, b) => a[0] - b[0])) {
    // (Round it on a road that runs both ways, if there is one.)
    let seg = -1;
    for (let k = g.start[w.node]!; k < g.start[w.node + 1]!; k++) {
      const s = g.seg[k]!;
      if (shut.has(s)) continue;
      const better = seg < 0 || (net.st.segments.get(seg)!.oneway && !net.st.segments.get(s)!.oneway);
      if (better) seg = s;
    }
    const road = net.st.segments.get(seg)!;
    const long = net.curve(seg).length;
    const off = Math.min(HIGH.park, long / 2);
    corner.set(id, { ...w, seg, s: road.a === g.ids[w.node] ? off : long - off });
  }
  return { shut, needed: false, corner, nowhere: leadsNowhere(net, g, shut, hub) };
}

/** What cars pay for each edge: a closed street can't be had. */
export function carCosts(g: RoadGraph, costs: Float64Array): Float64Array {
  const shut = g.high?.shut;
  if (!shut?.size) return costs;
  return costs.map((c, k) => (shut.has(g.seg[k]!) ? Infinity : c));
}
