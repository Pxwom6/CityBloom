import { BufferAttribute, BufferGeometry, type Sphere } from 'three';
import { BASE_DEPTH } from '../client/lotGround';
import type { ModelData } from './assets/builder';

/**
 * Merging models into one mesh: growing vertex arrays, and a model appended in world space
 * (position and yaw), darkened if abandoned or burnt, its windows lit for this copy.
 */

export class Arrays {
  pos: Float32Array;
  nrm: Float32Array;
  col: Float32Array;
  emi: Float32Array;
  clip: Float32Array | null;
  n = 0;
  /**
   * Triangles that cast no shadow worth drawing (panes, small fittings, anything flat on the
   * ground), kept apart and put after the rest, so the shadow pass draws only the first part
   * (M26). Null: every triangle in one run.
   */
  rest: Arrays | null;
  /**
   * Sized exactly beforehand (M49: `sizes`): the casters and the rest share one set of arrays, the
   * rest written after the casters, so `geometry()` hands them over without growing or copying.
   */
  private whole: {
    pos: Float32Array;
    nrm: Float32Array;
    col: Float32Array;
    emi: Float32Array;
    clip: Float32Array | null;
  } | null = null;

  /**
   * `sizes`: the vertices that will be appended (casters, and with `split` the rest), when known:
   * nothing grows. Without it the arrays start small and double as needed.
   */
  constructor(withClip: boolean, split = false, sizes?: { casters: number; rest: number }) {
    if (sizes) {
      const total = sizes.casters + (split ? sizes.rest : 0);
      const w = {
        pos: new Float32Array(3 * total),
        nrm: new Float32Array(3 * total),
        col: new Float32Array(3 * total),
        emi: new Float32Array(total),
        clip: withClip ? new Float32Array(total) : null,
      };
      this.whole = w;
      const c = sizes.casters;
      this.pos = w.pos.subarray(0, 3 * c);
      this.nrm = w.nrm.subarray(0, 3 * c);
      this.col = w.col.subarray(0, 3 * c);
      this.emi = w.emi.subarray(0, c);
      this.clip = w.clip ? w.clip.subarray(0, c) : null;
      this.rest = split ? new Arrays(withClip) : null;
      if (this.rest) {
        this.rest.pos = w.pos.subarray(3 * c);
        this.rest.nrm = w.nrm.subarray(3 * c);
        this.rest.col = w.col.subarray(3 * c);
        this.rest.emi = w.emi.subarray(c);
        this.rest.clip = w.clip ? w.clip.subarray(c) : null;
      }
      return;
    }
    this.pos = new Float32Array(3 * 4096);
    this.nrm = new Float32Array(3 * 4096);
    this.col = new Float32Array(3 * 4096);
    this.emi = new Float32Array(4096);
    this.clip = withClip ? new Float32Array(4096) : null;
    this.rest = split ? new Arrays(withClip) : null;
  }

  reserve(extra: number): void {
    const need = this.n + extra;
    if (need <= this.emi.length) return;
    // Sized beforehand: nothing may grow (a size reckoned wrong would split the shared arrays).
    if (this.whole) throw new Error('Arrays: more vertices than were sized for');
    const cap = Math.max(need, this.emi.length * 2);
    const grow = (a: Float32Array, k: number) => {
      const b = new Float32Array(cap * k);
      b.set(a);
      return b;
    };
    this.pos = grow(this.pos, 3);
    this.nrm = grow(this.nrm, 3);
    this.col = grow(this.col, 3);
    this.emi = grow(this.emi, 1);
    if (this.clip) this.clip = grow(this.clip, 1);
  }

  /** Vertices in all, the shadowless ones included. */
  get total(): number {
    return this.n + (this.rest?.n ?? 0);
  }

  /** The merged geometry; `bounds` when its bounding sphere is known already (M49: no pass over every vertex). */
  geometry(bounds?: Sphere): BufferGeometry {
    const g = new BufferGeometry();
    const r = this.rest;
    const w = this.whole;
    // Filled exactly as sized: the shared arrays are the geometry's as they stand.
    const exact = w && this.n * 3 === this.pos.length && (!r || r.n * 3 === r.pos.length);
    const join = (a: Float32Array, b: Float32Array | undefined, k: number): Float32Array => {
      const out = new Float32Array((this.n + (r?.n ?? 0)) * k);
      out.set(a.subarray(0, this.n * k));
      if (r && b) out.set(b.subarray(0, r.n * k), this.n * k);
      return out;
    };
    g.setAttribute('position', new BufferAttribute(exact ? w.pos : join(this.pos, r?.pos, 3), 3));
    g.setAttribute('normal', new BufferAttribute(exact ? w.nrm : join(this.nrm, r?.nrm, 3), 3));
    g.setAttribute('color', new BufferAttribute(exact ? w.col : join(this.col, r?.col, 3), 3));
    g.setAttribute('emissive', new BufferAttribute(exact ? w.emi : join(this.emi, r?.emi, 1), 1));
    if (this.clip)
      g.setAttribute(
        'clipY',
        new BufferAttribute(exact && w.clip ? w.clip : join(this.clip, r?.clip ?? undefined, 1), 1),
      );
    // The vertices that cast shadows come first.
    g.userData.casters = this.n;
    if (bounds) g.boundingSphere = bounds;
    else g.computeBoundingSphere();
    return g;
  }
}

