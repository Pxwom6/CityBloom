import type { ClientWorld } from '../client/world';
import { JUNCTION } from '../data/balance';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Leg } from '../sim/systems/graph';
import { alongKerbs, keepsToKerbs, KERB_TURN, roundBend } from './roadMesh';
import { armKey, type RoadShape } from './roadShape';
import { ROAD_STYLES } from './roadStyle';

/** Metres from the middle of a road to where people walk on its pavement. */
export function footOffset(world: ClientWorld, seg: number): number {
  const rt = ROAD_TYPES[world.netState.segments.get(seg)!.type];
  return rt.width / 2 + Math.max(0.8, rt.sidewalk * 0.5);
}

/** About how far past the kerb that is. */
const PAST_KERB = 1.2;

/** How someone gets from one street's pavement to the next's (`Footways.round`). */
export interface Way {
  /** Metres before the end of the street where they leave it, and into the next where they join it. */
  cut: number;
  lead: number;
  /** The side of the next street they come out on (+1 the right-hand pavement). */
  side: 1 | -1;
  /** Points to walk through (x, z pairs), and for the stretch up to each the road it crosses (`armKey`) or -1. */
  pts: number[];
  over: number[];
}

interface Arm {
  seg: number;
  /** Does the road's far end (b) stand here? */
  atB: boolean;
  /** Which way it leaves the junction. */
  dx: number;
  dz: number;
  angle: number;
  /** Middle of the road to its pavement, and middle of the junction to where people cross it. */
  off: number;
  foot: number;
  /** Middle of the road to the back of its pavement. */
  back: number;
  /** Middle of the junction to where its kerbs end and the corners' begin. */
  edge: number;
  most: number;
  /** Too short to cross clear of the junction (`NodeInfo.tight`). */
  tight: boolean;
}

/**
 * The pavements round a junction: people turn at the corner, along the pavement, and cross a road where
 * its crossing is (the zebra, or the junction's edge), never through the middle. Where a street turns
 * away from the side they are on, they come out on whichever pavement takes the fewest roads to cross.
 */
export class Footways {
  constructor(
    private world: ClientWorld,
    private shape: RoadShape,
  ) {}

  private arms(node: number): Arm[] {
    const net = this.world.net;
    const info = this.shape.node(node);
    const out: Arm[] = [];
    for (const seg of net.segmentsAt(node)) {
      const s = this.world.netState.segments.get(seg);
      if (!s || isRail(s.type)) continue;
      const d = net.directionAt(seg, node);
      const { length } = net.curve(seg);
      const edge = info.edge.get(seg) ?? 0;
      const other = this.shape.node(s.a === node ? s.b : s.a).edge.get(seg) ?? 0;
      out.push({
        seg,
        atB: s.b === node,
        dx: d.x,
        dz: d.z,
        angle: Math.atan2(d.z, d.x),
        off: footOffset(this.world, seg),
        foot: info.foot.get(seg) ?? 0,
        back: ROAD_STYLES[s.type].totalHalf,
        edge,
        // As far along as its kerbs end, on a short road, and never past the end of those at its other end.
        most: Math.max(edge, Math.min(length * 0.45, length - other)),
        tight: info.tight.has(seg),
      });
    }
    return out.sort((a, b) => a.angle - b.angle);
  }

  /** The way from the end of leg `a`, walked on side `side`, into leg `b`; null if they don't meet. */
  round(a: Leg, b: Leg, side: 1 | -1): Way | null {
    const node = this.shape.endNode(a);
    const n = this.world.netState.nodes.get(node);
    if (node < 0 || !n || node !== this.shape.startNode(b)) return null;
    const arms = this.arms(node);
    const count = arms.length;
    const from = arms.findIndex((x) => x.seg === a.seg);
    const to = arms.findIndex((x) => x.seg === b.seg);
    if (from < 0 || to < 0 || count < 2) return null;
    // Corner i lies between arm i and the next one round. Coming in with the pavement on the right is
    // the corner before the arm, going out on the right the corner after it.
    const start = side > 0 ? (from + count - 1) % count : from;
    let best = { steps: Infinity, dir: 1, side: side as 1 | -1 };
    let least = Infinity;
    for (const s of [side, -side as 1 | -1]) {
      const end = s > 0 ? to : (to + count - 1) % count;
      for (const dir of [1, -1]) {
        const steps = ((((end - start) * dir) % count) + count) % count;
        let cost = steps;
        for (let k = 0, i = start; k < steps; k++, i = (i + dir + count) % count)
          if (arms[dir > 0 ? (i + 1) % count : i]!.tight) cost += count;
        if (cost < least) {
          least = cost;
          best = { steps, dir, side: s };
        }
      }
    }
    const pts: number[] = [];
    const over: number[] = [];
    const go = (x: number, z: number, road = -1) => {
      pts.push(x, z);
      over.push(road);
    };
    let i = start;
    // They come to a corner by one of its two arms (the one it starts from, or the next round) and
    // leave it by one: straight round it, or back to the arm they are to cross.
    let byNext = side > 0;
    let cut = 0;
    let lead = 0;
    for (let k = 0; ; k++) {
      const last = k === best.steps;
      const toNext = last ? best.side < 0 : best.dir > 0;
      const c = this.corner(arms, i, n.x, n.z, n.roundabout ?? 0);
      const pts2 = byNext ? c.pts.slice().reverse() : c.pts;
      // (Off one road's crossing and on along that same road, they don't come round the corner at all.)
      if (byNext !== toNext) for (const p of pts2) go(p[0], p[1]);
      const by = arms[byNext ? (i + 1) % count : i]!;
      if (k === 0) cut = byNext === toNext ? by.foot : byNext ? c.last : c.first;
      if (last) {
        lead = byNext === toNext ? by.foot : toNext ? c.last : c.first;
        break;
      }
      // Along to the crossing, and over the road.
      const arm = arms[best.dir > 0 ? (i + 1) % count : i]!;
      const px = -arm.dz * arm.off * best.dir;
      const pz = arm.dx * arm.off * best.dir;
      const mx = n.x + arm.dx * arm.foot;
      const mz = n.z + arm.dz * arm.foot;
      go(mx - px, mz - pz);
      go(mx + px, mz + pz, armKey(arm.seg, arm.atB));
      i = (i + best.dir + count) % count;
      byNext = best.dir < 0;
    }
    const clamp = (v: number, arm: Arm) => Math.max(0, Math.min(arm.most, v));
    const out = clamp(lead, arms[to]!);
    // (Round the outside of a bend the corner lies before the next street starts.)
    const p = { x: 0, y: 0, z: 0 };
    this.shape.legPoint(b, out, arms[to]!.off * best.side, p);
    go(p.x, p.z);
    return { cut: clamp(cut, arms[from]!), lead: out, side: best.side, pts, over };
  }

