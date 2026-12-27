import { Color, ShapeUtils, Vector2 } from 'three';
import { v2, type Curve, type Vec2 } from '../sim/geom';
import { Drape, PAINT, PAINT_LIFT, type Ground, type Pt, type Slack } from './drape';
import type { GeoBuffer } from './geoBuffer';
import type { RoadTypeId } from '../data/roads';
import type { RoadStyle } from './roadStyle';

/** A straight stretch's ribbon is laid in lengths up to this, and cut only where the ground bends it (m). */
const STRETCH = 24;

/** How a segment's ribbon is built, beyond its curve and style. */
export interface RibbonOptions {
  /** Bridge deck height at arc length s (roads on the ground omit it). */
  deck?: (s: number) => number;
  /** One-way roads (M19): arrows in every lane pointing the way traffic runs (1 is a → b). */
  oneway?: { dir: 1 | -1; lanes: number };
  /** Lengths kept clear of lane markings at each end, for a junction's crossing (M27). */
  clear?: [number, number];
  /** How each end's cross-section leans along the road, m per m across it (`mitreLean`). */
  lean?: [number, number];
  /** Ends where the road runs on into another of its kind: solid lines run right up to those. */
  through?: [boolean, boolean];
}

/**
 * Where a road runs on into another of its kind at a slight bend, both ribbons end on the line that
 * halves the bend, so every kerb, strip and rail of one meets its own in the other. This is how far
 * along the road that line runs for each metre across it. `tangent` is the road's direction there
 * (along its curve), `away` the direction it leaves the joint in, `other` the other road's.
 */
export function mitreLean(tangent: Vec2, away: Vec2, other: Vec2): number {
  const ux = away.x - other.x;
  const uz = away.z - other.z;
  const across = tangent.z * ux - tangent.x * uz;
  const on = tangent.x * ux + tangent.z * uz;
  return Math.abs(on) < 1e-6 ? 0 : -across / on;
}

/**
 * A road's cross-sections between arc lengths [s0, s1]: points at a distance along it and an offset
 * across it (positive to the left of a → b), all laid on the ground or the deck. Everything drawn
 * along a road is placed by one of these, so it all bends, leans and climbs together.
 */
export class Ribbon {
  readonly n: number;
  readonly straight: boolean;
  private px: number[] = [];
  private pz: number[] = [];
  /** Metres moved for each metre across, at each cross-section. */
  private mx: number[] = [];
  private mz: number[] = [];

  constructor(
    readonly drape: Drape,
    curve: Curve,
    readonly s0: number,
    readonly s1: number,
    /** The furthest offset used, so a leaning end never folds the ribbon back on itself. */
    half: number,
    lean: [number, number] = [0, 0],
  ) {
    const len = s1 - s0;
    // Steps of 2.5 m round bends; long ones along straight runs, which the drape cuts where it must.
    const t0 = curve.tangentAt(s0);
    const t1 = curve.tangentAt(s1);
    const turn = Math.acos(Math.max(-1, Math.min(1, t0.x * t1.x + t0.z * t1.z)));
    const fine = Math.ceil(len / 2.5);
    this.straight = turn < 1e-4;
    // Bridge decks rise and fall: always the fine steps there.
    this.n = Math.max(
      1,
      drape.deck ? fine : Math.min(fine, Math.max(Math.ceil(len / STRETCH), Math.ceil(turn / 0.05))),
    );
    // The lean fades out over the first few metres in from each end.
    const most = (0.4 * len) / half;
    const k0 = Math.max(-most, Math.min(most, lean[0]));
    const k1 = Math.max(-most, Math.min(most, lean[1]));
    const l0 = Math.min(len / 2, Math.max(2 * Math.abs(k0) * half, 1));
    const l1 = Math.min(len / 2, Math.max(2 * Math.abs(k1) * half, 1));
    for (let i = 0; i <= this.n; i++) {
      const u = (len * i) / this.n;
      const p = curve.pointAt(s0 + u);
      const t = curve.tangentAt(s0 + u);
      const k = k0 * Math.max(0, 1 - u / l0) + k1 * Math.max(0, 1 - (len - u) / l1);
      this.px.push(p.x);
      this.pz.push(p.z);
      this.mx.push(t.z + t.x * k);
      this.mz.push(-t.x + t.z * k);
    }
  }

  /** The arc length of cross-section i. */
  s(i: number): number {
    return this.s0 + ((this.s1 - this.s0) * i) / this.n;
  }

  /** On cross-section i. */
  sec(i: number, off: number): Pt {
    return this.drape.pt(this.px[i]! + this.mx[i]! * off, this.pz[i]! + this.mz[i]! * off, this.s(i));
  }

  /** At arc length s: on the straight line between the cross-sections either side, as the strips are. */
  at(s: number, off: number): Pt {
    const f = Math.max(0, Math.min(this.n, ((s - this.s0) / (this.s1 - this.s0)) * this.n));
    const i = Math.min(this.n - 1, Math.floor(f));
    const t = f - i;
    if (t < 1e-9) return this.sec(i, off);
    const j = i + 1;
    return this.drape.pt(
      (this.px[i]! + this.mx[i]! * off) * (1 - t) + (this.px[j]! + this.mx[j]! * off) * t,
      (this.pz[i]! + this.mz[i]! * off) * (1 - t) + (this.pz[j]! + this.mz[j]! * off) * t,
      s,
    );
  }

  /** Lines along the road by offset, one from each cross-section to the next: neighbours share them. */
  private sides = new Map<number, { at: Pt[]; line: (readonly Pt[])[] }>();

  private side(off: number): { at: Pt[]; line: (readonly Pt[])[] } {
    let side = this.sides.get(off);
    if (!side) {
      const at = Array.from({ length: this.n + 1 }, (_, i) => this.sec(i, off));
      side = { at, line: at.slice(1).map((q, i) => this.drape.line(at[i]!, q)) };
      this.sides.set(off, side);
    }
    return side;
  }

