import { Color } from 'three';
import { LETTERED, SHOW, type Show } from '../../data/showpieces';
import {
  DRIVEN_GROUPS,
  TRI_FAR,
  TRI_GROUND,
  TRI_NEAR,
  TRI_PARTY_NEG,
  TRI_PARTY_POS,
  TRI_SKY,
  TRI_TWO_SIDED,
  UNIT_DARK,
  UNIT_GLOW,
  UNIT_SHOP,
  type BakedModel,
  type BakedUnit,
  type Turn,
} from '../../models/baked';
import { ROLES, type Role } from '../../models/spec';
import { putTurn } from '../../models/turns';
import {
  PANE,
  SURF_CAR,
  SURF_GRASS,
  SURF_HEDGE,
  OWN_GLOW,
  modelRng,
  rimCode,
  rimShape,
  type ModelData,
} from './builder';
import { PALETTES } from './models';
import type { PaintId } from '../../data/paints';
import { glowOf, paintCopy, type Canvas, type Tone, type Use } from '../paints';

/**
 * Hand-made models in the game (phase 3). The build converts each GLB into triangles tagged by
 * material role, window and part (src/models); here a design becomes a drawable model for one
 * lot or site: as many copies side by side as fill the lot's width, each repainted from the
 * game's palettes and perhaps mirrored, standing on the game's lot base, with the generator's
 * darkening near the ground, windows each copy lights for itself, and its far and skyline
 * versions.
 */

const ROLE = Object.fromEntries(ROLES.map((r, i) => [r, i])) as Record<Role, number>;
const GROUP = Object.fromEntries(DRIVEN_GROUPS.map((g, i) => [g, i + 1])) as Record<string, number>;

/** The palettes a repainted role may take, by how the model's own colour reads. */
const WALL_FAMILIES = [
  PALETTES.wallsR,
  PALETTES.wallsRich,
  PALETTES.wallsC,
  PALETTES.wallsI,
  PALETTES.brick,
  PALETTES.modern,
  PALETTES.sunny,
];
const FAMILIES: Partial<Record<Role, Color[][]>> = {
  wall: WALL_FAMILIES,
  wall_alt: WALL_FAMILIES,
  roof: [PALETTES.roofs],
  awning: [PALETTES.awnings],
  sign: [PALETTES.signs],
};
/** A colour further than this (in sRGB) from every palette is the model's own: it is kept. */
const OWN_COLOUR = 0.2;

const srgb = new Color();
function distance(a: Color, b: Color): number {
  const ar = srgb.copy(a).convertLinearToSRGB().r;
  const ag = srgb.g;
  const ab = srgb.b;
  srgb.copy(b).convertLinearToSRGB();
  return Math.hypot(ar - srgb.r, ag - srgb.g, ab - srgb.b);
}

/** The palette nearest a colour: brick stays brick, pastels stay pastel. Null: keep the colour. */
export function nearestPalette(role: Role, c: Color): Color[] | null {
  let best: Color[] | null = null;
  let bestD = OWN_COLOUR;
  for (const family of FAMILIES[role] ?? []) {
    for (const p of family) {
      const d = distance(c, p);
      if (d < bestD) {
        bestD = d;
        best = family;
      }
    }
  }
  return best;
}

export interface HandOptions {
  /** The lot or site (m): along the road, and away from it. */
  W: number;
  D: number;
  /** What makes this copy itself: its paint, mirroring and (with the building) its lit windows. */
  seed: number;
  /**
   * Which of its design's looks this is (0, 1, 2 …): the walls take the palette's colours in
   * turn, mirrored every other look, so no two looks of a design come out the same until every
   * combination is used. The seed if not given.
   */
  rank?: number;
  /** The chance a window is lit at night. */
  lit: number;
  /** Copies may be mirrored left to right (zoned buildings; a civic site's layout is fixed). */
  mirror: boolean;
  /** The lot base under it: the colour of its top (the yard a shallow model leaves), or none. */
  base: Color | null;
  /** A zoned building's zone: what it makes of a yard behind it (M27). */
  yard?: 'R' | 'C' | 'I';
  /** How full the landfill is (0..1): the mound rises with it. */
  fill?: number;
  /** A project being built: the share of the model's height raised so far, and what isn't there yet. */
  reveal?: number;
  bare?: boolean;
  /**
   * Roles this model keeps in its own colours though the game would repaint them: a civic
   * building's signs and awnings say what it is (a hospital's red cross).
   */
  own?: readonly Role[];
  /** The paint its city or district wears (`src/render/paints.ts`); none: as built. */
  paint?: PaintId | null;
}

const STONE = PALETTES.stone;
/** The lot base's top, above the model's zero (m); a model's own ground lies above it (`GROUND_FLOOR`). */
export const BASE_TOP = 0.04;
const EARTH = new Color('#8b7355');

const byte = (v: number) => Math.round(v * 127);
const short = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 65535);

/**
 * A packed normal kept within what a byte holds however its street runs. Rounded up both across and along it could
 * be longer than 127, and a building turned to have that face square on wrote 128, which a byte reads as -128: one
 * side of a round tower lit from the back.
 */
function shorten(nrm: Int8Array, at: number): void {
  const x = nrm[at]!;
  const z = nrm[at + 2]!;
  if (x * x + z * z < 127.5 * 127.5) return;
  if (Math.abs(x) > Math.abs(z)) nrm[at] = x - Math.sign(x);
  else nrm[at + 2] = z - Math.sign(z);
}

/** Triangles being gathered for one level of detail. */
class Soup {
  /** The last one's arrays, for the next: a city's looks are painted by the hundred as it opens. */
  private static spare: Soup | null = null;
  static take(): Soup {
    const s = Soup.spare ?? new Soup();
    Soup.spare = null;
    return s;
  }

  /** Per corner: where it is, the way its triangle faces, its colour, its glow and its window. */
  private pos = new Float32Array(9 * 1024);
  private nrm = new Int8Array(9 * 1024);
  private col = new Uint16Array(9 * 1024);
  private emi = new Float32Array(3 * 1024);
  private win = new Uint16Array(3 * 1024);
  /** Per triangle: does it cast a shadow worth drawing (M26); `casting` for the next ones. */
  private shade = new Uint8Array(1024);
  /** Per corner of a window drawn with its frame: where in it, and the frame's colour (`ModelData.pane`, `rim`). */
  private pane: Int16Array | null = null;
  private rim: Uint16Array | null = null;
  /** The window the next triangles are, if they are one of those. */
  framing: Framing | null = null;
  /** Per triangle: what it goes round with (`ModelData.turning`), and what the next ones do. */
  private turn: Uint16Array | null = null;
  turning = 0;
  /** The colour last painted with, and as it is written down. */
  private dye = [NaN, NaN, NaN];
  private dyed = [0, 0, 0];
  /** Triangles so far. */
  private n = 0;
  /** The highest point drawn. */
  maxY = -Infinity;
  casting = false;

  /** Room for this many more triangles. */
  private room(more: number): void {
    const need = this.n + more;
    if (need <= this.shade.length) return;
    const cap = Math.max(need, this.shade.length * 2);
    const grown = <A extends Float32Array | Int16Array | Int8Array | Uint16Array | Uint8Array>(
      to: A,
      from: A,
    ): A => (to.set(from), to);
    this.pos = grown(new Float32Array(9 * cap), this.pos);
    this.nrm = grown(new Int8Array(9 * cap), this.nrm);
    this.col = grown(new Uint16Array(9 * cap), this.col);
    this.emi = grown(new Float32Array(3 * cap), this.emi);
    this.win = grown(new Uint16Array(3 * cap), this.win);
    this.shade = grown(new Uint8Array(cap), this.shade);
    if (this.pane) this.pane = grown(new Int16Array(6 * cap), this.pane);
    if (this.rim) this.rim = grown(new Uint16Array(3 * cap), this.rim);
    if (this.turn) this.turn = grown(new Uint16Array(cap), this.turn);
  }

