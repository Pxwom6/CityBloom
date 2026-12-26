import type { BakedModel } from '../baked';
import { encodeModels } from '../codec';
import { ROLES, type Role } from '../roles';
import type { Colour } from './colours';
import { makeDesign, type DesignInfo } from './design';
import type { Param } from './piece';
import { PIECES } from './pieces';
import { readSettings, SNAP, type Recipe, type Setting, type Use } from './recipe';
import { DESIGNS_VERSION, paintOf, readDesignFile, type DesignFile, type Target } from './stubs';

/**
 * The kit buildings' recipes as one small file (`stubs.ts`), and a design made from it. Used by the build, which
 * writes the file, and by the worker that makes the designs on the player's device (src/client/designWorker.ts).
 */

/** A setting left as the piece has it. */
const USUAL = -99;

/** The columns of the pieces, one value a piece: which piece, where, and every setting of every kind of piece. */
interface Columns {
  /** How many pieces each design has. */
  n: number[];
  /** Every kind used, and which each piece is. */
  kinds: string[];
  p: number[];
  /** Places in steps of `SNAP`; an eighth of a turn each, plus 8 when mirrored; copies ([how many, steps apart] or 0). */
  x: number[];
  y: number[];
  z: number[];
  t: number[];
  row: (0 | [number, number])[];
  up: (0 | [number, number])[];
  /** By `kind.setting`: a number, the number of the choice, 0 or 1, or `USUAL`. */
  o: Record<string, number[]>;
  /** Colours of pieces' own: which piece, then role and colour in turn (both by number). Left out where none has. */
  wears?: number[][];
}

const mm = (v: number) => Math.round(v * 1000);
const steps = (v: number) => Math.round(v / SNAP);
/** The way `readRecipe` writes a place. */
const metres = (v: number) => Math.round(v * SNAP * 1e4) / 1e4;

function writeSetting(p: Param, v: Setting | undefined): number {
  if (v === undefined || v === p.def) return USUAL;
  if (p.kind === 'pick') return p.of.indexOf(v as string);
  if (p.kind === 'yes') return v ? 1 : 0;
  if (v === USUAL) throw new Error(`a setting of ${v} can't be packed`);
  return v as number;
}

function readSetting(p: Param, v: number): Setting {
  if (v === USUAL) return p.def;
  if (p.kind === 'pick') return p.of[v] ?? p.def;
  if (p.kind === 'yes') return v === 1;
  return v;
}

export interface PackedDesign {
  recipe: Recipe;
  target: Target;
  skyline: number;
  /** It as the build made it, and what its bytes hash to. */
  made: BakedModel;
  key: string;
}

/** The designs' file. Its numbers of a design (`made`) are checked against the recipe's by the build. */
export function packDesigns(designs: readonly PackedDesign[]): Uint8Array {
  const colours: string[] = [];
  const paint: DesignFile['paint'] = {};
  const c: Columns = { n: [], kinds: [], p: [], x: [], y: [], z: [], t: [], row: [], up: [], o: {} };
  designs.forEach(({ recipe: r }, i) => {
    for (const [role, colour] of Object.entries(r.paint ?? {})) {
      if (!colours.includes(colour)) colours.push(colour);
      (paint[role] ??= designs.map(() => 0))[i] = colours.indexOf(colour) + 1;
    }
    c.n.push(r.pieces.length);
    for (const u of r.pieces) {
      if (u.paint)
        (c.wears ??= []).push([
          c.p.length,
          ...Object.entries(u.paint).flatMap(([role, colour]) => {
            if (!colours.includes(colour)) colours.push(colour);
            return [ROLES.indexOf(role as Role), colours.indexOf(colour)];
          }),
        ]);
      const piece = PIECES.get(u.p);
      if (!piece) throw new Error(`${r.id}: the kit has no ${u.p}`);
      if (!c.kinds.includes(u.p)) c.kinds.push(u.p);
      c.p.push(c.kinds.indexOf(u.p));
      c.x.push(steps(u.at[0]));
      c.y.push(steps(u.at[1]));
      c.z.push(steps(u.at[2]));
      c.t.push((u.turn ?? 0) + (u.flip ? 8 : 0));
      c.row.push(u.row ? [u.row[0], steps(u.row[1])] : 0);
      c.up.push(u.up ? [u.up[0], steps(u.up[1])] : 0);
      const o = readSettings(piece, u.o);
      for (const [k, p] of Object.entries(piece.params))
        (c.o[`${u.p}.${k}`] ??= []).push(writeSetting(p, o[k]));
    }
  });
  const file: DesignFile = {
    v: DESIGNS_VERSION,
    id: designs.map((x) => x.recipe.id),
    w: designs.map((x) => x.recipe.w),
    d: designs.map((x) => x.recipe.d),
    sky: designs.map((x) => x.skyline),
    key: designs.map((x) => x.key),
    reach: designs.map(
      ({ made: m }) => [m.over.side, m.over.front, m.over.back, m.h].map(mm) as DesignFile['reach'][number],
    ),
    roles: designs.map((x) => ROLES.reduce((s, _, k) => (x.made.colors[k] ? s | (1 << k) : s), 0)),
    party: designs.map((x) => (x.made.party ? 1 : 0)),
    colours,
    paint,
    pieces: c,
  };
  return new TextEncoder().encode(JSON.stringify(file));
}

