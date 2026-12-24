import { Color } from 'three';
import type { PaintId } from '../data/paints';
import type { Role } from '../models/roles';

/**
 * What each paint looks like (the sets themselves: `src/data/paints.ts`). The game repaints a zoned building's
 * walls, roof, awnings and signs for each copy (`handmade.ts`); a set says what from instead, and gives doors and
 * white trim colours too. A building keeps its shape, its glass and lit windows, its frames, and every colour that
 * means something (an accent, a wood, a metal, or a wall in a colour of its own).
 *
 * Its walls come in the three tones the buildings are designed in, so a tall tower that was made pale stays pale:
 * *pale* (creams, whites, greys), *sunny* (one strong colour) and *brick*. Lists are wheels: a street goes round
 * them in turn, so how often a colour shows is how many of its shades are in the list, and whatever is too near
 * the wall it would be seen against is passed over (`CLEAR`).
 *
 * All of it is worked out in whole numbers from hex codes, so a building is the same colour in every browser.
 */
export type Tone = 'pale' | 'sunny' | 'brick';
/** What a zoned building is for: each may have colours of its own, so a street stays readable. */
export type Use = 'homes' | 'shops' | 'offices' | 'works';

interface Colours {
  pale: string[];
  sunny: string[];
  brick: string[];
  roofs: string[];
  awnings: string[];
  signs: string[];
  doors: string[];
  /** For trim that is plain white in the design; left white if not given. */
  trim?: string[];
}
type SetOf = Colours & {
  for?: Partial<Record<Use, Partial<Colours>>>;
  /** Parts that shine in their own colour once it is dark, and how brightly (a lit window: 0.6 to 1). */
  glow?: Partial<Record<Role, number>>;
};