  /** A triangle, its corners counter-clockwise from outside; colour darkened near the ground. */
  tri(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number,
    col: Color,
    emi: number,
    win: number,
  ): void {
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-9) return;
    this.room(1);
    const { pos, nrm } = this;
    const t = this.n++;
    const v = t * 9;
    pos[v] = ax;
    pos[v + 1] = ay;
    pos[v + 2] = az;
    pos[v + 3] = bx;
    pos[v + 4] = by;
    pos[v + 5] = bz;
    pos[v + 6] = cx;
    pos[v + 7] = cy;
    pos[v + 8] = cz;
    nrm[v] = byte(nx / l);
    nrm[v + 1] = byte(ny / l);
    nrm[v + 2] = byte(nz / l);
    shorten(nrm, v);
    for (let k = v + 3; k < v + 9; k++) nrm[k] = nrm[k - 3]!;
    this.maxY = Math.max(this.maxY, ay, by, cy);
    this.shade[t] = this.casting ? 1 : 0;
    const { dye, dyed } = this;
    if (col.r !== dye[0] || col.g !== dye[1] || col.b !== dye[2]) {
      dyed[0] = short((dye[0] = col.r));
      dyed[1] = short((dye[1] = col.g));
      dyed[2] = short((dye[2] = col.b));
    }
    this.corner(t * 3, ay, col, emi, win);
    this.corner(t * 3 + 1, by, col, emi, win);
    this.corner(t * 3 + 2, cy, col, emi, win);
    if (this.turning) (this.turn ??= new Uint16Array(this.shade.length))[t] = this.turning;
    if (!this.framing) return;
    this.pane ??= new Int16Array(2 * this.win.length);
    this.rim ??= new Uint16Array(this.win.length);
    for (let k = 0; k < 3; k++) this.frame(t * 3 + k, this.framing);
  }

  /** Where in its window a corner lies, and the frame's colour there (darkened near the ground as a wall is). */
  private frame(i: number, f: Framing): void {
    const [x, y, z] = [this.pos[i * 3]!, this.pos[i * 3 + 1]!, this.pos[i * 3 + 2]!];
    const code = (v: number) => Math.max(-32767, Math.min(32767, Math.round((v / PANE) * 32767)));
    this.pane![i * 2] = code(x * f.x + z * f.z + f.along);
    this.pane![i * 2 + 1] = code(y * f.y + f.up);
    const ao = 0.78 + 0.22 * Math.min(1, y / 3);
    this.rim![i] = rimCode(f.col.r * ao, f.col.g * ao, f.col.b * ao, f.shape);
  }

  private corner(i: number, y: number, col: Color, emi: number, win: number): void {
    // The generator's baked darkening at the foot of walls (panes that light are left clear).
    if (y >= 3 || emi > 0 || win > 0) {
      this.col[i * 3] = this.dyed[0]!;
      this.col[i * 3 + 1] = this.dyed[1]!;
      this.col[i * 3 + 2] = this.dyed[2]!;
    } else {
      const ao = 0.78 + 0.22 * (y / 3);
      this.col[i * 3] = short(col.r * ao);
      this.col[i * 3 + 1] = short(col.g * ao);
      this.col[i * 3 + 2] = short(col.b * ao);
    }
    this.emi[i] = emi;
    this.win[i] = win;
  }

  /** Add a generated model (an annex, a building site's cranes) as it is. */
  add(m: ModelData): void {
    const { pos, nrm, col, emi } = m;
    const more = emi.length / 3;
    this.room(more);
    for (let i = 1; i < pos.length; i += 3) this.maxY = Math.max(this.maxY, pos[i]!);
    this.pos.set(pos, this.n * 9);
    for (let i = 0, at = this.n * 9; i < more * 9; i++, at++) {
      this.nrm[at] = byte(nrm[i]!);
      this.col[at] = short(col[i]!);
    }
    for (let at = this.n * 9; at < (this.n + more) * 9; at += 3) shorten(this.nrm, at);
    this.emi.set(emi, this.n * 3);
    this.win.fill(0, this.n * 3, (this.n + more) * 3);
    // A generated piece casts but for its lit panes and what lies on the ground.
    for (let t = 0; t < more; t++)
      this.shade[this.n + t] = m.shade
        ? m.shade[t]!
        : emi[t * 3]! <= 0 && Math.max(pos[t * 9 + 1]!, pos[t * 9 + 4]!, pos[t * 9 + 7]!) > 0.3
          ? 1
          : 0;
    this.n += more;
  }

  /** The finished model. This one is empty again, and the next to paint may take it. */
  build(height: number, winChance: Float32Array): ModelData {
    const n = this.n;
    const packed = { nrm: this.nrm.slice(0, n * 9), col: this.col.slice(0, n * 9) };
    const made: ModelData = {
      pos: this.pos.slice(0, n * 9),
      packed,
      get nrm() {
        return Float32Array.from(packed.nrm, (v) => v / 127);
      },
      get col() {
        return Float32Array.from(packed.col, (v) => v / 65535);
      },
      emi: this.emi.slice(0, n * 3),
      height,
      win: this.win.slice(0, n * 3),
      winChance,
      shade: this.shade.slice(0, n),
      ...(this.pane && this.rim ? { pane: this.pane.slice(0, n * 6), rim: this.rim.slice(0, n * 3) } : {}),
      ...(this.turn ? { turning: this.turn.slice(0, n) } : {}),
    };
    this.n = 0;
    this.maxY = -Infinity;
    this.casting = false;
    this.framing = this.pane = this.rim = this.turn = null;
    this.turning = 0;
    Soup.spare = this;
    return made;
  }
}

/** Where a point lies in a window: `x·x + z·z + along` across it and `y·y + up` up it, ±1 at its glass's edge. */
interface Framing {
  x: number;
  z: number;
  along: number;
  y: number;
  up: number;
  col: Color;
  shape: number;
}

interface Copy {
  x: number;
  z: number;
  mirror: boolean;
  /** Colour by role for this copy. */
  paint: (Color | undefined)[];
  /** The first window of this copy among the whole model's, and what turns before its own does. */
  unit0: number;
  turn0: number;
  /** A neighbour in the row hides this copy's side: at +x, at −x. */
  joinPos: boolean;
  joinNeg: boolean;
  scale: number;
  y: number;
  /** Set into another model's site, which has its own ground: its lawns and paving go. */
  inset?: boolean;
  /** Turned half round (an annex built onto the back of its building, facing out). */
  turn?: boolean;
}