  /** A strip between two offsets along the whole road. */
  strip(from: number, to: number, lift: number, col: Color): void {
    const f = this.side(from);
    const t = this.side(to);
    let near = this.drape.line(f.at[0]!, t.at[0]!);
    for (let i = 0; i < this.n; i++) {
      const [a, b, c, d] = [f.at[i]!, t.at[i]!, t.at[i + 1]!, f.at[i + 1]!];
      const far = this.drape.line(d, c);
      if (this.drape.across([a, b, c, d])) this.drape.face([a, b, c, d], lift, col);
      else {
        const ring = [a, ...near, b, ...t.line[i]!, c];
        for (let k = far.length - 1; k >= 0; k--) ring.push(far[k]!);
        ring.push(d);
        for (let k = f.line[i]!.length - 1; k >= 0; k--) ring.push(f.line[i]![k]!);
        this.drape.ring(ring, lift, col);
      }
      near = far;
    }
  }

  /** Paint between two offsets from sa to sb. */
  band(
    sa: number,
    sb: number,
    from: number,
    to: number,
    lift: number,
    col: Color,
    slack: Slack = PAINT,
  ): void {
    for (const [a, b] of this.lengths(sa, sb))
      this.drape.face([this.at(a, from), this.at(a, to), this.at(b, to), this.at(b, from)], lift, col, slack);
  }

  /** An upright face along the whole road at one offset, seen from the right of it or the left. */
  kerb(off: number, low: number, high: number, col: Color, left: boolean): void {
    const { at, line } = this.side(off);
    for (let i = 0; i < this.n; i++) this.drape.wall(at[i]!, at[i + 1]!, low, high, col, left, line[i]!);
  }

  /** sa–sb cut at the cross-sections between them, where the road bends. */
  private lengths(sa: number, sb: number): [number, number][] {
    if (this.straight) return [[sa, sb]];
    const out: [number, number][] = [];
    const step = (this.s1 - this.s0) / this.n;
    let a = sa;
    for (let i = Math.floor((sa - this.s0) / step + 1e-6) + 1; i < this.n; i++) {
      const s = this.s(i);
      if (s >= sb - 1e-6) break;
      out.push([a, s]);
      a = s;
    }
    out.push([a, sb]);
    return out;
  }
}

/**
 * Ribbon for one segment between arc lengths [s0, s1], draped on the terrain: strips across the
 * width, kerb faces and dashed markings.
 */
export function buildSegmentRibbon(
  out: GeoBuffer,
  curve: Curve,
  style: RoadStyle,
  s0: number,
  s1: number,
  ground: Ground,
  { deck, oneway, clear = [1, 1], lean, through = [false, false] }: RibbonOptions = {},
): void {
  if (s1 - s0 < 0.2) return;
  const r = new Ribbon(new Drape(out, ground, deck), curve, s0, s1, style.totalHalf, lean);
  for (const st of style.strips) {
    // A deck meets the ground along the road's middle: carriageways without a median are cut there.
    if (deck && st.from < -0.5 && st.to > 0.5) {
      r.strip(st.from, 0, st.lift, st.color);
      r.strip(0, st.to, st.lift, st.color);
    } else r.strip(st.from, st.to, st.lift, st.color);
  }
  for (const k of style.kerbs) {
    // The face looks away from the higher side; its foot runs a little under the lower one.
    const left = style.strips.some((st) => st.to === k.at && st.lift === k.high);
    r.kerb(k.at, k.low - 0.03, k.high, style.kerb, left);
  }
  // A median or barrier is closed off where it stops at a junction (its open end showed the lawn).
  for (const st of style.strips) {
    if (st.lift <= style.lift || Math.max(-st.from, st.to) > style.medianHalf) continue;
    for (const [end, i] of [0, r.n].entries())
      if (!through[end])
        r.drape.wall(r.sec(i, st.from), r.sec(i, st.to), style.lift - 0.03, st.lift, style.kerb, end === 0);
  }
  for (const m of style.markings) {
    const lift = style.lift + PAINT_LIFT + (m.lift ?? 0);
    const from = m.offset - m.width / 2;
    const to = m.offset + m.width / 2;
    if (style.rail && m.gap > 0) {
      // Sleepers: a whole number of them, with half a gap at each end, so they carry on evenly from
      // one piece of track to the next.
      const count = Math.max(1, Math.round((s1 - s0) / (m.dash + m.gap)));
      const period = (s1 - s0) / count;
      for (let k = 0; k < count; k++) {
        const s = s0 + (k + 0.5) * period;
        r.band(s - m.dash / 2, s + m.dash / 2, from, to, lift, m.color);
      }
      continue;
    }
    // Rails, and solid lines where the road runs on, go right up to the end.
    const [c0, c1] = clear.map((c, k) => (style.rail || (m.gap === 0 && through[k]) ? 0 : c));
    const end = s1 - c1!;
    for (let s = s0 + c0!; s < end; s += m.dash + m.gap)
      r.band(s, Math.min(s + m.dash, end), from, to, lift, m.color);
  }
  if (oneway) buildArrows(r, style, oneway.dir, oneway.lanes);
}

const ARROW = new Color('#f4f2ea');

/** Painted arrows along a one-way road, one per lane every 36 m (M19). */
function buildArrows(r: Ribbon, style: RoadStyle, dir: 1 | -1, lanes: number): void {
  const hw = style.asphaltHalf;
  const laneW = (2 * hw) / lanes;
  const lift = style.lift + PAINT_LIFT + 0.01;
  for (let s = r.s0 + 14; s < r.s1 - 10; s += 36) {
    for (let k = 0; k < lanes; k++) {
      const off = -hw + laneW * (k + 0.5);
      const pt = (u: number, v: number) => r.at(s + u * dir, off + v);
      const [tail, neck] = dir > 0 ? [s - 2.2, s + 0.6] : [s - 0.6, s + 2.2];
      r.band(tail, neck, off - 0.18, off + 0.18, lift, ARROW);
      r.drape.face([pt(0.6, -0.7), pt(0.6, 0.7), pt(2.2, 0)], lift, ARROW, PAINT);
    }
  }
}

const ISLAND = new Color('#7da65c');
const RING_EDGE = new Color('#f4f2ea');

