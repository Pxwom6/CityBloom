import { BufferAttribute, BufferGeometry, type Sphere } from 'three';
import { BASE_DEPTH } from '../client/lotGround';
import { rimCode, rimColour, type ModelData } from './assets/builder';

/**
 * Merging models into one mesh: growing vertex arrays, and a model appended in world space
 * (position and yaw), darkened if abandoned or burnt, its windows lit for this copy.
 */

/**
 * What a vertex of a merged mesh holds, 28 bytes of it (as floats it was 40, and a phone's city is mostly this):
 * where it is; which way it faces and its glow (`GLOW`); its colour; and for a window drawn from afar with its
 * frame, where in the window it lies (`PANE`) and the frame's colour, packed into the colour's fourth number. What
 * isn't such a window has that number to spare: there it says what the vertex goes round with (`TurnTable`; 0: nothing).
 */
interface Buffers {
  pos: Float32Array;
  /** Which way it faces, and its glow or its season's tag over `GLOW`. */
  face: Int8Array;
  /** Its colour (linear), and a frame's as `rimCode` packs it, or its row in the table of what turns. */
  paint: Uint16Array;
  /** Across and up a window, in half its glass (±1 at the glass's edge) over `PANE`; 0, 0: no window's frame. */
  pane: Int16Array;
  clip: Float32Array | null;
}

/** The largest glow or tag, either way. */
export const GLOW = 4;

const buffers = (n: number, clip: boolean): Buffers => ({
  pos: new Float32Array(3 * n),
  face: new Int8Array(4 * n),
  paint: new Uint16Array(4 * n),
  pane: new Int16Array(2 * n),
  clip: clip ? new Float32Array(n) : null,
});
/** Numbers a vertex in each. */
const PER = { pos: 3, face: 4, paint: 4, pane: 2, clip: 1 } as const;
const FIELDS = ['pos', 'face', 'paint', 'pane', 'clip'] as const;

const byte = (v: number) => Math.round(v * 127);
const short = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 65535);

/**
 * What the buildings' material reads (`makeMaterial`), for a mesh made outside a city's blocks: `n` vertices to
 * fill with `dress`. A material's fields are named in one place, so a view of its own can't fall behind them.
 */
export function dressing(n: number): { face: Int8Array; paint: Uint16Array; pane: Int16Array } {
  return { face: new Int8Array(4 * n), paint: new Uint16Array(4 * n), pane: new Int16Array(2 * n) };
}
export type Dressing = ReturnType<typeof dressing>;

/** One vertex's normal, colour (linear, 0 to 1) and glow (`ModelData.emi`). */
export function dress(
  d: Dressing,
  i: number,
  nx: number,
  ny: number,
  nz: number,
  r: number,
  g: number,
  b: number,
  glow: number,
): void {
  const k = i * 4;
  d.face[k] = byte(nx);
  d.face[k + 1] = byte(ny);
  d.face[k + 2] = byte(nz);
  d.face[k + 3] = byte(glow / GLOW);
  d.paint[k] = short(r);
  d.paint[k + 1] = short(g);
  d.paint[k + 2] = short(b);
}

/** It goes round with this row of the table of what turns (`TurnTable`; 0: it stands still). */
export function dressTurn(d: Dressing, i: number, row: number): void {
  d.paint[i * 4 + 3] = row;
}

/** Put it on a geometry; the attributes come back, for one that is written again. */
export function putOn(g: BufferGeometry, d: Dressing): BufferAttribute[] {
  const made = [
    ['face', new BufferAttribute(d.face, 4, true)],
    ['paint', new BufferAttribute(d.paint, 4, true)],
    ['pane', new BufferAttribute(d.pane, 2, true)],
  ] as const;
  return made.map(([name, a]) => {
    g.setAttribute(name, a);
    return a;
  });
}

export class Arrays {
  private b: Buffers;
  /** Room, in vertices, and how many there are. */
  private cap: number;
  n = 0;
  /** Does anything in it turn? */
  turns = false;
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
  private whole: Buffers | null = null;

