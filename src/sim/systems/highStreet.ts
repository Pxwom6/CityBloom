import { TRAFFIC } from '../../data/balance';
import { CIVIC, type CivicDef } from '../../data/civic';
import { HIGH, HIGH_STEPS, STROLLS, type HighMark } from '../../data/highStreet';
import { isRail, ROAD_TYPES } from '../../data/roads';
import { ZONE_C } from '../../data/zones';
import { fail, ok, type CommandResult } from '../commands';
import { DMath, formatInt } from '../dmath';
import type { Sim } from '../sim';
import type { SimState } from '../state';
import { BState } from '../world/buildings';
import type { RoadSegment } from '../world/network';
import { stemOf } from '../world/streetNames';
import { Dijkstra } from './graph';
import { corners, highPieces, leadsNowhere, noWayRound } from './highWays';
import { challengeDef } from './scenario';
import { congestedEdgeCosts, segCapacity } from './traffic';

/**
 * The High Street (docs/plans/high-street.md): one street the town picks for its middle, in five steps paid one at a
 * time. Which street it is stands on its pieces of road (`RoadSegment.high`), how far it has come in
 * `SimState.highStreet`; what a street closed to cars does to the traffic is `highWays.ts`.
 *
 * A town without one has nothing of it, and nothing here changes a sum of it.
 */
export interface HighStreet {
  /** How many of its steps are paid for: 1 to 5. */
  step: number;
  /**
   * Which street it is, by the part of its name that it keeps when it is widened. (A piece of another that an undo brings
   * back is none of it, whatever it was once.)
   */
  stem: string;
}

export function highForbids(sim: Sim): string | null {
  // (As the theme park and the dig: goals, stars and boards were made without it.)
  if (challengeDef(sim)) return 'No High Street in this challenge';
  if (sim.state.scenario?.status === 'playing') return 'No High Street in this scenario';
  if (sim.state.options.match) return 'No High Street in a quick match';
  if (sim.state.options.editor) return 'A map has no High Street';
  return null;
}

/** Does something come and go by road there, all day: fire engines, buses, dustcarts, lorries, visitors by the busload? */
export const needsRoad = (d: CivicDef): boolean =>
  !!(d.service?.vehicle || d.garbage || d.transit || d.tram || d.plough || d.airport || d.seaport) ||
  !!(d.railFreight || d.ferry || d.military);

/** What stands in the way of a piece of road being part of it, or null. */
function notThis(sim: Sim, id: number): string | null {
  const s = sim.state;
  const seg = s.net.segments.get(id);
  if (!seg || isRail(seg.type)) return 'No road here';
  if (seg.type === 'dirt') return 'A High Street has pavements: make this one a street first';
  if (!STROLLS.has(seg.type)) return `Nobody strolls along a ${ROAD_TYPES[seg.type].name.toLowerCase()}`;
  if (sim.deck(id)) return 'A High Street can’t go over a bridge';
  if (seg.tram) return 'The tram runs here';
  if (!sim.isSegmentConnected(id)) return 'This street isn’t joined to the highway';
  for (const n of [seg.a, seg.b]) {
    if (n === s.highway.connect) return 'Everybody drives in here: pick a street further in';
    if (sim.net.segmentsAt(n).some((x) => isRail(sim.net.segment(x).type))) return 'The railway crosses here';
  }
  for (const st of s.transit.stops.values())
    if (st.seg === id) return 'The bus stops here: move the stop round the corner first';
  for (const c of [...s.civics.values()].sort((a, b) => a.id - b.id)) {
    const def = CIVIC.get(c.def);
    if (def && c.access?.seg === id && needsRoad(def)) return `The ${def.name.toLowerCase()} needs this road`;
  }
  return null;
}

const shopsOn = (sim: Sim, segs: ReadonlySet<number>): number => {
  let n = 0;
  for (const b of sim.state.buildings.values())
    if (
      b.zone === ZONE_C &&
      b.state === BState.Active &&
      segs.has(sim.state.net.blocks.get(b.block)?.seg ?? -1)
    )
      n++;
  return n;
};

/** The street that would be it, from the piece somebody points at. */
export interface Stretch {
  segs: number[];
  long: number;
  shops: number;
  /** What closing it would do to the way round. */
  round: Squeeze;
}
export type NoStretch = {
  no: string;
  at?: { x: number; z: number };
  /** The road that is too narrow for whoever would go round by it. */
  narrow?: number;
};