/**
 * A roundabout (M19): the ring's carriageway round a planted island, a kerb and footway outside it
 * with gaps where the roads come in, and the lens between each road's square end and the ring.
 */
export function buildRoundabout(
  out: GeoBuffer,
  centre: Vec2,
  radius: number,
  width: number,
  approaches: Approach[],
  style: RoadStyle,
  ground: Ground,
): void {
  const d = new Drape(out, ground);
  const inner = radius - width / 2;
  const outer = radius + width / 2;
  const walk = outer + style.totalHalf - style.asphaltHalf;
  const lift = style.lift + 0.01;
  const walkLift = style.sidewalkLift + 0.01;
  const n = Math.max(24, Math.ceil((Math.PI * 2 * outer) / 3));
  const at = (ang: number, r: number) => d.pt(centre.x + Math.cos(ang) * r, centre.z + Math.sin(ang) * r);
  /** From one angle round to another, less than half a turn away. */
  const round = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  // Each road's mouth, from one of its kerbs to the other (no footway across it).
  const mouths = approaches.map((a) => {
    const hw = a.style.asphaltHalf;
    const right = d.pt(a.p.x + a.dir.z * hw, a.p.z - a.dir.x * hw);
    const left = d.pt(a.p.x - a.dir.z * hw, a.p.z + a.dir.x * hw);
    const ang = Math.atan2(right.z - centre.z, right.x - centre.x);
    return { a, right, left, ang, wide: round(ang, Math.atan2(left.z - centre.z, left.x - centre.x)) };
  });
  const inMouth = (ang: number) =>
    mouths.some((m) => Math.abs(round(m.ang + m.wide / 2, ang)) < m.wide / 2 - 1e-6);
  const mid = d.pt(centre.x, centre.z);
  const even = Array.from({ length: n }, (_, i) => (Math.PI * 2 * i) / n);
  // Even steps round the ring, and one at each kerb of every road: at the nearest even one the footway stuck out
  // into the road, or ended short of it with the lawn showing between them.
  const steps = [...even, ...mouths.flatMap((m) => [m.ang, m.ang + m.wide])]
    .map((t) => (t + Math.PI * 4) % (Math.PI * 2))
    .sort((p, q) => p - q);
  steps.forEach((a0, i) => {
    const a1 = steps[i + 1] ?? steps[0]! + Math.PI * 2;
    if (a1 - a0 < 1e-5) return;
    // Island, raised a little, with its kerb.
    const i0 = at(a0, inner);
    const i1 = at(a1, inner);
    d.face([mid, i0, i1], walkLift + 0.1, ISLAND);
    d.wall(i0, i1, lift - 0.03, walkLift + 0.1, style.sidewalk);
    const o0 = at(a0, outer);
    const o1 = at(a1, outer);
    d.face([i0, o0, o1, i1], lift, style.asphalt);
    // Footway and kerb outside, except across the roads coming in.
    if (inMouth((a0 + a1) / 2)) return;
    d.face([o0, at(a0, walk), at(a1, walk), o1], walkLift, style.sidewalk);
    d.wall(o1, o0, lift - 0.03, walkLift, style.sidewalk);
  });
  // A white line along the island.
  for (let i = 0; i < n; i += 2) {
    const [a0, a1] = [even[i]!, even[i]! + (Math.PI * 2) / n];
    d.face(
      [at(a0, inner + 0.4), at(a0, inner + 0.6), at(a1, inner + 0.6), at(a1, inner + 0.4)],
      lift + PAINT_LIFT,
      RING_EDGE,
      PAINT,
    );
  }
  // The lens between each road's square end and the curve of the ring.
  for (const { a, right, left, ang, wide } of mouths) {
    const m = 6;
    for (let k = 0; k < m; k++)
      d.face(
        [
          k < m / 2 ? right : left,
          at(ang + (wide * k) / m, outer - 0.2),
          at(ang + (wide * (k + 1)) / m, outer - 0.2),
        ],
        lift,
        a.style.asphalt,
      );
    d.face([right, at(ang + wide / 2, outer - 0.2), left], lift, a.style.asphalt);
  }
}

export interface Approach {
  /** Point on the segment centre line where the ribbon stops. */
  p: Vec2;
  /** Unit direction pointing away from the node. */
  dir: Vec2;
  /** The same at the node itself, where the road bends before it stops. */
  out?: Vec2;
  style: RoadStyle;
  /** The segment it belongs to. */
  seg?: number;
}

/** Roads meeting at less than this slip into one another, as ramps do (radians): nothing is drawn between them. */
const SLIP = (27 * Math.PI) / 180;

/**
 * How far from the middle of a junction each of its roads stops: where its edges are clear of the roads next
 * to it. `arms` go round in order of their angle; `half` is to the back of the pavement.
 */
export function standsBack(arms: { ang: number; half: number }[]): number[] {
  const most = Math.max(...arms.map((a) => a.half));
  const gapTo = (i: number, j: number) =>
    (arms[j % arms.length]!.ang - arms[i % arms.length]!.ang + Math.PI * 2) % (Math.PI * 2) || Math.PI * 2;
  return arms.map(({ half }, i) => {
    const sides = [i + 1, i + arms.length - 1].map((j, k) => ({
      gap: k ? gapTo(j, i) : gapTo(i, j),
      half: arms[j % arms.length]!.half,
    }));
    const gap = Math.min(...sides.map((o) => o.gap), Math.PI * 0.999);
    let far = Math.min(most * 3, Math.max(most, most / Math.tan(gap / 2)));
    // (At the sharpest angles that is short of where the two edges meet.)
    for (const o of sides)
      if (o.gap > SLIP && o.gap < Math.PI / 2)
        far = Math.max(far, (o.half + half * Math.cos(o.gap)) / Math.sin(o.gap));
    return far;
  });
}

/** Do two roads that meet at an angle of `gap`, and nothing else there, make one road? It bends, with no junction. */
export function runsOn(types: readonly RoadTypeId[], gap: number): boolean {
  if (types.length !== 2 || types[0] !== types[1]) return false;
  return Math.abs(Math.abs(gap) - Math.PI) < Math.PI / 6;
}

