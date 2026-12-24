import { DMath } from '../../sim/dmath';
import type { Role } from '../roles';

/**
 * A colour here is never changed or taken away: buildings that players have made name them (docs/plans/builder.md).
 * New ones are added.
 *
 * The kit's colours by plain name, from the style reference sheet and the game's own palettes. A recipe
 * names one for each role it wants other than the usual. The game repaints walls, roofs, awnings and signs
 * for each copy from the family nearest the colour given here; the rest stay as they are.
 */
export const COLOURS = {
  // Homes, repainted among the pastels.
  cream: '#f3e3c3',
  peach: '#efd5b0',
  mint: '#dfe8d0',
  sky: '#cfe0e8',
  blush: '#f2d0c4',
  lilac: '#e6d3e8',
  // Rich homes, repainted among the whites.
  white: '#ffffff',
  ivory: '#f7f3ea',
  // Shops.
  oat: '#f0e4d0',
  mist: '#d9dfe6',
  // Factories.
  stone: '#c9c4ba',
  sand: '#d2c4a8',
  // Sunny walls, repainted among the sunny ones.
  rose: '#ee9384',
  honey: '#f7cf63',
  lagoon: '#7fcabf',
  periwinkle: '#94b3e6',
  pistachio: '#b5d67c',
  apricot: '#f5aa6b',
  // Bricks, repainted among the bricks.
  brick: '#b86b4b',
  redbrick: '#a85a44',
  // Roofs, repainted among the roofs.
  terracotta: '#b5553b',
  slate: '#5b6470',
  pine: '#4f6b5a',
  // Kept as they are.
  snow: '#fdfaf3',
  paper: '#ffffff',
  oak: '#b98352',
  walnut: '#7d5638',
  larch: '#e0a968',
  crust: '#d8954a',
  waffle: '#edbb6c',
  steel: '#a9b1b8',
  gunmetal: '#6f7a85',
  glass: '#46708f',
  shopglass: '#7db4dc',
  teal: '#2b9a94',
  verdigris: '#4fa79b',
  navy: '#34598a',
  plum: '#8a5a94',
  tomato: '#dc5a48',
  sunflower: '#f2b632',
  marigold: '#ee8f34',
  coral: '#f07a62',
  leaf: '#4f9a45',
  meadow: '#8cc063',
  coal: '#3f444b',
  concrete: '#cfcac0',
  gravel: '#b9b6ae',
  tar: '#7f8389',
  pool: '#5ec3e8',
  // Awnings and signs, repainted among theirs.
  red: '#d9534f',
  blue: '#2f86c9',
  green: '#3aa876',
  yellow: '#ffcf3f',
  // For the factories, kept as they are.
  copper: '#c9753f',
  cocoa: '#5c3a2a',
  // For the city's own buildings, kept as they are.
  lemon: '#ffd52e',
  poppy: '#e8432e',
  flamingo: '#ff9cc0',
  // For the works that bring power and water and take rubbish away, kept as they are.
  slime: '#a9d534',
  soot: '#3a3338',
  rust: '#b5583a',
  // For the war buildings, kept as they are.
  olive: '#7b8a2b',
  drill: '#ccad4a',
  // The rest of the palettes the city paints its copies from, so that any copy can be opened in the builder in
  // the colours it stands in ("Make it mine"). Homes and rich homes:
  biscuit: '#e8c9a3',
  linen: '#e9e4da',
  vanilla: '#f5ecd9',
  frost: '#eef1f4',
  almond: '#f4ead8',
  // Roofs:
  rosewood: '#8d4a3a',
  umber: '#7a5b45',
  chestnut: '#a0673f',
  bark: '#6b4e3d',
  // Shops, their awnings and signs:
  chalk: '#e7e2da',
  sage: '#cfd8d4',
  shell: '#e9d8c8',
  cloud: '#dde3ea',
  amber: '#f0ad4e',
  violet: '#8e5bb5',
  tangerine: '#e2744a',
  salmon: '#ff6f59',
  aqua: '#5ad1ff',
  lime: '#9bf07a',
  bubblegum: '#ff8fd8',
  // Factories, bricks and offices:
  pebble: '#bdb8ae',
  drizzle: '#b3bcc0',
  straw: '#c7baa3',
  clay: '#9c5540',
  sienna: '#c07a5a',
  russet: '#8f4f3c',
  milk: '#f4f4f1',
  ash: '#e6e7e4',
  silver: '#d9dcdf',
  // The two the paints wear most that nothing above comes near:
  fuchsia: '#f0559a',
  lavender: '#a98de6',
} as const;
export type Colour = keyof typeof COLOURS;

/** What each role wears unless a recipe says otherwise. */
export const USUAL: Record<Role, Colour> = {
  wall: 'cream',
  wall_alt: 'blush',
  trim: 'snow',
  roof: 'terracotta',
  glass: 'glass',
  shop_glass: 'shopglass',
  frame: 'paper',
  door: 'teal',
  awning: 'red',
  sign: 'yellow',
  metal: 'steel',
  wood: 'oak',
  accent: 'brick',
  grass: 'meadow',
  paving: 'concrete',
  asphalt: 'tar',
  water: 'pool',
  hedge: 'leaf',
  light: 'yellow',
};

/** The colour a recipe gives a role. */
export const colourOf = (r: { paint?: Partial<Record<Role, Colour>> }, role: Role): Colour =>
  r.paint?.[role] ?? USUAL[role];

/** A colour as glTF wants it: linear red, green and blue, 0–1, to four places (the same everywhere). */
export function linear(c: Colour): [number, number, number] {
  const n = parseInt(COLOURS[c].slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    const l = s <= 0.04045 ? s / 12.92 : DMath.pow((s + 0.055) / 1.055, 2.4);
    return Math.round(l * 1e4) / 1e4;
  }) as [number, number, number];
}
