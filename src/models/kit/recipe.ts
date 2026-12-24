import { hypot } from '../maths';
import { ROLES, type Role } from '../roles';
import { COLOURS, type Colour } from './colours';
import type { Tris } from './geometry';
import { PIECES } from './pieces';
import { Maker, type KitPart, type Piece } from './piece';

export { colourOf } from './colours';

/**
 * A building as a short list of pieces: plain data, a few kilobytes, that can be saved, sent to a friend or
 * edited by hand. `readRecipe` takes anything (it may have come from a stranger) and gives back a recipe
 * with every value in range, or says what is wrong; `buildRecipe` turns a recipe into named meshes.
 */

export type Setting = number | string | boolean;

export interface Use {
  /** The piece's id. */
  p: string;
  /** Where its foot (or, on a wall, the foot of its back) goes: metres from the middle of the lot, y up. */
  at: [number, number, number];
  /** Eighths of a turn: 0 faces the road (−z), 2 to −x (right, seen from the road), 4 the back, 6 to +x. */
  turn?: number;
  /** Mirrored left to right. */
  flip?: boolean;
  /** Its settings, where they differ from the piece's own. */
  o?: Record<string, Setting>;
  /** Copies side by side, along the piece's own left and right: how many, and how far apart. */
  row?: [number, number];
  /** Copies one above another: how many, and how far apart. */
  up?: [number, number];
  /** Colours of its own, by role, in place of the building's: this awning is pink, whatever the others are. */
  paint?: Partial<Record<Role, Colour>>;
}

export interface Recipe {
  v: 1;
  /** The file it makes: `R013-2`. */
  id: string;
  name: string;
  /** The lot it fills, in metres: along the road, and back from it. */
  w: number;
  d: number;
  paint?: Partial<Record<Role, Colour>>;
  pieces: Use[];
}

export const RECIPE_LIMITS = {
  uses: 300,
  copies: 40,
  /** Pieces made in all, copies counted. */
  made: 1200,
  /** The widest site the game has: the airport's 300 m. (A lot of its own is for `readRecipe`'s `lot`.) */
  side: 300,
  height: 140,
  name: 60,
};

/** Places snap to 5 cm: fine enough to set a window in its bay, coarse enough that pieces meet. */
export const SNAP = 0.05;
const snap = (v: number, step: number) => Math.round(Math.round(v / step) * step * 1e4) / 1e4;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** A piece's settings from anything: unknown ones dropped, the rest brought into range and on to their steps. */
export function readSettings(piece: Piece, given: unknown): Record<string, Setting> {
  const from = given && typeof given === 'object' ? (given as Record<string, unknown>) : {};
  const out: Record<string, Setting> = {};
  for (const [key, p] of Object.entries(piece.params)) {
    const v = Object.hasOwn(from, key) ? from[key] : undefined;
    if (p.kind === 'yes') out[key] = typeof v === 'boolean' ? v : p.def;
    else if (p.kind === 'pick') out[key] = typeof v === 'string' && p.of.includes(v) ? v : p.def;
    else {
      const n = num(v) ? Math.min(p.max, Math.max(p.min, v)) : p.def;
      out[key] = p.kind === 'count' ? Math.round(n) : snap(n, p.step);
    }
  }
  return out;
}

/** Colours by role from anything: only roles and colours the kit has. `no`: told of each that isn't one. */
export function readPaint(given: unknown, no: (what: string) => void): Partial<Record<Role, Colour>> {
  const out: Partial<Record<Role, Colour>> = {};
  if (!given || typeof given !== 'object') return out;
  const from = given as Record<string, unknown>;
  // (In the kit's own order, so the same colours are always the same text.)
  for (const role of ROLES) {
    const c = Object.hasOwn(from, role) ? from[role] : undefined;
    if (c === undefined) continue;
    if (typeof c === 'string' && Object.hasOwn(COLOURS, c)) out[role] = c as Colour;
    else no(`no colour ${String(c).slice(0, 20)} for ${role}`);
  }
  for (const role of Object.keys(from).slice(0, ROLES.length + 1))
    if (!(ROLES as readonly string[]).includes(role)) no(`no colour for ${role.slice(0, 20)}`);
  return out;
}