/** How far a line round a corner turns between two of its points, at most (radians). */
const CORNER_STEP = 0.3;

/**
 * Points round the outside of a bend at `at`, from the direction `from` on by `turn`: `wa` metres from its middle
 * for the road that comes to it and `wb` for the one that leaves, or between the two by how far off they start.
 */
export function roundBend(
  at: Vec2,
  from: number,
  turn: number,
  [wa, wb]: [number, number],
  [ta, tb]: [number, number],
): Vec2[] {
  const w = wa + ((wb - wa) * ta) / (ta + tb || 1);
  const n = Math.max(0, Math.ceil(turn / CORNER_STEP));
  return Array.from({ length: n + 1 }, (_, k) => {
    const ang = from + (n ? (turn * k) / n : turn / 2);
    return v2(at.x + Math.cos(ang) * w, at.z + Math.sin(ang) * w);
  });
}

/** How far round a corner between two roads its kerb begins to turn, as an arc of this radius (metres). */
export const KERB_TURN = 4;

/**
 * How far the edges of two roads run on into a junction before they meet: from the end of the one, `p`, and
 * from that of the other, `q`. `dp` and `dq` head out of it. Null where they don't, or run on into each other.
 */
function edgesMeet(p: Vec2, dp: Vec2, q: Vec2, dq: Vec2): [number, number] | null {
  const cross = dp.x * dq.z - dp.z * dq.x;
  if (Math.abs(cross) < 0.15) return null;
  const dx = q.x - p.x;
  const dz = q.z - p.z;
  const u = (dz * dq.x - dx * dq.z) / cross;
  const v = (dz * dp.x - dx * dp.z) / cross;
  return Math.min(u, v) > -0.01 ? [u, v] : null;
}

/** Does the pavement keep to the edges of its two roads round this corner, by where the backs of theirs end? */
export function keepsToKerbs(p: Vec2, dp: Vec2, q: Vec2, dq: Vec2): boolean {
  const far = edgesMeet(p, dp, q, dq);
  // (One that is by the corner already is still a long way off from the other at a slanting junction.)
  return !!far && (Math.min(...far) > 0.3 || Math.max(...far) > 10);
}

/** Points round the corner between two roads (`edgesMeet`): to where their edges meet, turning as `radius` says. */
export function alongKerbs(p: Vec2, dp: Vec2, q: Vec2, dq: Vec2, radius: number): Vec2[] {
  const cross = dp.x * dq.z - dp.z * dq.x;
  const turn = Math.PI - Math.atan2(Math.abs(cross), dp.x * dq.x + dp.z * dq.z);
  const n = Math.ceil(turn / CORNER_STEP);
  const far = edgesMeet(p, dp, q, dq);
  // (Beside a much narrower pavement one line of a corner may not meet the other: it has as many points.)
  if (!far) return Array.from({ length: n + 1 }, () => v2((p.x + q.x) / 2, (p.z + q.z) / 2));
  const t = Math.max(0, Math.min(...far, radius * Math.tan(turn / 2)));
  const [mx, mz] = [p.x - dp.x * far[0], p.z - dp.z * far[0]];
  const [a, b] = [v2(mx + dp.x * t, mz + dp.z * t), v2(mx + dq.x * t, mz + dq.z * t)];
  const r = t / Math.tan(turn / 2);
  const side = cross > 0 ? 1 : -1;
  const from = Math.atan2(-dp.x * side, dp.z * side);
  const [cx, cz] = [a.x - dp.z * r * side, a.z + dp.x * r * side];
  return Array.from({ length: n + 1 }, (_, k) => {
    if (!k || k === n) return k ? b : a;
    const ang = from - (side * turn * k) / n;
    return v2(cx + Math.cos(ang) * r, cz + Math.sin(ang) * r);
  });
}

/**
 * The way round the corner from one approach to the next, as far from the middle of each as `off` says of
 * its style. Between two roads it runs straight from the end of the one to the start of the other, unless both
 * go on a good way before their edges meet: then it keeps to those, or the road would lie over the front gardens
 * at a slanting junction. Round the outside of a bend it keeps by the junction as the roads' own edges do:
 * straight across, the pavement would run through the carriageway, with asphalt and the cars on it out on the
 * grass behind.
 */
function roundCorner(centre: Vec2, a: Approach, b: Approach): (off: (s: RoadStyle) => number) => Vec2[] {
  const [oa, ob] = [a.out ?? a.dir, b.out ?? b.dir];
  const from = Math.atan2(oa.z, oa.x) + Math.PI / 2;
  /** How much more than half a turn it is from the one road to the other. */
  const turn = ((Math.atan2(ob.z, ob.x) + Math.PI / 2 - from + Math.PI * 4) % (Math.PI * 2)) - Math.PI;
  const far = [a, b].map((r) => Math.hypot(r.p.x - centre.x, r.p.z - centre.z)) as [number, number];
  // (Where the one road runs straight on into the other, the line from end to end is their edge.)
  const cross = (a.p.x - centre.x) * (b.p.z - centre.z) - (a.p.z - centre.z) * (b.p.x - centre.x);
  const round = turn > -0.15 && (turn > 0.02 || Math.abs(cross) > 0.05 * (far[0] + far[1]));
  const ends = (w: [number, number]): [Vec2, Vec2] => [
    v2(a.p.x - a.dir.z * w[0], a.p.z + a.dir.x * w[0]),
    v2(b.p.x + b.dir.z * w[1], b.p.z - b.dir.x * w[1]),
  ];
  const [backA, backB] = ends([a.style.totalHalf, b.style.totalHalf]);
  const along = !round && keepsToKerbs(backA, a.dir, backB, b.dir);
  return (off) => {
    const w: [number, number] = [off(a.style), off(b.style)];
    const [p, q] = ends(w);
    if (round) return [p, ...roundBend(centre, from, turn, w, far), q];
    if (!along) return [p, q];
    const past = (w[0] - a.style.asphaltHalf + w[1] - b.style.asphaltHalf) / 2;
    return [p, ...alongKerbs(p, a.dir, q, b.dir, KERB_TURN - past), q];
  };
}