  /**
   * The pavement round corner `i`, from its arm to the next one round: its points, and how far out along
   * each of the two it lies.
   */
  private corner(
    arms: Arm[],
    i: number,
    cx: number,
    cz: number,
    ring: number,
  ): { pts: [number, number][]; first: number; last: number } {
    const count = arms.length;
    const a = arms[i]!;
    const b = arms[(i + 1) % count]!;
    if (ring) {
      // Round the outside of a roundabout on its footway.
      const R = ring + JUNCTION.ringWidth / 2 + 1.2;
      const turn = (x: Arm, s: number) => x.angle + s * Math.asin(Math.min(0.95, x.off / R));
      const a0 = turn(a, 1);
      let span = turn(b, -1) - a0;
      while (span < 0) span += Math.PI * 2;
      const n = Math.max(1, Math.ceil((span * R) / 2.5));
      const pts: [number, number][] = [];
      for (let k = 0; k <= n; k++) {
        const t = a0 + (span * k) / n;
        pts.push([cx + Math.cos(t) * R, cz + Math.sin(t) * R]);
      }
      const reach = (x: Arm) => Math.sqrt(Math.max(0, R * R - x.off * x.off));
      return { pts, first: reach(a), last: reach(b) };
    }
    // Where the two pavements' lines cross.
    const cross = a.dx * b.dz - a.dz * b.dx;
    const ax = -a.dz * a.off;
    const az = a.dx * a.off;
    const bx = b.dz * b.off;
    const bz = -b.dx * b.off;
    let u = 0;
    let w = 0;
    if (Math.abs(cross) > 0.2) {
      const ex = bx - ax;
      const ez = bz - az;
      u = Math.max(-1.6 * a.off, Math.min(a.most, (ex * b.dz - ez * b.dx) / cross));
      w = Math.max(-1.6 * b.off, Math.min(b.most, (ex * a.dz - ez * a.dx) / cross));
    }
    // The pavement keeps to the roads' edges from the end of one road's to the start of the next's, and goes
    // round the outside of a bend (`roundCorner` in render/roadMesh.ts).
    u = Math.max(u, Math.min(a.most, a.edge));
    w = Math.max(w, Math.min(b.most, b.edge));
    const p: [number, number] = [cx + ax + a.dx * u, cz + az + a.dz * u];
    const q: [number, number] = [cx + bx + b.dx * w, cz + bz + b.dz * w];
    const turn = ((b.angle - a.angle + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    if (turn > 0.02 && a.edge && b.edge) {
      const bend = roundBend({ x: cx, z: cz }, a.angle + Math.PI / 2, turn, [a.off, b.off], [u, w]);
      return { pts: [p, ...bend.map((r): [number, number] => [r.x, r.z]), q], first: u, last: w };
    }
    /** The ends of the two roads `outA` and `outB` metres off their middles, and which way they leave. */
    const ends = (outA: number, outB: number) =>
      [
        { x: cx + a.dx * u - a.dz * outA, z: cz + a.dz * u + a.dx * outA },
        { x: a.dx, z: a.dz },
        { x: cx + b.dx * w + b.dz * outB, z: cz + b.dz * w - b.dx * outB },
        { x: b.dx, z: b.dz },
      ] as const;
    if (keepsToKerbs(...ends(a.back, b.back))) {
      const by = alongKerbs(...ends(a.off, b.off), KERB_TURN - PAST_KERB);
      return { pts: [p, ...by.map((r): [number, number] => [r.x, r.z]), q], first: u, last: w };
    }
    const same = Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3;
    return { pts: same ? [p] : [p, q], first: u, last: w };
  }
}
