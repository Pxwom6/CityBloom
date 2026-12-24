import { COLOURS, type Colour } from '../models/kit/colours';

/**
 * The colours of a room. A piece of furniture names either a colour, or one of the room's ten *pots* of paint
 * (`one`, `wood`, `wall`), which a recipe, the building's own paint and the household fill: so a flat's sofa,
 * rug and lampshade go together, and the flat next door has other ones.
 */

/** Colours only seen indoors, beside the building kit's own. */
export const INDOORS = {
  // Woods, papers and cloth.
  birch: '#ecd2a0',
  pinewood: '#d9a566',
  mahogany: '#8c4a32',
  linen: '#f2e8d5',
  wool: '#e9dfd0',
  denim: '#4f74a8',
  sage: '#a9bf97',
  moss: '#7d9a5b',
  dusk: '#6f7fb8',
  powder: '#bcd4ea',
  butter: '#fbe6a2',
  shell: '#fbd9cd',
  mauve: '#c9a3cf',
  brickred: '#b5503f',
  wine: '#7c2f45',
  // Metals.
  gold: '#f0b93a',
  brass: '#d9a441',
  chrome: '#d5dce2',
  iron: '#4a5059',
  // Things to eat.
  bread: '#d99a4e',
  toast: '#b06f30',
  cream2: '#fff3d9',
  choc: '#6b3f2a',
  milk: '#fffdf6',
  coffee: '#7a4a2b',
  crema: '#e6bd86',
  jam: '#c42f4b',
  cheese: '#f6c445',
  tomato2: '#e2492f',
  lettuce: '#87bf4a',
  icing: '#ffc4d8',
  salmon: '#f59a86',
  ice: '#d9f1f7',
  mintice: '#b9ecd2',
  // Creatures.
  ginger: '#e8923c',
  tabby: '#9d8a74',
  black: '#33343a',
  dalmatian: '#fbf9f4',
  // Things of light.
  bulb: '#ffe9b0',
  flame: '#ff9a2e',
  screen: '#8fd6ff',
  neonpink: '#ff5fa8',
  neonblue: '#3fc3ff',
  neongreen: '#58e08a',
  neonyellow: '#ffe14d',
  ink: '#2c3550',
  chalk: '#f4f6ee',
  slateboard: '#2f5d50',
  rubber: '#3b3d44',
} as const;

/** The room's own paint. */
export const POTS = [
  'wall',
  'wall2',
  'floor',
  'floor2',
  'trim',
  'wood',
  'metal',
  'one',
  'two',
  'three',
] as const;
export type Pot = (typeof POTS)[number];
export type Hue = Colour | keyof typeof INDOORS;
/** What a piece may be told to wear: a pot or a colour. */
export type Skin = Pot | Hue;

export const HUES: Record<Hue, string> = { ...COLOURS, ...INDOORS };
export const SKINS: readonly Skin[] = [...POTS, ...(Object.keys(HUES) as Hue[])];

/** A colour by name; or as it is, `#e8b98f`: a building's own paint, for one, is no colour of the kit's. */
export type Dye = Hue | `#${string}`;
export type Paint = Record<Pot, Dye>;

export const USUAL_PAINT: Paint = {
  wall: 'cream',
  wall2: 'powder',
  floor: 'pinewood',
  floor2: 'larch',
  trim: 'snow',
  wood: 'oak',
  metal: 'steel',
  one: 'lagoon',
  two: 'coral',
  three: 'sunflower',
};

export const isHue = (v: unknown): v is Hue => typeof v === 'string' && Object.hasOwn(HUES, v);
export const isPot = (v: unknown): v is Pot => (POTS as readonly unknown[]).includes(v);

const isDye = (v: string): v is `#${string}` => /^#[0-9a-f]{6}$/i.test(v);

/**
 * A colour as red, green and blue, 0 to 255 (sRGB). A name may end in `+` (lighter) or `-` (darker), twice for
 * more: a drawer a shade off its chest needs no colour of its own.
 */
export function rgbOf(name: string, paint: Paint): [number, number, number] {
  let shade = 0;
  let base = name;
  while (base.endsWith('+') || base.endsWith('-')) {
    shade += base.endsWith('+') ? 1 : -1;
    base = base.slice(0, -1);
  }
  const dye = isPot(base) ? paint[base] : base;
  const n = parseInt((isDye(dye) ? dye : isHue(dye) ? HUES[dye] : HUES.snow).slice(1), 16);
  const mix = (v: number) =>
    Math.round(
      shade > 0 ? v + (255 - v) * Math.min(0.75, shade * 0.22) : v * Math.max(0.3, 1 + shade * 0.17),
    );
  return [mix(n >> 16), mix((n >> 8) & 255), mix(n & 255)];
}
