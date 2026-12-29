import {
  GRADE_SEP,
  GRADING,
  ROAD_RULES,
  ROAD_TYPES,
  gradeSeparated,
  isRail,
  levelCrossing,
  roadClass,
  roadHalfWidth,
  type RoadTypeId,
} from '../../data/roads';
import { HEIGHT_STEP, MAP_SIZE, SHORE_HEIGHT } from '../../data/world';
import { JUNCTION } from '../../data/balance';
import {
  Curve,
  angleDiff,
  angleOf,
  bezierPoint,
  curveCrossings,
  dist,
  mid,
  splitBezier,
  v2,
  type Vec2,
} from '../geom';
import type { Terrain } from '../terrain/terrain';
import type { Network } from './network';
import { BRIDGE, deckAt, deckProfile, rampLengthAt } from './bridge';
import { gradeProfile, profileAt, type GradeLimit, type GradeProfile } from './grading';
import { planEarthworks, type EarthPiece, type EarthPlan } from './earthworks';
import { DMath } from '../dmath';
import { percent } from '../../data/percent';

/**
 * Road planning: turns a drawn path into validated pieces with automatic intersections.
 * `planRoad` is pure (used for previews); `applyRoadPlan` performs it. DESIGN.md §2, SPEC §5 Roads.
 */
export type Endpoint =
  | { kind: 'node'; id: number; x: number; z: number }
  | { kind: 'split'; seg: number; s: number; x: number; z: number }
  | { kind: 'new'; x: number; z: number };

export interface PlanPiece {
  a: Vec2;
  c: Vec2;
  b: Vec2;
  ea: Endpoint;
  eb: Endpoint;
  length: number;
  /**
   * Roads this piece passes over or under without meeting them (M19): arc length along the piece,
   * the height limit there, and how far either side other roads may come close.
   */
  crossings?: Crossing[];
}

export interface Crossing extends GradeLimit {
  seg: number;
  /** Passing over the other road (on a deck), or under its viaduct. */
  over: boolean;
  /** Metres either side of `s` where the other road's corridor overlaps this one. */
  skip: number;
}

export interface RoadPlan {
  ok: boolean;
  reason?: string;
  /** Where the problem is, for highlighting. */
  at?: Vec2;
  type: RoadTypeId;
  cost: number;
  /** Metres of the plan that cross water on bridges. */
  bridgeLength: number;
  length: number;
  pieces: PlanPiece[];
  /** Existing segments that will be split, with the arc lengths (descending per segment). */
  splits: { seg: number; s: number; x: number; z: number }[];
  /** Graded profile of each piece on dry land (null where it crosses water on a bridge). M13. */
  profiles: (GradeProfile | null)[];
  /**
   * Pieces that keep their graded heights as a deck (M13): those on a viaduct, and one that a viaduct runs on into,
   * where the ground between them isn't filled up to the road.
   */
  decked: boolean[];
  /** The cut and fill that lays it into the ground; its cost is included in `cost`. */
  earth: EarthPlan | null;
  /** New pieces are one-way, in the direction they were drawn (M19). */
  oneway?: boolean;
}

const DEG = Math.PI / 180;

function fail(plan: RoadPlan, reason: string, at?: Vec2): RoadPlan {
  plan.ok = false;
  plan.reason = reason;
  if (at) plan.at = at;
  return plan;
}

/** Parse [a, c, b, c, b, ...] (or [a, b] for a straight road) into Bézier pieces. */
export function parsePath(points: Vec2[]): [Vec2, Vec2, Vec2][] | null {
  if (points.length < 2) return null;
  for (const p of points) if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
  if (points.length === 2) return [[points[0]!, mid(points[0]!, points[1]!), points[1]!]];
  if (points.length % 2 === 0) return null;
  const out: [Vec2, Vec2, Vec2][] = [];
  for (let i = 0; i + 2 < points.length; i += 2) out.push([points[i]!, points[i + 1]!, points[i + 2]!]);
  return out;
}

function resolveAnchor(net: Network, p: Vec2): Endpoint {
  const node = net.nearestNode(p, ROAD_RULES.nodeTolerance);
  if (node) return { kind: 'node', id: node.id, x: node.x, z: node.z };
  const hit = net.nearestSegment(p, ROAD_RULES.segmentTolerance);
  if (hit) {
    const seg = net.segment(hit.seg);
    const len = net.curve(hit.seg).length;
    if (hit.s < 3) return { kind: 'node', id: seg.a, x: net.node(seg.a).x, z: net.node(seg.a).z };
    if (hit.s > len - 3) return { kind: 'node', id: seg.b, x: net.node(seg.b).x, z: net.node(seg.b).z };
    const pt = net.curve(hit.seg).pointAt(hit.s);
    return { kind: 'split', seg: hit.seg, s: hit.s, x: pt.x, z: pt.z };
  }
  return { kind: 'new', x: p.x, z: p.z };
}

/** Where a road crossing segment `sid` at arc length `s` meets it: in its middle, or at its end where that is close. */
function meetingPoint(net: Network, sid: number, s: number): Endpoint {
  const seg = net.segment(sid);
  const other = net.curve(sid);
  if (s < 3) return { kind: 'node', id: seg.a, x: net.node(seg.a).x, z: net.node(seg.a).z };
  if (s > other.length - 3) return { kind: 'node', id: seg.b, x: net.node(seg.b).x, z: net.node(seg.b).z };
  const pt = other.pointAt(s);
  return { kind: 'split', seg: sid, s, x: pt.x, z: pt.z };
}

/** Does an end join this segment? */
function endsOn(net: Network, e: Endpoint, sid: number): boolean {
  if (e.kind === 'split') return e.seg === sid;
  return e.kind === 'node' && (net.segment(sid).a === e.id || net.segment(sid).b === e.id);
}

/** Do two segments make one road: end to end, and straight on (within 25°) where they meet? */
function runsOn(net: Network, one: number, two: number): boolean {
  const [s, t] = [net.segment(one), net.segment(two)];
  if (roadClass(s.type) !== roadClass(t.type)) return false;
  const n = s.a === t.a || s.a === t.b ? s.a : s.b === t.a || s.b === t.b ? s.b : null;
  if (n === null) return false;
  return angleDiff(angleOf(net.directionAt(one, n)), angleOf(net.directionAt(two, n))) > 155 * DEG;
}

/**
 * Two lengths of one road and nothing else: a joint a long road was laid with, or what a crossing since bulldozed
 * left behind. No junction to a player (a roundabout is one, of two roads even), so a railway may cross a road at
 * one, and a road a railway (M20). `segs` are the roads that make it, if not all that meet there.
 */
function plainJoint(net: Network, n: number, segs: number[] = net.segmentsAt(n)): boolean {
  const crossable = (t: RoadTypeId) => t === 'rail' || levelCrossing(t);
  return (
    !net.node(n).roundabout &&
    segs.length === 2 &&
    segs.every((sid) => crossable(net.segment(sid).type)) &&
    runsOn(net, segs[0]!, segs[1]!)
  );
}

/**
 * Does a road that passes over or under the roads `passed` go by junction `n` too, joining nothing there? A highway
 * goes by local junctions (M19), but the regional highway's end is for joining.
 */
function goesBy(net: Network, type: RoadTypeId, n: number, passed: number[]): boolean {
  const at = net.segmentsAt(n);
  if (at.some((sid) => net.segment(sid).type === 'highway')) return false;
  if (gradeSeparated(type) && at.some((sid) => roadClass(net.segment(sid).type) === 'local')) return true;
  return at.length > 0 && at.every((sid) => passed.some((o) => o === sid || runsOn(net, o, sid)));
}