export const PAINT_SETS: Record<PaintId, SetOf> = {
  seaside: {
    pale: ['#ffffff', '#f7e7bf', '#cdeaf4', '#fff6e2', '#fbdccb', '#e3f4f0'],
    sunny: ['#58b6dc', '#fbe6ae', '#7fd4cb', '#f7ab98', '#3f93cc'],
    brick: ['#f4e0b6', '#ecd2a2', '#f8ead0'],
    roofs: ['#2f86bd', '#46b3bf', '#24619a', '#6cc3df', '#e87a5e', '#3a9fd0', '#efd6a4'],
    awnings: ['#2f86c9', '#ef6a56', '#159aa6', '#ffc93f'],
    signs: ['#ffd13f', '#ff7a5f', '#ffffff', '#4fd0e6'],
    doors: ['#1f5f9c', '#e8604c', '#128e98', '#f2b632', '#ffffff'],
    for: {
      offices: { pale: ['#ffffff', '#dcf0f6', '#fbf0d6', '#bfe3ef', '#f4f7f8'] },
      works: {
        pale: ['#f3e3bd', '#d6e8ec', '#ecdcc0', '#f7f1e2', '#c5dde3'],
        roofs: ['#3d7ea6', '#58a7ae', '#2d5f8a', '#d1a468', '#82b9cc', '#c9705a'],
      },
    },
  },
  sweets: {
    pale: ['#fff0f4', '#ffd9e6', '#dcf7ea', '#fff2c9', '#ffe3ee', '#ecdfff'],
    sunny: ['#ff9cc0', '#8ae0c1', '#ffb7d3', '#ffd66b', '#b99cf2', '#ffa78c'],
    brick: ['#a56c50', '#ba7f5f', '#935c46'],
    roofs: ['#f0629b', '#7f4a37', '#f9a8c8', '#55c8a5', '#e24d86', '#9b7ae0', '#ffb9d2'],
    awnings: ['#f2558f', '#3fbf9a', '#ffc23c', '#9470dd', '#ff7f5c'],
    signs: ['#ffdf4f', '#ff6fa5', '#7fe3c4', '#ffffff', '#b594f5'],
    doors: ['#7a3f2f', '#e8478a', '#2fa98a', '#7f5bd0', '#ff7a4d'],
    for: {
      offices: { pale: ['#fff3f6', '#ffe1ec', '#e6f8f0', '#fff6da', '#f1e8ff'] },
      works: {
        pale: ['#f6e3d6', '#f9d8df', '#dff0e6', '#f5e8c6', '#e6dcf2'],
        roofs: ['#8f5744', '#e07aa2', '#6bc0a4', '#f0a5bf', '#a98ad6', '#724636'],
      },
    },
  },
  rainbow: {
    pale: ['#ffb3ab', '#ffd0a1', '#ffeaa0', '#bfe9b0', '#b3dcfa', '#d6c4f7'],
    sunny: ['#f4675c', '#ff9f3f', '#ffd036', '#62c667', '#43a4ec', '#9a74e4'],
    brick: ['#c8463f', '#d9772b', '#2f8f63', '#2b6fd6', '#7551b8'],
    roofs: ['#3f86d6', '#e2514a', '#8a5fd0', '#f28f2c', '#3fa864', '#f3c02c', '#e0609f'],
    awnings: ['#e5423b', '#ff9a26', '#ffcf2e', '#3fae55', '#2f8fe0', '#8455d6'],
    signs: ['#ffd92e', '#ff6157', '#5ad1ff', '#8fe86a', '#ff8fd8'],
    doors: ['#ffffff', '#2f5fb0', '#ffd23a', '#d9423c', '#6b43b5', '#2f8f55'],
  },
  autumn: {
    pale: ['#fbe8c0', '#f7d6a0', '#fdf3de', '#f0dcc2', '#f9e0b2'],
    sunny: ['#ee9634', '#edbc3a', '#d9623c', '#c9a53a', '#f6b85a'],
    brick: ['#b84a34', '#c9632f', '#a53f3c'],
    roofs: ['#c9471c', '#e58a22', '#9c2630', '#e0ad28', '#7a4129', '#b8301f', '#cf7a1c'],
    awnings: ['#cf402a', '#eaa024', '#6f8236', '#8f2c3c'],
    signs: ['#ffc936', '#ff8a45', '#fff1d8', '#dcd354'],
    doors: ['#7f2630', '#3f6f48', '#eaa626', '#5a3626', '#d0512a'],
    for: {
      works: {
        pale: ['#efd9b0', '#e2cba4', '#ecca9a', '#ddcfb8', '#f2e1c2'],
        roofs: ['#b04a28', '#7d4a32', '#c78a2a', '#84303a', '#a8602a', '#d07428'],
      },
    },
  },
  forest: {
    pale: ['#e7efcf', '#f5efd6', '#cfe3bd', '#ead9b8', '#dbeedd'],
    sunny: ['#86bd62', '#d9a860', '#5fa883', '#c9cc5c', '#b98450'],
    brick: ['#8c6143', '#75503a', '#a1774f'],
    roofs: ['#2f7350', '#5a9540', '#6b4933', '#3f8f72', '#85a63f', '#1f5c4c', '#c4473a'],
    awnings: ['#d9443a', '#3f8f4f', '#f0a93c', '#8a5a36'],
    signs: ['#ffd13f', '#ff7a55', '#c3ea62', '#fff4dc'],
    doors: ['#c23c33', '#2c5f42', '#6a432c', '#e8a732', '#245a5a'],
    for: {
      works: {
        pale: ['#d8ddc0', '#e3d8ba', '#c6d3b4', '#dccbaa', '#d3e0cf'],
        roofs: ['#3f6f52', '#6b4d38', '#5f8a48', '#2f5d55', '#8a6a44', '#7d9147'],
      },
    },
  },
  oldtown: {
    pale: ['#f3e4c0', '#e6d4ab', '#f8f0dc', '#dbd0ba', '#eed9ac'],
    sunny: ['#eed6a2', '#f5e4bc', '#e6c890', '#eedcb4', '#e2d0ac'],
    brick: ['#ecd0a4', '#e4c494', '#f2dcb8'],
    roofs: ['#c05a34', '#a94a2e', '#d0744a', '#b5512f', '#c9683e', '#98452c', '#7b6a5c'],
    awnings: ['#7f2c36', '#2c5c48', '#2b4a72', '#a5792a'],
    signs: ['#e0b04a', '#7f2c36', '#2c5c48', '#c9593f'],
    doors: ['#2a5a46', '#7d2a34', '#2a4a73', '#5a3a2a', '#8f5a24'],
    trim: ['#fbf4e2'],
    for: {
      offices: { pale: ['#f5e9cc', '#e9dbba', '#faf3e2', '#e0d6c4', '#f0dfba'] },
      works: {
        pale: ['#dccca8', '#cfc2aa', '#e3d1a6', '#c6bcaa', '#e8dabb'],
        roofs: ['#96492f', '#6a6f76', '#aa5a38', '#7b6a5c', '#874832', '#5c6670'],
      },
    },
  },
  paper: {
    pale: ['#ffffff', '#f4f6f7', '#fdfdfa', '#eaedef', '#f9f9f6'],
    sunny: ['#ffffff', '#e4e8eb', '#f8f9f9', '#d6dbdf', '#f0f2f3'],
    brick: ['#cdd3d8', '#bfc6cc', '#dadfe3'],
    roofs: ['#f0423a', '#e8ebed', '#b4bcc3', '#ffffff', '#cdd3d8', '#98a2ab', '#f6f7f8'],
    awnings: ['#f0423a', '#e23a34', '#f7574c'],
    signs: ['#f0423a', '#f7574c', '#e23a34'],
    doors: ['#f0423a', '#e23a34', '#d9342f'],
    trim: ['#ffffff'],
    for: {
      works: {
        pale: ['#e9ecee', '#dce1e4', '#f3f4f5', '#d0d6da', '#e2e6e8'],
        roofs: ['#aab3ba', '#d5dade', '#f0423a', '#8d97a0', '#c0c7cd', '#eef0f1'],
      },
    },
  },
  neon: {
    pale: ['#5b5aa6', '#3a5cc0', '#7352ab', '#4a7fb3', '#8a5fb8', '#5a5fc0'],
    sunny: ['#ff5fae', '#23c4d9', '#9a66f2', '#ffa24a', '#4fd99a'],
    brick: ['#6450b8', '#4463c8', '#8d4fae'],
    roofs: ['#ff4aa2', '#322f6e', '#22b9d6', '#53349a', '#8a52ea', '#27406f', '#3fd0a0'],
    awnings: ['#ff3f9c', '#1fd0e6', '#c9f23f', '#ffae2e'],
    signs: ['#fff04a', '#ff5fb4', '#3fe6ff', '#9dff6a'],
    doors: ['#ff4aa2', '#2fe0ee', '#ffd23f', '#a5f24a'],
    trim: ['#ff6fb8', '#5fe6f2', '#ffd65a', '#b892ff', '#7ff0a8'],
    glow: { trim: 0.5, awning: 0.6, sign: 0.8, door: 0.45 },
    for: {
      works: {
        pale: ['#5a4f96', '#665a90', '#4a5fae', '#6a5590', '#6f6a9c'],
        roofs: ['#36336a', '#2f9fb8', '#4d3a86', '#d94a90', '#2f4a74', '#6b52b8'],
      },
    },
  },
};

