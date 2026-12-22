import { readFileSync } from 'node:fs';
import type { BufferGeometry, Color, Group, Mesh } from 'three';
import { decodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { HEIGHT_RES, HEIGHT_STEP, MAP_SIZE } from '../src/data/world';
import { Sim } from '../src/sim/sim';

/** What the renderer puts on the ground, looked at from above: for tests of roads, zones and lots. */

export function worldOf(sim: Sim): ClientWorld {
  return new ClientWorld(sim.snapshot());
}

export function savedWorld(file: string): ClientWorld {
  return worldOf(Sim.fromSave(decodeSave(readFileSync(file))));
}

/** The lawn's height as terrain.ts draws it: cells of 8 m cut from (x + 1, z) to (x, z + 1). */
export function lawn(heights: Float32Array, x: number, z: number): number {
  const i = Math.min(HEIGHT_RES - 2, Math.max(0, Math.floor(x / HEIGHT_STEP)));
  const j = Math.min(HEIGHT_RES - 2, Math.max(0, Math.floor(z / HEIGHT_STEP)));
  const u = x / HEIGHT_STEP - i;
  const v = z / HEIGHT_STEP - j;
  const at = (di: number, dj: number) => heights[(j + dj) * HEIGHT_RES + i + di]!;
  return u + v <= 1
    ? at(0, 0) + (at(1, 0) - at(0, 0)) * u + (at(0, 1) - at(0, 0)) * v
    : at(1, 1) + (at(0, 1) - at(1, 1)) * (1 - u) + (at(1, 0) - at(1, 1)) * (1 - v);
}

export const onMap = (x: number, z: number): boolean => x > 0 && z > 0 && x < MAP_SIZE && z < MAP_SIZE;

export interface Tri {
  /** Corners: x, y, z of each. */
  p: Float64Array;
  /** Which way it faces. */
  n: [number, number, number];
  col: [number, number, number];
}

const BIN = 4;

/** Every triangle of a group's meshes (or one geometry), and which of them lie over a point. */
export class Drawn {
  readonly tris: Tri[] = [];
  private bins = new Map<number, Tri[]>();

  constructor(from: Group | BufferGeometry, skip: (name: string) => boolean = () => false) {
    if ('attributes' in from) this.take(from);
    else
      from.traverse((o) => {
        const m = o as Mesh;
        if (m.geometry && !skip(m.name)) this.take(m.geometry);
      });
  }

  private take(g: BufferGeometry): void {
    const pos = g.getAttribute('position');
    const col = g.getAttribute('color');
    const nrm = g.getAttribute('normal');
    const idx = g.getIndex();
    const count = idx ? idx.count : pos.count;
    for (let k = 0; k < count; k += 3) {
      const v = [0, 1, 2].map((d) => (idx ? idx.getX(k + d) : k + d));
      const p = new Float64Array(9);
      v.forEach((i, d) => p.set([pos.getX(i), pos.getY(i), pos.getZ(i)], d * 3));
      const t: Tri = {
        p,
        n: nrm ? [nrm.getX(v[0]!), nrm.getY(v[0]!), nrm.getZ(v[0]!)] : [0, 1, 0],
        col: col ? [col.getX(v[0]!), col.getY(v[0]!), col.getZ(v[0]!)] : [0, 0, 0],
      };
      this.tris.push(t);
      if (Math.abs(area2(p)) < 1e-7) continue; // upright: nothing over any point
      const x0 = Math.floor(Math.min(p[0]!, p[3]!, p[6]!) / BIN);
      const x1 = Math.floor(Math.max(p[0]!, p[3]!, p[6]!) / BIN);
      const z0 = Math.floor(Math.min(p[2]!, p[5]!, p[8]!) / BIN);
      const z1 = Math.floor(Math.max(p[2]!, p[5]!, p[8]!) / BIN);
      if ((x1 - x0) * (z1 - z0) > 4000) continue; // the scenery's long pieces
      for (let i = x0; i <= x1; i++)
        for (let j = z0; j <= z1; j++) {
          const key = i * 100_000 + j;
          const bin = this.bins.get(key);
          if (bin) bin.push(t);
          else this.bins.set(key, [t]);
        }
    }
  }

  /** Heights of the triangles over a point, highest first, of the colours asked for. */
  over(x: number, z: number, of?: (t: Tri) => boolean): number[] {
    const out: number[] = [];
    for (const t of this.bins.get(Math.floor(x / BIN) * 100_000 + Math.floor(z / BIN)) ?? []) {
      if (of && !of(t)) continue;
      const y = heightIn(t.p, x, z);
      if (y !== null) out.push(y);
    }
    return out.sort((a, b) => b - a);
  }
}

/** Is a triangle one of these colours? */
export function coloured(...cols: Color[]): (t: Tri) => boolean {
  return (t) =>
    cols.some(
      (c) =>
        Math.abs(t.col[0] - c.r) < 1e-4 && Math.abs(t.col[1] - c.g) < 1e-4 && Math.abs(t.col[2] - c.b) < 1e-4,
    );
}

/** Points spread over a triangle: its corners pulled in a little, its sides' middles and its middle. */
export function pointsOn(t: Tri): [x: number, y: number, z: number][] {
  const at = (u: number, v: number, w: number): [number, number, number] => [
    t.p[0]! * u + t.p[3]! * v + t.p[6]! * w,
    t.p[1]! * u + t.p[4]! * v + t.p[7]! * w,
    t.p[2]! * u + t.p[5]! * v + t.p[8]! * w,
  ];
  const out: [number, number, number][] = [];
  const n = 5;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n - i; j++) {
      const u = 0.005 + (i / n) * 0.985;
      const v = 0.005 + (j / n) * 0.985;
      out.push(at(u, v, 1 - u - v));
    }
  return out;
}

function area2(p: Float64Array): number {
  return (p[3]! - p[0]!) * (p[8]! - p[2]!) - (p[5]! - p[2]!) * (p[6]! - p[0]!);
}

function heightIn(p: Float64Array, x: number, z: number): number | null {
  const d = area2(p);
  const u = ((x - p[0]!) * (p[8]! - p[2]!) - (z - p[2]!) * (p[6]! - p[0]!)) / d;
  const v = ((p[3]! - p[0]!) * (z - p[2]!) - (p[5]! - p[2]!) * (x - p[0]!)) / d;
  const e = 1e-6;
  if (u < -e || v < -e || u + v > 1 + e) return null;
  return p[1]! + (p[4]! - p[1]!) * u + (p[7]! - p[1]!) * v;
}