/** Where in its palette a design's role starts (a small hash of the two). */
function offset(id: string, role: Role): number {
  let h = 7;
  for (const ch of `${id}:${role}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 97;
}

/** A design's own colours by role, and the palettes they would be repainted from: the same for all its looks. */
interface Wardrobe {
  own: (Color | undefined)[];
  families: [role: Role, family: Color[]][];
  /** What a paint may colour of it, once it has been asked. */
  canvas?: Canvas;
}
const wardrobes = new WeakMap<BakedModel['colors'], Wardrobe>();
function wardrobe(model: BakedModel): Wardrobe {
  let w = wardrobes.get(model.colors);
  if (!w) {
    const own = ROLES.map((_, i) => {
      const c = model.colors[i];
      return c ? new Color(c[0], c[1], c[2]) : undefined;
    });
    const families = (Object.keys(FAMILIES) as Role[]).flatMap((role): Wardrobe['families'] => {
      const base = own[ROLE[role]];
      const family = base && nearestPalette(role, base);
      return family ? [[role, family]] : [];
    });
    wardrobes.set(model.colors, (w = { own, families }));
  }
  return w;
}
const hexes = new WeakMap<Color, string>();
/** A colour's code, kept: palettes and designs keep their colours. */
function hexOf(c: Color): string {
  let h = hexes.get(c);
  if (h === undefined) hexes.set(c, (h = c.getHexString()));
  return h;
}

/** White as a design's trim is by default, and as good as that. */
const PLAIN_TRIM = new Color('#fdfaf3');
const GLASS = [ROLE.glass, ROLE.shop_glass];
export const useOf = (def: string): Use =>
  def[0] === 'R' ? 'homes' : def[0] === 'I' ? 'works' : def[1] === '2' ? 'offices' : 'shops';

/** What a paint may colour of a design: what the game repaints anyway, its doors and its plain white trim. */
function canvasOf(model: BakedModel): Canvas {
  const w = wardrobe(model);
  if (w.canvas) return w.canvas;
  const of = (role: Role) => w.families.find(([r]) => r === role)?.[1];
  const tone = (role: Role): Tone | null => {
    const f = of(role);
    return !f ? null : f === PALETTES.brick ? 'brick' : f === PALETTES.sunny ? 'sunny' : 'pale';
  };
  const trim = w.own[ROLE.trim];
  const wall = w.own[ROLE.wall] ?? w.own[ROLE.wall_alt];
  return (w.canvas = {
    id: model.id,
    use: useOf(model.def),
    wall: tone('wall'),
    wall_alt: tone('wall_alt'),
    roof: !!of('roof'),
    awning: !!of('awning'),
    sign: !!of('sign'),
    door: !!w.own[ROLE.door],
    trim: !!trim && distance(trim, PLAIN_TRIM) < 0.04,
    own: wall ? parseInt(hexOf(wall), 16) : 0xffffff,
    glass: GLASS.flatMap((r) => (w.own[r] ? [parseInt(hexOf(w.own[r]!), 16)] : [])),
  });
}

/** Where a model's copies stand on a lot, and how each is painted. */
function layout(model: BakedModel, o: HandOptions): Copy[] {
  const n = Math.max(1, Math.round(o.W / model.w));
  const r = modelRng((o.seed + 1) * 7919 + model.design * 131 + n * 17);
  // A model shallower than its lot stands at the front, its steps and awnings inside the lot.
  const spare = o.D - model.d;
  const back = spare > 0.01 ? Math.min(spare, model.over.front > 0.05 ? model.over.front + 0.3 : 0) : 0;
  const z = -o.D / 2 + model.d / 2 + back;
  const { own, families } = wardrobe(model);
  const rank = o.rank ?? o.seed;
  const copies: Copy[] = [];
  for (let k = 0; k < n; k++) {
    const paint = [...own];
    // How many colours the first repainted role (the walls) could take.
    let turns = 0;
    for (const [role, family] of families) {
      if (o.own?.includes(role)) continue;
      let pick: Color;
      if (!turns) {
        // The walls in turn: look by look, and copy by copy along a row.
        turns = family.length;
        pick = family[(rank + k) % family.length]!;
      } else if (k === 0) {
        // The roof and the rest in turn too, from a place of the design's own, so one design two
        // lots along doesn't come back under the same roof (the walls' creams differ little); a
        // second wall colour not the first's.
        const at = (rank + offset(model.id, role)) % family.length;
        pick = family[at]!;
        if (family.length > 1 && paint[ROLE.wall]?.equals(pick)) pick = family[(at + 1) % family.length]!;
      } else {
        // Neighbours in a row are painted differently.
        const before = copies[k - 1]?.paint[ROLE[role]];
        pick = family[Math.floor(r() * family.length)]!;
        for (let tries = 0; tries < 4 && before && pick.equals(before) && family.length > 1; tries++)
          pick = family[Math.floor(r() * family.length)]!;
      }
      paint[ROLE[role]] = pick;
    }
    // The first copy is mirrored every other look, so a street of one design doesn't keep its
    // garage on one side; with an even number of wall colours the order turns over each time
    // they come round, so no two looks agree until every colour has been both ways. Along a row,
    // at random.
    const turn = turns % 2 === 0 && turns ? rank + Math.floor(rank / turns) : rank;
    const flip = k === 0 ? turn % 2 === 1 : r() < 0.5;
    copies.push({
      x: -o.W / 2 + model.w * (k + 0.5),
      z,
      mirror: o.mirror && flip && !LETTERED.has(model.id),
      paint,
      unit0: k * model.units.length,
      turn0: k * (model.turns?.length ?? 0),
      joinPos: model.party && k < n - 1,
      joinNeg: model.party && k > 0,
      scale: 1,
      y: 0,
    });
  }
  // A paint changes the colours and nothing else: which way round each copy stands is as it was.
  if (o.paint)
    copies.forEach((c, k) => {
      const worn = paintCopy(o.paint!, canvasOf(model), rank, k);
      for (const role in worn) c.paint[ROLE[role as Role]] = worn[role as Role]!.colour;
    });
  return copies;
}

/**
 * Where each copy of a design stands on a lot, and which are mirrored: for what is put up on it (`src/render/dress`),
 * and for the street view, which finds their doors by it.
 */
export const copiesOn = (
  model: BakedModel,
  o: Pick<HandOptions, 'W' | 'D' | 'seed' | 'rank' | 'mirror'>,
): Pick<Copy, 'x' | 'z' | 'mirror' | 'joinPos' | 'joinNeg'>[] => layout(model, { ...o, lit: 0, base: null });

/**
 * How a design looks on a lot, as a string: each copy's design, mirroring and paint. Two lots with
 * the same string look the same (whatever their depth: a yard behind is all that differs).
 */
export function appearance(
  model: BakedModel,
  o: Pick<HandOptions, 'W' | 'D' | 'seed' | 'rank' | 'mirror' | 'own' | 'paint'>,
): string {
  return layout(model, { ...o, lit: 0, base: null })
    .map((c) => `${model.id}${c.mirror ? '~' : ''}:${c.paint.map((p) => (p ? hexOf(p) : '')).join(',')}`)
    .join('|');
}

/** A copy of a design as it stands in the city: mirrored or not, and its colour for each role (`#rrggbb`). */
export interface Stands {
  mirror: boolean;
  paint: Partial<Record<Role, string>>;
}

/** How each copy of a design on a lot stands, from the left as seen from behind (−x first). */
export const standing = (
  model: BakedModel,
  o: Pick<HandOptions, 'W' | 'D' | 'seed' | 'rank' | 'mirror' | 'own' | 'paint'>,
): Stands[] =>
  layout(model, { ...o, lit: 0, base: null }).map((c) => ({
    mirror: c.mirror,
    paint: Object.fromEntries(
      ROLES.flatMap((role, k) => (c.paint[k] ? [[role, `#${c.paint[k].getHexString()}`]] : [])),
    ),
  }));

/** The colours a repainted role may come in (the tests: each has a name in the kit). */
export const REPAINTS: readonly Color[] = Object.values(FAMILIES).flat(2);

/** What moves further than this from where it stands (m) turns on the skyline too. */
const SKY_TURNS = 5.25;
const skyTurnsOf = new WeakMap<BakedModel, boolean[]>();

/**
 * Which of a model's turns are big enough to be seen from the skyline's distance: a great wheel, a turbine, and a
 * clock's hands, that must not tell another time from there. A flag or a saw is a few points high by then, and with
 * them nearly every block of the city would be drawn as one where something turns.
 */
function skyTurns(model: BakedModel): boolean[] {
  let told = skyTurnsOf.get(model);
  if (told || !model.turns) return told ?? [];
  const reach = model.turns.map(() => 0);
  model.triTurn!.forEach((n, t) => {
    if (!n || !(model.triFlags[t]! & TRI_SKY)) return;
    const { at, axis } = model.turns![n - 1]!;
    for (let k = 0; k < 3; k++) {
      const i = model.index[t * 3 + k]! * 3;
      const d = at.map((v, c) => model.positions[i + c]! - v);
      const along = d[0]! * axis[0] + d[1]! * axis[1] + d[2]! * axis[2];
      const r = Math.sqrt(Math.max(0, d[0]! ** 2 + d[1]! ** 2 + d[2]! ** 2 - along ** 2));
      reach[n - 1] = Math.max(reach[n - 1]!, r);
    }
  });
  told = [];
  // (What carries another comes before it.)
  for (const [i, t] of model.turns.entries())
    told.push(
      t.by === 'hour' || reach[i]! * Math.min(1, t.swing ?? 1) > SKY_TURNS || (!!t.on && told[t.on - 1]!),
    );
  // A turbine's head comes round with its sails, however little there is to it.
  for (let i = told.length - 1; i >= 0; i--)
    if (told[i] && model.turns[i]!.on) told[model.turns[i]!.on! - 1] = true;
  skyTurnsOf.set(model, told);
  return told;
}

/** Emit one level of detail of a model's copies into a soup. */
function emit(model: BakedModel, copies: Copy[], level: number, o: HandOptions, out: Soup): void {
  const P = model.positions;
  const I = model.index;
  const moundScale = o.fill === undefined ? 1 : (1 + 12 * Math.max(0, Math.min(1, o.fill))) / 13;
  const building = o.reveal !== undefined;
  const cut = building ? model.h * o.reveal! : Infinity;
  const glow = o.paint ? glowOf(o.paint) : null;
  const shine = glow && ROLES.map((r) => (glow[r] ? OWN_GLOW + glow[r] : 0));
  const v = new Float64Array(9);
  // What pieces have in a colour of their own is never repainted.
  const owns = model.own?.map((c) => new Color(c[0], c[1], c[2]));
  const told = level === TRI_SKY ? skyTurns(model) : [];
  for (const c of copies) {
    const sx = (c.mirror ? -c.scale : c.scale) * (c.turn ? -1 : 1);
    const sz = c.turn ? -c.scale : c.scale;
    for (let t = 0; t < model.triRole.length; t++) {
      const f = model.triFlags[t]!;
      if (!(f & level)) continue;
      if (c.inset && f & TRI_GROUND) continue;
      // A row's party walls: whichever of this copy's sides has a neighbour against it.
      if (c.joinPos && f & (c.mirror ? TRI_PARTY_NEG : TRI_PARTY_POS)) continue;
      if (c.joinNeg && f & (c.mirror ? TRI_PARTY_POS : TRI_PARTY_NEG)) continue;
      const g = model.triGroup[t]!;
      // The rocket and the receiver arrive when the rest is finished.
      if (building && (g === GROUP.rocket || g === GROUP.receiver)) continue;
      const role = model.triRole[t]!;
      for (let k = 0; k < 3; k++) {
        const i = I[t * 3 + k]! * 3;
        v[k * 3] = P[i]! * sx + c.x;
        v[k * 3 + 1] = P[i + 1]! * c.scale * (g === GROUP.mound ? moundScale : 1) + c.y;
        v[k * 3 + 2] = P[i + 2]! * sz + c.z;
      }
      // Mirroring turns the winding round; swap two corners to turn it back.
      if (c.mirror)
        for (let k = 0; k < 3; k++) {
          const s = v[3 + k]!;
          v[3 + k] = v[6 + k]!;
          v[6 + k] = s;
        }
      const own = model.triOwn?.[t];
      let col = (own ? owns![own - 1] : c.paint[role]) ?? WHITE;
      let emi = 0;
      let win = 0;
      const u = model.triUnit[t]!;
      if (u > 0) {
        // A big glazed volume glows softly all night (walk-through after M28: at 0.3, brightened
        // from far off, a curtain-walled tower read as one cream lightbox).
        if (model.units[u - 1] === UNIT_GLOW) emi = 0.14;
        else win = c.unit0 + u;
      } else if (role === ROLE.grass) emi = SURF_GRASS;
      else if (role === ROLE.hedge) emi = SURF_HEDGE;
      // A war building's lamps (the atom silo's searchlights) are lit all night, as bright as a lit window.
      else if (role === ROLE.light) emi = LAMP;
      // A paint's neon, in its own colour; not on what kept a piece's.
      else if (shine && !own) emi = shine[role]!;
      // A building site: bare earth until the last stage, and nothing lit until it opens.
      if (o.bare && (role === ROLE.grass || role === ROLE.hedge || role === ROLE.water)) {
        col = EARTH;
        emi = 0;
      }
      if (building && (win || emi > 0)) {
        win = 0;
        emi = 0;
      }
      // Its shadow: not a pane's, nothing's on the ground, and close up not the small fittings
      // (the distant versions leave them out; their shadows are a few pixels).
      out.casting = u === 0 && !(f & TRI_GROUND) && (level !== TRI_NEAR || (f & TRI_FAR) !== 0);
      // (Nothing turns on a building site.)
      const turning = building ? 0 : (model.triTurn?.[t] ?? 0);
      out.turning = turning && (level !== TRI_SKY || told![turning - 1]) ? c.turn0 + turning : 0;
      const rim = model.triRim?.[t];
      if (rim) {
        const [of, tx, tz, along, up, half, tall, outer, inner, framed] = model.rims![rim - 1] as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number?,
        ];
        const flip = c.mirror ? -1 : 1;
        out.framing = {
          // (Mirrored, across still runs the same way of the wall as it faces.)
          x: (flip * tx) / (sx * half),
          z: (flip * tz) / (sz * half),
          along: (-flip * ((c.x * tx) / sx + (c.z * tz) / sz + along)) / half,
          y: 1 / (c.scale * tall),
          up: -(c.y / c.scale + up) / tall,
          col: (framed ? owns![framed - 1] : c.paint[of]) ?? WHITE,
          shape: rimShape(outer, inner),
        };
      } else out.framing = null;
      if (cut === Infinity) {
        out.tri(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!, col, emi, win);
      } else {
        clipBelow(v, cut, out, col, emi, win);
        // A building cut off at the height it has reached is open at the top: its walls are
        // seen from inside too, or the far ones would vanish (ground surfaces aside).
        if (!(f & (TRI_GROUND | TRI_TWO_SIDED))) {
          for (let k = 0; k < 3; k++) {
            const s = v[3 + k]!;
            v[3 + k] = v[6 + k]!;
            v[6 + k] = s;
          }
          clipBelow(v, cut, out, INSIDE.copy(col).multiplyScalar(0.82), emi, win);
        }
      }
    }
  }
  out.framing = null;
  out.turning = 0;
}

/** What turns in a model's copies, each where it stands on the lot (`ModelData.turns`), after `before` others. */
function turnsOf(model: BakedModel, copies: Copy[]): Turn[] {
  return copies.flatMap((c) =>
    (model.turns ?? []).map((t) => ({
      ...putTurn(t, {
        at: [c.x, c.y, c.z],
        angle: c.turn ? Math.PI : 0,
        c: c.turn ? -1 : 1,
        s: 0,
        flip: c.mirror,
        scale: c.scale,
      }),
      ...(t.on ? { on: t.on + c.turn0 } : {}),
    })),
  );
}

const WHITE = new Color(1, 1, 1);
const INSIDE = new Color();
/** The night glow of a `light` part (a lit window glows 0.6–1). */
const LAMP = 1;

/** The part of a triangle at or below height `cut` (a building rising stage by stage). */
function clipBelow(v: Float64Array, cut: number, out: Soup, col: Color, emi: number, win: number): void {
  const below = [v[1]! <= cut, v[4]! <= cut, v[7]! <= cut];
  const n = (below[0] ? 1 : 0) + (below[1] ? 1 : 0) + (below[2] ? 1 : 0);
  if (n === 0) return;
  if (n === 3) {
    out.tri(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!, v[6]!, v[7]!, v[8]!, col, emi, win);
    return;
  }
  // Walk the corners in order, adding where an edge crosses the cut.
  const poly: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = k * 3;
    const b = ((k + 1) % 3) * 3;
    if (below[k]) poly.push(v[a]!, v[a + 1]!, v[a + 2]!);
    if (below[k] !== below[(k + 1) % 3]) {
      const s = (cut - v[a + 1]!) / (v[b + 1]! - v[a + 1]!);
      poly.push(v[a]! + (v[b]! - v[a]!) * s, cut, v[a + 2]! + (v[b + 2]! - v[a + 2]!) * s);
    }
  }
  for (let k = 1; k + 1 < poly.length / 3; k++)
    out.tri(
      poly[0]!,
      poly[1]!,
      poly[2]!,
      poly[k * 3]!,
      poly[k * 3 + 1]!,
      poly[k * 3 + 2]!,
      poly[k * 3 + 3]!,
      poly[k * 3 + 4]!,
      poly[k * 3 + 5]!,
      col,
      emi,
      win,
    );
}