  /**
   * `sizes`: the vertices that will be appended (casters, and with `split` the rest), when known:
   * nothing grows. Without it the arrays start small and double as needed.
   */
  constructor(withClip: boolean, split = false, sizes?: { casters: number; rest: number }) {
    if (sizes) {
      const c = sizes.casters;
      const w = (this.whole = buffers(c + (split ? sizes.rest : 0), withClip));
      const part = (from: number, to?: number): Buffers => ({
        pos: w.pos.subarray(3 * from, to === undefined ? undefined : 3 * to),
        face: w.face.subarray(4 * from, to === undefined ? undefined : 4 * to),
        paint: w.paint.subarray(4 * from, to === undefined ? undefined : 4 * to),
        pane: w.pane.subarray(2 * from, to === undefined ? undefined : 2 * to),
        clip: w.clip ? w.clip.subarray(from, to) : null,
      });
      this.b = part(0, c);
      this.cap = c;
      this.rest = split ? new Arrays(withClip) : null;
      if (this.rest) {
        this.rest.b = part(c);
        this.rest.cap = sizes.rest;
      }
      return;
    }
    this.cap = 4096;
    this.b = buffers(this.cap, withClip);
    this.rest = split ? new Arrays(withClip) : null;
  }

  reserve(extra: number): void {
    const need = this.n + extra;
    if (need <= this.cap) return;
    // Sized beforehand: nothing may grow (a size reckoned wrong would split the shared arrays).
    if (this.whole) throw new Error('Arrays: more vertices than were sized for');
    this.cap = Math.max(need, this.cap * 2);
    const from = this.b;
    this.b = buffers(this.cap, !!from.clip);
    for (const k of FIELDS) if (from[k]) this.b[k]!.set(from[k]);
  }

  /** One vertex more, where there is room for it. */
  push(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    r: number,
    g: number,
    bl: number,
    glow: number,
    clipTo: number,
  ): void {
    const { pos, face, paint, clip } = this.b;
    const i = this.n++;
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    face[i * 4] = byte(nx);
    face[i * 4 + 1] = byte(ny);
    face[i * 4 + 2] = byte(nz);
    face[i * 4 + 3] = byte(glow / GLOW);
    paint[i * 4] = short(r);
    paint[i * 4 + 1] = short(g);
    paint[i * 4 + 2] = short(bl);
    if (clip) clip[i] = clipTo;
  }

  /**
   * Every triangle of a hand-made look, where there is room for them: turned (`c`, `s`: its yaw's cosine and sine)
   * and put in its place, its colours as they are. What `appendModel` does with most of a city, corner by corner
   * the same, for a third of the time: a triangle faces one way, and its colours are packed already.
   *
   * In small goes on purpose, where each stands, then the rest, then what turns: all in one loop, Safari 26's engine kept too many
   * numbers at once, lost some of them after two thousand buildings or so, and every building it put together from
   * then on was gone from the map (e2e-xb/drawing.spec.ts, in WebKit).
   */
  pushLook(
    m: ModelData & Required<Pick<ModelData, 'packed' | 'shade'>>,
    x: number,
    y: number,
    z: number,
    c: number,
    s: number,
    lit: Float32Array | null,
    clipTo: number,
    foot: number,
    row0 = 0,
  ): void {
    const [casters, rest] = [this.n, this.rest?.n ?? 0];
    const again = () => {
      this.n = casters;
      if (this.rest) this.rest.n = rest;
    };
    this.standLook(m, x, y, z, c, s, clipTo, foot);
    again();
    this.dressLook(m, c, s, lit);
    if (!row0 || !m.turning) return;
    again();
    this.turnLook(m.shade, m.turning, row0);
  }

  /** … its corners where they stand, */
  private standLook(
    m: ModelData & Required<Pick<ModelData, 'packed' | 'shade'>>,
    x: number,
    y: number,
    z: number,
    c: number,
    s: number,
    clipTo: number,
    foot: number,
  ): void {
    const { pos, shade } = m;
    const deep = foot < -BASE_DEPTH;
    for (let t = 0; t < shade.length; t++) {
      const to = this.rest && !shade[t] ? this.rest : this;
      const { pos: at, clip } = to.b;
      for (let k = t * 9; k < t * 9 + 9; k += 3) {
        const i = to.n++;
        const lx = pos[k]!;
        const ly = pos[k + 1]!;
        const lz = pos[k + 2]!;
        at[i * 3] = x + lx * c + lz * s;
        at[i * 3 + 1] = y + (deep && Math.abs(ly + BASE_DEPTH) < 0.01 ? foot : ly);
        at[i * 3 + 2] = z - lx * s + lz * c;
        if (clip) clip[i] = clipTo;
      }
    }
  }