/** How far from its middle a roundabout's pavement ends, and the least road beyond that an arm of it needs (m). */
const ringEdge = (radius: number): number => radius + JUNCTION.ringWidth / 2 + ROAD_TYPES.street.sidewalk;
const RING_ROOM = 14;

const epPos = (e: Endpoint): Vec2 => ({ x: e.x, z: e.z });

function sameEndpoint(a: Endpoint, b: Endpoint): boolean {
  if (a.kind === 'node' && b.kind === 'node') return a.id === b.id;
  return dist(epPos(a), epPos(b)) < 0.05;
}

/** Split a Bézier at several arc lengths of its curve. */
function subdivide(a: Vec2, c: Vec2, b: Vec2, curve: Curve, cuts: number[]): [Vec2, Vec2, Vec2][] {
  const out: [Vec2, Vec2, Vec2][] = [];
  let cur: [Vec2, Vec2, Vec2] = [a, c, b];
  let prevT = 0;
  for (const s of cuts) {
    const tGlobal = curve.tAt(s);
    const tLocal = (tGlobal - prevT) / (1 - prevT);
    const h = splitBezier(cur[0], cur[1], cur[2], tLocal);
    out.push(h.left);
    cur = h.right;
    prevT = tGlobal;
  }
  out.push(cur);
  return out;
}

type Piece = [Vec2, Vec2, Vec2];

/**
 * A road is made of pieces: a long one is cut up, a free-hand one is drawn as a chain of them. Where such a joint
 * lands less than a shortest piece from a road it crosses (or the end of one in its way), the stub between them
 * would get the whole road refused, or within 2 m hide the crossing from the pieces on both sides. So a cut there
 * is left out, as the crossing cuts the road anyway, and a joint of a chain moves onto the crossing. Returns the
 * pieces and what the end of each joins, where that is settled here.
 */
function settleJoints(
  net: Network,
  terrain: Terrain,
  type: RoadTypeId,
  chain: Piece[],
  cutsOf: (curve: Curve) => number[],
): { pieces: Piece[]; ends: (Endpoint | undefined)[] } {
  const near = ROAD_RULES.minLength;
  /** What the road along `curve` crosses or touches within `near` of `s`: a meeting on the level, or a road it only passes. */
  const metNear = (curve: Curve, s: number, cut = false) => {
    const met: { off: number; ep: Endpoint }[] = [];
    const passed: number[] = [];
    const box = curve.bbox(2);
    for (const sid of net.segHash.query(box))
      for (const x of curveCrossings(curve, net.curve(sid))) {
        if (Math.abs(x.sa - s) >= near) continue;
        if (separation(net, terrain, type, sid, x, curve)) passed.push(sid);
        else met.push({ off: x.sa - s, ep: meetingPoint(net, sid, x.sb) });
      }
    for (const n of net.nodesIn(box)) {
      const pr = curve.project(n);
      const room = cut && n.roundabout ? ringEdge(n.roundabout) + RING_ROOM : near;
      if (pr.d > ROAD_RULES.nodeOnPath || Math.abs(pr.s - s) >= room) continue;
      if (goesBy(net, type, n.id, passed)) continue;
      met.push({ off: pr.s - s, ep: { kind: 'node', id: n.id, x: n.x, z: n.z } });
    }
    return { met, passed };
  };
  /** What a joint at `p` joins by itself: never a road it is only passing over or under. */
  const anchorAt = (p: Vec2, passed: number[]): Endpoint => {
    const e = resolveAnchor(net, p);
    const by =
      e.kind === 'node' ? goesBy(net, type, e.id, passed) : e.kind === 'split' && passed.includes(e.seg);
    return by ? { kind: 'new', x: p.x, z: p.z } : e;
  };
  const pieces: Piece[] = [];
  const ends: (Endpoint | undefined)[] = [];
  let next = chain[0]!;
  for (let i = 0; i < chain.length; i++) {
    let piece = next;
    let end: Endpoint | undefined;
    if (i + 1 < chain.length) {
      next = chain[i + 1]!;
      const [before, after] = [new Curve(...piece), new Curve(...next)];
      const [m, n] = [metNear(before, before.length), metNear(after, 0)];
      end = anchorAt(piece[2], [...m.passed, ...n.passed]);
      const to = [...m.met, ...n.met].sort((p, q) => Math.abs(p.off) - Math.abs(q.off))[0];
      if (end.kind === 'new' && to) {
        if (to.off < 0) {
          const h = splitBezier(...piece, before.tAt(before.length + to.off));
          piece = h.left;
          next = stretch([next[2], next[1], next[0]], h.left[2], -to.off).reverse() as Piece;
        } else {
          const h = splitBezier(...next, after.tAt(to.off));
          piece = stretch(piece, h.right[0], to.off);
          next = h.right;
        }
        end = to.ep;
      }
    }
    const curve = new Curve(...piece);
    const cuts: number[] = [];
    for (const s of cutsOf(curve)) {
      const { met, passed } = metNear(curve, s, true);
      const joins = anchorAt(curve.pointAt(s), passed);
      if (joins.kind === 'new' && met.length) continue;
      cuts.push(s);
      ends.push(joins);
    }
    pieces.push(...subdivide(...piece, curve, cuts));
    ends.push(end);
  }
  return { pieces, ends };
}

/** A piece carried on past its end to `to`, `by` metres further along the road, in the shape it had. */
function stretch([a, c, b]: Piece, to: Vec2, by: number): Piece {
  // The old curve's point that becomes the new one's middle.
  const m = bezierPoint(a, c, b, Math.min(1, 0.5 + by / (4 * dist(c, b) || 1)));
  return [a, v2(2 * m.x - (a.x + to.x) / 2, 2 * m.z - (a.z + to.z) / 2), to];
}

/** Where a road too long for one segment is cut: into equal pieces. */
function evenCuts(length: number): number[] {
  const parts = Math.ceil(length / ROAD_RULES.maxSegmentLength);
  const cuts: number[] = [];
  for (let k = 1; k < parts; k++) cuts.push((length * k) / parts);
  return cuts;
}

/**
 * The same with every cut on land, a ramp's length from any water: a bridge is one segment, and has its land
 * on each side in it. Null where the equal cuts do that already. A bridge and its ramps may make a piece longer
 * than the usual most.
 */
function dryCuts(curve: Curve, terrain: Terrain, ramps: number): number[] | null {
  const even = evenCuts(curve.length);
  if (!even.length) return null;
  const step = BRIDGE.step;
  const n = Math.ceil(curve.length / step);
  // How far each sample is from water along the road, both ways.
  const off = new Float64Array(n + 1).fill(Infinity);
  let last = -Infinity;
  for (let i = 0; i <= n; i++) {
    const p = curve.pointAt(Math.min(curve.length, i * step));
    if (terrain.heightAt(p.x, p.z) < SHORE_HEIGHT) last = i;
    off[i] = (i - last) * step;
  }
  last = Infinity;
  for (let i = n; i >= 0; i--) {
    if (off[i] === 0) last = i;
    off[i] = Math.min(off[i]!, (last - i) * step);
  }
  const fits = (s: number) => off[Math.floor(s / step)]! >= ramps && off[Math.ceil(s / step)]! >= ramps;
  if (even.every(fits)) return null;
  /** The place nearest `s` a cut may go, strictly between two others, or null. */
  const nearest = (s: number, a: number, b: number): number | null => {
    let best: number | null = null;
    for (let i = Math.ceil((a + CUT_GAP) / step); i * step <= b - CUT_GAP; i++)
      if (off[i]! >= ramps && (best === null || Math.abs(i * step - s) < Math.abs(best - s))) best = i * step;
    return best;
  };
  const cuts: number[] = [];
  for (const s of even) {
    const at = nearest(s, cuts[cuts.length - 1] ?? 0, curve.length);
    if (at !== null) cuts.push(at);
  }
  // A piece left too long by the move is cut again where there is land for it.
  for (let i = 0; i <= cuts.length; i++) {
    const [a, b] = [cuts[i - 1] ?? 0, cuts[i] ?? curve.length];
    if (b - a <= ROAD_RULES.maxSegmentLength) continue;
    const at = nearest((a + b) / 2, a, b);
    if (at !== null) cuts.splice(i--, 0, at);
  }
  return cuts;
}