/**
 * The lot base: the game's plinth under every building, which hides a slope under the lot. A
 * hand-made model brings its own ground, so the base's top is at the model's zero and shows only
 * where the model leaves the lot bare (a yard behind a shallow model).
 */
function base(out: Soup, W: number, D: number, top: Color, pits: number[] = []): void {
  out.casting = false;
  const x0 = -W / 2;
  const x1 = W / 2;
  const z0 = -D / 2;
  const z1 = D / 2;
  const tag = top === PALETTES.grass || top === PALETTES.grassRich ? SURF_GRASS : 0;
  // Just above the ground a level site is graded to (or the two would flicker), and under the
  // model's own lawns and paving (5 cm up or more).
  const y1 = BASE_TOP;
  if (!pits.length) {
    out.tri(x0, y1, z0, x0, y1, z1, x1, y1, z1, top, tag, 0);
    out.tri(x0, y1, z0, x1, y1, z1, x1, y1, z0, top, tag, 0);
  } else {
    // A war building's pits (a dry dock, a basement ramp, its quay): the top is left out over them,
    // in the cells between their edges.
    const cuts = (lo: number, hi: number, k: number) =>
      [...new Set([lo, hi, ...pits.filter((_, i) => i % 5 === k || i % 5 === k + 2)])]
        .map((v) => Math.min(hi, Math.max(lo, v)))
        .sort((a, b) => a - b)
        .filter((v, i, a) => i === 0 || v - a[i - 1]! > 1e-3);
    const xs = cuts(x0, x1, 0);
    const zs = cuts(z0, z1, 1);
    for (let i = 0; i + 1 < xs.length; i++)
      for (let j = 0; j + 1 < zs.length; j++) {
        const [ax, bx, az, bz] = [xs[i]!, xs[i + 1]!, zs[j]!, zs[j + 1]!];
        if (pitAt(pits, (ax + bx) / 2, (az + bz) / 2)) continue;
        out.tri(ax, y1, az, ax, y1, bz, bx, y1, bz, top, tag, 0);
        out.tri(ax, y1, az, bx, y1, bz, bx, y1, az, top, tag, 0);
      }
  }
  const y0 = -5;
  const wall = (ax: number, az: number, bx: number, bz: number, y = y1) => {
    out.tri(ax, y0, az, ax, y, az, bx, y, bz, STONE, 0, 0);
    out.tri(ax, y0, az, bx, y, bz, bx, y0, bz, STONE, 0, 0);
  };
  // Where a pit meets an edge (a quay, a dock's mouth, a ramp's wall), the side stops at its foot:
  // the model's own walls show above it.
  const side = (ax: number, az: number, bx: number, bz: number) => {
    const alongX = az === bz;
    const open: [number, number, number][] = [];
    for (let i = 0; i < pits.length; i += 5) {
      const [px0, pz0, px1, pz1, bottom] = pits.slice(i, i + 5) as [number, number, number, number, number];
      const at = alongX ? az : ax;
      const near = alongX ? [pz0, pz1] : [px0, px1];
      if (near.some((v) => Math.abs(v - at) < 0.05))
        open.push(alongX ? [px0, px1, bottom] : [pz0, pz1, bottom]);
    }
    if (!open.length) return wall(ax, az, bx, bz);
    const [s0, s1] = alongX ? [ax, bx] : [az, bz];
    const stops = [...new Set([s0, s1, ...open.flatMap(([a, b]) => [a, b])])]
      .filter((s) => s >= Math.min(s0, s1) && s <= Math.max(s0, s1))
      .sort((a, b) => (s1 > s0 ? a - b : b - a));
    for (let k = 0; k + 1 < stops.length; k++) {
      const [a, b] = [stops[k]!, stops[k + 1]!];
      const mid = (a + b) / 2;
      const y = Math.min(
        y1,
        ...open.filter(([lo, hi]) => mid > lo && mid < hi).map(([, , bottom]) => bottom),
      );
      if (y <= y0 + 0.01) continue;
      if (alongX) wall(a, az, b, bz, y);
      else wall(ax, a, bx, b, y);
    }
  };
  side(x0, z0, x1, z0);
  side(x1, z1, x0, z1);
  side(x0, z1, x0, z0);
  side(x1, z0, x1, z1);
}