/** What shines in a set after dark, and how brightly; null where nothing does. */
export const glowOf = (id: PaintId): Partial<Record<Role, number>> | null => PAINT_SETS[id].glow ?? null;

/** A colour of a set: its code as a whole number, and as the renderer wants it. */
export interface Swatch {
  code: number;
  colour: Color;
}

/** How far apart two colours look (squared), in whole numbers: green counts most, red more among the bright. */
export function apart(a: number, b: number): number {
  const [ar, ag, ab] = [a >> 16, (a >> 8) & 255, a & 255];
  const [br, bg, bb] = [b >> 16, (b >> 8) & 255, b & 255];
  const mid = (ar + br) >> 1;
  const [r, g, u] = [ar - br, ag - bg, ab - bb];
  return (((512 + mid) * r * r) >> 8) + 4 * g * g + (((767 - mid) * u * u) >> 8);
}

/** How far a colour stands from the wall behind it at the least, and a wall from its windows (squared, by `apart`). */
export const CLEAR = {
  roof: 70 * 70,
  door: 130 * 130,
  awning: 110 * 110,
  sign: 110 * 110,
  wall_alt: 24 * 24,
  glass: 60 * 60,
} as const;

type Wear = Record<keyof Colours, Swatch[]>;
const made = new Map<string, Wear>();

/** A set's colours for one use of building, ready to paint with. */
export function wearOf(id: PaintId, use: Use): Wear {
  const k = `${id}|${use}`;
  let w = made.get(k);
  if (!w) {
    const set = PAINT_SETS[id];
    const all = { trim: [], ...set, ...set.for?.[use] };
    const list = (of: string[]): Swatch[] =>
      of.map((h) => ({ code: parseInt(h.slice(1), 16), colour: new Color(h) }));
    w = Object.fromEntries(
      (['pale', 'sunny', 'brick', 'roofs', 'awnings', 'signs', 'doors', 'trim'] as const).map((key) => [
        key,
        list(all[key]),
      ]),
    ) as Wear;
    made.set(k, w);
  }
  return w;
}

