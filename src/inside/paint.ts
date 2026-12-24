import type { Dye, Paint } from './colours';
import { speck } from './shell';

/**
 * What colour a room is. A house's walls are its own outside ones, let down with milk; its cushions and rugs are the
 * colours of its door, its awning and its trimmings. A flat in a tower is painted by whoever lives there.
 */

/** A building's colours as it wears them, `#rrggbb`: what of it is painted at all. */
export interface Coat {
  wall?: string;
  wall_alt?: string;
  roof?: string;
  awning?: string;
  sign?: string;
  accent?: string;
  door?: string;
}

type RGB = [number, number, number];
const read = (c: string): RGB => {
  const n = parseInt(c.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const write = (c: RGB): Dye =>
  `#${c
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const mix = (a: RGB, b: RGB, k: number): RGB => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * k) as RGB;
/** How light a colour looks, 0 to 255; and how far it is from grey. */
const light = (c: RGB) => c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114;
const bright = (c: RGB) => Math.max(...c) - Math.min(...c);

const MILK: RGB = [255, 248, 236];

/** Fit for a wall: never so dark or so loud that a sofa can't stand in front of it. */
export function wallOf(c: string): Dye {
  let q = mix(read(c), MILK, 0.34);
  for (let i = 0; i < 6 && (light(q) < 178 || bright(q) > 92); i++) q = mix(q, MILK, 0.22);
  return write(q);
}

/** Fit for cushions: neither white, grey nor black. */
const lively = (c: string | undefined): c is string =>
  !!c && bright(read(c)) > 62 && light(read(c)) > 52 && light(read(c)) < 226;
const near = (a: string, b: string) => {
  const [p, q] = [read(a), read(b)];
  return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < 90;
};

/** Three colours that go together, for whoever paints a room themselves, and a wall to go behind them. */
const SCHEMES: [Dye, Dye, Dye, Dye, Dye][] = [
  ['lagoon', 'coral', 'sunflower', 'cream', 'powder'],
  ['denim', 'marigold', 'tomato', 'linen', 'sky'],
  ['moss', 'terracotta', 'honey', 'wool', 'shell'],
  ['plum', 'apricot', 'verdigris', 'shell', 'lilac'],
  ['teal', 'sunflower', 'rose', 'powder', 'cream'],
  ['tomato', 'pool', 'honey', 'paper', 'butter'],
  ['sage', 'rose', 'marigold', 'ivory', 'mint'],
  ['periwinkle', 'honey', 'coral', 'powder', 'linen'],
  ['navy', 'red', 'honey', 'linen', 'mist'],
  ['marigold', 'lagoon', 'plum', 'butter', 'wool'],
  ['flamingo', 'leaf', 'pool', 'blush', 'cream'],
  ['verdigris', 'dusk', 'apricot', 'mint', 'linen'],
];

/** How a household paints its own rooms, by its number. */
export function schemeOf(roll: number): Partial<Paint> {
  const s = SCHEMES[roll % SCHEMES.length]!;
  const turn = Math.floor(roll / SCHEMES.length) % 3;
  const three = [s[0], s[1], s[2]];
  return {
    one: three[turn]!,
    two: three[(turn + 1) % 3]!,
    three: three[(turn + 2) % 3]!,
    wall: roll % 7 < 4 ? s[3] : s[4],
    wall2: roll % 7 < 4 ? s[4] : s[3],
  };
}

/** The room's pots from the building's coat; what it leaves open comes from `roll`'s scheme. */
export function paintOf(coat: Coat, roll: number): Partial<Paint> {
  const out: Partial<Paint> = { ...schemeOf(roll) };
  if (coat.wall) {
    out.wall = wallOf(coat.wall);
    out.wall2 = wallOf(
      coat.wall_alt && !near(coat.wall_alt, coat.wall) ? coat.wall_alt : (coat.roof ?? coat.wall),
    );
  }
  // (Each only once, and in an order that changes nothing: the awning before the door, the door before the roof.)
  const own: string[] = [];
  for (const c of [coat.awning, coat.sign, coat.door, coat.accent, coat.roof])
    if (lively(c) && !own.some((o) => near(o, c))) own.push(c);
  if (own[0]) out.one = own[0] as Dye;
  if (own[1]) out.two = own[1] as Dye;
  if (own[2]) out.three = own[2] as Dye;
  return out;
}

export const rollFrom = (a: number, b: number): number => Math.floor(speck(a, b) * 10_000);