/** Vertices of a model that cast shadows (whole triangles), counted once per model (M49). */
const CASTERS = new WeakMap<ModelData, number>();
export function casterVertices(m: ModelData): number {
  let n = CASTERS.get(m);
  if (n === undefined) {
    n = 0;
    const tris = m.pos.length / 9;
    for (let t = 0; t < tris; t++) if (casts(m, t)) n += 3;
    CASTERS.set(m, n);
  }
  return n;
}

/** Shadow pass hooks for a mesh built from split `Arrays`: only the triangles that cast. */
export function drawCastersOnly(mesh: {
  onBeforeShadow: (...a: never[]) => void;
  onAfterShadow: (...a: never[]) => void;
}): void {
  mesh.onBeforeShadow = CASTERS_BEFORE as never;
  mesh.onAfterShadow = CASTERS_AFTER as never;
}
const CASTERS_BEFORE = (_r: unknown, _o: unknown, _c: unknown, _s: unknown, g: BufferGeometry) =>
  g.setDrawRange(0, (g.userData.casters as number | undefined) ?? Infinity);
const CASTERS_AFTER = (_r: unknown, _o: unknown, _c: unknown, _s: unknown, g: BufferGeometry) =>
  g.setDrawRange(0, Infinity);

/** Does triangle `t` of a model cast a shadow worth drawing? */
function casts(m: ModelData, t: number): boolean {
  if (m.shade) return m.shade[t] === 1;
  const v = t * 3;
  // A lit pane is set in a wall; anything flat on the ground casts nothing.
  if ((m.win && m.win[v]) || m.emi[v]! > 0) return false;
  return m.pos[v * 3 + 1]! > 0.3 || m.pos[v * 3 + 4]! > 0.3 || m.pos[v * 3 + 7]! > 0.3;
}

/** A number in 0..1 from two integers (which window of which building). */
function hash01(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

let litScratch = new Float32Array(256);

/**
 * The night glow of each window of one copy of a hand-made model: every copy lights its own
 * mix (phase 3), the same one each time it is drawn.
 */
function litWindows(chance: Float32Array, seed: number): Float32Array {
  if (litScratch.length < chance.length) litScratch = new Float32Array(chance.length * 2);
  for (let u = 0; u < chance.length; u++)
    litScratch[u] = hash01(seed, u) < chance[u]! ? 0.6 + 0.4 * hash01(seed ^ 0x5bd1e995, u) : 0;
  return litScratch;
}

/**
 * Transform a model into world space (position, yaw) and append it; optionally darken as abandoned.
 * `seed` tells one copy of a model from the next (its lit windows). `foot` is how far down the lot's
 * base goes (negative): further than every model has it where the ground falls away more than that.
 */
export function appendModel(
  out: Arrays,
  m: ModelData,
  x: number,
  y: number,
  z: number,
  yaw: number,
  abandoned: boolean | number = false,
  clipTo?: number,
  seed = 0,
  foot = -BASE_DEPTH,
): void {
  // true = abandoned (greyed, dark windows); a number = charred by fire to that degree (0..1).
  const char = typeof abandoned === 'number' ? abandoned : 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const { pos, nrm, col, emi } = m;
  const n = pos.length / 3;
  if (out.rest) {
    const cv = casterVertices(m);
    out.reserve(cv);
    out.rest.reserve(n - cv);
  } else out.reserve(n);
  const win = m.win;
  const lit = win && m.winChance ? litWindows(m.winChance, seed) : null;
  const dark = abandoned === true || char > 0.3;
  let dst = out;
  for (let i = 0; i < n; i++) {
    // Each triangle into the casters or the rest.
    if (i % 3 === 0) dst = out.rest && !casts(m, i / 3) ? out.rest : out;
    const lx = pos[i * 3]!;
    let ly = pos[i * 3 + 1]!;
    if (foot < -BASE_DEPTH && Math.abs(ly + BASE_DEPTH) < 0.01) ly = foot;
    const lz = pos[i * 3 + 2]!;
    const nx = nrm[i * 3]!;
    const nz = nrm[i * 3 + 2]!;
    const o = dst.n * 3;
    dst.pos[o] = x + lx * c + lz * s;
    dst.pos[o + 1] = y + ly;
    dst.pos[o + 2] = z - lx * s + lz * c;
    dst.nrm[o] = nx * c + nz * s;
    dst.nrm[o + 1] = nrm[i * 3 + 1]!;
    dst.nrm[o + 2] = -nx * s + nz * c;
    let r = col[i * 3]!;
    let g = col[i * 3 + 1]!;
    let bl = col[i * 3 + 2]!;
    if (char > 0) {
      const k = 1 - 0.75 * char;
      r *= k;
      g *= k * 0.92;
      bl *= k * 0.85;
    } else if (abandoned) {
      const grey = (r + g + bl) / 3;
      r = (r * 0.35 + grey * 0.65) * 0.62;
      g = (g * 0.35 + grey * 0.65) * 0.6;
      bl = (bl * 0.35 + grey * 0.65) * 0.58;
    }
    dst.col[o] = r;
    dst.col[o + 1] = g;
    dst.col[o + 2] = bl;
    // Season tags (negative) stay; windows go dark in an abandoned or burnt building.
    const e = lit && win![i] ? lit[win![i]! - 1]! : emi[i]!;
    dst.emi[dst.n] = e > 0 && dark ? 0 : e;
    if (dst.clip) dst.clip[dst.n] = clipTo ?? 1e6;
    dst.n++;
  }
}