  /** … and which way they face, what they glow and their colours. */
  private dressLook(
    m: ModelData & Required<Pick<ModelData, 'packed' | 'shade'>>,
    c: number,
    s: number,
    lit: Float32Array | null,
  ): void {
    const { emi, win, shade, pane, rim } = m;
    const { nrm, col } = m.packed;
    for (let t = 0; t < shade.length; t++) {
      const to = this.rest && !shade[t] ? this.rest : this;
      const b = to.b;
      const nx = nrm[t * 9]! * (1 / 127);
      const nz = nrm[t * 9 + 2]! * (1 / 127);
      const fx = byte(nx * c + nz * s);
      const fy = nrm[t * 9 + 1]!;
      const fz = byte(-nx * s + nz * c);
      for (let k = t * 3; k < t * 3 + 3; k++) {
        const i = to.n++;
        const at = i * 4;
        b.face[at] = fx;
        b.face[at + 1] = fy;
        b.face[at + 2] = fz;
        const w = lit ? win![k]! : 0;
        b.face[at + 3] = byte((w ? lit![w - 1]! : emi[k]!) / GLOW);
        b.paint[at] = col[k * 3]!;
        b.paint[at + 1] = col[k * 3 + 1]!;
        b.paint[at + 2] = col[k * 3 + 2]!;
        if (pane && (pane[k * 2] || pane[k * 2 + 1])) {
          b.pane[i * 2] = pane[k * 2]!;
          b.pane[i * 2 + 1] = pane[k * 2 + 1]!;
          b.paint[at + 3] = rim![k]!;
        }
      }
    }
  }

  /** … and last what goes round, with its row of the table of what turns (what turns has no window's frame). */
  private turnLook(shade: Uint8Array, turning: ArrayLike<number>, row0: number): void {
    this.turns = true;
    for (let t = 0; t < shade.length; t++) {
      const to = this.rest && !shade[t] ? this.rest : this;
      const from = to.n;
      to.n += 3;
      if (!turning[t]) continue;
      for (let i = from; i < from + 3; i++) {
        to.b.paint[i * 4 + 3] = row0 + turning[t]! - 1;
        to.b.pane[i * 2] = to.b.pane[i * 2 + 1] = 0;
      }
    }
  }

  /** The last vertex lies in a window drawn with its frame: where, and the frame's colour. */
  frame(across: number, up: number, code: number): void {
    const i = this.n - 1;
    this.b.pane[i * 2] = across;
    this.b.pane[i * 2 + 1] = up;
    this.b.paint[i * 4 + 3] = code;
  }

  /** The last vertex goes round with this row of the table of what turns. */
  turn(row: number): void {
    this.b.paint[(this.n - 1) * 4 + 3] = row;
  }