/** The recipes of a designs file, read one at a time: each needs its own pieces of the kit, and no others. */
export interface RecipeReader {
  /** The kinds of piece design `i` is made of. */
  kinds(i: number): ReadonlySet<string>;
  /** Design `i`'s recipe, its name left behind. */
  read(i: number): Recipe;
}

export function recipeReader(f: DesignFile): RecipeReader {
  const c = f.pieces as Columns;
  const wears = new Map(c.wears?.map(([which, ...of]) => [which!, of]));
  // Where each design's pieces begin, and how many of each kind come before them.
  const from: { at: number; nth: Uint16Array }[] = [];
  const seen = new Uint16Array(c.kinds.length);
  let at = 0;
  for (const n of c.n) {
    from.push({ at, nth: seen.slice() });
    for (let k = 0; k < n; k++) seen[c.p[at++]!]!++;
  }
  return {
    kinds(i) {
      const { at } = from[i]!;
      return new Set(c.p.slice(at, at + c.n[i]!).map((k) => c.kinds[k]!));
    },
    read(i) {
      const id = f.id[i]!;
      const pieces: Use[] = [];
      const read = from[i]!.nth.slice();
      for (let k = 0, at = from[i]!.at; k < c.n[i]!; k++, at++) {
        const kind = c.kinds[c.p[at]!]!;
        const piece = PIECES.get(kind);
        if (!piece) throw new Error(`${id}: the kit has no ${kind}`);
        const nth = read[c.p[at]!]!++;
        const o: Record<string, Setting> = {};
        for (const [key, p] of Object.entries(piece.params))
          o[key] = readSetting(p, c.o[`${kind}.${key}`]?.[nth] ?? USUAL);
        const [turn, flip] = [c.t[at]! % 8, c.t[at]! >= 8];
        const [row, up] = [c.row[at], c.up[at]];
        const own = wears.get(at);
        const paint: Partial<Record<Role, Colour>> = {};
        for (let q = 0; own && q < own.length; q += 2)
          paint[ROLES[own[q]!]!] = f.colours[own[q + 1]!] as Colour;
        pieces.push({
          p: kind,
          at: [metres(c.x[at]!), metres(c.y[at]!), metres(c.z[at]!)],
          ...(turn ? { turn } : {}),
          ...(flip ? { flip } : {}),
          o,
          ...(row ? { row: [row[0], metres(row[1])] } : {}),
          ...(up ? { up: [up[0], metres(up[1])] } : {}),
          ...(own ? { paint } : {}),
        });
      }
      return {
        v: 1,
        id,
        name: id,
        w: f.w[i]!,
        d: f.d[i]!,
        paint: paintOf(f, i) as Partial<Record<Role, Colour>>,
        pieces,
      };
    },
  };
}

/** The recipes in a designs file, all of them. */
export function unpackRecipes(f: DesignFile): Recipe[] {
  const { read } = recipeReader(f);
  return f.id.map((_, i) => read(i));
}

/** A finished design as the bytes the game keeps it in: a models file of one. */
export function designBytes(r: Recipe, info: DesignInfo): Uint8Array {
  return encodeModels([makeDesign(r, info)]);
}

export { readDesignFile };
