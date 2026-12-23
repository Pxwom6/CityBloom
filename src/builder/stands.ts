import { COLOURS, type Colour } from '../models/kit/colours';
import { RECIPE_LIMITS, type Recipe, type Use } from '../models/kit/recipe';
import type { Role } from '../models/roles';
import { meterOf } from './doc';
import { rolesOf, type Paint } from './paint';
import { boxOf, snap, wrap8 } from './shapes';
import { baseOf, withSetting } from './site';

/**
 * A building of the city's as the player sees it there ("Make it mine"): the city paints every copy of a design
 * from its palettes, mirrors some, and stands two or three side by side on a wide lot. The builder opens all of
 * that, not the bare design.
 */

/** A copy as it stands (`src/render/assets/handmade.ts`): its colours by role, `#rrggbb`. */
export interface Copy {
  mirror: boolean;
  paint: Partial<Record<Role, string>>;
}

const NAMED = new Map<string, Colour>();
for (const [name, hex] of Object.entries(COLOURS)) if (!NAMED.has(hex)) NAMED.set(hex, name as Colour);
/** The kit's name for a colour. */
export const colourNamed = (hex: string): Colour | undefined => NAMED.get(hex.toLowerCase());

/** The other way round, left to right. */
const mirrored = (u: Use): Use => {
  const { turn, flip, ...rest } = u;
  const to = wrap8(-(turn ?? 0));
  return {
    ...rest,
    at: [snap(-u.at[0]) || 0, u.at[1], u.at[2]],
    ...(to ? { turn: to } : {}),
    ...(flip ? {} : { flip: true }),
  };
};

/** A copy's paint, where it isn't the design's own. */
function paintOf(r: Recipe, c: Copy): Paint {
  const out: Paint = { ...r.paint };
  for (const [role, hex] of Object.entries(c.paint) as [Role, string][]) {
    const name = colourNamed(hex);
    if (name && COLOURS[name] !== COLOURS[out[role] ?? name]) out[role] = name;
    else if (name && !out[role]) out[role] = name;
  }
  return out;
}

export function asItStands(r: Recipe, copies: readonly Copy[]): Recipe {
  const [first] = copies;
  if (!first) return r;
  const one = (c: Copy): Use[] => (c.mirror ? r.pieces.map(mirrored) : [...r.pieces]);
  const alone: Recipe = { ...r, paint: paintOf(r, first), pieces: one(first) };
  const w = r.w * copies.length;
  if (copies.length < 2 || w > RECIPE_LIMITS.side) return alone;
  // A row of them: one piece of ground under all, and what the others wear besides is their pieces' own.
  const base = baseOf(alone);
  const pieces: Use[] = base < 0 ? [] : [withSetting(alone.pieces[base]!, { w })];
  copies.forEach((c, k) => {
    const paint = paintOf(r, c);
    const x = -w / 2 + r.w * (k + 0.5);
    one(c).forEach((u, i) => {
      if (i === base) return;
      const own: Paint = {};
      if (k)
        for (const role of rolesOf(u))
          if (paint[role] && paint[role] !== alone.paint![role] && !u.paint?.[role]) own[role] = paint[role];
      const moved: Use = { ...u, at: [snap(u.at[0] + x), u.at[1], u.at[2]] };
      pieces.push(Object.keys(own).length ? { ...moved, paint: { ...own, ...u.paint } } : moved);
    });
  });
  const row: Recipe = { ...alone, w, pieces };
  const fits = pieces.length <= RECIPE_LIMITS.uses && meterOf(row).full <= 1;
  return fits && pieces.every((u) => Math.abs((boxOf(u).x0 + boxOf(u).x1) / 2) <= w / 2 + 1) ? row : alone;
}