/** Cuts made on land are no nearer each other, or the road's ends, than this (m). */
const CUT_GAP = 40;

/**
 * Plan a road along a drawn path. One that is refused as it is usually cut, with a cut in the water or on a
 * bridge's ramps, is tried again with its cuts on land: what was allowed already stays as it was. (Not with
 * `asItWas`: a weekly challenge from before this is replayed by pages that would refuse the road.)
 */
export function planRoad(
  net: Network,
  terrain: Terrain,
  type: RoadTypeId,
  points: Vec2[],
  treasury: number,
  sandbox: boolean,
  /** Given the validated pieces, the ground the earthworks must leave alone (under buildings). */
  keep?: (pieces: PlanPiece[]) => (x: number, z: number) => boolean,
  asItWas = false,
): RoadPlan {
  const long: Curve[] = [];
  const plan = planCut(net, terrain, type, points, treasury, sandbox, keep, asItWas, (c) => {
    if (c.length > ROAD_RULES.maxSegmentLength) long.push(c);
    return evenCuts(c.length);
  });
  if (plan.ok || !long.length || asItWas) return plan;
  const ramps = rampLengthAt(ROAD_TYPES[type].maxGrade);
  const dry = long.map((c) => dryCuts(c, terrain, ramps));
  if (dry.every((cuts) => !cuts)) return plan;
  let k = 0;
  return planCut(net, terrain, type, points, treasury, sandbox, keep, asItWas, (c) =>
    c.length > ROAD_RULES.maxSegmentLength ? (dry[k++] ?? evenCuts(c.length)) : [],
  );
}