const apart = (p: Vec2, q: Vec2) => Math.hypot(p.x - q.x, p.z - q.z);

/** Intersection polygon: asphalt fan through the approach edges plus the pavement round each corner. */
export function buildJunction(out: GeoBuffer, centre: Vec2, approaches: Approach[], ground: Ground): void {
  const d = new Drape(out, ground);
  const list = [...approaches].sort((a, b) => Math.atan2(a.dir.z, a.dir.x) - Math.atan2(b.dir.z, b.dir.x));
  const lift = Math.max(...list.map((a) => a.style.lift));
  const walkLift = Math.max(...list.map((a) => a.style.sidewalkLift));
  // A level crossing (M20) is paved like its road, not ballasted; and where cars cross the High Street, for cars.
  const asphalt = (
    list.find((a) => !a.style.rail && !a.style.paved) ??
    list.find((a) => !a.style.rail) ??
    list[0]!
  ).style.asphalt;
  const corners = list.map((a, i) => roundCorner(centre, a, list[(i + 1) % list.length]!));
  const line = (i: number, off: (s: RoadStyle) => number): Pt[] =>
    corners[i]!(off).map((p) => d.pt(p.x, p.z));
  const kerbs = corners.map((_, i) => line(i, (s) => s.asphaltHalf));
  const ring = kerbs.flat().filter((p, i, all) => apart(p, all[(i + 1) % all.length]!) > 0.01);
  const mid = d.pt(centre.x, centre.z);
  const seen = ring.every((p, i) => {
    const q = ring[(i + 1) % ring.length]!;
    return (p.x - mid.x) * (q.z - mid.z) - (p.z - mid.z) * (q.x - mid.x) > -0.01;
  });
  if (seen)
    for (let i = 0; i < ring.length; i++)
      d.face([mid, ring[i]!, ring[(i + 1) % ring.length]!], lift, asphalt);
  // A road that comes in on a curve may hide a part of the kerb from the middle.
  else
    for (const face of ShapeUtils.triangulateShape(
      ring.map((p) => new Vector2(p.x, p.z)),
      [],
    ))
      d.face(
        face.map((k) => ring[k]!),
        lift,
        asphalt,
      );
  list.forEach((a, i) => {
    if (list.length < 2) return;
    const kerb = kerbs[i]!;
    const back = line(i, (s) => s.totalHalf);
    const stones = line(i, (s) => s.asphaltHalf + 0.3);
    const edging = line(i, (s) => s.totalHalf - 0.15);
    /** The corner from one of its points to another, paved like one of its two roads. */
    const pave = (style: RoadStyle, first: number, last: number) => {
      /** A band round the corner between two such lines. */
      const band = (from: Pt[], to: Pt[], col: Color) => {
        for (let k = first; k < last; k++) {
          const quad = [from[k]!, to[k]!, to[k + 1]!, from[k + 1]!];
          // (Where one line of it has no length there, three corners are left.)
          const face = quad.filter((p, j) => apart(p, quad[(j + 1) % 4]!) > 0.01);
          if (face.length > 2) d.face(face, walkLift, col);
        }
      };
      if (style.town) {
        // Kerb stones round the corner and edging along its back, as along the roads (M27).
        band(kerb, stones, style.kerbTop);
        band(stones, edging, style.sidewalk);
        band(edging, back, EDGING);
      } else band(kerb, back, style.sidewalk);
      // Kerb face along the corner.
      for (let k = first; k < last; k++) d.wall(kerb[k]!, kerb[k + 1]!, lift - 0.03, walkLift, style.kerb);
    };
    // Each road's own as far as the middle of the corner, where the way round it has one.
    const last = kerb.length - 1;
    const half = last > 1 ? last >> 1 : last;
    pave(a.style, 0, half);
    if (half < last) pave(list[(i + 1) % list.length]!.style, half, last);
  });
}

const EDGING = new Color('#b4aea2');
const WHITE = new Color('#f4f2ea');

/** A zebra crossing's depth along the road, and how far off the junction it starts (m). */
export const ZEBRA = { from: 1, depth: 3, stop: 4.8 };

/**
 * Paint where town roads meet a junction (M27): on the approaches in `zebra`, a zebra crossing
 * just off the junction and a stop line behind it across the lanes coming in (traffic keeps
 * right); on those in `giveWay`, a dashed give-way line.
 */
export function buildJunctionPaint(
  out: GeoBuffer,
  approaches: Approach[],
  ground: Ground,
  zebra: Set<number>,
  giveWay: Set<number>,
): void {
  const drape = new Drape(out, ground);
  for (const a of approaches) {
    if (!a.style.town || a.seg === undefined) continue;
    const z = zebra.has(a.seg);
    if (!z && !giveWay.has(a.seg)) continue;
    const hw = a.style.asphaltHalf;
    const med = a.style.medianHalf;
    const lift = a.style.lift + PAINT_LIFT;
    // Offsets o across the road, d along it. Cars keep right, so the lanes coming in are on the
    // positive side (right of a car heading for the junction).
    const nx = a.dir.z;
    const nz = -a.dir.x;
    const pt = (d: number, o: number) => drape.pt(a.p.x + a.dir.x * d + nx * o, a.p.z + a.dir.z * d + nz * o);
    const put = (d0: number, d1: number, o0: number, o1: number) =>
      drape.face([pt(d0, o0), pt(d0, o1), pt(d1, o1), pt(d1, o0)], lift, WHITE, PAINT);
    if (z) {
      const d0 = ZEBRA.from;
      const d1 = ZEBRA.from + ZEBRA.depth;
      const n = Math.floor((2 * hw - 1) / 1.1);
      const first = -((n - 1) * 1.1) / 2;
      for (let k = 0; k < n; k++) {
        const o = first + k * 1.1;
        if (Math.abs(o) < med + 0.45) continue;
        put(d0, d1, o - 0.28, o + 0.28);
      }
      put(ZEBRA.stop, ZEBRA.stop + 0.4, med + 0.15, hw - 0.35);
    } else {
      for (let o = med + 0.25; o + 0.6 < hw - 0.2; o += 1.0) put(0.5, 0.8, o, o + 0.6);
    }
  }
}
const PIER = new Color('#b9b4aa');
const GIRDER = new Color('#8d8a84');
const RAIL = new Color('#d9d6cf');

