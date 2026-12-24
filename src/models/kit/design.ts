import { bakeModel, type BakedModel, type BakeOptions, type BakeReport } from '../bake';
import { TRI_NEAR } from '../baked';
import type { GlbFile, GlbPart } from '../glb';
import { normaliseName } from '../parts';
import { linear } from './colours';
import { levelParts } from './distance';
import type { KitPart } from './piece';
import { colourOf, type Recipe } from './recipe';

/**
 * A recipe made into what the game draws, without a model file between: the same parts as the file its recipe
 * writes (`glb.ts`), as the file's reader gives them, with the kit's stand-ins for the distant versions, put
 * through the conversion every model goes through. The build and the player's own device both make a design
 * with this, and make the same bytes (tests/kitDesigns.test.ts).
 */

/** What a design is, besides its recipe: what it stands for in the game, and its skyline's budget. */
export interface DesignInfo {
  kind: BakedModel['kind'];
  def: string;
  design: number;
  /** The most triangles its skyline may have; as many as it likes when left out. */
  skyline?: number;
  /** A war building (src/models/recipes/war): what it digs below ground is noted for the lot base (`pits`). */
  war?: boolean;
  /** As `BakeOptions.tally`. */
  tally?: BakeOptions['tally'];
}

export function makeDesign(r: Recipe, info: DesignInfo): BakedModel {
  const file = kitFile(r, levelParts(r));
  const report: BakeReport = {
    id: r.id,
    target: { kind: info.kind, def: info.def, design: info.design },
    footprint: { w: r.w, d: r.d },
    war: info.war ?? false,
    triangles: file.parts.reduce(
      (s, p) =>
        (p.on === undefined || p.on & TRI_NEAR) && p.name !== 'tree_spot' ? s + p.tris.length / 9 : s,
      0,
    ),
  };
  return bakeModel(file, report, { skyline: info.skyline, plain: true, tally: info.tally });
}

/** A recipe's parts as the reader of model files gives them (`parseGlb(recipeGlb(r))`). */
export function kitFile(r: Recipe, made: readonly KitPart[]): GlbFile {
  const nodes: { name: string; parent: number }[] = [];
  const parts: GlbPart[] = [];
  const groups = new Map<number, number>();
  for (const p of made) {
    const tris = whole(p.tris);
    if (!tris.length) continue;
    let parent = -1;
    const path: string[] = [];
    if (p.group && p.unit !== undefined) {
      path.push(normaliseName(p.group));
      const g = groups.get(p.unit);
      if (g === undefined) groups.set(p.unit, (parent = nodes.push({ name: path[0]!, parent: -1 }) - 1));
      else parent = g;
    }
    const name = normaliseName(p.name);
    parts.push({
      rawName: p.name,
      name,
      path,
      node: nodes.push({ name, parent }) - 1,
      material: normaliseName(p.role),
      rawMaterial: p.role,
      color: linear(colourOf(r, p.role)),
      doubleSided: false,
      tris,
      ...(p.on === undefined ? {} : { on: p.on }),
      ...(p.sure ? { sure: p.sure } : {}),
      ...(p.own ? { own: linear(p.own) } : {}),
      ...(p.room ? { room: true } : {}),
      ...(p.rim ? { rim: { ...p.rim, own: p.rim.own && linear(p.rim.own) } } : {}),
      ...(p.turn ? { turn: p.turn } : {}),
    });
  }
  return {
    parts,
    nodes: nodes.map((o) => ({ ...o, mesh: true, world: [], origin: [0, 0, 0] })),
    materials: [],
    images: 0,
    textures: 0,
    samplers: 0,
    extensionsUsed: [],
    extensionsRequired: [],
    generator: '',
    notes: [],
  };
}

/** Triangles as a file holds them, in 32 bits, less those with no area. */
function whole(tris: readonly number[]): Float32Array {
  const out = new Float32Array(tris);
  let to = 0;
  for (let i = 0; i < out.length; i += 9) {
    const ux = out[i + 3]! - out[i]!;
    const uy = out[i + 4]! - out[i + 1]!;
    const uz = out[i + 5]! - out[i + 2]!;
    const vx = out[i + 6]! - out[i]!;
    const vy = out[i + 7]! - out[i + 1]!;
    const vz = out[i + 8]! - out[i + 2]!;
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (nx * nx + ny * ny + nz * nz < 1e-10) continue;
    if (to !== i) out.copyWithin(to, i, i + 9);
    to += 9;
  }
  return to === out.length ? out : out.slice(0, to);
}