function planCut(
  net: Network,
  terrain: Terrain,
  type: RoadTypeId,
  points: Vec2[],
  treasury: number,
  sandbox: boolean,
  keep: ((pieces: PlanPiece[]) => (x: number, z: number) => boolean) | undefined,
  asItWas: boolean,
  /** Where along a piece that is too long for one segment it is cut (m). */
  cutsOf: (curve: Curve) => number[],
): RoadPlan {
  const plan: RoadPlan = {
    ok: true,
    type,
    cost: 0,
    length: 0,
    bridgeLength: 0,
    pieces: [],
    splits: [],
    profiles: [],
    decked: [],
    earth: null,
  };
  const rt = ROAD_TYPES[type];
  if (!rt || !rt.buildable) return fail(plan, 'This road type cannot be built');
  const raw = parsePath(points);
  if (!raw) return fail(plan, 'Invalid road path');

  // 1. Curvature and auto-splitting of long pieces.
  let pieces: Piece[] = [];
  for (const [a, c, b] of raw) {
    const curve = new Curve(a, c, b);
    if (curve.length < 0.5) continue;
    const minR = rt.minRadius ?? ROAD_RULES.minRadius;
    if (curve.maxCurvature() > 1 / minR + 1e-9)
      return fail(
        plan,
        rt.minRadius
          ? `Curve is too tight: ${articled(rt.name)} needs a radius of ${minR} m or more`
          : 'Curve is too tight',
        c,
      );
    if (asItWas) pieces.push(...subdivide(a, c, b, curve, cutsOf(curve)));
    else pieces.push([a, c, b]);
  }
  if (!pieces.length) return fail(plan, 'Road is too short');
  let ends: (Endpoint | undefined)[] = [];
  if (!asItWas) ({ pieces, ends } = settleJoints(net, terrain, type, pieces, cutsOf));
  const rawLength = pieces.reduce((sum, p) => sum + new Curve(p[0], p[1], p[2]).length, 0);
  if (rawLength < ROAD_RULES.minLength) return fail(plan, 'Road is too short', pieces[0]![2]);

  // 2. Resolve anchors (shared between consecutive pieces) to nodes, splits or new points. A road that joins
  // another twice within 3 m (a ring come round to where it left a street) joins it once, as it would there now.
  const joined: Extract<Endpoint, { kind: 'split' }>[] = [];
  const once = (e: Endpoint): Endpoint => {
    if (asItWas || e.kind !== 'split') return e;
    const same = joined.find((o) => o.seg === e.seg && Math.abs(o.s - e.s) < 3);
    if (!same) joined.push(e);
    return same ?? e;
  };
  const anchors: Endpoint[] = [once(resolveAnchor(net, pieces[0]![0]))];
  pieces.forEach((p, i) => anchors.push(once(ends[i] ?? resolveAnchor(net, p[2]))));
  const resolved: { a: Vec2; c: Vec2; b: Vec2; ea: Endpoint; eb: Endpoint }[] = pieces.map((p, i) => {
    const ea = anchors[i]!;
    const eb = anchors[i + 1]!;
    const a = epPos(ea);
    const b = epPos(eb);
    // Keep the control point's offset relative to the chord so snapped endpoints keep the shape.
    const straight = dist(p[1], mid(p[0], p[2])) < 0.01;
    const c = straight
      ? mid(a, b)
      : v2(p[1].x + (a.x - p[0].x + b.x - p[2].x) / 2, p[1].z + (a.z - p[0].z + b.z - p[2].z) / 2);
    return { a, c, b, ea, eb };
  });
  for (const r of resolved) {
    if (sameEndpoint(r.ea, r.eb)) return fail(plan, 'Road is too short', r.a);
  }

  // 3. Crossings with existing roads split both; crossings with itself are rejected.
  const curves = resolved.map((r) => new Curve(r.a, r.c, r.b));
  for (let i = 0; i < curves.length; i++) {
    for (let j = i + 2; j < curves.length; j++) {
      // (One that comes round to where it began only meets itself there.)
      const [start, end] = [resolved[i]!.ea, resolved[j]!.eb];
      const ring = !asItWas && sameEndpoint(start, end);
      const x = curveCrossings(curves[i]!, curves[j]!).filter((q) => !ring || dist(q, epPos(start)) > 0.6);
      if (x.length) return fail(plan, 'Road crosses itself', x[0]);
    }
  }
  const finalPieces: PlanPiece[] = [];
  const splitMap = new Map<string, { seg: number; s: number; x: number; z: number }>();
  const addSplit = (e: Endpoint) => {
    if (e.kind !== 'split') return;
    splitMap.set(`${e.seg}:${e.s.toFixed(3)}`, { seg: e.seg, s: e.s, x: e.x, z: e.z });
  };
  for (let i = 0; i < resolved.length; i++) {
    const r = resolved[i]!;
    const curve = curves[i]!;
    addSplit(r.ea);
    addSplit(r.eb);
    const box = curve.bbox(2);
    const cuts: { s: number; ep: Endpoint }[] = [];
    const over: Crossing[] = [];
    /** Is it cut at `s` already, or for the same junction a little to one side (where it crosses the next arm)? */
    const isCut = (s: number, ep: Endpoint) =>
      cuts.some(
        (c) =>
          Math.abs(c.s - s) < 1 ||
          (!asItWas && c.ep.kind === 'node' && ep.kind === 'node' && c.ep.id === ep.id),
      );
    /** Has the road's end nearest `s` joined segment `sid` there already? */
    const metThere = (s: number, sid: number) =>
      (s < 2 && (asItWas || endsOn(net, r.ea, sid))) ||
      (s > curve.length - 2 && (asItWas || endsOn(net, r.eb, sid)));
    for (const sid of net.segHash.query(box)) {
      const other = net.curve(sid);
      for (const x of curveCrossings(curve, other)) {
        if (metThere(x.sa, sid)) continue;
        const seg = net.segment(sid);
        // Grade separation (M19): the city highway and the regional highway pass over or under what
        // they cross, and anything passes under a viaduct high enough.
        const sep = separation(net, terrain, type, sid, x, curve);
        if (sep) {
          if (typeof sep === 'string') return fail(plan, sep, x);
          over.push(sep);
          continue;
        }
        if (ROAD_TYPES[seg.type].buildable === false)
          return fail(plan, `Can't cross the regional ${isRail(seg.type) ? 'railway' : 'highway'}`, x);
        const ep = once(meetingPoint(net, sid, x.sb));
        // A level crossing (M20) is mid-road, never at a junction.
        if (isRail(type) !== isRail(seg.type) && ep.kind === 'node' && (asItWas || !plainJoint(net, ep.id)))
          return fail(plan, 'A railway crosses roads away from their junctions', x);
        // Crossing angle.
        const ta = curve.tangentAt(x.sa);
        const tb = other.tangentAt(x.sb);
        const ang = angleDiff(angleOf(ta), angleOf(tb));
        // (Railways cross as they branch: at a shallow angle, never a square one.)
        const rails = !asItWas && isRail(type) && isRail(seg.type);
        if (Math.min(ang, Math.PI - ang) < (rails ? ROAD_RULES.mergeAngleDeg : ROAD_RULES.minAngleDeg) * DEG)
          return fail(plan, 'Roads cross at too shallow an angle', x);
        if (!isCut(x.sa, ep)) cuts.push({ s: x.sa, ep });
      }
    }
    // Road ends and junctions lying on the new road join it (closing a grid along the dead ends of
    // several streets makes T-junctions); they only touch it, so the crossing test above misses them.
    for (const n of net.nodesIn(box)) {
      if ((r.ea.kind === 'node' && r.ea.id === n.id) || (r.eb.kind === 'node' && r.eb.id === n.id)) continue;
      const pr = curve.project(n);
      if (pr.d > ROAD_RULES.nodeOnPath || pr.s < 2 || pr.s > curve.length - 2) continue;
      // A highway passes over local junctions in its way (M19).
      if (
        gradeSeparated(type) &&
        net.segmentsAt(n.id).some((sid) => roadClass(net.segment(sid).type) === 'local')
      )
        continue;
      // So does any road at a joint of one it passes over or under: a long highway has them, unseen.
      const passed = over.map((o) => o.seg);
      if (!asItWas && passed.length && goesBy(net, type, n.id, passed)) continue;
      // Railways and roads never join where one ends on the other (M20).
      const there = net.segmentsAt(n.id);
      if (
        there.some((sid) => isRail(net.segment(sid).type) !== isRail(type)) &&
        (asItWas || !plainJoint(net, n.id))
      )
        return fail(
          plan,
          isRail(type)
            ? 'A railway crosses roads away from their junctions and ends'
            : "Roads can't end on a railway",
          v2(n.x, n.z),
        );
      const ep: Endpoint = { kind: 'node', id: n.id, x: n.x, z: n.z };
      if (!isCut(pr.s, ep)) cuts.push({ s: pr.s, ep });
    }
    cuts.sort((p, q) => p.s - q.s);
    for (const c of cuts) addSplit(c.ep);
    const subs = subdivide(
      r.a,
      r.c,
      r.b,
      curve,
      cuts.map((c) => c.s),
    );
    const eps = [r.ea, ...cuts.map((c) => c.ep), r.eb];
    const bounds = [0, ...cuts.map((c) => c.s), curve.length];
    for (let k = 0; k < subs.length; k++) {
      const [a, c, b] = subs[k]!;
      const ea = eps[k]!;
      const eb = eps[k + 1]!;
      // Snap the sub-piece ends exactly onto their endpoints.
      const pa = epPos(ea);
      const pb = epPos(eb);
      const cc = v2(c.x + (pa.x - a.x + pb.x - b.x) / 2, c.z + (pa.z - a.z + pb.z - b.z) / 2);
      const len = new Curve(pa, cc, pb).length;
      const piece: PlanPiece = { a: pa, c: cc, b: pb, ea, eb, length: len };
      // Crossings on this stretch, measured from its start (a Bézier split keeps its shape).
      const mine = over
        .filter((o) => (o.s > bounds[k]! || k === 0) && (o.s < bounds[k + 1]! || k === subs.length - 1))
        .map((o) => ({ ...o, s: o.s - bounds[k]! }));
      if (mine.length) piece.crossings = mine;
      finalPieces.push(piece);
    }
  }
  plan.pieces = finalPieces;
  plan.splits = [...splitMap.values()].sort((p, q) => p.seg - q.seg || q.s - p.s);
  for (const sp of plan.splits)
    if (!ROAD_TYPES[net.segment(sp.seg).type].buildable)
      return fail(
        plan,
        net.segment(sp.seg).type === 'mainline'
          ? 'Railways join the regional railway only where it ends'
          : 'Roads join the regional highway only where it ends',
        v2(sp.x, sp.z),
      );
  // Railways meet roads only at level crossings (M20): a railway and a street or avenue crossing
  // mid-way, both going straight on. They never end on each other.
  const newEnds = new Map<string, number>();
  const endKeyOf = (e: Endpoint) => (e.kind === 'node' ? `n${e.id}` : `p${e.x.toFixed(2)},${e.z.toFixed(2)}`);
  for (const p of finalPieces)
    for (const e of [p.ea, p.eb]) newEnds.set(endKeyOf(e), (newEnds.get(endKeyOf(e)) ?? 0) + 1);
  for (const p of finalPieces)
    for (const e of [p.ea, p.eb]) {
      const existing =
        e.kind === 'node'
          ? net.segmentsAt(e.id).map((sid) => net.segment(sid).type)
          : e.kind === 'split'
            ? [net.segment(e.seg).type]
            : [];
      if (!existing.length || existing.every((t) => isRail(t) === isRail(type))) continue;
      const road = isRail(type) ? existing.find((t) => !isRail(t))! : type;
      const through = newEnds.get(endKeyOf(e)) === 2;
      const crossing =
        levelCrossing(road) &&
        (e.kind === 'split'
          ? through
          : !asItWas && e.kind === 'node' && (through ? plainJoint(net, e.id) : lostArm(net, e.id, type, p)));
      if (!crossing)
        return fail(
          plan,
          isRail(type)
            ? levelCrossing(road)
              ? 'A railway crosses roads but can’t start or end on one'
              : `A railway can’t cross ${articled(ROAD_TYPES[road].name)} on the level: it passes over`
            : "Roads cross railways but can't start or end on one",
          epPos(e),
        );
    }
  // The city highway meets other roads only through ramps, and the regional highway at the
  // interchange where it ends (M19).
  for (const p of finalPieces)
    for (const e of [p.ea, p.eb]) {
      const types =
        e.kind === 'node'
          ? net.segmentsAt(e.id).map((sid) => net.segment(sid).type)
          : e.kind === 'split'
            ? [net.segment(e.seg).type]
            : [];
      types.push(type);
      if (types.includes('highway') || !types.includes('motorway')) continue;
      if (types.some((t) => roadClass(t) === 'local'))
        return fail(
          plan,
          type === 'motorway'
            ? 'The city highway meets other roads only by ramps: pass over this road, or end short of it'
            : 'Join the city highway with a ramp',
          epPos(e),
        );
    }
  // A viaduct or a bridge can only be joined where it's back on the ground (M13; no grade separation yet): not on
  // its ramps, nor at a joint of its own up on the deck.
  const upInTheAir = (sid: number, s: number, at: Vec2): RoadPlan | null => {
    const ground = terrain.heightAt(at.x, at.z);
    const { deck } = net.segment(sid);
    if ((!deck && asItWas) || surfaceAt(net, terrain, sid, s, ground) <= ground + 1) return null;
    return fail(
      plan,
      `Roads can't meet on a ${deck ? 'viaduct' : 'bridge'}: join it where it's back on the ground`,
      v2(at.x, at.z),
    );
  };
  for (const sp of plan.splits) {
    const no = upInTheAir(sp.seg, sp.s, sp);
    if (no) return no;
  }
  if (!asItWas)
    for (const p of finalPieces)
      for (const e of [p.ea, p.eb]) {
        if (e.kind !== 'node') continue;
        for (const sid of net.segmentsAt(e.id)) {
          const no = upInTheAir(sid, net.segment(sid).a === e.id ? 0 : net.curve(sid).length, e);
          if (no) return no;
        }
      }

  // 4. Validation.
  const hwNew = roadHalfWidth(type);
  const endKey = (e: Endpoint) => (e.kind === 'node' ? `n${e.id}` : `p${e.x.toFixed(2)},${e.z.toFixed(2)}`);
  /** Graded heights at the ends of pieces checked so far, for the pieces that follow them. */
  const endHeights = new Map<string, number>();
  // Pieces of one stroke, split at new points to keep segments short, are graded as one: a crossing's
  // height limit reaches across the joins, so the climb to a bridge can start in the piece before,
  // and a deck may run over a join (M20).
  const chainId: number[] = [];
  const chainOff: number[] = [];
  finalPieces.forEach((p, i) => {
    const prev = finalPieces[i - 1];
    const joined = !!prev && prev.eb.kind === 'new' && sameEndpoint(prev.eb, p.ea);
    chainId[i] = joined ? chainId[i - 1]! : i;
    chainOff[i] = joined ? chainOff[i - 1]! + prev.length : 0;
  });
  const passesFor = (i: number): Crossing[] => {
    const out: Crossing[] = [];
    finalPieces.forEach((q, j) => {
      if (chainId[j] !== chainId[i]) return;
      for (const c of q.crossings ?? [])
        out.push(j === i ? c : { ...c, s: c.s + chainOff[j]! - chainOff[i]! });
    });
    return out;
  };
  const heightAt = (x: number, z: number) => terrain.heightAt(x, z);
  /** Does the stroke run on into piece `i` across water? Its bridge starts on the ground as it is. */
  const bridgeOn = (i: number, from: number): boolean => {
    const q = finalPieces[i];
    if (asItWas || !q || chainId[i] !== chainId[from]) return false;
    return !!deckProfile(new Curve(q.a, q.c, q.b, 4), heightAt, rt.maxGrade);
  };
  for (let pi = 0; pi < finalPieces.length; pi++) {
    const p = finalPieces[pi]!;
    const joins: [boolean, boolean] = [
      pi > 0 && chainId[pi - 1] === chainId[pi],
      pi + 1 < finalPieces.length && chainId[pi + 1] === chainId[pi],
    ];
    if (p.length < ROAD_RULES.minLength)
      return fail(plan, 'Too close to another road or junction', mid(p.a, p.b));
    // Roundabouts (M19): a road may join the ring's junction, from far enough out, but not cut
    // across the ring.
    const pc = new Curve(p.a, p.c, p.b);
    const reach = JUNCTION.maxRadius + JUNCTION.ringWidth + hwNew + 8;
    for (const n of net.nodesIn(pc.bbox(reach))) {
      if (!n.roundabout) continue;
      const outer = ringEdge(n.roundabout);
      const joins = (p.ea.kind === 'node' && p.ea.id === n.id) || (p.eb.kind === 'node' && p.eb.id === n.id);
      if (joins) {
        if (p.length < outer + RING_ROOM)
          return fail(plan, 'Too short to meet the roundabout', mid(p.a, p.b));
      } else if (pc.project(n).d < outer + hwNew)
        return fail(plan, 'A roundabout is in the way', v2(n.x, n.z));
    }
    if (p.ea.kind === 'node' && p.eb.kind === 'node') {
      // Already directly connected by a similar road?
      for (const sid of net.segmentsAt(p.ea.id)) {
        const s = net.segment(sid);
        if ((s.a === p.ea.id && s.b === p.eb.id) || (s.b === p.ea.id && s.a === p.eb.id)) {
          if (dist(v2(s.cx, s.cz), p.c) < 6) return fail(plan, 'A road already exists here', mid(p.a, p.b));
        }
      }
    }
    const curve = new Curve(p.a, p.c, p.b, 4);
    for (let i = 0; i < curve.xs.length; i++) {
      const x = curve.xs[i]!;
      const z = curve.zs[i]!;
      if (x < 4 || z < 4 || x > MAP_SIZE - 4 || z > MAP_SIZE - 4)
        return fail(plan, 'Outside the city limits', v2(x, z));
    }
    const deck = deckProfile(curve, (x, z) => terrain.heightAt(x, z), rt.maxGrade);
    if (deck) {
      // Across water: a bridge with ramps; the land either side is checked the old way (M6).
      const at = firstWet(curve, terrain);
      // (Let go a little past the shore, it was told what a bridge needs. A piece of a longer road may end there.)
      const drowned = [points[0]!, points[points.length - 1]!].some(
        (q) => terrain.heightAt(q.x, q.z) < SHORE_HEIGHT,
      );
      if (drowned)
        return fail(
          plan,
          'It ends in the water: stop at the shore, or go right across to the other side',
          at,
        );
      if (type === 'dirt') return fail(plan, "Dirt roads can't cross water: use a street or wider", at);
      if (deck.longestSpan > BRIDGE.maxSpan)
        return fail(plan, `Too far for a bridge (${BRIDGE.maxSpan} m at most)`, at);
      const ramps = rampLengthAt(rt.maxGrade);
      if (Math.min(deck.landA, deck.landB) < ramps - BRIDGE.step)
        return fail(
          plan,
          `A bridge needs about ${Math.round(ramps)} m of land on each side of the water for its ramps`,
          at,
        );
      for (const o of p.crossings ?? []) {
        const h = deckAt(deck, o.s);
        if (o.min !== undefined ? h < o.min : h > o.max!)
          return fail(plan, "Can't pass over or under another road on a bridge here", pc.pointAt(o.s));
      }
      plan.bridgeLength += deck.overWater;
      const heights: number[] = [];
      for (let i = 0; i < curve.xs.length; i++) heights.push(deckAt(deck, curve.cum[i]!));
      const win = Math.max(1, Math.round(ROAD_RULES.gradeWindow / 4));
      for (let i = 0; i + win < heights.length; i++) {
        const run = curve.cum[i + win]! - curve.cum[i]!;
        // (With the slack an upgrade has: the ramps of most types climb at just their limit, and round past it.)
        if (run > 0 && Math.abs(heights[i + win]! - heights[i]!) / run > rt.maxGrade * (asItWas ? 1 : 1.02))
          return fail(
            plan,
            'Too steep beside the bridge: bring it in over flatter banks',
            v2(curve.xs[i]!, curve.zs[i]!),
          );
      }
      plan.profiles.push(null);
      continue;
    }
    // On dry land: a graded profile, cut and filled (M13). Ends that join an existing road, or an
    // earlier piece of this one, are pinned to its height, and those that run on into a bridge to the ground it
    // starts from; a new dead end is free.
    const pin = (e: Endpoint, beside: number): number | null => {
      if (e.kind === 'new' && !bridgeOn(beside, pi)) return endHeights.get(endKey(e)) ?? null;
      return terrain.heightAt(e.x, e.z);
    };
    const prof = gradeProfile(
      curve,
      (x, z) => terrain.heightAt(x, z),
      type,
      pin(p.ea, pi - 1),
      pin(p.eb, pi + 1),
      passesFor(pi),
      joins,
    );
    const pointAt = (i: number) => curve.pointAt(prof.s[i]!);
    if (prof.fail) {
      plan.profiles.push(prof);
      return fail(plan, prof.fail.reason, pointAt(prof.fail.at));
    }
    if (prof.raisedLength > 0) {
      const first = prof.raised.indexOf(1);
      if (type === 'dirt')
        return fail(
          plan,
          `Dirt roads can't go on a viaduct: a ${Math.round(prof.maxFill)} m embankment is too tall`,
          pointAt(first),
        );
      const endAt =
        prof.raised[0] && !joins[0]
          ? 0
          : prof.raised[prof.raised.length - 1] && !joins[1]
            ? prof.raised.length - 1
            : -1;
      if (endAt >= 0)
        return fail(
          plan,
          `Too steep to end here: it would stand on a ${Math.round(prof.h[endAt]! - prof.ground[endAt]!)} m embankment (${GRADING.maxFill} m at most; the ground falls ${percent(prof.groundGrade)} and ${articled(ROAD_TYPES[type].name)} can climb ${percent(rt.maxGrade)}). Carry it on across the valley, or wind down the slope`,
          pointAt(endAt),
        );
      if (prof.raisedLength > BRIDGE.maxSpan)
        return fail(plan, `Too long for a viaduct (${BRIDGE.maxSpan} m at most)`, pointAt(first));
      plan.bridgeLength += prof.raisedLength;
    }
    endHeights.set(endKey(p.eb), prof.h[prof.h.length - 1]!);
    if (!endHeights.has(endKey(p.ea))) endHeights.set(endKey(p.ea), prof.h[0]!);
    plan.profiles.push(prof);
  }

  /** Is piece `i` up on a viaduct within a height sample of its start (or its end)? */
  const raisedBy = (i: number, end: boolean): boolean => {
    const raised = plan.profiles[i]?.raised;
    // (One more than its length: the last two may stand all but on each other.)
    const n = HEIGHT_STEP / GRADING.step + 2;
    return !!raised && (end ? raised.slice(-n) : raised.slice(0, n)).includes(1);
  };
  plan.decked = plan.profiles.map(
    (prof, i) =>
      !!prof &&
      (prof.raisedLength > 0 ||
        (!asItWas &&
          ((chainId[i - 1] === chainId[i] && raisedBy(i - 1, true)) ||
            (chainId[i + 1] === chainId[i] && raisedBy(i + 1, false))))),
  );

  // Angles at every endpoint, counting existing roads, split halves and new pieces.
  const endpointDirs = new Map<
    string,
    { dirs: number[]; newDirs: number[]; hw: number[]; types: RoadTypeId[]; pos: Vec2 }
  >();
  const keyOf = (e: Endpoint) => (e.kind === 'node' ? `n${e.id}` : `p${e.x.toFixed(2)},${e.z.toFixed(2)}`);
  const entry = (e: Endpoint) => {
    const k = keyOf(e);
    let v = endpointDirs.get(k);
    if (!v) {
      v = { dirs: [], newDirs: [], hw: [], types: [], pos: epPos(e) };
      if (e.kind === 'node') {
        for (const sid of net.segmentsAt(e.id)) {
          v.dirs.push(angleOf(net.directionAt(sid, e.id)));
          v.hw.push(net.halfWidth(sid));
          v.types.push(net.segment(sid).type);
        }
      } else if (e.kind === 'split') {
        const t = net.curve(e.seg).tangentAt(e.s);
        v.dirs.push(angleOf(t), angleOf(v2(-t.x, -t.z)));
        v.hw.push(net.halfWidth(e.seg), net.halfWidth(e.seg));
        v.types.push(net.segment(e.seg).type, net.segment(e.seg).type);
      }
      endpointDirs.set(k, v);
    }
    return v;
  };
  for (const p of finalPieces) {
    const da = v2(p.c.x - p.a.x, p.c.z - p.a.z);
    const db = v2(p.c.x - p.b.x, p.c.z - p.b.z);
    entry(p.ea).newDirs.push(angleOf(dist(p.c, p.a) > 0.01 ? da : v2(p.b.x - p.a.x, p.b.z - p.a.z)));
    entry(p.eb).newDirs.push(angleOf(dist(p.c, p.b) > 0.01 ? db : v2(p.a.x - p.b.x, p.a.z - p.b.z)));
  }
  const skipAt = new Map<string, number>();
  // Ramps slip onto and off the city highway at a shallow angle (M19); other roads meet squarer.
  // So do railways where one track branches off another (M20).
  const merging = (t: RoadTypeId, u: RoadTypeId) =>
    (isRail(t) && isRail(u)) ||
    (t === 'ramp' && roadClass(u) !== 'local' && !isRail(u)) ||
    (u === 'ramp' && roadClass(t) !== 'local' && !isRail(t));
  for (const [k, v] of endpointDirs) {
    const all = [...v.dirs, ...v.newDirs];
    const types = [...v.types, ...v.newDirs.map(() => type)];
    let minAng = Math.PI;
    let limit = ROAD_RULES.minAngleDeg * DEG;
    for (let i = 0; i < v.newDirs.length; i++) {
      for (let j = 0; j < all.length; j++) {
        if (j === v.dirs.length + i) continue;
        const d = angleDiff(v.newDirs[i]!, all[j]!);
        const need = (merging(type, types[j]!) ? ROAD_RULES.mergeAngleDeg : ROAD_RULES.minAngleDeg) * DEG;
        if (all.length > 1 && d < need) return fail(plan, 'Roads meet at too sharp an angle', v.pos);
        // Track runs straight on through a join or branches off at a shallow angle, never kinks (M20).
        if (isRail(type) && isRail(types[j]!) && d > 25 * DEG && d < 155 * DEG)
          return fail(
            plan,
            v.dirs.length > 1 && v.newDirs.length > 1
              ? 'Railways cross each other only at a shallow angle (25° at most)'
              : 'A railway can’t turn a corner: curve it round, or branch off at a shallow angle',
            v.pos,
          );
        if (d < minAng) {
          minAng = d;
          limit = need;
        }
      }
    }
    const maxHw = Math.max(hwNew, ...v.hw);
    const effective = Math.min(Math.PI / 2, Math.max(minAng, limit));
    const cap = type === 'ramp' || v.types.includes('ramp') || isRail(type) ? 200 : 80;
    skipAt.set(
      k,
      all.length > 1 ? Math.min(cap, (hwNew + maxHw + ROAD_RULES.clearance) / DMath.sin(effective) + 2) : 0,
    );
  }

  // Clearance from unconnected roads (existing and other new pieces).
  const pieceCurves = finalPieces.map((p) => new Curve(p.a, p.c, p.b, 2));
  // A second road between two junctions of one: near its ends it may come close, and a short one is all ends, so
  // its middle has to stand clear.
  if (!asItWas)
    finalPieces.forEach((p, i) => {
      const middle = pieceCurves[i]!.pointAt(p.length / 2);
      for (const sid of net.segHash.queryPoint(middle.x, middle.z, hwNew + 16))
        if (
          plan.ok &&
          endsOn(net, p.ea, sid) &&
          endsOn(net, p.eb, sid) &&
          !merging(type, net.segment(sid).type) &&
          net.curve(sid).project(middle).d < hwNew + net.halfWidth(sid)
        )
          fail(plan, 'Too close to another road', middle);
    });
  if (!plan.ok) return plan;
  for (let i = 0; i < finalPieces.length; i++) {
    const p = finalPieces[i]!;
    const curve = pieceCurves[i]!;
    const skipA = skipAt.get(keyOf(p.ea)) ?? 0;
    const skipB = skipAt.get(keyOf(p.eb)) ?? 0;
    // The roads already there may come close only at a real junction: a joint of the stroke itself is none, and
    // the junction beyond it is as near on this side of it.
    const own = asItWas ? [i] : finalPieces.map((_, j) => j).filter((j) => chainId[j] === chainId[i]);
    const before = asItWas ? 0 : chainOff[i]!;
    const whole = asItWas ? curve.length : own.reduce((n, j) => n + pieceCurves[j]!.length, 0);
    const from = finalPieces[own[0]!]!.ea;
    const to = finalPieces[own[own.length - 1]!]!.eb;
    const clearA = skipAt.get(keyOf(from)) ?? 0;
    const clearB = skipAt.get(keyOf(to)) ?? 0;
    const splitSegs = new Set(plan.splits.map((s) => s.seg));
    // A ramp slipping off the city highway runs close beside it for a while (M19).
    const mergesAt = (e: Endpoint): Set<number> => {
      const segs = e.kind === 'node' ? net.segmentsAt(e.id) : e.kind === 'split' ? [e.seg] : [];
      return new Set(segs.filter((sid) => merging(type, net.segment(sid).type)));
    };
    // Roads passed over or under just past a joint are as near on this side of it.
    const passes = asItWas ? (p.crossings ?? []) : passesFor(i);
    const mergeA = mergesAt(from);
    const mergeB = mergesAt(to);
    for (let k = 0; k < curve.xs.length; k++) {
      const s = curve.cum[k]!;
      const pt = v2(curve.xs[k]!, curve.zs[k]!);
      const along = before + s;
      const clear = along >= clearA && along <= whole - clearB;
      for (const sid of clear ? net.segHash.queryPoint(pt.x, pt.z, hwNew + 16 + ROAD_RULES.clearance) : []) {
        const need = hwNew + net.halfWidth(sid) + ROAD_RULES.clearance;
        const d = net.curve(sid).project(pt).d;
        if (d < need) {
          // Samples near a crossing with this segment are expected to be close.
          if (splitSegs.has(sid) && d < 0.5) continue;
          // So are those passing over or under it, or the road it runs on into (M19), and a ramp beside the road it merges with.
          if (
            passes.some(
              (o) => Math.abs(s - o.s) < o.skip && (o.seg === sid || (!asItWas && runsOn(net, o.seg, sid))),
            )
          )
            continue;
          if ((mergeA.has(sid) && along < 200) || (mergeB.has(sid) && along > whole - 200)) continue;
          return fail(plan, 'Too close to another road', pt);
        }
      }
      if (s < skipA || s > curve.length - skipB) continue;
      for (let j = 0; j < finalPieces.length; j++) {
        if (j === i) continue;
        const q = finalPieces[j]!;
        if (
          sameEndpoint(q.ea, p.ea) ||
          sameEndpoint(q.eb, p.ea) ||
          sameEndpoint(q.ea, p.eb) ||
          sameEndpoint(q.eb, p.eb)
        )
          continue;
        if (pieceCurves[j]!.project(pt).d < hwNew * 2 + ROAD_RULES.clearance)
          return fail(plan, 'Road overlaps itself', pt);
      }
    }
  }

  plan.length = finalPieces.reduce((s, p) => s + p.length, 0);
  const earthPieces: EarthPiece[] = [];
  finalPieces.forEach((p, i) => {
    const prof = plan.profiles[i];
    if (prof)
      earthPieces.push({
        curve: new Curve(p.a, p.c, p.b, 4),
        type,
        prof,
        // (The ground past a joint with a bridge is the bridge's own.)
        joined: [p.ea.kind !== 'new' || bridgeOn(i - 1, i), p.eb.kind !== 'new' || bridgeOn(i + 1, i)],
      });
  });
  plan.earth = planEarthworks(terrain, net, earthPieces, keep?.(finalPieces), undefined, asItWas);
  plan.cost =
    Math.round(
      plan.length * rt.costPerMetre + plan.bridgeLength * rt.costPerMetre * (BRIDGE.costFactor - 1),
    ) + plan.earth.cost;
  if (!sandbox && plan.cost > treasury) return fail(plan, 'Not enough money', finalPieces[0]!.b);
  return plan;
}

