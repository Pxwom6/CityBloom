/**
 * The looks the sticker book unlocks (City Life, feature 5): what the screen draws in place of
 * the game's lamps, benches, cars, buses and roofs, and a flag for the town. What there is to wear and the
 * sticker each comes with are `LOOKS` in `src/data/stickers.ts`; here is what each looks like.
 *
 * Nothing here is known to the sim. A town wears its own player's looks, on a friend's page too when they come by
 * (`StickerBook.dressAs`). The sticker book says what is worn (`wearLooks`), and each renderer asks as it draws, building
 * again only when `lookVersion` has moved. A
 * look changes a colour or a shape and never adds a draw call: the lamps swap their geometry, benches and
 * flags are part of the street's merged furniture, and the roofs are one colour in the buildings' shader.
 * With nothing worn, everything is drawn exactly as it was before there were looks.
 */
import { BufferAttribute, BufferGeometry, Color, IcosahedronGeometry, Vector4 } from 'three';
import type { LookKind } from '../data/stickers';
import { ModelBuilder, type ModelData } from './assets/builder';

let worn: Readonly<Partial<Record<LookKind, string>>> = {};
let version = 0;

/** What the player wears now, by its id. An id nobody here knows is drawn as the game's own. */
export function wearLooks(looks: Readonly<Partial<Record<LookKind, string>>>): void {
  const kinds = new Set([...Object.keys(looks), ...Object.keys(worn)]) as Set<LookKind>;
  if (![...kinds].some((k) => looks[k] !== worn[k])) return;
  worn = { ...looks };
  version++;
}

/** Moves whenever what is worn does. */
export const lookVersion = (): number => version;
export const wornLook = (kind: LookKind): string | undefined => worn[kind];

const C = (h: string) => new Color(h);
const list = (...h: string[]) => h.map(C);

// ---------------------------------------------------------------- street lamps

/** A lamp's post (lit by the sun, painted by its vertices) and the part of it that glows at night. */
export interface LampShape {
  post: BufferGeometry;
  head: BufferGeometry;
}

function painted(m: ModelData): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(m.pos, 3));
  g.setAttribute('normal', new BufferAttribute(m.nrm, 3));
  g.setAttribute('color', new BufferAttribute(m.col, 3));
  return g;
}
/** The glowing part: plain boxes, or whatever `more` adds. */
function glow(boxes: [number, number, number, number, number, number][]): BufferGeometry {
  const m = new ModelBuilder();
  for (const b of boxes) m.box(...b, C('#ffffff'));
  const g = painted(m.build());
  g.deleteAttribute('color');
  return g;
}

/** An iron post with a glazed lantern on top. */
function lantern(): LampShape {
  const m = new ModelBuilder();
  const iron = C('#2c4a3f');
  m.box(-0.28, 0.28, 0, 0.5, -0.28, 0.28, iron);
  m.box(-0.12, 0.12, 0.5, 4.9, -0.12, 0.12, iron);
  m.box(-0.5, 0.5, 4.2, 4.32, -0.06, 0.06, iron);
  m.box(-0.34, 0.34, 4.9, 5.02, -0.34, 0.34, iron);
  for (const x of [-0.42, 0.34])
    for (const z of [-0.42, 0.34]) m.box(x, x + 0.08, 5.02, 6, z, z + 0.08, iron);
  m.box(-0.52, 0.52, 6, 6.14, -0.52, 0.52, iron);
  m.box(-0.32, 0.32, 6.14, 6.38, -0.32, 0.32, iron);
  m.box(-0.07, 0.07, 6.38, 6.7, -0.07, 0.07, iron);
  return { post: painted(m.build()), head: glow([[-0.33, 0.33, 5.04, 5.98, -0.33, 0.33]]) };
}

