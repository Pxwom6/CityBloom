import { USUAL } from '../models/kit/colours';
import { readRecipe, type Recipe, type Setting, type Use } from '../models/kit/recipe';
import { ROLES, type Role } from '../models/roles';
import { rolesOf } from './paint';
import { pieceOf, settingsOf } from './shapes';

/** A length on the kit's own grid of 5 cm, without the arithmetic's crumbs. */
const tidy = (v: number): number => Math.round(v * 20) / 20 || 0;

/**
 * A building as the text it is kept, saved and named by. Every setting and every colour is written out, though it
 * be the usual one: what is usual may change with the game, and a building somebody made may not (the kit's side of
 * that is in `src/models/kit/piece.ts`). Always in the same order, so the same building is always the same text, and
 * its hash its name in a city (`Civic.look`). The player's own name for it isn't in it.
 */
export function recipeText(r: Recipe): string {
  const paint: Partial<Record<Role, string>> = {};
  for (const role of ROLES) paint[role] = r.paint?.[role] ?? USUAL[role];
  const pieces = r.pieces.map((u) => {
    const now = settingsOf(u);
    const o: Record<string, Setting> = {};
    for (const key of Object.keys(pieceOf(u).params).sort()) {
      const v = now[key]!;
      o[key] = typeof v === 'number' ? tidy(v) : v;
    }
    const out: Use = { p: u.p, at: [tidy(u.at[0]), tidy(u.at[1]), tidy(u.at[2])] };
    if (u.turn) out.turn = u.turn;
    if (u.flip) out.flip = true;
    if (Object.keys(o).length) out.o = o;
    if (u.row && u.row[0] > 1) out.row = [u.row[0], tidy(u.row[1])];
    if (u.up && u.up[0] > 1) out.up = [u.up[0], tidy(u.up[1])];
    const has = u.paint && rolesOf(u);
    const own: Use['paint'] = {};
    for (const role of ROLES) if (has && has.has(role) && u.paint![role]) own[role] = u.paint![role];
    if (Object.keys(own).length) out.paint = own;
    return out;
  });
  return JSON.stringify({ v: 1, id: 'mine', name: 'Mine', w: r.w, d: r.d, paint, pieces });
}

/** A building read back from its text (null when it can't be one), and whether that is all of it. */
export function readText(text: string): { recipe: Recipe | null; whole: boolean } {
  try {
    const { recipe, notes } = readRecipe(JSON.parse(text));
    return { recipe, whole: !notes.length };
  } catch {
    return { recipe: null, whole: false };
  }
}
export const fromText = (text: string): Recipe | null => readText(text).recipe;
