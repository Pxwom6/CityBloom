import { GRADE_SEP, GRADING, ROAD_TYPES, type RoadTypeId } from '../../data/roads';
import { SHORE_HEIGHT } from '../../data/world';
import type { Curve } from '../geom';
import { percent, percentPoints } from '../../data/percent';

/**
 * Road grading (M13). A road no longer drapes over every bump: it gets a smoothed vertical profile
 * within its type's grade limit, pinned only where it joins roads that already exist, and the
 * ground is cut or filled to meet it. Pure and deterministic, so previews, the sim and tests agree.
 * DESIGN.md §3.15.
 */
export interface GradeProfile {
  /** Sample spacing along the road, metres (the last sample sits at the road's end). */
  step: number;
  /**
   * Arc length of each sample, in double precision: in single precision the last could land a hair
   * past the road's end, leaving no height that met a pin there (P7).
   */
  s: Float64Array;
  /** Road surface height at each sample. */
  h: Float32Array;
  /** The ground there before any earthworks. */
  ground: Float32Array;
  /** Samples carried on a viaduct because the embankment would be taller than GRADING.maxFill. */
  raised: Uint8Array;
  /** Deepest cutting and tallest embankment (metres), and metres of viaduct. */
  maxCut: number;
  maxFill: number;
  raisedLength: number;
  /** Steepest grade of the profile, and of the raw ground over any 16 m (for the preview). */
  grade: number;
  groundGrade: number;
  /** Why it can't be built, where (sample index), and by how much it's out. */
  fail?: { reason: string; at: number };
}

/**
 * A height limit around one point of a road (M19): where it passes over another road it must stay
 * at least `min` high, on a deck, for `half` metres either side of `s`; where it passes under a
 * viaduct it must stay at most `max` high there.
 */
export interface GradeLimit {
  s: number;
  half: number;
  min?: number;
  max?: number;
}

/** Height of a profile at arc length s. */
export function profileAt(p: { step: number; h: ArrayLike<number> }, s: number): number {
  const f = Math.max(0, Math.min(p.h.length - 1, s / p.step));
  const i = Math.min(p.h.length - 2, Math.floor(f));
  if (i < 0) return p.h[0]!;
  const t = f - i;
  return p.h[i]! * (1 - t) + p.h[i + 1]! * t;
}

/** A grade as a percentage (a non-breaking space keeps the number and sign together). */

/**
 * Grade a road along `curve` over ground given by `groundAt`. `pinA`/`pinB` fix the height at an
 * end that joins an existing road (null leaves that end free to be cut or filled too).
 */