/** Two globes on a pale post. */
function globes(): LampShape {
  const m = new ModelBuilder();
  const cream = C('#e9e3d2');
  const brass = C('#b48a3c');
  m.box(-0.26, 0.26, 0, 0.45, -0.26, 0.26, cream);
  m.box(-0.1, 0.1, 0.45, 6, -0.1, 0.1, cream);
  m.box(-0.95, 0.95, 5.5, 5.62, -0.07, 0.07, brass);
  for (const x of [-0.95, 0.83]) m.box(x, x + 0.12, 5.62, 5.8, -0.06, 0.06, brass);
  m.box(-0.16, 0.16, 6, 6.2, -0.16, 0.16, brass);
  const ball = (x: number) => new IcosahedronGeometry(0.5, 1).translate(x, 6.2, 0);
  const [a, b] = [ball(-0.89), ball(0.89)];
  const head = new BufferGeometry();
  for (const [k, n] of [
    ['position', 3],
    ['normal', 3],
  ] as const) {
    const [pa, pb] = [a.getAttribute(k).array, b.getAttribute(k).array];
    const all = new Float32Array(pa.length + pb.length);
    all.set(pa);
    all.set(pb, pa.length);
    head.setAttribute(k, new BufferAttribute(all, n));
  }
  return { post: painted(m.build()), head };
}

/** A candy cane, its lamp hung from the hook. */
function candyCane(): LampShape {
  const m = new ModelBuilder();
  const [red, white] = list('#d8383f', '#f7f3ea');
  const r = 0.17;
  for (let k = 0; k < 11; k++) m.box(-r, r, k * 0.52, (k + 1) * 0.52, -r, r, k % 2 ? white! : red!);
  // The hook: short pieces round half a circle, out over the road and down again.
  for (let k = 0; k < 7; k++) {
    const a = Math.PI - ((k + 0.5) / 7) * Math.PI;
    const x = 0.85 + Math.cos(a) * 0.85;
    const y = 5.72 + Math.sin(a) * 0.85;
    m.box(x - 0.22, x + 0.22, y - 0.22, y + 0.22, -r, r, k % 2 ? red! : white!);
  }
  return { post: painted(m.build()), head: glow([[1.38, 2.02, 5, 5.5, -0.32, 0.32]]) };
}

const LAMPS: Record<string, () => LampShape> = {
  'lamp-lantern': lantern,
  'lamp-globe': globes,
  'lamp-candy': candyCane,
};
/** The lamp worn, made anew; null for the game's own. */
export const lampShape = (): LampShape | null => LAMPS[worn.lamp ?? '']?.() ?? null;

// ---------------------------------------------------------------- benches and cars

const BENCHES: Record<string, Color[]> = {
  'bench-green': list('#3f7a4c'),
  'bench-red': list('#b8322b'),
  'bench-rainbow': list('#d8443c', '#ea8a2e', '#e8c12f', '#4f9d4a', '#3a7fc4', '#7a55b0'),
};
/** The paint of a street's `k`th bench, or null for bare wood. */
export function benchPaint(k: number): Color | null {
  const paints = BENCHES[worn.bench ?? ''];
  return paints ? paints[k % paints.length]! : null;
}

const CARS: Record<string, Color[]> = {
  'car-pastel': list('#f4b9c4', '#bfe3cf', '#f7dfa6', '#b9d3ef', '#d6c3ea', '#fbf0e0', '#f5c9a3'),
  'car-taxi': list('#f2b81c', '#f2b81c', '#eead12', '#f6c43a'),
  'car-bright': list('#e2352e', '#1f78d1', '#f7c21a', '#2fa24b', '#f07a1c', '#8a4fc0', '#17a5a5'),
};
/** The paints cars are given, or null for the game's own. (Lorries keep theirs.) */
export const carPaints = (): readonly Color[] | null => CARS[worn.car ?? ''] ?? null;

// ---------------------------------------------------------------- buses

/** A bus's paint: its sides, its roof, and hoops round it like a bee's. */
export interface BusPaint {
  body: Color;
  roof: Color;
  hoops?: Color;
}
const BUSES: Record<string, BusPaint> = {
  'bus-red': { body: C('#cc2f2a'), roof: C('#f2ece0') },
  'bus-blue': { body: C('#3f93d4'), roof: C('#e9f3fa') },
  'bus-bee': { body: C('#f4bd1e'), roof: C('#f7cd4b'), hoops: C('#2b2a28') },
};
export const busPaint = (): BusPaint | null => BUSES[worn.bus ?? ''] ?? null;

// ---------------------------------------------------------------- roofs

