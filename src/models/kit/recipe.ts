import { ROLES, type Role } from '../roles';
import { COLOURS, type Colour } from './colours';
import { bounds, finish } from './finish';
import { PIECES } from './pieces';
import { Maker, type KitPart } from './piece';
import { num, readSettings, snap, SNAP, type Setting } from './settings';

export { colourOf } from './colours';
export { bounds, finish };
export { readSettings, SNAP, type Setting };

/**
 * A building as a short list of pieces: plain data, a few kilobytes, that can be saved, sent to a friend or
 * edited by hand. `readRecipe` takes anything (it may have come from a stranger) and gives back a recipe
 * with every value in range, or says what is wrong; `buildRecipe` turns a recipe into named meshes.
 */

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

export const triangles = (parts: KitPart[]): number =>
  parts.reduce((s, p) => (p.name === 'tree_spot' ? s : s + p.tris.length / 9), 0);