/** The handrail's foot and top above the deck, its posts' spacing and their half width (m). */
export const HANDRAIL = { low: 0.85, high: 1.05, post: 6, half: 0.06 };

/** Where else a pier may stand if a road runs there, metres along the deck: nearest first, short of the next pier's. */
const PIER_SHIFTS = [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10];

/**
 * Bridge structure under and beside a deck: a girder fascia along both edges, piers down to the
 * ground or riverbed every ~24 m where the deck is well above it, and railings on posts. `lean` is
 * the road's own at its two ends (`mitreLean`). A pier that would stand on a road passing under
 * (`onRoad`) stands beside it, or is left out where the road is too wide for that.
 */
export function buildBridgeStructure(
  out: GeoBuffer,
  curve: Curve,
  style: RoadStyle,
  ground: Ground,
  deck: (s: number) => number,
  lean?: [number, number],
  onRoad?: (x: number, z: number, top: number) => boolean,
): void {
  const half = style.totalHalf;
  const step = 3;
  const n = Math.max(1, Math.ceil(curve.length / step));
  const r = new Ribbon(new Drape(out, ground, deck), curve, 0, curve.length, half, lean);
  const raised = (i: number) => {
    if (i < 0 || i > n) return false;
    const s = (curve.length * i) / n;
    const p = curve.pointAt(s);
    return deck(s) - Math.max(0, ground.h(p.x, p.z)) > 0.8;
  };
  /** Is the stretch from i to i + 1 part of the bridge? */
  const spans = (i: number) => i >= 0 && i < n && (raised(i) || raised(i + 1));
  /** A point on the deck's edge at height `y` above it. */
  const at = (i: number, side: number, y: number) => {
    const s = (curve.length * i) / n;
    const p = r.at(s, half * side);
    return [p.x, deck(s) + y, p.z];
  };
  const every = Math.round(HANDRAIL.post / step);
  for (let i = 0; i <= n; i++) {
    if (!spans(i) && !spans(i - 1)) continue;
    // Posts hold the handrail up, one at each end of it and one every other step between.
    if (i % every === 0 || spans(i) !== spans(i - 1))
      for (const side of [-1, 1]) {
        const [x, y, z] = at(i, side, 0) as [number, number, number];
        post(out, x, z, y, y + (HANDRAIL.low + HANDRAIL.high) / 2, HANDRAIL.half, RAIL);
      }
    if (!spans(i)) continue;
    for (const side of [-1, 1]) {
      // Fascia (deck edge, 1.2 m deep, up to the pavement's edge), facing outward.
      const top = style.sidewalkLift;
      const [a, b] = side > 0 ? [i + 1, i] : [i, i + 1];
      out.quad(at(a, side, -1.2), at(b, side, -1.2), at(b, side, top), at(a, side, top), GIRDER, false);
      // Railing: a slim band 1 m above the deck edge.
      const { low, high } = HANDRAIL;
      out.quad(at(i, side, low), at(i + 1, side, low), at(i + 1, side, high), at(i, side, high), RAIL, false);
      out.quad(at(i + 1, side, low), at(i, side, low), at(i, side, high), at(i + 1, side, high), RAIL, false);
    }
    // Underside, facing down.
    out.quad(at(i + 1, -1, -1.2), at(i, -1, -1.2), at(i, 1, -1.2), at(i + 1, 1, -1.2), GIRDER, false);
  }
  // Piers.
  const w = half * 0.7;
  const d = 1.1;
  const free = (s: number) => {
    const p = curve.pointAt(s);
    const t = curve.tangentAt(s);
    return ![-1, -0.5, 0, 0.5, 1].some((v) => onRoad?.(p.x + t.z * v * w, p.z - t.x * v * w, deck(s) - 1.2));
  };
  for (let at = 12; at < curve.length - 12; at += 24) {
    const shift = PIER_SHIFTS.find((x) => free(at + x));
    if (shift === undefined) continue;
    const s = at + shift;
    const p = curve.pointAt(s);
    const gy = Math.max(0, ground.h(p.x, p.z));
    if (deck(s) - gy <= 0.8) continue;
    const t = curve.tangentAt(s);
    const top = deck(s) - 1.2;
    const bottom = Math.min(gy, 0) - 4;
    const corner = (u: number, v: number, y: number) => [p.x + t.x * u + t.z * v, y, p.z + t.z * u - t.x * v];
    for (const [u0, v0, u1, v1] of [
      [-d, -w, -d, w],
      [-d, w, d, w],
      [d, w, d, -w],
      [d, -w, -d, -w],
    ] as const) {
      out.quad(
        corner(u1, v1, bottom),
        corner(u0, v0, bottom),
        corner(u0, v0, top),
        corner(u1, v1, top),
        PIER,
        false,
      );
    }
  }
}

const TRAM_BAND = new Color('#6b6f74');
const TRAM_RAIL = new Color('#b7bac0');
const WIRE = new Color('#2f3439');
const MAST = new Color('#5d636a');
const GAUGE = 0.72;

/** A thin strip `w` wide from a to b (points with heights), lying flat. */
function flatStrip(out: GeoBuffer, a: number[], b: number[], w: number, col: Color): void {
  const dx = b[0]! - a[0]!;
  const dz = b[2]! - a[2]!;
  const len = Math.hypot(dx, dz) || 1;
  const nx = (-dz / len) * (w / 2);
  const nz = (dx / len) * (w / 2);
  out.quad(
    [a[0]! - nx, a[1]!, a[2]! - nz],
    [a[0]! + nx, a[1]!, a[2]! + nz],
    [b[0]! + nx, b[1]!, b[2]! + nz],
    [b[0]! - nx, b[1]!, b[2]! - nz],
    col,
  );
}