export interface SplitRecord {
  original: {
    id: number;
    a: number;
    b: number;
    cx: number;
    cz: number;
    type: RoadTypeId;
    name?: string;
    left: number;
    right: number;
    layouts: { left?: [number, number]; right?: [number, number] };
    deck?: number[];
  };
  node: number;
  first: number;
  second: number;
}

export interface RoadApplyResult {
  segments: number[];
  nodes: number[];
  splits: SplitRecord[];
}

/**
 * Perform a valid plan. The caller handles money, trees and undo bookkeeping; `earthworks` runs
 * once the roads exist and before zone cells are rechecked, and returns the ground it changed.
 */
export function applyRoadPlan(
  net: Network,
  plan: RoadPlan,
  earthworks?: () => { minX: number; minZ: number; maxX: number; maxZ: number } | null,
): RoadApplyResult {
  const result: RoadApplyResult = { segments: [], nodes: [], splits: [] };
  const splitNode = new Map<string, number>();
  // Group splits by segment and split from the far end so earlier arc lengths stay valid.
  const bySeg = new Map<number, { s: number; x: number; z: number }[]>();
  for (const s of plan.splits) {
    const list = bySeg.get(s.seg) ?? [];
    list.push(s);
    bySeg.set(s.seg, list);
  }
  for (const [segId, list] of [...bySeg.entries()].sort((a, b) => a[0] - b[0])) {
    list.sort((a, b) => b.s - a.s);
    let cur = segId;
    for (const sp of list) {
      const seg = net.segment(cur);
      const blockLayout = (bid: number): [number, number] | undefined => {
        const b = bid ? net.st.blocks.get(bid) : undefined;
        return b ? [b.s0, b.cols] : undefined;
      };
      const original = {
        id: seg.id,
        a: seg.a,
        b: seg.b,
        cx: seg.cx,
        cz: seg.cz,
        type: seg.type,
        ...(seg.name ? { name: seg.name } : {}),
        left: seg.left,
        right: seg.right,
        layouts: { left: blockLayout(seg.left), right: blockLayout(seg.right) },
        ...(seg.deck ? { deck: seg.deck.slice() } : {}),
        ...(seg.oneway ? { oneway: seg.oneway } : {}),
        ...(seg.tram ? { tram: true as const } : {}),
        ...(seg.high ? { high: seg.high } : {}),
      };
      const r = net.splitSegment(cur, sp.s);
      result.splits.push({ original, node: r.node.id, first: r.first.id, second: r.second.id });
      result.nodes.push(r.node.id);
      splitNode.set(`${segId}:${sp.s.toFixed(3)}`, r.node.id);
      cur = r.first.id;
    }
  }
  const newNodes: { x: number; z: number; id: number }[] = [];
  const nodeFor = (e: Endpoint): number => {
    if (e.kind === 'node') return e.id;
    if (e.kind === 'split') return splitNode.get(`${e.seg}:${e.s.toFixed(3)}`)!;
    const found = newNodes.find((n) => Math.abs(n.x - e.x) < 0.05 && Math.abs(n.z - e.z) < 0.05);
    if (found) return found.id;
    const n = net.createNode(e.x, e.z);
    newNodes.push({ x: e.x, z: e.z, id: n.id });
    result.nodes.push(n.id);
    return n.id;
  };
  plan.pieces.forEach((p, i) => {
    const a = nodeFor(p.ea);
    const b = nodeFor(p.eb);
    const na = net.node(a);
    const nb = net.node(b);
    // Keep the control point consistent with the exact node positions.
    const c = v2(p.c.x + (na.x - p.a.x + nb.x - p.b.x) / 2, p.c.z + (na.z - p.a.z + nb.z - p.b.z) / 2);
    const seg = net.createSegment(a, b, c, plan.type);
    // One-way roads run the way they were drawn (M19).
    if (plan.oneway || ROAD_TYPES[plan.type].oneWay) seg.oneway = 1;
    // A viaduct over dry ground keeps its graded heights (M13).
    const prof = plan.profiles[i];
    if (prof && plan.decked[i]) seg.deck = Array.from(prof.h, (h) => Math.round(h * 100) / 100);
    result.segments.push(seg.id);
  });
  const earthBox = earthworks?.() ?? null;
  // Zone validity around everything that changed.
  const affected = [...result.segments, ...result.splits.flatMap((s) => [s.first, s.second])].filter((id) =>
    net.st.segments.has(id),
  );
  if (affected.length) {
    let box = net.segmentInfluenceBox(affected[0]!);
    for (const id of affected.slice(1)) {
      const b = net.segmentInfluenceBox(id);
      box = {
        minX: Math.min(box.minX, b.minX),
        minZ: Math.min(box.minZ, b.minZ),
        maxX: Math.max(box.maxX, b.maxX),
        maxZ: Math.max(box.maxZ, b.maxZ),
      };
    }
    if (earthBox)
      box = {
        minX: Math.min(box.minX, earthBox.minX),
        minZ: Math.min(box.minZ, earthBox.minZ),
        maxX: Math.max(box.maxX, earthBox.maxX),
        maxZ: Math.max(box.maxZ, earthBox.maxZ),
      };
    net.revalidate(box);
  }
  return result;
}