/** Where on a wheel a design starts (a small hash of its name and the part). */
function start(id: string, part: string): number {
  let h = 11;
  for (const ch of `${part}/${id}`) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return h % 9973;
}

export type Painted = Partial<Record<Role, Swatch>>;

/** What a design has to paint: the tone of its walls (null: a colour of its own), and which parts the set may take. */
export interface Canvas {
  id: string;
  use: Use;
  wall: Tone | null;
  wall_alt: Tone | null;
  roof: boolean;
  awning: boolean;
  sign: boolean;
  door: boolean;
  trim: boolean;
  /** The wall's own colour, where it keeps it: what the rest must stand clear of. */
  own: number;
  /** Its windows' glass, which no paint changes: its walls stand clear of that. */
  glass: number[];
}

/** How far each look of a design had to go round the wheels to look like none before it, by set and design. */
const turns = new Map<string, { looks: string[]; turn: number[] }>();

/**
 * The colours a set gives one copy of a design: `rank` is which of its design's looks it is, `copy` which copy
 * along a row. The same for the same building everywhere, and two looks of a design never come out alike.
 */
export function paintCopy(set: PaintId, c: Canvas, rank: number, copy: number): Painted {
  const k = `${set}|${c.id}`;
  let t = turns.get(k);
  if (!t) turns.set(k, (t = { looks: [], turn: [] }));
  for (let r = t.turn.length; r <= rank; r++) {
    let turn = 0;
    let look = '';
    do look = lookOf(dress(set, c, r, 0, turn));
    while (t.looks.includes(look) && ++turn < 64);
    t.looks.push(look);
    t.turn.push(turn);
  }
  return dress(set, c, rank, copy, t.turn[rank]!);
}

const lookOf = (p: Painted): string =>
  Object.entries(p)
    .map(([role, s]) => `${role}${s.code}`)
    .join();

function dress(set: PaintId, c: Canvas, rank: number, copy: number, turn: number): Painted {
  const w = wearOf(set, c.use);
  const out: Painted = {};
  /** The colour a wheel has come round to, or the next that stands clear of what it is seen against. */
  const pick = (part: string, wheel: Swatch[], clear: number, of: number[], on = 0): Swatch => {
    const n = wheel.length;
    const at = start(c.id, part) + rank + copy * (n >> 1) + on;
    const gap = (s: Swatch) => of.reduce((least, o) => Math.min(least, apart(s.code, o)), Infinity);
    let best = wheel[at % n]!;
    for (let k = 0; k < n; k++) {
      const s = wheel[(at + k) % n]!;
      if (gap(s) >= clear) return s;
      if (gap(s) > gap(best)) best = s;
    }
    return best;
  };
  // `turn` counts on round the wheels, one after another: another roof first, then another wall with it, and so on.
  const on = [w.roofs, c.wall ? w[c.wall] : [], c.wall_alt ? w[c.wall_alt] : [], w.doors, w.awnings];
  const further = [c.roof, c.wall, c.wall_alt, c.door, c.awning].map((has, i) => {
    if (!has) return 0;
    const by = turn % on[i]!.length;
    turn = Math.floor(turn / on[i]!.length);
    return by;
  });
  const wall = c.wall ? pick('wall', w[c.wall], CLEAR.glass, c.glass, further[1]) : null;
  if (wall) out.wall = wall;
  const against = [wall?.code ?? c.own];
  if (c.wall_alt) out.wall_alt = pick('wall_alt', w[c.wall_alt], CLEAR.wall_alt, against, further[2]);
  if (c.roof) out.roof = pick('roof', w.roofs, CLEAR.roof, against, further[0]);
  if (c.door) out.door = pick('door', w.doors, CLEAR.door, against, further[3]);
  if (c.awning) out.awning = pick('awning', w.awnings, CLEAR.awning, against, further[4]);
  if (c.sign) out.sign = pick('sign', w.signs, CLEAR.sign, against);
  if (c.trim && w.trim.length) out.trim = pick('trim', w.trim, 0, against);
  return out;
}