/** Is (x, z) in one of a model's pits (x0, z0, x1, z1, bottom each)? */
function pitAt(pits: number[], x: number, z: number): boolean {
  for (let i = 0; i < pits.length; i += 5)
    if (x > pits[i]! && x < pits[i + 2]! && z > pits[i + 1]! && z < pits[i + 3]!) return true;
  return false;
}

/** A model's pits where its copies stand on the lot (mirrored with them). */
function pitsOn(model: BakedModel, copies: Copy[]): number[] {
  const out: number[] = [];
  const p = model.pits ?? [];
  for (const c of copies)
    for (let i = 0; i < p.length; i += 5) {
      const sx = (c.mirror ? -1 : 1) * (c.turn ? -1 : 1) * c.scale;
      const sz = (c.turn ? -1 : 1) * c.scale;
      const [ax, bx] = [p[i]! * sx + c.x, p[i + 2]! * sx + c.x];
      const [az, bz] = [p[i + 1]! * sz + c.z, p[i + 3]! * sz + c.z];
      out.push(
        Math.min(ax, bx),
        Math.min(az, bz),
        Math.max(ax, bx),
        Math.max(az, bz),
        p[i + 4]! * c.scale + c.y,
      );
    }
  return out;
}

/** A box's top and four sides (no bottom), each wound to face out; `tag` its surface (SURF_CAR). */
function soupBox(
  out: Soup,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  col: Color,
  tag = 0,
  top = true,
): void {
  const q = (a: number[], b: number[], c: number[], d: number[]) => {
    out.tri(a[0]!, a[1]!, a[2]!, b[0]!, b[1]!, b[2]!, c[0]!, c[1]!, c[2]!, col, tag, 0);
    out.tri(a[0]!, a[1]!, a[2]!, c[0]!, c[1]!, c[2]!, d[0]!, d[1]!, d[2]!, col, tag, 0);
  };
  if (top) q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
  q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]);
  q([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]);
  q([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]);
  q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
}

/** A flat rectangle facing up at height y. */
function patch(
  out: Soup,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  y: number,
  col: Color,
  tag = 0,
): void {
  out.tri(x0, y, z0, x0, y, z1, x1, y, z1, col, tag, 0);
  out.tri(x0, y, z0, x1, y, z1, x1, y, z0, col, tag, 0);
}

/** Garden sheds: the boards, the roof and the door. */
const SHEDS = [
  ['#a0724f', '#5b6470', '#f4f1ea'],
  ['#7fcabf', '#8d4a3a', '#f4f1ea'],
  ['#b5553b', '#6b4e3d', '#f4f1ea'],
  ['#f7cf63', '#4f6b5a', '#5b6470'],
].map((s) => s.map((c) => new Color(c)) as [Color, Color, Color]);

/**
 * A garden shed, 2.2 m by 2 from its corner (x0, z0): a pitched roof over the edges, and its door to the house (−z).
 * (A flat lid was the ground's own white under snow, and left a box standing open.)
 */
function shed(
  out: Soup,
  x0: number,
  z0: number,
  y: number,
  [boards, roof, door]: readonly [Color, Color, Color],
  near: boolean,
): void {
  const [x1, z1, xm] = [x0 + 2.2, z0 + 2, x0 + 1.1];
  const [eaves, ridge] = [y + 1.55, y + 2.45];
  soupBox(out, x0, x1, y, eaves, z0, z1, boards, 0, false);
  out.tri(x0, eaves, z0, xm, ridge, z0, x1, eaves, z0, boards, 0, 0);
  out.tri(x1, eaves, z1, xm, ridge, z1, x0, eaves, z1, boards, 0, 0);
  // The roof comes 15 cm past the walls all round.
  const [a, b] = [z0 - 0.15, z1 + 0.15];
  const low = eaves + 0.05 - (0.15 * (ridge - eaves)) / 1.1;
  const top = ridge + 0.05;
  out.tri(x0 - 0.15, low, a, x0 - 0.15, low, b, xm, top, b, roof, 0, 0);
  out.tri(x0 - 0.15, low, a, xm, top, b, xm, top, a, roof, 0, 0);
  out.tri(xm, top, a, xm, top, b, x1 + 0.15, low, b, roof, 0, 0);
  out.tri(xm, top, a, x1 + 0.15, low, b, x1 + 0.15, low, a, roof, 0, 0);
  if (!near) return;
  const z = z0 - 0.03;
  out.tri(xm - 0.45, y, z, xm - 0.45, y + 1.5, z, xm + 0.45, y + 1.5, z, door, 0, 0);
  out.tri(xm - 0.45, y, z, xm + 0.45, y + 1.5, z, xm + 0.45, y, z, door, 0, 0);
}

/**
 * The yard behind a shallow hand-made model, from `z0` to the back of the lot (M27): a car park
 * with marked bays and a few cars behind shops and offices, a marked loading yard with crates (or
 * a container) behind industry, a lawn with a path and a shed behind homes. Close up only: the
 * markings, cars and clutter; from further off the surfaces and the shed.
 */