const ONLY_WAY = 'Cars have no other way round: build a road behind it first';

/**
 * The stretch of street at a piece of road: that piece and what goes on from it at either end under the same name, as
 * far as `HIGH.long`, a bridge, a bus stop, or a place cars could no longer be driven to.
 */
export function stretchAt(sim: Sim, id: number): Stretch | NoStretch {
  const no = notThis(sim, id);
  if (no) return { no };
  const { net } = sim;
  const g = sim.fullGraph();
  const mid = net.curve(id).pointAt(net.curve(id).length / 2);
  let long = net.curve(id).length;
  if (long > HIGH.long[1]) return { no: 'Too long to stroll along: cross it with a street first', at: mid };
  const segs = new Set([id]);
  const stuck = noWayRound(net, g, segs);
  if (stuck) return { no: ONLY_WAY, at: at(sim, g.ids[stuck[1]]!) };
  const costs = costsNow(sim);
  let round = squeeze(sim, segs, costs);
  if (badWay(round)) return wayRound(sim, round, mid);
  const first = net.segment(id);
  const ends = [
    { node: first.a, seg: id },
    { node: first.b, seg: id },
  ];
  // (A step at one end, a step at the other: where one points is in the middle of it.)
  for (let e = 0, still = 0; still < 2; e = 1 - e) {
    const end = ends[e]!;
    const on = goesOn(sim, end.node, end.seg, segs);
    const more = on === null ? 0 : net.curve(on).length;
    const longer = new Set(segs);
    if (on !== null) longer.add(on);
    const then =
      on === null || long + more > HIGH.long[1] || noWayRound(net, g, longer)
        ? null
        : squeeze(sim, longer, costs);
    if (on === null || !then || badWay(then)) {
      still++;
      continue;
    }
    still = 0;
    round = then;
    segs.add(on);
    long += more;
    const s = net.segment(on);
    ends[e] = { node: s.a === end.node ? s.b : s.a, seg: on };
  }
  if (long < HIGH.long[0]) return { no: 'Too short for a High Street', at: mid };
  return { segs: [...segs].sort((a, b) => a - b), long, shops: shopsOn(sim, segs), round };
}
function at(sim: Sim, node: number): { x: number; z: number } {
  const { x, z } = sim.net.node(node);
  return { x, z };
}

/** The piece a street goes on with past a crossing: of the same name, the straightest. */
function goesOn(sim: Sim, node: number, from: number, have: ReadonlySet<number>): number | null {
  const { net } = sim;
  if (net.node(node).roundabout) return null;
  const { name } = net.segment(from);
  const way = net.directionAt(from, node);
  let best: number | null = null;
  let straight = Infinity;
  for (const id of [...net.segmentsAt(node)].sort((a, b) => a - b)) {
    if (have.has(id) || net.segment(id).name !== name || notThis(sim, id)) continue;
    const d = net.directionAt(id, node);
    const turn = way.x * d.x + way.z * d.z;
    if (turn < straight) [best, straight] = [id, turn];
  }
  return best;
}

/** A street that would do, for the map: its pieces, and what stands on it. */
export interface HighChoice {
  /** The piece to point at for all of it: from another of them it might go on the other way. */
  seg: number;
  segs: number[];
  shops: number;
  name: string;
  /** The middle of it. */
  x: number;
  z: number;
}
/** What the page asks (`highStreets`): what of the street somebody points at, and which others would do, the liveliest first. */
export interface HighChoices {
  /** The street at `seg`, if one was asked about; `no` says why it won't do. */
  here: (HighChoice & { long: number; nowhere: boolean }) | NoStretch | null;
  others: HighChoice[];
}

/** So many streets are lit up at the most, and so many pieces of road looked at for them. */
const LIT = { streets: 12, looks: 150 };

