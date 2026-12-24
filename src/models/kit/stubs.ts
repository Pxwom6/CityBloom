import type { BakedModel } from '../baked';
import { ROLES } from '../roles';
import { COLOURS, colourOf, linear, type Colour } from './colours';

/**
 * The file the game gets its kit buildings in (`pack.ts` writes and reads the whole of it, with the kit): what the
 * page itself needs of it, which is who the designs are. A design is known before it is made: what it stands for,
 * its lot, its size and its colours decide which building wears it and in what paint, so nothing changes its look
 * when its triangles come.
 *
 * It is JSON in columns, every design's width together, then every depth, … and every setting of every window
 * together: numbers of a kind side by side, which gzip packs twice as tightly as recipe after recipe.
 */

export const DESIGNS_VERSION = 1;

export interface DesignFile {
  v: number;
  /** By design: its file name, its lot (m), and the most triangles its skyline may have (0: as it likes). */
  id: string[];
  w: number[];
  d: number[];
  sky: number[];
  /** The first letters of what its finished bytes hash to: they change whenever the kit or its recipe does. */
  key: string[];
  /** How far it reaches past its lot, in millimetres: to the sides, in front, behind; and how tall it is. */
  reach: [number, number, number, number][];
  /** The roles it uses, a bit each, and whether its walls run the lot's full width. */
  roles: number[];
  party: (0 | 1)[];
  /** The colours it gives its roles, by role: an index into `colours` plus one, or 0 for the usual. */
  colours: string[];
  paint: Record<string, number[]>;
  /** The pieces of every design one after another (`pack.ts`). */
  pieces: unknown;
}

/** What a design stands for in the game: from its name, and the game's own data (`targetOf`). */
export type Target = Pick<BakedModel, 'kind' | 'def' | 'design'>;

export function readDesignFile(bytes: Uint8Array): DesignFile {
  const f = JSON.parse(new TextDecoder().decode(bytes)) as DesignFile;
  if (f.v !== DESIGNS_VERSION || !Array.isArray(f.id)) throw new Error(`designs file version ${String(f.v)}`);
  return f;
}

/** The colours design `i` gives its roles. */
export function paintOf(f: DesignFile, i: number): Partial<Record<string, Colour>> {
  const out: Partial<Record<string, Colour>> = {};
  for (const [role, list] of Object.entries(f.paint)) {
    const c = f.colours[(list[i] ?? 0) - 1];
    if (c !== undefined && Object.hasOwn(COLOURS, c)) out[role] = c as Colour;
  }
  return out;
}

/** Design `i` before it is made: everything but its triangles. */
export function stubOf(f: DesignFile, i: number, t: Target): BakedModel {
  const [w, d] = [f.w[i]!, f.d[i]!];
  const [side, front, back, tall] = f.reach[i]!;
  // As a finished design has it: from a coordinate in 32 bits, not the round number.
  const past = (half: number, mm: number) => Math.fround((half * 1000 + mm) / 1000) - half;
  const paint = paintOf(f, i);
  const colors: BakedModel['colors'] = {};
  ROLES.forEach((role, k) => {
    if (f.roles[i]! & (1 << k)) colors[k] = linear(colourOf({ paint }, role));
  });
  return {
    id: f.id[i]!,
    kind: t.kind,
    def: t.def,
    design: t.design,
    w,
    d,
    h: Math.fround(tall / 1000),
    over: { front: past(d / 2, front), back: past(d / 2, back), side: past(w / 2, side) },
    party: f.party[i] === 1,
    positions: new Float32Array(0),
    index: new Uint32Array(0),
    triRole: new Uint8Array(0),
    triFlags: new Uint8Array(0),
    triUnit: new Uint16Array(0),
    triGroup: new Uint8Array(0),
    colors,
    units: new Uint8Array(0),
    occupied: new Uint8Array(0),
    approach: new Uint8Array(0),
    trees: [],
    stacks: [],
    counts: { file: 0, near: 0, far: 0, sky: 0 },
    waiting: true,
  };
}
