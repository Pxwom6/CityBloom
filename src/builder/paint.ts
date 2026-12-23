import { COLOURS, USUAL, type Colour } from '../models/kit/colours';
import type { Recipe, Setting, Use } from '../models/kit/recipe';
import { ROLES, type Role } from '../models/roles';
import { pieceOf, settingsOf, shapeOf } from './shapes';

/**
 * Colour as a player thinks of it: "make this wall yellow", not "give the role wall_alt the colour honey". A
 * building has one pot of paint a role; a piece either always uses the same pots (a door its door pot) or has a
 * choice of them (a wall: the walls', the second walls', the trim's …). Asked for a colour, the piece dips into a
 * pot that has it, or an empty one is filled with it, and only when none is left does a shared pot change.
 */

export type Paint = Partial<Record<Role, Colour>>;

/** The colours on offer, in the order of a paint box. */
export const PAINTS: readonly Colour[] = [
  'snow',
  'ivory',
  'cream',
  'oat',
  'peach',
  'blush',
  'flamingo',
  'rose',
  'coral',
  'tomato',
  'poppy',
  'apricot',
  'marigold',
  'honey',
  'sunflower',
  'lemon',
  'pistachio',
  'meadow',
  'leaf',
  'pine',
  'mint',
  'lagoon',
  'teal',
  'verdigris',
  'sky',
  'pool',
  'periwinkle',
  'blue',
  'navy',
  'lilac',
  'plum',
  'terracotta',
  'brick',
  'redbrick',
  'copper',
  'larch',
  'oak',
  'walnut',
  'cocoa',
  'sand',
  'stone',
  'mist',
  'steel',
  'gunmetal',
  'slate',
  'coal',
];

const NAMES: Partial<Record<Colour, string>> = {
  snow: 'White',
  paper: 'White',
  pool: 'Bright blue',
  blue: 'Blue',
  redbrick: 'Dark brick',
  larch: 'Light wood',
  oak: 'Wood',
  walnut: 'Dark wood',
  gunmetal: 'Dark steel',
  verdigris: 'Sea green',
  meadow: 'Grass green',
  leaf: 'Leaf green',
  pine: 'Pine green',
  flamingo: 'Flamingo pink',
  shopglass: 'Sky glass',
  tar: 'Road grey',
  concrete: 'Pale grey',
};
/** A colour's name as a player reads it. */
export const colourName = (c: Colour) => NAMES[c] ?? c[0]!.toUpperCase() + c.slice(1);
export const hexOf = (c: Colour) => COLOURS[c];

/** The pots as the paint panel lists them. */
export const POTS: readonly { role: Role; name: string }[] = [
  { role: 'wall', name: 'Walls' },
  { role: 'wall_alt', name: 'Other walls' },
  { role: 'trim', name: 'Edges' },
  { role: 'roof', name: 'Roofs' },
  { role: 'door', name: 'Doors' },
  { role: 'frame', name: 'Window frames' },
  { role: 'glass', name: 'Windows' },
  { role: 'shop_glass', name: 'Shop windows' },
  { role: 'awning', name: 'Awnings' },
  { role: 'sign', name: 'Signs' },
  { role: 'accent', name: 'Details' },
  { role: 'metal', name: 'Metal' },
  { role: 'wood', name: 'Wood' },
  { role: 'paving', name: 'Paving' },
  { role: 'hedge', name: 'Hedges' },
  { role: 'grass', name: 'Grass' },
  { role: 'water', name: 'Water' },
  { role: 'asphalt', name: 'Tarmac' },
];
export const potName = (role: Role) => POTS.find((p) => p.role === role)?.name ?? 'Lamps';

/** Pots of ground: what a flat top is made of is a choice of thing, not of colour. */
const GROUNDS: readonly string[] = ['grass', 'paving', 'asphalt', 'water'];
const isRole = (v: unknown): v is Role => (ROLES as readonly unknown[]).includes(v);

/** Settings of a piece that choose a pot. */
export function skinsOf(u: Use): { key: string; name: string; of: readonly string[]; role: string }[] {
  const o = settingsOf(u);
  return Object.entries(pieceOf(u).params).flatMap(([key, p]) =>
    p.kind === 'pick' &&
    p.of.filter(isRole).length >= 2 &&
    p.of.every((v) => (isRole(v) && !GROUNDS.includes(v)) || v === 'none')
      ? [{ key, name: p.name, of: p.of, role: String(o[key]) }]
      : [],
  );
}

/** The pots a piece always uses, its edges last. */
export function fixedRoles(u: Use): Role[] {
  const chosen = new Set(skinsOf(u).map((s) => s.role));
  const seen = new Set(shapeOf(u).parts.map((p) => p.role));
  const edge = (r: Role) => Number(r === 'trim' || r === 'frame');
  return POTS.map((p) => p.role)
    .filter((r) => seen.has(r) && !chosen.has(r))
    .sort((a, b) => edge(a) - edge(b));
}

/** Every pot the building uses, and by how many pieces. */
export function rolesIn(uses: readonly Use[]): Map<Role, number> {
  const out = new Map<Role, number>();
  for (const u of uses)
    for (const r of new Set(shapeOf(u).parts.map((p) => p.role))) out.set(r, (out.get(r) ?? 0) + 1);
  return out;
}