/** The streets of the town that would do for one. Asked by a page now and then; it changes nothing. */
export function highChoices(sim: Sim, seg?: number): HighChoices {
  if (highForbids(sim) || sim.state.highStreet) return { here: null, others: [] };
  // (Shops first: they are counted once, and most streets have none.)
  const shops = new Map<number, number>();
  for (const b of sim.state.buildings.values()) {
    if (b.zone !== ZONE_C || b.state !== BState.Active) continue;
    const on = sim.state.net.blocks.get(b.block)?.seg;
    if (on !== undefined) shops.set(on, (shops.get(on) ?? 0) + 1);
  }
  const by = new Map<string, number>();
  for (const [id, n] of shops) {
    const name = sim.state.net.segments.get(id)?.name;
    if (name) by.set(name, (by.get(name) ?? 0) + n);
  }
  const choice = (st: Stretch, seg: number): HighChoice => {
    // (The piece its middle is in or by: a stretch is a few pieces in a row.)
    const at = st.segs.map((id) => sim.net.curve(id)).map((c) => c.pointAt(c.length / 2));
    const x = at.reduce((a, p) => a + p.x, 0) / at.length;
    const z = at.reduce((a, p) => a + p.z, 0) / at.length;
    let mid = at[0]!;
    for (const p of at) if (DMath.hypot(p.x - x, p.z - z) < DMath.hypot(mid.x - x, mid.z - z)) mid = p;
    return {
      seg,
      segs: st.segs,
      shops: st.shops,
      name: sim.net.segment(st.segs[0]!).name ?? '',
      x: mid.x,
      z: mid.z,
    };
  };
  const seen = new Set<number>();
  const found: HighChoice[] = [];
  const lively = (id: number) => by.get(sim.net.segment(id).name ?? '') ?? 0;
  const pieces = [...sim.state.net.segments.keys()]
    .filter((id) => lively(id) >= HIGH.shops)
    .sort((a, b) => lively(b) - lively(a) || a - b);
  // (A city of a hundred thousand has hundreds of them: whoever looks at a card isn't kept waiting for all.)
  let looked = 0;
  for (const id of pieces) {
    if (seen.has(id)) continue;
    if (found.length >= LIT.streets || ++looked > LIT.looks) break;
    const st = stretchAt(sim, id);
    if ('no' in st || st.shops < HIGH.shops) continue;
    for (const x of st.segs) seen.add(x);
    found.push(choice(st, id));
  }
  // (A long street has more than one stretch in it, one over the other: the livelier is shown.)
  found.sort((a, b) => b.shops - a.shops || a.seg - b.seg);
  const lit = new Set<number>();
  const others = found.filter((o) => {
    if (o.segs.some((id) => lit.has(id))) return false;
    for (const id of o.segs) lit.add(id);
    return true;
  });
  let here: HighChoices['here'] = null;
  if (seg !== undefined) {
    const st = stretchAt(sim, seg);
    if ('no' in st) here = st;
    else if (st.shops < HIGH.shops) here = { no: fewShops(st.shops) };
    else {
      const { net, state } = sim;
      const nowhere = leadsNowhere(net, sim.fullGraph(), st.segs, state.highway.connect).size > 0;
      here = { ...choice(st, seg), long: st.long, nowhere };
    }
  }
  return { here, others };
}
const fewShops = (n: number): string =>
  n
    ? `Only ${n === 1 ? 'one shop' : `${n} shops`} here: a High Street has at least ${HIGH.shops}`
    : `No shops here: a High Street has at least ${HIGH.shops}`;

/** How a town would take it: who drives along the street now, and how full the way round gets with them on it too. */
export interface Squeeze {
  /** Cars a day that go right through. */
  through: number;
  /** The fullest piece of the way round with them on it, as a share of what it can take at the rush hour (1: full). */
  full: number;
  /** Which piece that is, or -1. */
  seg: number;
  /** How many seconds longer it is that way than along the street. */
  longer: number;
}

/**
 * Before a street is closed: is the way round wide enough? The drivers who go right through it are put on the quickest
 * way from its one end to its other, on top of whoever is there already. (A guess: in truth they spread out, and some
 * shop elsewhere. But a street this calls too narrow is one that people sit in, see `scripts/dev/highstreet.ts`.)
 */