const RECIPE_KEYS = ['v', 'id', 'name', 'w', 'd', 'paint', 'pieces'];
const USE_KEYS = ['p', 'at', 'turn', 'flip', 'o', 'row', 'up', 'paint'];

/**
 * Is there anything in it that isn't a building: words, or a list of who knows what, tucked in beside the pieces?
 * What the kit doesn't know (a piece, a colour) `readRecipe` says already; this is for what it passes over.
 */
export function carriesMore(data: unknown): boolean {
  const extra = (v: unknown, keys: readonly string[]) =>
    !v || typeof v !== 'object' || Object.keys(v).some((k) => !keys.includes(k));
  if (extra(data, RECIPE_KEYS)) return true;
  const { pieces, id, name } = data as { pieces?: unknown; id?: unknown; name?: unknown };
  if (id !== 'mine' || name !== 'Mine' || !Array.isArray(pieces)) return true;
  return pieces.some((u: unknown) => {
    if (extra(u, USE_KEYS)) return true;
    const { p, o, turn, flip, row, up } = u as Record<string, unknown>;
    const run = (v: unknown) => v === undefined || (Array.isArray(v) && v.length === 2 && v.every(num));
    if ((turn !== undefined && !num(turn)) || (flip !== undefined && flip !== true)) return true;
    if (!run(row) || !run(up)) return true;
    if (o === undefined) return false;
    const params = typeof p === 'string' ? PIECES.get(p)?.params : undefined;
    if (!params || extra(o, Object.keys(params))) return true;
    return Object.entries(o as object).some(([key, v]) => {
      const q = params[key]!;
      return q.kind === 'pick' ? !(q.of as readonly unknown[]).includes(v) : typeof v === 'string';
    });
  });
}

export type ReadRecipe = { recipe: Recipe; notes: string[] } | { recipe: null; notes: string[] };

/**
 * A recipe from anything. Nothing it holds is trusted: unknown pieces and colours, too many copies, places
 * outside the lot and broken numbers are refused or left out, each with a note in plain words. `lot`: where it is
 * to stand, for one that doesn't come with the game: a house as wide as an airport is no house.
 */