export function gradeProfile(
  curve: Curve,
  groundAt: (x: number, z: number) => number,
  type: RoadTypeId,
  pinA: number | null,
  pinB: number | null,
  limits: readonly GradeLimit[] = [],
  /** Ends that carry on into the next piece of the same stroke, where a deck may run on (M20). */
  joins: readonly [boolean, boolean] = [false, false],
): GradeProfile {
  const step = GRADING.step;
  const L = curve.length;
  const n = Math.max(2, Math.ceil(L / step) + 1);
  const s = new Float64Array(n);
  const ground = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    s[i] = Math.min(L, i * step);
    const p = curve.pointAt(s[i]!);
    ground[i] = groundAt(p.x, p.z);
  }
  const G = ROAD_TYPES[type].maxGrade;
  const out: GradeProfile = {
    step,
    s,
    h: new Float32Array(n),
    ground,
    raised: new Uint8Array(n),
    maxCut: 0,
    maxFill: 0,
    raisedLength: 0,
    grade: 0,
    groundGrade: 0,
  };
  // How steep the raw ground is over any 16 m (what the old check measured).
  const w16 = Math.max(1, Math.round(16 / step));
  for (let i = 0; i + w16 < n; i++)
    out.groundGrade = Math.max(
      out.groundGrade,
      Math.abs(ground[i + w16]! - ground[i]!) / (s[i + w16]! - s[i]! || 1),
    );

  // Two joined ends further apart in height than the road can climb: no profile exists.
  if (pinA !== null && pinB !== null && Math.abs(pinB - pinA) > G * L * 1.0001) {
    const rise = Math.abs(pinB - pinA);
    let [climbs, most] = [percent(rise / L), percent(G)];
    // (A little over: "8%, and a boulevard can climb 8%" was no reason at all.)
    if (climbs === most) {
      climbs = percentPoints(Math.ceil((rise / L) * 1000) / 10, 1);
      most = percent(G, Math.round(G * 1000) % 10 ? 1 : 0);
    }
    out.fail = {
      reason: `Too steep: the ends are ${Math.round(rise)} m apart in height over ${Math.round(L)} m (${climbs}); ${roadName(type)} can climb ${most}. Make it longer, or wind it up the slope`,
      at: Math.floor(n / 2),
    };
    return out;
  }

  // 1. Smooth the ground so short bumps are shaved off rather than followed. The window narrows
  // symmetrically towards the ends, so a road on an even slope isn't lifted or dropped there.
  const half = GRADING.smooth / 2;
  const sm = new Float64Array(n);
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i]! + ground[i]!;
  for (let i = 0; i < n; i++) {
    const w = Math.min(half, s[i]!, L - s[i]!);
    let a = i;
    let b = i;
    while (a > 0 && s[a - 1]! >= s[i]! - w - 1e-6) a--;
    while (b < n - 1 && s[b + 1]! <= s[i]! + w + 1e-6) b++;
    // Keep it symmetric in samples too (the last sample may sit closer than a full step).
    const k = Math.min(i - a, b - i);
    sm[i] = (prefix[i + k + 1]! - prefix[i - k]!) / (2 * k + 1);
  }
  // 2. The band the profile must stay in to reach each pinned end at no more than the limit.
  const bandLo = new Float64Array(n).fill(-Infinity);
  const bandHi = new Float64Array(n).fill(Infinity);
  for (let i = 0; i < n; i++) {
    if (pinA !== null) {
      bandLo[i] = Math.max(bandLo[i]!, pinA - G * s[i]!);
      bandHi[i] = Math.min(bandHi[i]!, pinA + G * s[i]!);
    }
    if (pinB !== null) {
      bandLo[i] = Math.max(bandLo[i]!, pinB - G * (L - s[i]!));
      bandHi[i] = Math.min(bandHi[i]!, pinB + G * (L - s[i]!));
    }
  }
  // Passing over or under other roads (M19): the least and most height at each sample, with the
  // slopes up and down to them. The profile is held there however far it strays from the ground.
  const floor = new Float64Array(n).fill(-Infinity);
  const ceil = new Float64Array(n).fill(Infinity);
  const deck = new Uint8Array(n);
  for (const lim of limits) {
    for (let i = 0; i < n; i++) {
      const off = Math.max(0, Math.abs(s[i]! - lim.s) - lim.half);
      if (lim.min !== undefined) {
        floor[i] = Math.max(floor[i]!, lim.min - G * off);
        if (off === 0) deck[i] = 1;
      }
      if (lim.max !== undefined) ceil[i] = Math.min(ceil[i]!, lim.max + G * off);
    }
  }
  for (let i = 0; i < n; i++) {
    if (Math.max(bandLo[i]!, floor[i]!) > Math.min(bandHi[i]!, ceil[i]!) + 1e-6) {
      out.fail = {
        reason:
          floor[i]! > -Infinity
            ? `Too steep to pass over the road it crosses: ${roadName(type)} needs about ${Math.round(GRADE_SEP.clearance / G)} m each side to climb over it`
            : `No room to pass under the viaduct here`,
        at: i,
      };
      return out;
    }
    if (deck[i] && ((i === 0 && !joins[0]) || (i === n - 1 && !joins[1]))) {
      out.fail = { reason: 'Too close to the road it passes over: end it further away', at: i };
      return out;
    }
  }
  const lim = limits.length ? { floor, ceil } : null;
  // 3. The profile: within the grade limit, as close to the smoothed ground as it can be.
  const h = out.h;
  if (!fit(s, sm, bandLo, bandHi, G, FILL_SHARE, pinA, pinB, h, lim)) {
    // Shouldn't happen once the band above is open everywhere; refuse rather than plan the road at
    // height 0, as a profile that was never written would.
    out.fail = {
      reason: "Can't find an even grade for this road here: try a slightly different line",
      at: 0,
    };
    return out;
  }
  // Cutting too deep? Try again letting fill run tall: a viaduct beats an impossible cutting.
  let deepest = 0;
  for (let i = 0; i < n; i++) if (ground[i]! >= SHORE_HEIGHT) deepest = Math.max(deepest, ground[i]! - h[i]!);
  if (deepest > GRADING.maxCut) {
    const alt = new Float32Array(n);
    const fitted = fit(s, sm, bandLo, bandHi, G, 4, pinA, pinB, alt, lim);
    let altDeepest = 0;
    for (let i = 0; i < n; i++)
      if (ground[i]! >= SHORE_HEIGHT) altDeepest = Math.max(altDeepest, ground[i]! - alt[i]!);
    const endsDown =
      alt[0]! - ground[0]! <= GRADING.maxFill && alt[n - 1]! - ground[n - 1]! <= GRADING.maxFill;
    if (fitted && altDeepest < deepest && endsDown) h.set(alt);
  }

  // 4. Cut and fill (the earthworks themselves are planned in earthworks.ts), and viaducts where
  // the fill would be too tall.
  for (let i = 0; i < n; i++) {
    const d = h[i]! - ground[i]!;
    const ds = i === 0 || i === n - 1 ? step / 2 : step;
    if (i > 0) out.grade = Math.max(out.grade, Math.abs(h[i]! - h[i - 1]!) / (s[i]! - s[i - 1]! || 1));
    if (ground[i]! < SHORE_HEIGHT) continue; // water: bridges are planned separately
    if (d > GRADING.maxFill || deck[i]) {
      out.raised[i] = 1;
      out.raisedLength += ds;
      out.maxFill = Math.max(out.maxFill, d);
      continue;
    }
    if (d < -GRADING.maxCut && !out.fail)
      out.fail = {
        reason: `Too steep: the ground here rises ${percent(out.groundGrade)} and ${roadName(type)} can climb ${percent(G)}, so it would need a ${Math.ceil(-d)} m cutting (${GRADING.maxCut} m at most). Go round the hill, or wind up it`,
        at: i,
      };
    if (d > 0) out.maxFill = Math.max(out.maxFill, d);
    else out.maxCut = Math.max(out.maxCut, -d);
  }
  return out;
}

