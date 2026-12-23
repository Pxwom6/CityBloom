import { COLOURS, USUAL, type Colour } from '../models/kit/colours';
import type { Recipe, Setting, Use } from '../models/kit/recipe';
import { ROLES, type Role } from '../models/roles';
import { tileOfPiece } from './catalogue';
import { pieceOf, settingsOf, shapeOf } from './shapes';

/**
 * Colour as a player thinks of it: "make this awning pink", and only that awning turns pink. A building has one pot
 * of paint a role (all its awnings red), and any piece may have colours of its own instead (`Use.paint`). So a
 * colour is given either to the piece in hand or to all like it, which is the pot. What stands in the garden and
 * the giant things on the roof aren't part of that: a duck stays yellow when the house's signs turn blue.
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

/** Pots of ground: what a flat top is made of is a choice of thing, not of colour. */
const GROUNDS: readonly string[] = ['grass', 'paving', 'asphalt', 'water'];
const isRole = (v: unknown): v is Role => (ROLES as readonly unknown[]).includes(v);

/** Settings of a piece that choose a pot. */
function skinsOf(u: Use): { key: string; name: string; of: readonly string[]; role: string }[] {
  const o = settingsOf(u);
  return Object.entries(pieceOf(u).params).flatMap(([key, p]) =>
    p.kind === 'pick' &&
    p.of.filter(isRole).length >= 2 &&
    p.of.every((v) => (isRole(v) && !GROUNDS.includes(v)) || v === 'none')
      ? [{ key, name: p.name, of: p.of, role: String(o[key]) }]
      : [],
  );
}
/** Its settings that are colours, not shapes. */
export const skinKeys = (u: Use): Set<string> => new Set(skinsOf(u).map((s) => s.key));

/** The pots a piece's triangles are painted from. */
export const rolesOf = (u: Use): Set<Role> => new Set(shapeOf(u).parts.map((p) => p.role));

export const colourIn = (paint: Paint | undefined, role: Role): Colour => paint?.[role] ?? USUAL[role];
/** The colour a piece wears for a role: its own, or the building's. */
export const colourOn = (paint: Paint | undefined, u: Use, role: Role): Colour =>
  u.paint?.[role] ?? colourIn(paint, role);

/** One part of a piece that can be painted. */
export interface Part {
  id: string;
  /** What it is called: "Glass". */
  name: string;
  /** Null: it isn't there (a tower without piers), until it is given a colour. */
  role: Role | null;
  /** The setting that chooses its role, where the piece has a choice. */
  key?: string;
}

/** What a part a piece always has is called on it. */
const PART_NAMES: Record<Role, string> = {
  wall: 'Walls',
  wall_alt: 'Walls',
  trim: 'Edges',
  roof: 'Roof',
  glass: 'Glass',
  shop_glass: 'Glass',
  frame: 'Frame',
  door: 'Door',
  awning: 'Bright parts',
  sign: 'More bright parts',
  metal: 'Metal',
  wood: 'Wood',
  accent: 'Details',
  grass: 'Grass',
  paving: 'Paving',
  asphalt: 'Tarmac',
  water: 'Water',
  hedge: 'Leaves',
  light: 'Lamps',
};
/** Where that would be the wrong word. */
const ON: Record<string, Partial<Record<Role, string>>> = {
  awning: { awning: 'Awning', trim: 'Stripes' },
  sign: { sign: 'Sign' },
  planter: { sign: 'Flowers' },
  flower_bed: { awning: 'Flowers', sign: 'More flowers' },
  bunting: { awning: 'Flags', sign: 'More flags', trim: 'White flags' },
  washing: { awning: 'Washing', sign: 'More washing' },
  washing_line: { awning: 'Washing', sign: 'More washing', accent: 'Even more', trim: 'Sheets' },
  wares: { sign: 'Flowers', trim: 'White flowers' },
  window: { accent: 'Shutters', trim: 'Sill' },
  bulbs: { shop_glass: 'Lamps' },
  dropped_cone: { awning: 'Sprinkles', accent: 'More sprinkles' },
  work_quilt_roof: { awning: 'First patches', sign: 'Second patches', accent: 'Third', wall_alt: 'Fourth' },
  parapet: { paving: 'Floor' },
  battlements: { paving: 'Floor' },
  fac_giant_pencil: { awning: 'Rubber' },
};

