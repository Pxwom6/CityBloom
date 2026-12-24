import type { Role } from '../roles';
import type { PartTurn } from '../turns';
import { linear } from './colours';
import type { KitPart } from './piece';
import { buildRecipe, colourOf, type Recipe } from './recipe';

/**
 * A recipe's model file: glTF binary, every part a named mesh (a window's parts under a node named
 * `window`), every material named by its role, corners shared and in millimetres. The same recipe gives
 * the same bytes, whichever machine makes it.
 */
export function recipeGlb(r: Recipe): Uint8Array {
  return partsGlb(buildRecipe(r), (role) => linear(colourOf(r, role)));
}

export function partsGlb(
  parts: readonly KitPart[],
  colour: (role: Role) => [number, number, number],
): Uint8Array {
  const views: { buffer: 0; byteOffset: number; byteLength: number; target: number }[] = [];
  const accessors: Record<string, unknown>[] = [];
  const meshes: Record<string, unknown>[] = [];
  const nodes: { name: string; mesh?: number; children?: number[]; extras?: { turn: PartTurn } }[] = [];
  const materials: Record<string, unknown>[] = [];
  const matOf = new Map<Role, number>();
  const roots: number[] = [];
  const groups = new Map<number, number>();
  const chunks: Uint8Array[] = [];
  let length = 0;
  const add = (bytes: Uint8Array, target: number): number => {
    views.push({ buffer: 0, byteOffset: length, byteLength: bytes.length, target });
    const padded = new Uint8Array(Math.ceil(bytes.length / 4) * 4);
    padded.set(bytes);
    chunks.push(padded);
    length += padded.length;
    return views.length - 1;
  };
  /** Little-endian on any machine. */
  const floats = (v: number[]) => {
    const out = new DataView(new ArrayBuffer(v.length * 4));
    v.forEach((x, i) => out.setFloat32(i * 4, x, true));
    return new Uint8Array(out.buffer);
  };
  const shorts = (v: number[]) => {
    const out = new DataView(new ArrayBuffer(v.length * 2));
    v.forEach((x, i) => out.setUint16(i * 2, x, true));
    return new Uint8Array(out.buffer);
  };

  for (const p of parts) {
    const seen = new Map<string, number>();
    const pos: number[] = [];
    const idx: number[] = [];
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.tris.length; i += 3) {
      const v = [p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!].map(Math.fround);
      const key = v.join();
      let k = seen.get(key);
      if (k === undefined) {
        k = pos.length / 3;
        seen.set(key, k);
        pos.push(...v);
        for (let c = 0; c < 3; c++) {
          min[c] = Math.min(min[c]!, v[c]!);
          max[c] = Math.max(max[c]!, v[c]!);
        }
      }
      idx.push(k);
    }
    accessors.push({
      bufferView: add(floats(pos), 34962),
      componentType: 5126,
      count: pos.length / 3,
      type: 'VEC3',
      min,
      max,
    });
    accessors.push({
      bufferView: add(shorts(idx), 34963),
      componentType: 5123,
      count: idx.length,
      type: 'SCALAR',
    });
    let mat = matOf.get(p.role);
    if (mat === undefined) {
      mat = materials.length;
      matOf.set(p.role, mat);
      materials.push({
        name: p.role,
        pbrMetallicRoughness: {
          baseColorFactor: [...colour(p.role), 1],
          metallicFactor: 0,
          roughnessFactor: 0.9,
        },
      });
    }
    meshes.push({
      name: p.name,
      primitives: [
        { attributes: { POSITION: accessors.length - 2 }, indices: accessors.length - 1, material: mat },
      ],
    });
    nodes.push({ name: p.name, mesh: meshes.length - 1, ...(p.turn ? { extras: { turn: p.turn } } : {}) });
    const node = nodes.length - 1;
    if (!p.group || p.unit === undefined) {
      roots.push(node);
      continue;
    }
    let g = groups.get(p.unit);
    if (g === undefined) {
      nodes.push({ name: p.group, children: [] });
      g = nodes.length - 1;
      groups.set(p.unit, g);
      roots.push(g);
    }
    nodes[g]!.children!.push(node);
  }

  const json = {
    asset: { version: '2.0', generator: 'Citybloom building kit' },
    scene: 0,
    scenes: [{ nodes: roots }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews: views,
    buffers: [{ byteLength: length }],
  };
  const text = new TextEncoder().encode(JSON.stringify(json));
  const head = new Uint8Array(Math.ceil(text.length / 4) * 4).fill(0x20);
  head.set(text);
  const out = new Uint8Array(12 + 8 + head.length + 8 + length);
  const v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true);
  v.setUint32(4, 2, true);
  v.setUint32(8, out.length, true);
  v.setUint32(12, head.length, true);
  v.setUint32(16, 0x4e4f534a, true);
  out.set(head, 20);
  let at = 20 + head.length;
  v.setUint32(at, length, true);
  v.setUint32(at + 4, 0x004e4942, true);
  at += 8;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}