export const colourIn = (paint: Paint | undefined, role: Role): Colour => paint?.[role] ?? USUAL[role];

export interface Dipped {
  recipe: Recipe;
  /** Others changed colour with it: said, so it is no surprise. */
  others: number;
}

/** Give one setting of a piece a colour. */
export function dip(r: Recipe, i: number, key: string, c: Colour): Dipped {
  const u = r.pieces[i]!;
  const skin = skinsOf(u).find((s) => s.key === key);
  if (!skin) return { recipe: r, others: 0 };
  const choices = skin.of.filter(isRole);
  const has = choices.find((role) => colourIn(r.paint, role) === c);
  const used = rolesIn(r.pieces.filter((_, k) => k !== i));
  const mine = new Set(shapeOf(u).parts.map((p) => p.role));
  const to = (role: Role, paint: Paint): Recipe => ({
    ...r,
    paint,
    pieces: r.pieces.map((v, k) => (k === i ? { ...v, o: { ...settingsOf(v), [key]: role as Setting } } : v)),
  });
  if (has) return { recipe: to(has, r.paint ?? {}), others: 0 };
  const now = isRole(skin.role) ? skin.role : null;
  if (now && !used.get(now)) return { recipe: to(now, { ...r.paint, [now]: c }), others: 0 };
  // An empty pot: none that the piece's other parts are dipped in either.
  const spare = choices.find((role) => !used.get(role) && !mine.has(role));
  if (spare) return { recipe: to(spare, { ...r.paint, [spare]: c }), others: 0 };
  const role = now ?? choices[0]!;
  return { recipe: to(role, { ...r.paint, [role]: c }), others: used.get(role) ?? 0 };
}

/** Fill a pot: everything that uses it changes. */
export const pour = (r: Recipe, role: Role, c: Colour): Recipe => ({
  ...r,
  paint: { ...r.paint, [role]: c },
});

/** A whole building's paint in one tap. */
export interface PaintSet {
  id: string;
  name: string;
  paint: Paint;
}
const set = (
  id: string,
  name: string,
  [wall, wall_alt, trim, roof, door, awning, sign, accent]: Colour[],
  more: Paint = {},
): PaintSet => ({
  id,
  name,
  paint: { wall, wall_alt, trim, roof, door, awning, sign, accent, metal: 'steel', wood: 'oak', ...more },
});

export const PAINT_SETS: readonly PaintSet[] = [
  set('sunny', 'Sunny', ['honey', 'ivory', 'snow', 'terracotta', 'teal', 'red', 'blue', 'tomato']),
  set('seaside', 'Seaside', ['snow', 'sky', 'ivory', 'blue', 'navy', 'red', 'yellow', 'periwinkle'], {
    wood: 'larch',
  }),
  set('strawberry', 'Strawberry', ['rose', 'ivory', 'snow', 'redbrick', 'pine', 'red', 'yellow', 'flamingo']),
  set('mint', 'Mint ice', ['lagoon', 'snow', 'ivory', 'slate', 'coral', 'red', 'yellow', 'sunflower'], {
    wood: 'waffle',
  }),
  set('brick', 'Red brick', ['brick', 'cream', 'snow', 'slate', 'navy', 'green', 'yellow', 'marigold']),
  set('orchard', 'Orchard', [
    'pistachio',
    'cream',
    'snow',
    'terracotta',
    'tomato',
    'red',
    'yellow',
    'walnut',
  ]),
  set('sky', 'Blue sky', ['periwinkle', 'snow', 'ivory', 'redbrick', 'sunflower', 'yellow', 'red', 'navy']),
  set('peach', 'Peach', ['apricot', 'cream', 'snow', 'pine', 'teal', 'blue', 'yellow', 'coral']),
  set('cottage', 'Cottage', ['cream', 'blush', 'snow', 'terracotta', 'leaf', 'green', 'yellow', 'brick']),
  set('sweets', 'Sweet shop', ['flamingo', 'snow', 'ivory', 'plum', 'teal', 'yellow', 'blue', 'lemon'], {
    wood: 'waffle',
  }),
  set('lavender', 'Lavender', ['lilac', 'ivory', 'snow', 'plum', 'navy', 'blue', 'yellow', 'periwinkle']),
  set('snow', 'Snow white', ['snow', 'mist', 'ivory', 'slate', 'tomato', 'red', 'yellow', 'gunmetal']),
  set('forest', 'Forest', ['larch', 'cream', 'snow', 'pine', 'tomato', 'green', 'yellow', 'walnut'], {
    wood: 'walnut',
  }),
  set('castle', 'Castle', ['stone', 'ivory', 'mist', 'navy', 'walnut', 'red', 'yellow', 'gunmetal']),
  set(
    'chocolate',
    'Chocolate',
    ['waffle', 'cocoa', 'ivory', 'cocoa', 'flamingo', 'red', 'yellow', 'walnut'],
    { wood: 'cocoa' },
  ),
  set('night', 'Midnight', ['navy', 'periwinkle', 'snow', 'coal', 'lemon', 'yellow', 'yellow', 'coral']),
];

/** The building in a set's paint: a set speaks for the walls and what dresses them, the garden stays green. */
export const inSet = (r: Recipe, s: PaintSet): Recipe => ({ ...r, paint: { ...r.paint, ...s.paint } });
