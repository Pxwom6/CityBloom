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
/** The kit's name for a colour of the city's own palettes. */
export const colourNamed = (hex: string): Colour | undefined => NAMED.get(hex.toLowerCase());

/** A colour as the eye has it (Oklab: lightness, green to red, blue to yellow). */
function seen(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b);
  const m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b);
  const s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [
    0.2105 * l + 0.7936 * m - 0.0041 * s,
    1.978 * l - 2.4286 * m + 0.4506 * s,
    0.0259 * l + 0.7828 * m - 0.8087 * s,
  ];
}
/** How far apart two colours look: some 0.02 is hard to see, 0.1 another colour. */
export function apart(a: string, b: string): number {
  const [x, y] = [seen(a), seen(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

/**
 * The kit's colour nearest one. A city's or district's paint (`src/render/paints.ts`) has hundreds of its own, and a
 * picker with all of those would be no help to anybody.
 */
const nearest = new Map<string, Colour>();
export function colourNear(hex: string): Colour {
  const had = colourNamed(hex) ?? nearest.get(hex);
  if (had) return had;
  const [name] = [...NAMED].reduce((best, it) => (apart(hex, it[0]) < apart(hex, best[0]) ? it : best));
  nearest.set(hex, NAMED.get(name)!);
  return NAMED.get(name)!;
}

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
    const name = colourNear(hex);
    if (COLOURS[name] !== COLOURS[out[role] ?? name] || !out[role]) out[role] = name;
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