export function readRecipe(data: unknown, lot?: { w: number; d: number }): ReadRecipe {
  const notes: string[] = [];
  const no = (why: string): ReadRecipe => ({ recipe: null, notes: [...notes, why] });
  if (!data || typeof data !== 'object') return no('not a recipe');
  const r = data as Record<string, unknown>;
  if (r.v !== 1) return no('made by another version of the kit');
  if (typeof r.id !== 'string' || !/^[\w-]{1,40}$/.test(r.id)) return no('has no proper id');
  if (!num(r.w) || !num(r.d) || r.w < 4 || r.d < 4 || r.w > RECIPE_LIMITS.side || r.d > RECIPE_LIMITS.side)
    return no('its lot is not a size the game has');
  if (lot && (r.w > lot.w || r.d > lot.d))
    return no(`its lot is ${r.w} × ${r.d} m, too big for one of ${lot.w} × ${lot.d} m`);
  if (!Array.isArray(r.pieces) || !r.pieces.length) return no('has no pieces');
  if (r.pieces.length > RECIPE_LIMITS.uses) return no(`has more than ${RECIPE_LIMITS.uses} pieces`);

  const paint = readPaint(r.paint, (why) => notes.push(why));

  const pieces: Use[] = [];
  let made = 0;
  for (const [i, raw] of (r.pieces as unknown[]).entries()) {
    const u = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const what = `piece ${i + 1}`;
    const piece = typeof u.p === 'string' ? PIECES.get(u.p) : undefined;
    if (!piece) {
      notes.push(`${what}: the kit has no ${String(u.p).slice(0, 30)}`);
      continue;
    }
    const at = u.at;
    if (!Array.isArray(at) || at.length !== 3 || !at.every(num)) {
      notes.push(`${what} (${piece.id}) is nowhere`);
      continue;
    }
    const [x, y, z] = at as [number, number, number];
    if (Math.abs(x) > r.w / 2 + 1 || Math.abs(z) > r.d / 2 + 1 || y < -0.01 || y > RECIPE_LIMITS.height) {
      notes.push(`${what} (${piece.id}) is outside the lot`);
      continue;
    }
    const run = (v: unknown): [number, number] | undefined => {
      if (!Array.isArray(v) || v.length !== 2 || !v.every(num)) return undefined;
      const n = Math.min(RECIPE_LIMITS.copies, Math.max(1, Math.round(v[0] as number)));
      const apart = Math.min(RECIPE_LIMITS.side, Math.max(-RECIPE_LIMITS.side, v[1] as number));
      return [n, snap(apart, SNAP)];
    };
    const [row, up] = [run(u.row), run(u.up)];
    made += (row?.[0] ?? 1) * (up?.[0] ?? 1);
    if (made > RECIPE_LIMITS.made) return no(`makes more than ${RECIPE_LIMITS.made} pieces`);
    const own = readPaint(u.paint, (why) => notes.push(`${what} (${piece.id}): ${why}`));
    const turn = num(u.turn) ? ((Math.round(u.turn) % 8) + 8) % 8 : 0;
    pieces.push({
      p: piece.id,
      at: [snap(x, SNAP), snap(y, SNAP), snap(z, SNAP)],
      ...(turn ? { turn } : {}),
      ...(u.flip === true ? { flip: true } : {}),
      o: readSettings(piece, u.o),
      ...(row ? { row } : {}),
      ...(up ? { up } : {}),
      ...(Object.keys(own).length ? { paint: own } : {}),
    });
  }
  if (!pieces.length) return no('has no pieces the kit knows');
  const name = typeof r.name === 'string' ? r.name.slice(0, RECIPE_LIMITS.name) : r.id;
  return { recipe: { v: 1, id: r.id, name, w: r.w, d: r.d, paint, pieces }, notes };
}

/** Makes every copy of a piece where the recipe puts it. */
export function makeUse(m: Maker, u: Use, make: (m: Maker) => void): void {
  const [across, apart] = u.row ?? [1, 0];
  const [levels, storey] = u.up ?? [1, 0];
  m.wearing(u.paint, () =>
    m.at({ at: u.at, turn: u.turn ?? 0, flip: u.flip ?? false }, () => {
      for (let j = 0; j < levels; j++)
        for (let i = 0; i < across; i++)
          m.at({ at: [(i - (across - 1) / 2) * apart, j * storey, 0] }, () => make(m));
    }),
  );
}

/** Parts to the millimetre, less the triangles nobody can ever see. */
export const finish = (m: Maker): KitPart[] => unseen(m.parts.map((p) => ({ ...p, tris: p.tris.map(tidy) })));

/**
 * A recipe's named meshes, each triangle where it stands, less those nobody can ever see. `most`: it stops there
 * (`TooMuch`). Twelve hundred of the kit's biggest piece are thirteen million triangles, and no phone holds those.
 */
export function buildRecipe(r: Recipe, most = Infinity): KitPart[] {
  const m = new Maker(false, most);
  for (const u of r.pieces) {
    const piece = PIECES.get(u.p);
    if (!piece) continue;
    const o = readSettings(piece, u.o);
    makeUse(m, u, () => piece.build(o, m));
  }
  return finish(m);
}

/** To the millimetre, as the game keeps a model, so every engine makes the same one. */
const tidy = (v: number) => {
  const r = Math.round(v * 1000) / 1000;
  return r === 0 ? 0 : r;
};