export function squeeze(sim: Sim, segs: ReadonlySet<number>, costs: Float64Array): Squeeze {
  const g = sim.graph();
  const none = { through: 0, full: 0, seg: -1, longer: 0 };
  const ends = corners(sim.net, g, segs);
  if (ends.length < 2) return none;
  const cars = (id: number) => sim.state.traffic.get(id) ?? 0;
  const through = Math.min(...[...segs].map(cars));
  const shut = costs.map((c, k) => (segs.has(g.seg[k]!) ? Infinity : c));
  const dijkstra = new Dijkstra();
  let worst: Squeeze = { ...none, through };
  // From each corner to the furthest from it: the two ends of the street, whichever they are.
  const p = (u: number) => sim.net.node(g.ids[u]!);
  let pair: [number, number] = [ends[0]!, ends[1]!];
  let far = -1;
  for (const u of ends)
    for (const v of ends) {
      const d = DMath.hypot(p(u).x - p(v).x, p(u).z - p(v).z);
      if (u < v && d > far) [pair, far] = [[u, v], d];
    }
  /** Seconds from the one to the other by these costs, or null; the way itself is in `dijkstra.pred`. */
  const drive = (from: number, to: number, by: Float64Array): number | null => {
    let took: number | null = null;
    const visit = (n: number, t: number) => {
      if (n === to) took = t;
      return n !== to;
    };
    dijkstra.run(g, [{ node: from, cost: 0 }], Infinity, visit, by, true);
    return took;
  };
  // (Where there are one-way streets, the way back is another.)
  for (const [from, to] of g.hasOneWay ? [pair, [pair[1], pair[0]] as const] : [pair]) {
    const along = drive(from, to, costs);
    const round = drive(from, to, shut);
    // (Not today: a road is under water. Nor do they go through the street, then.)
    if (along === null || round === null) continue;
    worst.longer = Math.max(worst.longer, round - along);
    for (let u = to; u !== from;) {
      const k = dijkstra.pred[u]!;
      const id = g.seg[k]!;
      const [peak, takes] = [TRAFFIC.peakShare, segCapacity(sim, id)];
      const full = ((cars(id) + through) * peak) / takes;
      if (full > worst.full && (through * peak) / takes > HIGH.hardly) worst = { ...worst, full, seg: id };
      u = g.from[k]!;
    }
  }
  return worst;
}
/** (Not the costs kept for the page: a friend whose page has looked at the traffic map and one whose hasn't must agree.) */
export const costsNow = (sim: Sim): Float64Array => congestedEdgeCosts(sim, sim.graph(), 1);

const badWay = (r: Squeeze): boolean =>
  r.through > HIGH.few && (r.full > HIGH.full || r.longer > HIGH.longer);

/** What is wrong with the way round, and where. */
function wayRound(sim: Sim, r: Squeeze, here: { x: number; z: number }): NoStretch {
  const cars = formatInt(Math.max(1, Math.round(r.through / 100)) * 100);
  if (r.full <= HIGH.full)
    return {
      no: `That one would send ${cars} cars a day a long way round: build them a shorter one behind it first`,
      at: here,
    };
  const c = sim.net.curve(r.seg);
  const by = sim.net.segment(r.seg).name ?? 'the road behind it';
  return {
    no: `That one would jam ${by}: ${cars} cars a day would go round by it. Make it wider first`,
    at: c.pointAt(c.length / 2),
    narrow: r.seg,
  };
}

/**
 * The High Street's next step (`highStreet`): the first says which street, each after it is paid for as it is, and the
 * second closes it to cars. `step` is the one meant: two friends who press at the same moment pay for it once. Step 0
 * gives the street back to the cars.
 */