function yard(
  out: Soup,
  W: number,
  D: number,
  z0: number,
  kind: 'R' | 'C' | 'I',
  top: Color,
  level: number,
  seed: number,
): void {
  const near = level === TRI_NEAR;
  const z1 = D / 2 - 0.5;
  const za = z0 + 0.6;
  if (z1 - za < 3.5) return;
  const x0 = -W / 2 + 0.5;
  const x1 = W / 2 - 0.5;
  const r = modelRng(seed * 977 + Math.round(W * 10) + Math.round((z1 - za) * 100));
  out.casting = false;
  const y = BASE_TOP + 0.02;
  if (kind === 'C') {
    patch(out, x0, x1, za, z1, y, PALETTES.asphalt);
    if (!near) return;
    // Bays nose to the back of the lot (a second row facing them if there's room for an aisle).
    const rows = z1 - za >= 13 ? [z1 - 5, za + 5] : [z1 - 5];
    const bay = 2.6;
    const n = Math.floor((x1 - x0 - 0.4) / bay);
    const left = (x0 + x1) / 2 - (n * bay) / 2;
    rows.forEach((edge, k) => {
      const back = k === 0 ? z1 : za;
      const zLo = Math.min(edge, back);
      const zHi = Math.max(edge, back);
      for (let b = 0; b <= n; b++)
        patch(out, left + b * bay - 0.06, left + b * bay + 0.06, zLo, zHi, y + 0.012, PAINT);
      for (let b = 0; b < n; b++) {
        if (r() > 0.55) continue;
        const cx = left + (b + 0.5) * bay;
        const cz = (zLo + zHi) / 2;
        const col = PALETTES.cars[Math.floor(r() * PALETTES.cars.length)]!;
        soupBox(out, cx - 0.85, cx + 0.85, y + 0.3, y + 1.0, cz - 2.05, cz + 2.05, col, SURF_CAR);
        soupBox(
          out,
          cx - 0.75,
          cx + 0.75,
          y + 1.0,
          y + 1.48,
          cz - 1.05,
          cz + 1.05,
          PALETTES.carGlass,
          SURF_CAR,
        );
      }
    });
  } else if (kind === 'I') {
    // The lot's own concrete, a yellow box marked on it and something stood in it.
    const lx0 = x0 + 0.6;
    const lx1 = x1 - 0.6;
    const lz0 = za + 0.4;
    const lz1 = z1 - 0.4;
    if (!near) return;
    const w = 0.14;
    patch(out, lx0, lx1, lz0, lz0 + w, y, PALETTES.yellow);
    patch(out, lx0, lx1, lz1 - w, lz1, y, PALETTES.yellow);
    patch(out, lx0, lx0 + w, lz0, lz1, y, PALETTES.yellow);
    patch(out, lx1 - w, lx1, lz0, lz1, y, PALETTES.yellow);
    if (lz1 - lz0 >= 3.4 && lx1 - lx0 >= 8 && r() < 0.5) {
      const col = PALETTES.containers[Math.floor(r() * PALETTES.containers.length)]!;
      const cx = lx0 + 1 + r() * (lx1 - lx0 - 8);
      const cz = (lz0 + lz1) / 2;
      soupBox(out, cx, cx + 6, y, y + 2.6, cz - 1.2, cz + 1.2, col);
    } else {
      const k = 2 + Math.floor(r() * 3);
      for (let i = 0; i < k; i++) {
        const cx = lx0 + 0.8 + i * 1.5;
        if (cx + 1.2 > lx1) break;
        const h = 0.6 + Math.floor(r() * 3) * 0.5;
        soupBox(out, cx, cx + 1.2, y, y + h, lz1 - 1.6, lz1 - 0.4, PALETTES.wood);
      }
    }
  } else {
    // A lawn (on paved lots too), a path to the back and a garden shed.
    const grass = top === PALETTES.grassRich ? PALETTES.grassRich : PALETTES.grass;
    if (top !== PALETTES.grass && top !== PALETTES.grassRich)
      patch(out, x0, x1, za, z1, y, grass, SURF_GRASS);
    const px = (r() - 0.5) * Math.max(0, W - 6);
    patch(out, px - 0.55, px + 0.55, z0, z1 - 1.2, y + 0.01, PALETTES.pave);
    if (z1 - za >= 5 && W >= 7) {
      const sx = px > 0 ? x0 + 0.4 : x1 - 2.6;
      shed(out, sx, z1 - 2.2, y, SHEDS[Math.floor(r() * SHEDS.length)]!, near);
    }
  }
}

const PAINT = new Color('#f2f0e8');

/** An add-on annex or other piece set into a model: a design, where it stands, and how big. */
export interface Inset {
  model: BakedModel;
  x: number;
  z: number;
  y: number;
  scale: number;
  seed: number;
  /** Turned half round, its front to the back of the site. */
  turn?: boolean;
}

/** A civic annex's site (m): as `ANNEX_SITE` in the model spec. */
const ANNEX = { w: 9, d: 8 };

/** Is square metre (c, r) of a site set in a bitmap? */
function cell(bits: Uint8Array, cols: number, c: number, r: number): boolean {
  const i = r * cols + c;
  return ((bits[i >> 3] ?? 0) & (1 << (i & 7))) !== 0;
}

/**
 * Where an add-on annex stands on a hand-made civic site. `from` is where the generator would
 * put it, a back corner, which a hand-made site may have built on. The annex takes the clear
 * spot nearest that corner, off the site's roads and out of the way of its doors: along the back
 * of the site and down its sides, shrinking to about half size if it must; then along the front
 * or anywhere; failing that built onto the back of the building, turned to face out; failing
 * that where it is least in the way.
 * `taken` are annexes already placed (x, z, width, depth).
 */
export function clearPlace(
  site: BakedModel,
  from: { x: number; z: number; scale: number },
  taken: { x: number; z: number; w: number; d: number }[],
): { x: number; z: number; scale: number; turn?: boolean } {
  const W = site.w;
  const D = site.d;
  const cols = Math.ceil(W);
  const rows = Math.ceil(D);
  const gap = 0.25;
  /** How much in the way a rectangle is: built-on square metres count most, then kept-clear ones. */
  const cost = (x0: number, z0: number, x1: number, z1: number): number => {
    for (const t of taken)
      if (x0 < t.x + t.w / 2 && x1 > t.x - t.w / 2 && z0 < t.z + t.d / 2 && z1 > t.z - t.d / 2) return 1e9;
    let n = 0;
    const c0 = Math.max(0, Math.floor(x0 + W / 2));
    const c1 = Math.min(cols - 1, Math.floor(x1 + W / 2 - 1e-6));
    const r0 = Math.max(0, Math.floor(z0 + D / 2));
    const r1 = Math.min(rows - 1, Math.floor(z1 + D / 2 - 1e-6));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        if (cell(site.occupied, cols, c, r)) n += 100;
        else if (cell(site.approach, cols, c, r)) n += 1;
      }
    return n;
  };
  const side = from.x >= 0 ? 1 : -1;
  const SHRINK = [1, 0.85, 0.7, 0.58];
  /** Spots for an annex of this size: the back and sides, or the front and the rest. */
  const spots = (scale: number, back: boolean): [number, number][] => {
    const edgeX = W / 2 - 1 - (ANNEX.w * scale) / 2;
    const edgeZ = D / 2 - 1 - (ANNEX.d * scale) / 2;
    if (edgeX < 0 || edgeZ < 0) return [];
    const out: [number, number][] = [];
    if (back) {
      for (let t = 0; t <= 2 * edgeX; t++) out.push([side * (edgeX - t), edgeZ]);
      for (let t = 1; t <= 2 * edgeZ; t++) out.push([side * edgeX, edgeZ - t], [-side * edgeX, edgeZ - t]);
    } else {
      for (let t = 0; t <= 2 * edgeX; t++) out.push([side * (edgeX - t), -edgeZ]);
      for (let u = 1; u < 2 * edgeZ; u++)
        for (let t = 1; t < 2 * edgeX; t++) out.push([side * (edgeX - t), edgeZ - u]);
    }
    return out;
  };
  let best: { x: number; z: number; scale: number; turn?: boolean } = from;
  let bestCost = Infinity;
  for (const back of [true, false])
    for (const shrink of SHRINK) {
      const scale = Math.max(0.45, from.scale * shrink);
      const w = ANNEX.w * scale;
      const d = ANNEX.d * scale;
      for (const [x, z] of spots(scale, back)) {
        const c = cost(x - w / 2 - gap, z - d / 2 - gap, x + w / 2 + gap, z + d / 2 + gap);
        if (c === 0) return { x, z, scale };
        // No room anywhere: where it is least in the way, and smallest.
        if (c < bestCost || (c === bestCost && scale < best.scale)) {
          best = { x, z, scale };
          bestCost = c;
        }
      }
    }
  // No clear spot: built onto the back of the building instead, turned to face the back of the
  // site, its back wall in the building's and its front clear.
  for (const shrink of SHRINK) {
    const scale = Math.max(0.45, from.scale * shrink);
    const w = ANNEX.w * scale;
    const d = ANNEX.d * scale;
    const z = D / 2 - 0.5 - d / 2;
    const edgeX = W / 2 - 1 - w / 2;
    if (edgeX < 0 || z < 0) continue;
    for (let t = 0; t <= 2 * edgeX; t++) {
      const x = side * (edgeX - t);
      // Its front half must be clear; up to half its depth may be in the building.
      const front = cost(x - w / 2 - gap, z, x + w / 2 + gap, z + d / 2 + 0.25);
      const into = cost(x - w / 2, z - d / 2, x + w / 2, z);
      if (front >= 100 || into >= 1e9) continue;
      const c = front + (into % 100) + 0.5;
      if (c < bestCost) {
        best = { x, z, scale, turn: true };
        bestCost = c;
      }
    }
  }
  return best;
}