/** What can be painted on a piece, what matters most first. */
export function partsOf(u: Use): Part[] {
  // (A tree is the game's own, in the season's colours.)
  if (u.p === 'tree_spot') return [];
  const skins = skinsOf(u);
  const chosen = new Set(skins.map((s) => s.role));
  const seen = rolesOf(u);
  const edge = (r: Role) => Number(r === 'trim' || r === 'frame');
  const fixed = POTS.map((p) => p.role)
    .filter((r) => seen.has(r) && !chosen.has(r))
    .sort((a, b) => edge(a) - edge(b));
  const named = (role: Role) => ON[u.p]?.[role] ?? PART_NAMES[role];
  const own = tileOfPiece(u.p)?.name ?? pieceOf(u).name;
  return [
    ...skins.map((s) => ({
      id: s.key,
      name: s.name === 'Colour' ? own : s.name.replace(/[’']s? colour$/, ''),
      role: isRole(s.role) ? s.role : null,
      key: s.key,
    })),
    ...fixed.map((role) => ({ id: role, name: named(role), role })),
  ];
}

/** Something of its own, not a part of the house: it keeps its colours when the house is painted. */
export function isThing(u: Use): boolean {
  if (u.p === 'ground') return false;
  const t = tileOfPiece(u.p);
  if (!t) return pieceOf(u).shelf === 'garden';
  // (A crown of a roof, or a bear's ears on the front, is the house's own.)
  return t.shelf === 'garden' || (t.shelf === 'fun' && (t.fit === 'crown' || t.fit === 'garden'));
}

/** Every pot the house uses, and by how many pieces. */
export function rolesIn(uses: readonly Use[]): Map<Role, number> {
  const out = new Map<Role, number>();
  for (const u of uses) if (!isThing(u)) for (const r of rolesOf(u)) out.set(r, (out.get(r) ?? 0) + 1);
  return out;
}

/** A piece with these colours of its own (null: none for that role). */
function wearing(u: Use, own: Partial<Record<Role, Colour | null>>, o?: Record<string, Setting>): Use {
  const paint: Paint = {};
  for (const role of ROLES) {
    const c = own[role] === undefined ? u.paint?.[role] : own[role];
    if (c) paint[role] = c;
  }
  const { paint: _, ...rest } = u;
  return {
    ...rest,
    ...(o ? { o: { ...settingsOf(u), ...o } } : {}),
    ...(Object.keys(paint).length ? { paint } : {}),
  };
}

/** One part of a piece in a colour of its own. */
function painted(u: Use, paint: Paint | undefined, id: string, c: Colour): Use {
  const part = partsOf(u).find((p) => p.id === id);
  if (!part) return u;
  const skins = skinsOf(u);
  const others = partsOf(u).filter((p) => p.id !== id && p.role !== null && p.role === part.role);
  const taken = new Set([...rolesOf(u), ...skins.map((s) => s.role)]);
  const spare = (key: string) =>
    skins
      .find((s) => s.key === key)!
      .of.filter(isRole)
      .find((r) => !taken.has(r));
  if (part.role && !others.length) return wearing(u, { [part.role]: c });
  // Two parts of it are painted from one pot (a flag's star and its pole): this one takes another.
  if (part.key) {
    const to = spare(part.key) ?? part.role ?? skins.find((s) => s.key === part.key)!.of.find(isRole)!;
    return wearing(u, { [to]: c }, { [part.key]: to });
  }
  let out = u;
  for (const o of others) {
    const to = o.key && spare(o.key);
    if (!to) continue;
    taken.add(to);
    out = wearing(out, { [to]: colourOn(paint, u, part.role!) }, { [o.key!]: to });
  }
  return wearing(out, { [part.role!]: c });
}

/** This piece's part, in this colour, and nothing else. */
export const paintOne = (r: Recipe, i: number, id: string, c: Colour): Recipe => ({
  ...r,
  pieces: r.pieces.map((u, k) => (k === i ? painted(u, r.paint, id, c) : u)),
});

/** What else would change with "All like this": the same things in the garden, or all the house has of it. */
export function alike(r: Recipe, i: number, id: string): number {
  const u = r.pieces[i];
  const role = u && partsOf(u).find((p) => p.id === id)?.role;
  if (!u || !role) return 0;
  return isThing(u)
    ? r.pieces.filter((v, k) => k !== i && v.p === u.p).length
    : r.pieces.filter((v, k) => k !== i && !isThing(v) && rolesOf(v).has(role)).length;
}

/** All like it: every such thing in the garden, or, for a part of the house, its whole pot. */
export function paintAll(r: Recipe, i: number, id: string, c: Colour): Recipe {
  const u = r.pieces[i]!;
  const role = partsOf(u).find((p) => p.id === id)?.role;
  if (!role) return paintOne(r, i, id, c);
  if (isThing(u))
    return { ...r, pieces: r.pieces.map((v) => (v.p === u.p ? painted(v, r.paint, id, c) : v)) };
  return pour(r, role, c);
}

/** Things in the garden and on the roof hold on to the colours they have while the house's pots change. */
const pinned = (r: Recipe, roles: ReadonlySet<Role>, u: Use): Use => {
  const own: Paint = {};
  for (const role of rolesOf(u)) if (roles.has(role) && !u.paint?.[role]) own[role] = colourIn(r.paint, role);
  return Object.keys(own).length ? wearing(u, own) : u;
};

/** Other paint in some of the house's pots: all of the house that is painted from them, and no garden thing. */
function repaint(r: Recipe, paint: Paint): Recipe {
  const roles = new Set(Object.keys(paint) as Role[]);
  const bare = Object.fromEntries([...roles].map((role) => [role, null]));
  return {
    ...r,
    paint: { ...r.paint, ...paint },
    pieces: r.pieces.map((u) => {
      if (isThing(u)) return pinned(r, roles, u);
      return u.paint && Object.keys(u.paint).some((role) => roles.has(role as Role)) ? wearing(u, bare) : u;
    }),
  };
}

/** Fill a pot: everything of the house that uses it changes. */
export const pour = (r: Recipe, role: Role, c: Colour): Recipe => repaint(r, { [role]: c });

/** What takes another's place wears what that one had of its own, where it has such a part. */
export function keepColours(u: Use, from: Use): Use {
  if (!from.paint || u.paint) return u;
  const has = rolesOf(u);
  const own = Object.entries(from.paint).filter(([role]) => has.has(role as Role));
  return own.length ? wearing(u, Object.fromEntries(own)) : u;
}

/** A new thing comes in the colours it has in the tray, whatever the house is painted. */
export function inOwnColours(u: Use, paint: Paint | undefined): Use {
  if (!isThing(u) || !paint) return u;
  const own: Paint = {};
  for (const role of rolesOf(u)) if (colourIn(paint, role) !== USUAL[role]) own[role] = USUAL[role];
  return Object.keys(own).length ? wearing(u, { ...own, ...u.paint }) : u;
}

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
  set('strawberry', 'Strawberry', [
    'rose',
    'ivory',
    'snow',
    'redbrick',
    'pine',
    'leaf',
    'yellow',
    'flamingo',
  ]),
  set('mint', 'Mint ice', ['lagoon', 'snow', 'ivory', 'slate', 'coral', 'coral', 'yellow', 'sunflower'], {
    wood: 'waffle',
  }),
  set('brick', 'Red brick', ['brick', 'cream', 'snow', 'slate', 'navy', 'green', 'yellow', 'marigold']),
  set('orchard', 'Orchard', [
    'pistachio',
    'cream',
    'snow',
    'terracotta',
    'tomato',
    'tomato',
    'yellow',
    'walnut',
  ]),
  set('sky', 'Blue sky', ['periwinkle', 'snow', 'ivory', 'redbrick', 'sunflower', 'yellow', 'red', 'navy']),
  set('peach', 'Peach', ['apricot', 'cream', 'snow', 'pine', 'teal', 'teal', 'yellow', 'coral']),
  set('cottage', 'Cottage', ['cream', 'blush', 'snow', 'terracotta', 'leaf', 'leaf', 'yellow', 'brick']),
  set('sweets', 'Sweet shop', ['flamingo', 'snow', 'ivory', 'plum', 'teal', 'yellow', 'blue', 'lemon'], {
    wood: 'waffle',
  }),
  set('lavender', 'Lavender', ['lilac', 'ivory', 'snow', 'plum', 'navy', 'plum', 'yellow', 'periwinkle']),
  set('snow', 'Snow white', ['snow', 'mist', 'ivory', 'slate', 'tomato', 'tomato', 'yellow', 'gunmetal']),
  set('forest', 'Forest', ['larch', 'cream', 'snow', 'pine', 'tomato', 'pine', 'yellow', 'walnut'], {
    wood: 'walnut',
  }),
  set('castle', 'Castle', ['stone', 'ivory', 'mist', 'navy', 'walnut', 'navy', 'yellow', 'gunmetal']),
  set(
    'chocolate',
    'Chocolate',
    ['waffle', 'cocoa', 'ivory', 'cocoa', 'flamingo', 'flamingo', 'yellow', 'walnut'],
    { wood: 'cocoa' },
  ),
  set('night', 'Midnight', ['navy', 'periwinkle', 'snow', 'coal', 'lemon', 'yellow', 'yellow', 'coral']),
];

/** The building in a set's paint: all of the house, whatever its pieces had of their own, and no garden thing. */
export const inSet = (r: Recipe, s: PaintSet): Recipe => repaint(r, s.paint);