/** Fill allowed per metre of cut when fitting a profile (tall fill means a viaduct). */
const FILL_SHARE = GRADING.maxFill / GRADING.maxCut;

/**
 * Fit a profile within the grade limit that strays as little as possible from the smoothed ground
 * `sm` (least worst cut, with fill held to `fillShare` of it), and within that hugs the ground
 * wherever it can. Bisects on the worst cut. False (with `out` untouched) when no profile fits.
 */
function fit(
  s: Float64Array,
  sm: Float64Array,
  bandLo: Float64Array,
  bandHi: Float64Array,
  G: number,
  fillShare: number,
  pinA: number | null,
  pinB: number | null,
  out: Float32Array,
  lim: Limits | null,
): boolean {
  const top = Math.max(...sm, pinA ?? -Infinity, pinB ?? -Infinity);
  const bottom = Math.min(...sm, pinA ?? Infinity, pinB ?? Infinity);
  let lo = 0;
  let hi = (top - bottom) / Math.min(1, fillShare) + 1;
  while (hi - lo > 0.05) {
    const mid = (lo + hi) / 2;
    if (fitProfile(s, sm, bandLo, bandHi, G, mid, fillShare, out, lim)) hi = mid;
    else lo = mid;
  }
  return fitProfile(s, sm, bandLo, bandHi, G, hi, fillShare, out, lim);
}

/** Heights forced by passing over or under other roads, with their slopes (M19). */
type Limits = { floor: Float64Array; ceil: Float64Array };

/**
 * Is there a profile within `eps` of cut and `fillShare` × eps of fill of `sm`, inside the band,
 * climbing at most `G`? If so, write the one closest to `sm` into `out`. Forward pass: the heights
 * reachable at each sample; backward pass: pick within them.
 */
function fitProfile(
  s: Float64Array,
  sm: Float64Array,
  bandLo: Float64Array,
  bandHi: Float64Array,
  G: number,
  eps: number,
  fillShare: number,
  out: Float32Array,
  lim: Limits | null,
): boolean {
  const n = s.length;
  const rLo = new Float64Array(n);
  const rHi = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let lo = Math.max(bandLo[i]!, sm[i]! - eps);
    let hi = Math.min(bandHi[i]!, sm[i]! + eps * fillShare);
    if (lim) {
      // Forced heights override the window around the ground rather than widening it everywhere.
      const f = lim.floor[i]!;
      const c = lim.ceil[i]!;
      lo = Math.max(bandLo[i]!, f, Math.min(sm[i]! - eps, c));
      hi = Math.min(bandHi[i]!, c, Math.max(sm[i]! + eps * fillShare, f));
    }
    if (i > 0) {
      const d = (s[i]! - s[i - 1]!) * G;
      lo = Math.max(lo, rLo[i - 1]! - d);
      hi = Math.min(hi, rHi[i - 1]! + d);
    }
    // (Forced heights and their slopes get some slack.)
    if (lo > hi + (lim ? 1e-3 : 1e-9)) return false;
    rLo[i] = lo;
    rHi[i] = Math.max(lo, hi);
  }
  out[n - 1] = Math.min(rHi[n - 1]!, Math.max(rLo[n - 1]!, sm[n - 1]!));
  for (let i = n - 2; i >= 0; i--) {
    const d = (s[i + 1]! - s[i]!) * G;
    const lo = Math.max(rLo[i]!, out[i + 1]! - d);
    const hi = Math.min(rHi[i]!, out[i + 1]! + d);
    out[i] = Math.min(hi, Math.max(lo, sm[i]!));
  }
  return true;
}

function roadName(type: RoadTypeId): string {
  const n = ROAD_TYPES[type].name.toLowerCase();
  return /^[aeiou]/.test(n) ? `an ${n}` : `a ${n}`;
}