interface Bounds {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export function bounds(tris: Tris): Bounds {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (let i = 0; i < tris.length; i += 3) {
    b.x0 = Math.min(b.x0, tris[i]!);
    b.x1 = Math.max(b.x1, tris[i]!);
    b.y0 = Math.min(b.y0, tris[i + 1]!);
    b.y1 = Math.max(b.y1, tris[i + 1]!);
    b.z0 = Math.min(b.z0, tris[i + 2]!);
    b.z1 = Math.max(b.z1, tris[i + 2]!);
  }
  return b;
}

/** Is it a plain box, all six sides there and square to the lot? */
const isBox = (tris: Tris, b: Bounds): boolean => {
  if (tris.length !== 108) return false;
  for (let i = 0; i < tris.length; i += 3) {
    if (tris[i] !== b.x0 && tris[i] !== b.x1) return false;
    if (tris[i + 1] !== b.y0 && tris[i + 1] !== b.y1) return false;
    if (tris[i + 2] !== b.z0 && tris[i + 2] !== b.z1) return false;
  }
  return b.x1 - b.x0 > 0.3 && b.y1 - b.y0 > 0.3 && b.z1 - b.z0 > 0.3;
};

/**
 * Leaves out the triangles nobody sees: those lying on the ground face down, and those inside a wall block
 * (the foot of a gable, the back of a porch's beam). The blocks themselves are kept whole.
 */
function unseen(parts: KitPart[]): KitPart[] {
  const all = parts.map((p) => bounds(p.tris));
  // (Not a stand-in for a piece seen from far off: it isn't there in the other versions.)
  const blocks = parts.flatMap((p, i) =>
    p.on === undefined && !p.turn && isBox(p.tris, all[i]!) ? [{ i, b: all[i]! }] : [],
  );
  const out: KitPart[] = [];
  parts.forEach((p, i) => {
    // (What turns shows every side of itself in time, and hides nothing for long.)
    if (p.turn || blocks.some((b) => b.i === i)) return void out.push(p);
    const near = blocks.filter(
      ({ b }) =>
        b.x0 < all[i]!.x1 + 0.1 &&
        b.x1 > all[i]!.x0 - 0.1 &&
        b.y0 < all[i]!.y1 + 0.1 &&
        b.y1 > all[i]!.y0 - 0.1 &&
        b.z0 < all[i]!.z1 + 0.1 &&
        b.z1 > all[i]!.z0 - 0.1,
    );
    const kept: Tris = [];
    const t = p.tris;
    for (let k = 0; k < t.length; k += 9) {
      // (What lies well below the ground, a dry dock's floor or a ramp, is seen from above.)
      const lies = [1, 4, 7].every((c) => t[k + c]! < 0.02 && t[k + c]! > -0.25);
      if (lies) continue;
      // The space just in front of the face, at each corner.
      const ux = t[k + 3]! - t[k]!;
      const uy = t[k + 4]! - t[k + 1]!;
      const uz = t[k + 5]! - t[k + 2]!;
      const vx = t[k + 6]! - t[k]!;
      const vy = t[k + 7]! - t[k + 1]!;
      const vz = t[k + 8]! - t[k + 2]!;
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = hypot(n[0]!, n[1]!, n[2]!);
      if (l < 1e-7) continue;
      const hidden = near.some(({ b }) =>
        [0, 3, 6].every((c) => {
          const x = t[k + c]! + (n[0]! / l) * 0.02;
          const y = t[k + c + 1]! + (n[1]! / l) * 0.02;
          const z = t[k + c + 2]! + (n[2]! / l) * 0.02;
          const e = 1e-3;
          return x > b.x0 - e && x < b.x1 + e && y > b.y0 - e && y < b.y1 + e && z > b.z0 - e && z < b.z1 + e;
        }),
      );
      if (!hidden) for (let c = 0; c < 9; c++) kept.push(t[k + c]!);
    }
    if (kept.length) out.push({ ...p, tris: kept });
  });
  return out;
}

export const triangles = (parts: KitPart[]): number =>
  parts.reduce((s, p) => (p.name === 'tree_spot' ? s : s + p.tris.length / 9), 0);