/** A colour and how strongly pitched roofs take it (`uRoof` in the buildings' shader); 0: as built. */
const ROOFS: Record<string, [string, number]> = {
  'roof-terracotta': ['#c8643c', 0.85],
  'roof-slate': ['#5f6f80', 0.85],
  'roof-moss': ['#6c8a4c', 0.8],
  'roof-candy': ['#ec8fae', 0.85],
};
const roof = new Vector4(0, 0, 0, 0);
let roofFor = -1;
/** The one uniform value every building's material reads. */
export const ROOF_UNIFORM = {
  get value(): Vector4 {
    if (roofFor !== version) {
      roofFor = version;
      const r = ROOFS[worn.roof ?? ''];
      const c = C(r?.[0] ?? '#000000');
      roof.set(c.r, c.g, c.b, r?.[1] ?? 0);
    }
    return roof;
  },
};

// ---------------------------------------------------------------- the town's flag

/**
 * The flags, as 12 by 8 squares of cloth: small enough to be part of the street, and toy flags every one (no
 * country's: look before adding another).
 */
const CLOTH: Record<string, Color> = {
  r: C('#d2362f'),
  w: C('#fbf6ea'),
  b: C('#2a66ad'),
  s: C('#8fd0ee'),
  y: C('#f6c22b'),
  o: C('#ef8432'),
  k: C('#2b3036'),
  g: C('#3f9150'),
};
export const FLAGS: Readonly<Record<string, readonly string[]>> = {
  'flag-stripes': [
    'ssssssssssss',
    'ssssssssssss',
    'wwwwwwwwwwww',
    'oooooooooooo',
    'oooooooooooo',
    'wwwwwwwwwwww',
    'ssssssssssss',
    'ssssssssssss',
  ],
  'flag-sun': [
    'ssssssssssss',
    'ssssyyyyssss',
    'sssyyyyyysss',
    'ssyyyyyyyyss',
    'ssyyyyyyyyss',
    'oooooooooooo',
    'oooooooooooo',
    'rrrrrrrrrrrr',
  ],
  'flag-cross': [
    'gggwyywggggg',
    'gggwyywggggg',
    'wwwwyywwwwww',
    'yyyyyyyyyyyy',
    'yyyyyyyyyyyy',
    'wwwwyywwwwww',
    'gggwyywggggg',
    'gggwyywggggg',
  ],
  'flag-chequers': [
    'kkkwwwkkkwww',
    'kkkwwwkkkwww',
    'wwwkkkwwwkkk',
    'wwwkkkwwwkkk',
    'kkkwwwkkkwww',
    'kkkwwwkkkwww',
    'wwwkkkwwwkkk',
    'wwwkkkwwwkkk',
  ],
  'flag-smile': [
    'yyyyyyyyyyyy',
    'yyykkyykkyyy',
    'yyykkyykkyyy',
    'yyyyyyyyyyyy',
    'yykyyyyyykyy',
    'yykkyyyykkyy',
    'yyykkkkkkyyy',
    'yyyyyyyyyyyy',
  ],
};
/** One colour's piece of a flag: from x0 to x1 along it and y0 to y1 down it, 0 to 1. */
export interface FlagPiece {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  colour: Color;
}
/** A flag cut into as few pieces as it takes: runs along a row, joined with the same run in the rows below. */
export function flagPieces(id: string | undefined): FlagPiece[] | null {
  const rows = FLAGS[id ?? ''];
  if (!rows) return null;
  const out: FlagPiece[] = [];
  const open = new Map<string, FlagPiece>();
  rows.forEach((row, y) => {
    const here = new Set<string>();
    for (let x = 0; x < row.length;) {
      let end = x + 1;
      while (end < row.length && row[end] === row[x]) end++;
      const key = `${x}:${end}:${row[x]}`;
      here.add(key);
      let p = open.get(key);
      if (!p) {
        p = { x0: x / row.length, x1: end / row.length, y0: y / rows.length, y1: 0, colour: CLOTH[row[x]!]! };
        open.set(key, p);
        out.push(p);
      }
      p.y1 = (y + 1) / rows.length;
      x = end;
    }
    for (const key of [...open.keys()]) if (!here.has(key)) open.delete(key);
  });
  return out;
}
/** The town's flag, cut out; null when it has none. */
export const townFlag = (): FlagPiece[] | null => flagPieces(worn.flag);