  /** The row a vertex goes round with, or the colour of its window's frame (for tests). */
  row(i: number): number {
    return this.b.paint[i * 4 + 3]!;
  }
  /** A vertex's place and its glow (for tests). */
  at(i: number): [x: number, y: number, z: number] {
    const p = this.b.pos;
    return [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!];
  }
  glow(i: number): number {
    return (this.b.face[i * 4 + 3]! / 127) * GLOW;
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
    let all = w;
    // (Filled exactly as sized: the shared arrays are the geometry's as they stand.)
    if (!w || this.n !== this.cap || (r && r.n !== r.cap)) {
      all = buffers(this.total, !!this.b.clip);
      for (const k of FIELDS) {
        const to = all[k];
        if (!to) continue;
        to.set(this.b[k]!.subarray(0, this.n * PER[k]));
        if (r) to.set(r.b[k]!.subarray(0, r.n * PER[k]), this.n * PER[k]);
      }
    }
    g.setAttribute('position', new BufferAttribute(all!.pos, 3));
    g.setAttribute('face', new BufferAttribute(all!.face, 4, true));
    g.setAttribute('paint', new BufferAttribute(all!.paint, 4, true));
    g.setAttribute('pane', new BufferAttribute(all!.pane, 2, true));
    if (all!.clip) g.setAttribute('clipY', new BufferAttribute(all!.clip, 1));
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

const TINTED = new Float64Array(3);

/**
 * Transform a model into world space (position, yaw) and append it; optionally darken as abandoned.
 * `seed` tells one copy of a model from the next (its lit windows). `foot` is how far down the lot's
 * base goes (negative): further than every model has it where the ground falls away more than that. `row0`: the
 * first of the building's rows in the table of what turns (`TurnTable.take`); without, it is all still.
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
  row0 = 0,
): void {
  // true = abandoned (greyed, dark windows); a number = charred by fire to that degree (0..1).
  const char = typeof abandoned === 'number' ? abandoned : 0;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const { pos, emi, packed } = m;
  const { nrm, col } = packed ?? m;
  // (What a whole number of a packed one stands for.)
  const [turn, shade] = packed ? [1 / 127, 1 / 65535] : [1, 1];
  const n = pos.length / 3;
  if (out.rest) {
    const cv = casterVertices(m);
    out.reserve(cv);
    out.rest.reserve(n - cv);
  } else out.reserve(n);
  const win = m.win;
  const lit = win && m.winChance ? litWindows(m.winChance, seed) : null;
  if (packed && m.shade && !abandoned)
    return out.pushLook(m as Required<ModelData>, x, y, z, c, s, lit, clipTo ?? 1e6, foot, row0);
  const turning = row0 ? m.turning : undefined;
  if (turning) out.turns = true;
  const dark = abandoned === true || char > 0.3;
  const pane = m.pane;
  /** A colour as this copy wears it, into `TINTED`. */
  const tint = (r: number, g: number, b: number) => {
    if (char > 0) {
      const k = 1 - 0.75 * char;
      r *= k;
      g *= k * 0.92;
      b *= k * 0.85;
    } else if (abandoned) {
      const grey = (r + g + b) / 3;
      r = (r * 0.35 + grey * 0.65) * 0.62;
      g = (g * 0.35 + grey * 0.65) * 0.6;
      b = (b * 0.35 + grey * 0.65) * 0.58;
    }
    TINTED[0] = r;
    TINTED[1] = g;
    TINTED[2] = b;
  };
  let dst = out;
  for (let i = 0; i < n; i++) {
    // Each triangle into the casters or the rest.
    if (i % 3 === 0) dst = out.rest && !casts(m, i / 3) ? out.rest : out;
    const lx = pos[i * 3]!;
    let ly = pos[i * 3 + 1]!;
    if (foot < -BASE_DEPTH && Math.abs(ly + BASE_DEPTH) < 0.01) ly = foot;
    const lz = pos[i * 3 + 2]!;
    const nx = nrm[i * 3]! * turn;
    const nz = nrm[i * 3 + 2]! * turn;
    tint(col[i * 3]! * shade, col[i * 3 + 1]! * shade, col[i * 3 + 2]! * shade);
    // Season tags (negative) stay; windows go dark in an abandoned or burnt building.
    const e = lit && win![i] ? lit[win![i]! - 1]! : emi[i]!;
    dst.push(
      x + lx * c + lz * s,
      y + ly,
      z - lx * s + lz * c,
      nx * c + nz * s,
      nrm[i * 3 + 1]! * turn,
      -nx * s + nz * c,
      TINTED[0]!,
      TINTED[1]!,
      TINTED[2]!,
      e > 0 && dark ? 0 : e,
      clipTo ?? 1e6,
    );
    const mine = turning?.[Math.floor(i / 3)];
    if (mine) dst.turn(row0 + mine - 1);
    else if (pane && (pane[i * 2] || pane[i * 2 + 1])) {
      const code = m.rim![i]!;
      tint(...rimColour(code));
      dst.frame(pane[i * 2]!, pane[i * 2 + 1]!, rimCode(TINTED[0]!, TINTED[1]!, TINTED[2]!, code >> 12));
    }
  }
}