/** An upright post's four sides, facing out (its foot and top are hidden). */
function post(out: GeoBuffer, x: number, z: number, y0: number, y1: number, r: number, col: Color): void {
  for (const [x0, z0, x1, z1] of [
    [x - r, z + r, x + r, z + r],
    [x + r, z + r, x + r, z - r],
    [x + r, z - r, x - r, z - r],
    [x - r, z - r, x - r, z + r],
  ] as const)
    out.quad([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], col, false);
}

/** An upright box (posts, masts), both windings so it shows from every side. */
export function postBox(
  out: GeoBuffer,
  x: number,
  z: number,
  y0: number,
  y1: number,
  r: number,
  col: Color,
): void {
  const c = [
    [x - r, z - r],
    [x + r, z - r],
    [x + r, z + r],
    [x - r, z + r],
  ] as const;
  for (let i = 0; i < 4; i++) {
    const a = c[i]!;
    const b = c[(i + 1) % 4]!;
    const q = [
      [a[0], y0, a[1]],
      [b[0], y0, b[1]],
      [b[0], y1, b[1]],
      [a[0], y1, a[1]],
    ];
    out.quad(q[0]!, q[1]!, q[2]!, q[3]!, col, false);
    out.quad(q[3]!, q[2]!, q[1]!, q[0]!, col, false);
  }
  out.quad(
    [c[0][0], y1, c[0][1]],
    [c[1][0], y1, c[1][1]],
    [c[2][0], y1, c[2][1]],
    [c[3][0], y1, c[3][1]],
    col,
  );
}

/** A beam between two points in the air (barrier arms, span wires), seen from both sides. */
function beam(out: GeoBuffer, a: number[], b: number[], thick: number, col: Color): void {
  const q = [
    [a[0]!, a[1]! - thick / 2, a[2]!],
    [b[0]!, b[1]! - thick / 2, b[2]!],
    [b[0]!, b[1]! + thick / 2, b[2]!],
    [a[0]!, a[1]! + thick / 2, a[2]!],
  ];
  out.quad(q[0]!, q[1]!, q[2]!, q[3]!, col, false);
  out.quad(q[3]!, q[2]!, q[1]!, q[0]!, col, false);
  flatStrip(out, [a[0]!, a[1]! + thick / 2, a[2]!], [b[0]!, b[1]! + thick / 2, b[2]!], thick, col);
}

/** Tram track in the road and the panels of a level crossing lie above the road's paint (m)… */
const TRACK_LIFT = PAINT_LIFT + 0.02;
/** …and their rails above them; both laid closely enough never to touch. */
const TRACK_RAIL = 0.02;
const TRACK: Slack = { up: 0.007, down: 0.007, edge: 0.007 };

/** A flat strip `w` wide from a to b, laid on the ground. */
function laidStrip(d: Drape, a: Vec2, b: Vec2, w: number, lift: number, col: Color): void {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const nx = (-dz / len) * (w / 2);
  const nz = (dx / len) * (w / 2);
  d.face(
    [d.pt(a.x - nx, a.z - nz), d.pt(a.x + nx, a.z + nz), d.pt(b.x + nx, b.z + nz), d.pt(b.x - nx, b.z - nz)],
    lift,
    col,
    TRACK,
  );
}

/**
 * Tram track along a road (M20): a darker band with two rails for each direction's track at
 * `offset` from the centre line, the overhead wire above each and masts with span wires every 36 m.
 */
export function buildTramTrack(
  out: GeoBuffer,
  curve: Curve,
  style: RoadStyle,
  s0: number,
  s1: number,
  ground: Ground,
  offset: number,
  { deck, lean }: Pick<RibbonOptions, 'deck' | 'lean'> = {},
): void {
  if (s1 - s0 < 0.5) return;
  const r = new Ribbon(new Drape(out, ground, deck), curve, s0, s1, style.totalHalf, lean);
  const lift = style.lift + TRACK_LIFT;
  const n = Math.max(1, Math.ceil((s1 - s0) / 3));
  const at = (s: number, off: number, up: number): number[] => {
    const p = r.at(s, off);
    return [p.x, p.y + up, p.z];
  };
  for (const c of [-offset, offset]) {
    r.band(s0, s1, c - 1.25, c + 1.25, lift, TRAM_BAND, TRACK);
    for (const g of [-GAUGE, GAUGE])
      r.band(s0, s1, c + g - 0.07, c + g + 0.07, lift + TRACK_RAIL, TRAM_RAIL, TRACK);
    for (let i = 0; i < n; i++) {
      const wa = at(s0 + ((s1 - s0) * i) / n, c, 0);
      const wb = at(s0 + ((s1 - s0) * (i + 1)) / n, c, 0);
      wa[1] = Math.max(wa[1]!, wb[1]!) + 5.8;
      wb[1] = wa[1]!;
      beam(out, wa, wb, 0.05, WIRE);
    }
  }
  // Masts at the kerbs with a span wire across.
  const edge = style.asphaltHalf + 0.5;
  for (let s = s0 + 8; s < s1 - 4; s += 36) {
    const l = at(s, -edge, 0);
    const m = at(s, edge, 0);
    const top = Math.max(l[1]!, m[1]!) + 6.3;
    postBox(out, l[0]!, l[2]!, l[1]!, top, 0.12, MAST);
    postBox(out, m[0]!, m[2]!, m[1]!, top, 0.12, MAST);
    beam(out, [l[0]!, top - 0.4, l[2]!], [m[0]!, top - 0.4, m[2]!], 0.05, WIRE);
  }
}

/**
 * Tram track through a junction (M20): each pair of tracked approaches is joined along a curve
 * through the middle, the track on each side meeting its continuation on the other.
 */