function firstWet(curve: Curve, terrain: Terrain): Vec2 {
  for (let i = 0; i < curve.xs.length; i++)
    if (terrain.heightAt(curve.xs[i]!, curve.zs[i]!) < SHORE_HEIGHT) return v2(curve.xs[i]!, curve.zs[i]!);
  return v2(curve.xs[0]!, curve.zs[0]!);
}

/** Is junction `n` a level crossing with one arm bulldozed, and `p` that arm again, straight on from the other? */
function lostArm(net: Network, n: number, type: RoadTypeId, p: PlanPiece): boolean {
  const at = net.segmentsAt(n);
  const mine = at.filter((sid) => isRail(net.segment(sid).type) === isRail(type));
  const others = at.filter((sid) => !mine.includes(sid));
  if (mine.length !== 1 || !plainJoint(net, n, others)) return false;
  const end = p.ea.kind === 'node' && p.ea.id === n ? p.a : p.b;
  const to = v2(p.c.x - end.x, p.c.z - end.z);
  return angleDiff(angleOf(to), angleOf(net.directionAt(mine[0]!, n))) > 155 * DEG;
}

function articled(name: string): string {
  return /^[aeiou]/i.test(name) ? `an ${name.toLowerCase()}` : `a ${name.toLowerCase()}`;
}