/**
 * The clear spot on a hand-made civic site nearest (x, z) for something w by d metres (a site
 * crane, the builders' cabins): nothing of the model over head height within half a metre.
 * The spot asked for, if there is none within 40 m.
 */
export function nearestClear(
  site: BakedModel,
  x: number,
  z: number,
  w: number,
  d: number,
): { x: number; z: number } {
  const W = site.w;
  const D = site.d;
  const cols = Math.ceil(W);
  const rows = Math.ceil(D);
  const free = (cx: number, cz: number): boolean => {
    const x0 = cx - w / 2 - 0.5;
    const x1 = cx + w / 2 + 0.5;
    const z0 = cz - d / 2 - 0.5;
    const z1 = cz + d / 2 + 0.5;
    // Inside the hoarding, a metre and a half from the site's edge.
    if (x0 < -W / 2 + 1.5 || x1 > W / 2 - 1.5 || z0 < -D / 2 + 1.5 || z1 > D / 2 - 1.5) return false;
    for (let r = Math.floor(z0 + D / 2); r <= Math.min(rows - 1, Math.floor(z1 + D / 2)); r++)
      for (let c = Math.floor(x0 + W / 2); c <= Math.min(cols - 1, Math.floor(x1 + W / 2)); c++)
        if (cell(site.occupied, cols, c, r) || cell(site.approach, cols, c, r)) return false;
    return true;
  };
  // Rings of growing radius round the spot.
  for (let radius = 0; radius <= 40; radius++) {
    if (radius === 0) {
      if (free(x, z)) return { x, z };
      continue;
    }
    let best: { x: number; z: number } | null = null;
    let bestD = Infinity;
    for (let i = -radius; i <= radius; i++)
      for (const [dx, dz] of [
        [i, -radius],
        [i, radius],
        [-radius, i],
        [radius, i],
      ] as const) {
        const dist = Math.hypot(dx, dz);
        if (dist < bestD && free(x + dx, z + dz)) {
          best = { x: x + dx, z: z + dz };
          bestD = dist;
        }
      }
    if (best) return best;
  }
  return { x, z };
}

/**
 * A drawable model of a design on a lot or site, with its far and skyline versions. `extra`
 * (generated pieces: a generated annex, a building site's cranes) is added to every level.
 */
/** The highest point of a design close up (m). */
function topOf(m: BakedModel): number {
  // (By its corners: a kit building's are another set once it has been made.)
  let top = tops.get(m.positions);
  if (top === undefined) {
    top = 0;
    for (let t = 0; t < m.triFlags.length; t++)
      if (m.triFlags[t]! & TRI_NEAR)
        for (let k = 0; k < 3; k++) top = Math.max(top, m.positions[m.index[t * 3 + k]! * 3 + 1]!);
    tops.set(m.positions, top);
  }
  return top;
}
const tops = new WeakMap<BakedModel['positions'], number>();

/** Take everything but the colours from a look that differs in nothing else, so that it is held once. */
function share(m: ModelData, like: ModelData, glows: boolean): boolean {
  if (!m.packed || !like.packed || m.pos.length !== like.pos.length) return false;
  m.pos = like.pos;
  m.packed.nrm = like.packed.nrm;
  // (Neon is a colour too.)
  if (!glows) m.emi = like.emi;
  m.win = like.win;
  m.winChance = like.winChance;
  m.shade = like.shade;
  if (m.pane) m.pane = like.pane;
  if (m.turning) m.turning = like.turning;
  return true;
}

/**
 * One look of a hand-made design. Each level of detail is painted the first time it is drawn: a city opens
 * from far enough off that few of its looks are ever seen close up, and those are most of the triangles.
 */
export class HandLook implements ModelData {
  readonly distant = true;
  trees?: Float32Array;
  stacks?: Float32Array;
  waiting?: readonly BakedModel[];
  /** The same look in every paint (this one too): whatever isn't a colour is held once for all of them. */
  twins: ReadonlyMap<string, HandLook> = new Map();
  /** Its paint shines after dark (`glowOf`). */
  glows = false;
  turns?: readonly Turn[];
  private made = new Map<number, ModelData>();
  private tall: number | null = null;

  constructor(
    readonly hand: string,
    private paint: (level: number, height?: number) => ModelData,
  ) {}

  private at(level: number): ModelData {
    let m = this.made.get(level);
    if (!m) {
      // (As tall as what is drawn close up, whichever level it is.)
      m = this.paint(level, level === TRI_NEAR ? (this.tall ?? undefined) : this.height);
      for (const t of this.twins.values()) {
        const like = t.made.get(level);
        if (like && share(m, like, this.glows || t.glows)) break;
      }
      this.made.set(level, m);
    }
    return m;
  }

  get height(): number {
    return (this.tall ??= this.at(TRI_NEAR).height);
  }
  set height(to: number) {
    this.tall = to;
    for (const m of this.made.values()) m.height = to;
  }
  get far(): ModelData {
    return this.at(TRI_FAR);
  }
  get sky(): ModelData {
    return this.at(TRI_SKY);
  }
  get pos(): Float32Array {
    return this.at(TRI_NEAR).pos;
  }
  get packed() {
    return this.at(TRI_NEAR).packed;
  }
  get nrm(): Float32Array {
    return this.at(TRI_NEAR).nrm;
  }
  get col(): Float32Array {
    return this.at(TRI_NEAR).col;
  }
  get emi(): Float32Array {
    return this.at(TRI_NEAR).emi;
  }
  get win(): Uint16Array | undefined {
    return this.at(TRI_NEAR).win;
  }
  get winChance(): Float32Array | undefined {
    return this.at(TRI_NEAR).winChance;
  }
  get shade(): Uint8Array | undefined {
    return this.at(TRI_NEAR).shade;
  }
  get turning(): Uint16Array | undefined {
    return this.at(TRI_NEAR).turning;
  }
}

export function buildHandModel(
  model: BakedModel,
  o: HandOptions,
  insets: Inset[] = [],
  extra: ModelData[] = [],
): ModelData {
  const copies = layout(model, o);
  const inset = insets.map((a) => ({
    at: a,
    model: a.model,
    copies: layout(a.model, { ...o, W: a.model.w, D: a.model.d, seed: a.seed, mirror: false }).map((c) => {
      // An annex is painted as the building it belongs to: its walls and roofs.
      const paint = [...c.paint];
      for (const role of ['wall', 'wall_alt', 'roof'] as const)
        if (paint[ROLE[role]] && copies[0]!.paint[ROLE[role]])
          paint[ROLE[role]] = copies[0]!.paint[ROLE[role]];
      return { ...c, paint, x: a.x, z: a.z, y: a.y, scale: a.scale, unit0: 0, inset: true, turn: a.turn };
    }),
  }));
  // Windows across the copies, then the insets': each with the chance it is lit.
  const chances: number[] = [];
  const chance = (m: BakedModel) => {
    for (const kind of m.units)
      chances.push(kind === UNIT_SHOP ? 0.9 : kind === UNIT_GLOW || kind === UNIT_DARK ? 0 : o.lit);
  };
  for (let k = 0; k < copies.length; k++) chance(model);
  const turns = o.reveal === undefined ? turnsOf(model, copies) : [];
  for (const a of inset) {
    for (const c of a.copies) {
      c.unit0 = chances.length;
      c.turn0 = turns.length;
    }
    chance(a.model);
    if (o.reveal === undefined) turns.push(...turnsOf(a.model, a.copies));
  }
  // The yard a shallow model leaves at the back of its lot (M27).
  const yardFrom = copies.length ? copies[0]!.z + model.d / 2 : o.D / 2;
  const pits = pitsOn(model, copies);
  const lit = Float32Array.from(chances);
  const level = (flag: number, height?: number): ModelData => {
    const s = Soup.take();
    if (o.base) base(s, o.W, o.D, o.base, pits);
    if (o.base && o.yard) yard(s, o.W, o.D, yardFrom, o.yard, o.base, flag, o.seed);
    emit(model, copies, flag, o, s);
    for (const a of inset) emit(a.model, a.copies, flag, { ...o, fill: undefined, reveal: undefined }, s);
    // A generated piece's own distant version at each level (M28).
    for (const e of extra)
      s.add(flag === TRI_NEAR ? e : flag === TRI_FAR ? (e.far ?? e) : (e.sky ?? e.far ?? e));
    // As tall as what is drawn: a landfill's mound as full as it is, a project as far as it has
    // risen, with its cranes (picking and icons go by it).
    return s.build(height ?? Math.max(0, s.maxY), lit);
  };
  const near = new HandLook(model.id, level);
  near.glows = !!o.paint && !!glowOf(o.paint);
  // Its height without drawing it, where that is the design's own (all but a site being built, or filled).
  if (o.fill === undefined && o.reveal === undefined && !insets.length && !extra.length)
    near.height = Math.max(o.base ? BASE_TOP : 0, topOf(model));
  // Markers, carried to where each copy stands.
  const place = (list: number[], bare: boolean): Float32Array => {
    const out: number[] = [];
    if (bare) return new Float32Array(0);
    for (const c of copies)
      for (let i = 0; i < list.length; i += 3) {
        const x = list[i]! * (c.mirror ? -1 : 1) + c.x;
        const z = list[i + 2]! + c.z;
        // No tree where an annex has been built.
        const built = inset.some(
          (a) =>
            Math.abs(x - a.at.x) < (a.model.w * a.at.scale) / 2 + 2.5 &&
            Math.abs(z - a.at.z) < (a.model.d * a.at.scale) / 2 + 2.5,
        );
        if (!built) out.push(x, list[i + 1]!, z);
      }
    return new Float32Array(out);
  };
  near.trees = place(model.trees, !!o.bare);
  near.stacks = place(model.stacks, o.reveal !== undefined);
  if (turns.length) near.turns = turns;
  return near;
}