export function buildTramJunction(
  out: GeoBuffer,
  centre: Vec2,
  pairs: [{ a: Approach; offset: number }, { a: Approach; offset: number }][],
  ground: Ground,
): void {
  const d = new Drape(out, ground);
  const y = Math.max(...pairs.flatMap(([p, q]) => [p.a.style.lift, q.a.style.lift])) + TRACK_LIFT;
  const side = (a: Approach, sign: number, w: number): Vec2 => ({
    x: a.p.x + -a.dir.z * sign * w,
    z: a.p.z + a.dir.x * sign * w,
  });
  for (const [p, q] of pairs) {
    for (const sign of [-1, 1]) {
      for (const [r, w, col, lift] of [
        [0, 2.5, TRAM_BAND, 0],
        [-GAUGE, 0.14, TRAM_RAIL, TRACK_RAIL],
        [GAUGE, 0.14, TRAM_RAIL, TRACK_RAIL],
      ] as const) {
        const a = side(p.a, sign, p.offset + r * sign);
        const b = side(q.a, -sign, q.offset + r * sign);
        // Quadratic through the node's centre line: control point where the approaches' lines meet.
        const cx = (a.x + b.x) / 2 + (centre.x - (p.a.p.x + q.a.p.x) / 2);
        const cz = (a.z + b.z) / 2 + (centre.z - (p.a.p.z + q.a.p.z) / 2);
        const steps = 6;
        let prev = a;
        for (let k = 1; k <= steps; k++) {
          const t = k / steps;
          const pt = {
            x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * cx + t * t * b.x,
            z: (1 - t) * (1 - t) * a.z + 2 * t * (1 - t) * cz + t * t * b.z,
          };
          laidStrip(d, prev, pt, w, y + lift, col);
          prev = pt;
        }
      }
    }
  }
}

/** Tram track along lines of its own, over a road's surface at `surface`: a roundabout's (`ringTracks`). */
export function buildTramLines(out: GeoBuffer, lines: Vec2[][], surface: number, ground: Ground): void {
  const d = new Drape(out, ground);
  for (const line of lines) {
    /** The line `w` metres to its side, square to it at each point. */
    const beside = (w: number) =>
      line.map((p, i) => {
        const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
        const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        return d.pt(p.x - ((b.z - a.z) / len) * w, p.z + ((b.x - a.x) / len) * w);
      });
    for (const [r, w, col, lift] of [
      [0, 1.25, TRAM_BAND, 0],
      [-GAUGE, 0.07, TRAM_RAIL, TRACK_RAIL],
      [GAUGE, 0.07, TRAM_RAIL, TRACK_RAIL],
    ] as const) {
      const [left, right] = [beside(r - w), beside(r + w)];
      for (let i = 0; i + 1 < line.length; i++)
        d.face([left[i]!, right[i]!, right[i + 1]!, left[i + 1]!], surface + TRACK_LIFT + lift, col, TRACK);
    }
  }
}

const XBUCK = new Color('#f4f2ea');
const XRED = new Color('#c8342c');
const PANEL = new Color('#5f5a55');

/**
 * A level crossing's barrier arm (Phase 2 review): its pivot on the verge, the direction across the
 * road it lowers towards, and its length. Arms are drawn apart from the road (render/crossings.ts)
 * so they can come down as a train nears.
 */
export interface BarrierArm {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  len: number;
}

/**
 * A level crossing (M20): the rails and a rubber panel across the road between the railway's two
 * approaches, and at each road approach a crossbuck on a post with a red-and-white barrier arm
 * beside it (into `arms` when given, to be drawn moving; otherwise raised, in the mesh).
 */
export function buildLevelCrossing(
  out: GeoBuffer,
  rail: [Approach, Approach],
  roads: Approach[],
  trackOffset: number,
  ground: Ground,
  arms?: BarrierArm[],
): void {
  const d = new Drape(out, ground);
  const [p, q] = rail;
  const y = Math.max(...roads.map((r) => r.style.lift), p.style.lift) + TRACK_LIFT;
  const side = (a: Approach, sign: number, w: number): Vec2 => ({
    x: a.p.x + -a.dir.z * sign * w,
    z: a.p.z + a.dir.x * sign * w,
  });
  const v = (a: Approach, sign: number, w: number): Pt => {
    const e = side(a, sign, w);
    return d.pt(e.x, e.z);
  };
  for (const c of [-trackOffset, trackOffset]) {
    d.face([v(p, 1, c - 1.3), v(p, 1, c + 1.3), v(q, -1, c + 1.3), v(q, -1, c - 1.3)], y, PANEL, TRACK);
    for (const r of [-GAUGE, GAUGE])
      laidStrip(d, side(p, 1, c + r), side(q, -1, c + r), 0.14, y + 0.03, TRAM_RAIL);
  }
  for (const a of roads) {
    // On the road's right-hand verge, a little back from the track.
    const back = 1.5;
    const base = { x: a.p.x + a.dir.x * back, z: a.p.z + a.dir.z * back };
    const n = { x: -a.dir.z, z: a.dir.x };
    const off = a.style.asphaltHalf + 0.7;
    const px = base.x - n.x * off;
    const pz = base.z - n.z * off;
    const gy = d.height(px, pz) + a.style.sidewalkLift;
    postBox(out, px, pz, gy, gy + 3.1, 0.07, MAST);
    // Crossbuck: two crossed boards facing the road.
    const u = { x: n.x * 0.62, z: n.z * 0.62 };
    const f = { x: px + a.dir.x * 0.1, z: pz + a.dir.z * 0.1 };
    for (const s of [-1, 1])
      beam(
        out,
        [f.x - u.x, gy + 2.7 - 0.45 * s, f.z - u.z],
        [f.x + u.x, gy + 2.7 + 0.45 * s, f.z + u.z],
        0.2,
        XBUCK,
      );
    // Red lights box and a raised barrier arm (striped).
    postBox(out, px + a.dir.x * 0.25, pz + a.dir.z * 0.25, gy + 1.8, gy + 2.1, 0.18, XRED);
    const len = Math.min(a.style.asphaltHalf * 1.6, 7);
    if (arms) {
      arms.push({ x: px, y: gy + 1.2, z: pz, nx: n.x, nz: n.z, len });
      continue;
    }
    const segs = 6;
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs;
      const t1 = (k + 1) / segs;
      // Raised almost upright, leaning over the verge.
      const at = (t: number) => [px + n.x * 0.25 * t, gy + 1.2 + len * t, pz + n.z * 0.25 * t];
      beam(out, at(t0), at(t1), 0.14, k % 2 ? XBUCK : XRED);
    }
  }
}