/** The height of a road that is there, over `ground`: its viaduct deck, its bridge over water, or the ground itself. */
function surfaceAt(net: Network, terrain: Terrain, sid: number, s: number, ground: number): number {
  const seg = net.segment(sid);
  if (seg.deck) return profileAt({ step: GRADING.step, h: seg.deck }, s);
  const bridge = deckProfile(
    net.curve(sid),
    (px, pz) => terrain.heightAt(px, pz),
    ROAD_TYPES[seg.type].maxGrade,
  );
  return bridge ? Math.max(ground, deckAt(bridge, s)) : ground;
}

/**
 * How a new road of `type` crossing segment `sid` at `x` avoids meeting it (M19): over it on a deck
 * when either is a highway, under it when it's a viaduct high enough, or null for an ordinary
 * junction. A string is a reason it can't cross there at all.
 */
function separation(
  net: Network,
  terrain: Terrain,
  type: RoadTypeId,
  sid: number,
  x: { sa: number; sb: number; x: number; z: number },
  curve: Curve,
): Crossing | string | null {
  const seg = net.segment(sid);
  const other = net.curve(sid);
  const ground = terrain.heightAt(x.x, x.z);
  const surface = surfaceAt(net, terrain, sid, x.sb, ground);
  const under = surface - Math.max(ground, SHORE_HEIGHT) >= GRADE_SEP.clearance;
  if (!under) {
    // Railways (M20) cross streets, avenues and dirt roads on the level and other railways at a
    // junction; anything bigger passes over or under.
    const rails = Number(isRail(type)) + Number(isRail(seg.type));
    if (rails === 2) return null;
    if (rails === 1) {
      if (levelCrossing(isRail(type) ? seg.type : type)) return null;
    } else if (!gradeSeparated(type) && !gradeSeparated(seg.type)) return null;
  }
  const ta = curve.tangentAt(x.sa);
  const tb = other.tangentAt(x.sb);
  const ang = angleDiff(angleOf(ta), angleOf(tb));
  const sin = DMath.sin(Math.min(ang, Math.PI - ang));
  if (sin < DMath.sin(ROAD_RULES.minAngleDeg * DEG)) return 'Roads cross at too shallow an angle';
  const hwOther = net.halfWidth(sid);
  const half = (hwOther + GRADING.shoulder + GRADE_SEP.margin) / sin;
  const skip = (roadHalfWidth(type) + hwOther + ROAD_RULES.clearance) / sin + 2;
  if (under) return { seg: sid, over: false, s: x.sa, half, max: surface - GRADE_SEP.clearance, skip };
  return { seg: sid, over: true, s: x.sa, half, min: surface + GRADE_SEP.clearance, skip };
}