export function setHighStreet(sim: Sim, cmd: { step: number; seg?: number }, dryRun: boolean): CommandResult {
  const s = sim.state;
  const no = highForbids(sim);
  if (no) return fail(no);
  const has = s.highStreet;
  const pieces = highPieces(s);
  const mark = (list: readonly number[], high: 1 | 2 | null) => {
    for (const id of list) {
      const seg = sim.net.segment(id);
      if (high) seg.high = high;
      else delete seg.high;
      sim.net.dirty.segments.add(id);
    }
    sim.markNetworkChanged();
  };
  if (cmd.step === 0) {
    if (!has) return fail('This town has no High Street');
    const paid = HIGH.costs.slice(0, has.step).reduce((a, b) => a + b, 0);
    const refund = Math.round(paid * HIGH.back);
    if (dryRun) return ok(-refund, { info: { segs: pieces } });
    delete s.highStreet;
    mark(pieces, null);
    sim.earn(refund, 'refunds');
    return ok(-refund, { info: { segs: pieces } });
  }
  const cost = HIGH.costs[cmd.step - 1];
  if (cost === undefined) return fail('There is no more to do to it');
  const poor = !s.options.sandbox && s.treasury < cost;
  if (cmd.step === 1) {
    if (has) return fail(`This town has its High Street: ${sim.net.segment(pieces[0]!).name}`);
    if (!sim.isUnlocked(HIGH.from))
      return fail(`A town has a High Street from ${formatInt(HIGH.from)} residents`);
    if (cmd.seg === undefined) return fail('Which street?');
    const st = stretchAt(sim, cmd.seg);
    if ('no' in st) return fail(st.no, st.at ? { at: st.at } : {});
    const info = { ...st };
    if (st.shops < HIGH.shops) return fail(fewShops(st.shops), { info });
    if (poor) return fail('Not enough money', { info });
    if (dryRun) return ok(cost, { info });
    s.highStreet = { step: 1, stem: stemOf(sim.net.segment(st.segs[0]!).name ?? '') };
    mark(st.segs, 1);
    sim.spend(cost, 'projects');
    return ok(cost, { info });
  }
  if (!has) return fail('Pick a street first');
  if (has.step >= cmd.step) return fail('That is paid for already');
  if (cmd.step !== has.step + 1) return fail('One step at a time');
  if (cmd.step === HIGH.closed) {
    // (Somebody may have built on since it was picked.)
    for (const id of pieces) {
      const why = notThis(sim, id);
      if (why) return fail(why, { at: sim.net.curve(id).pointAt(sim.net.curve(id).length / 2) });
    }
    const g = sim.fullGraph();
    const stuck = noWayRound(sim.net, g, new Set(pieces));
    if (stuck) return fail(ONLY_WAY, { at: at(sim, g.ids[stuck[1]]!) });
    const round = squeeze(sim, new Set(pieces), costsNow(sim));
    if (badWay(round)) {
      const mid = sim.net.curve(pieces[0]!);
      const { no, at } = wayRound(sim, round, mid.pointAt(mid.length / 2));
      return fail(no, { at });
    }
  }
  if (poor) return fail('Not enough money');
  const info = { segs: pieces };
  if (dryRun) return ok(cost, { info });
  s.highStreet = { ...has, step: cmd.step };
  if (cmd.step === HIGH.closed) mark(pieces, 2);
  sim.spend(cost, 'projects');
  return ok(cost, { info });
}

/** What of a piece of road's mark is right as things stand: null, none. */
function markOf(s: SimState, seg: RoadSegment): HighMark | null {
  const h = s.highStreet;
  if (!h || stemOf(seg.name ?? '') !== h.stem || !STROLLS.has(seg.type) || seg.tram || seg.deck) return null;
  return h.step >= HIGH.closed ? 2 : 1;
}

/**
 * The roads have changed. An undo may have brought back a piece of a High Street that has gone on since, or is no more:
 * a piece is marked as the town has it now. With the last of them the High Street is gone.
 */
export function highStreetNow(sim: Sim): void {
  const s = sim.state;
  let some = false;
  for (const id of highPieces(s)) {
    const seg = sim.net.segment(id);
    const mark = markOf(s, seg);
    some ||= !!mark;
    if (seg.high === mark) continue;
    if (mark) seg.high = mark;
    else delete seg.high;
    sim.net.dirty.segments.add(id);
  }
  if (s.highStreet && !some) delete s.highStreet;
}

/** Is it as it should be? What is wrong with it, or null (`checkInvariants`). */
export function highTrouble(s: SimState): string | null {
  const h = s.highStreet;
  const pieces = highPieces(s).map((id) => s.net.segments.get(id)!);
  if (!h) return pieces.length ? `${pieces.length} pieces of no High Street` : null;
  if (typeof h.stem !== 'string' || !Number.isInteger(h.step) || h.step < 1 || h.step > HIGH_STEPS)
    return `High Street at step ${h.step}`;
  if (!pieces.length) return 'a High Street with no street';
  for (const p of pieces)
    if (p.high !== markOf(s, p)) return `piece ${p.id} is ${p.high}, not ${markOf(s, p)}`;
  return null;
}

/** A saved one that isn't sound is no High Street: its street has cars on it, as before (`repairState`). */
export function repairHighStreet(s: SimState): void {
  if (!highTrouble(s)) return;
  delete s.highStreet;
  for (const seg of s.net.segments.values()) delete seg.high;
}