/** Number of visual variants per archetype and lot size. */
export const VARIANTS = 12;

/** The looks a zoned type has on a lot of one size (`HandmadeModels.wheel`). */
export interface Wheel {
  looks: { design: BakedModel | null; rank: number; show: 0 | Show }[];
  /** How many of them, from the first, are everyday ones. */
  calm: number;
}

function wheelOf(fit: readonly BakedModel[]): Wheel {
  // The quietest that fit are the everyday ones there, whatever they are.
  const least = Math.min(...fit.map((m) => m.show ?? 0)) as 0 | Show;
  const calm = fit.filter((m) => (m.show ?? 0) === least);
  const loud = fit
    .filter((m) => (m.show ?? 0) > least)
    .sort((a, b) => a.show! - b.show!)
    .flatMap((m) =>
      Array.from({ length: SHOW.looks[m.show!] }, (_, rank) => ({ design: m, rank, show: m.show! })),
    );
  const n = VARIANTS - loud.length;
  // (One design on its own shares its looks with the generator.)
  const of = Math.max(fit.length === 1 ? 2 : 1, calm.length);
  const looks: Wheel['looks'] = Array.from({ length: n }, (_, look) => {
    const design = calm[look % of] ?? null;
    return { design, rank: Math.floor(look / of), show: design ? least : 0 };
  });
  return { looks: [...looks, ...loud], calm: n };
}

/** Hand-made designs by what they stand for. */
export class HandmadeModels {
  private designs = new Map<string, BakedModel[]>();
  /**
   * The war models (M34), loaded from their own file only in a city with war on: the military
   * buildings' designs (kept apart, so the main file arriving later doesn't drop them) and units.
   */
  private warDesigns = new Map<string, BakedModel[]>();
  private units = new Map<string, BakedUnit>();
  /** Goes up whenever the set of models changes: caches built from it are stale. */
  version = 0;
  /** Each zoned type and lot's looks (`wheel`), as this set of models has them. */
  private wheels = { version: -1, of: new Map<string, Wheel>() };
  /**
   * Has a kit building's shape ready if it can be had at once, or asks for it (src/client/designs.ts). Every
   * such building is in the set from the start with its lot, size and colours, so looks are chosen once.
   */
  maker: ((m: BakedModel) => boolean) | null = null;

  /** Is a design's shape here to be drawn? If not, it has been asked for. */
  here(m: BakedModel): boolean {
    return !m.waiting || (this.maker?.(m) ?? false);
  }

  /** Add the war models file's buildings and units (M34). */
  setWar(models: BakedModel[], units: BakedUnit[]): void {
    this.warDesigns.clear();
    for (const m of models) {
      const k = `${m.kind}:${m.def}`;
      let list = this.warDesigns.get(k);
      if (!list) this.warDesigns.set(k, (list = []));
      list.push(m);
    }
    for (const list of this.warDesigns.values()) list.sort((a, b) => a.design - b.design);
    this.units.clear();
    for (const u of units) this.units.set(u.kind, u);
    this.version++;
  }

  /** A unit's hand-made model (M34), or null for its generated look. */
  unit(kind: string): BakedUnit | null {
    return this.units.get(kind) ?? null;
  }

  /** Units with a hand-made model. */
  get unitCount(): number {
    return this.units.size;
  }

  /** The war models file's buildings and units, as loaded (dev and tests). */
  warList(): { designs: BakedModel[]; units: BakedUnit[] } {
    return { designs: [...this.warDesigns.values()].flat(), units: [...this.units.values()] };
  }

  set(models: BakedModel[]): void {
    this.designs.clear();
    for (const m of models) {
      const k = `${m.kind}:${m.def}`;
      let list = this.designs.get(k);
      if (!list) this.designs.set(k, (list = []));
      list.push(m);
    }
    for (const list of this.designs.values()) list.sort((a, b) => a.design - b.design);
    this.version++;
  }

  /** Designs that can't be made after all: what would wear them takes another look, or a generated one. */
  drop(gone: ReadonlySet<BakedModel>): void {
    for (const [k, list] of this.designs)
      this.designs.set(
        k,
        list.filter((m) => !gone.has(m)),
      );
    this.version++;
  }

  get count(): number {
    let n = 0;
    for (const l of this.designs.values()) n += l.length;
    for (const l of this.warDesigns.values()) n += l.length;
    return n;
  }

  /** Every design, by kind and what it stands for. */
  list(): BakedModel[] {
    return [...this.designs.values(), ...this.warDesigns.values()].flat();
  }

  all(kind: BakedModel['kind'], def: string): BakedModel[] {
    const k = `${kind}:${def}`;
    return this.designs.get(k) ?? this.warDesigns.get(k) ?? [];
  }

  /** A design stands on a lot as wide as it, or twice or three times as wide, and no shallower. */
  static fits(m: BakedModel, W: number, D: number): boolean {
    const n = Math.round(W / m.w);
    return n >= 1 && n <= 3 && Math.abs(n * m.w - W) < 0.05 && m.d <= D + 0.05;
  }

  /**
   * The looks a zoned type has on a lot: which design each is, and which of that design's looks. With two
   * designs or more every look is hand-made, the designs in turn (repainted and mirrored look by look); a
   * single design shares the looks with the generator's variants (every other look), so a street of them isn't
   * one house over and over. Where some of the designs make a show (`BakedModel.show`), the last of the looks
   * are theirs, a few for each, and the rest, the `calm` ones, are the everyday designs' in turn.
   */
  wheel(def: string, W: number, D: number): Wheel {
    if (this.wheels.version !== this.version) this.wheels = { version: this.version, of: new Map() };
    const k = `${def}|${W}x${D}`;
    let wheel = this.wheels.of.get(k);
    if (!wheel) {
      wheel = wheelOf(this.all('zoned', def).filter((m) => HandmadeModels.fits(m, W, D)));
      this.wheels.of.set(k, wheel);
    }
    return wheel;
  }

  /** The design a zoned building of this look takes on its lot, or null for a generated one. */
  zoned(def: string, W: number, D: number, look: number): BakedModel | null {
    return this.wheel(def, W, D).looks[look % VARIANTS]!.design;
  }

  /** Which of its design's looks a zoned look is (for `HandOptions.rank`). */
  rank(def: string, W: number, D: number, look: number): number {
    return this.wheel(def, W, D).looks[look % VARIANTS]!.rank;
  }

  civic(def: string, variant: number): BakedModel | null {
    const list = this.all('civic', def);
    return list.length ? list[variant % list.length]! : null;
  }

  annex(module: string, variant: number): BakedModel | null {
    const list = this.all('annex', module);
    return list.length ? list[variant % list.length]! : null;
  }
}

export const handmade = new HandmadeModels();
