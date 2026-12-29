import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, type MeshLambertMaterial } from 'three';
import { DEEPEST } from './pit';
import type { Soup } from './soup';

/** Where something is on the lot: it may have moved. `y`: over the pit's deepest floor. */
export interface Stood {
  x: number;
  z: number;
  yaw: number;
  y?: number;
}

/** One mesh of many things, each of which can be moved or left out by itself: what is left out costs nothing. */
export class Bunch {
  readonly mesh: Mesh;
  private readonly from: { soup: Soup; start: number; on: boolean }[] = [];
  private readonly index: BufferAttribute;
  /** Something has come or gone since the list of corners was made. */
  private stale = true;
  private readonly pos: BufferAttribute;
  private readonly nrm: BufferAttribute;

  constructor(soups: readonly Soup[], material: MeshLambertMaterial, name: string) {
    let n = 0;
    for (const soup of soups) {
      this.from.push({ soup, start: n, on: false });
      n += soup.pos.length;
    }
    const geo = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(n), 3).setUsage(DynamicDrawUsage);
    this.nrm = new BufferAttribute(new Float32Array(n), 3).setUsage(DynamicDrawUsage);
    geo.setAttribute('position', this.pos);
    geo.setAttribute('normal', this.nrm);
    geo.setAttribute('color', new BufferAttribute(Float32Array.from(soups.flatMap((s) => s.col)), 3));
    this.index = new BufferAttribute(new Uint32Array(n / 3), 1).setUsage(DynamicDrawUsage);
    geo.setIndex(this.index);
    geo.setDrawRange(0, 0);
    this.mesh = new Mesh(geo, material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }

  /** As many as are drawn. */
  get triangles(): number {
    this.send();
    return this.mesh.geometry.drawRange.count / 3;
  }

  /** Put one of them somewhere, or (null) nowhere. */
  put(k: number, at: Stood | null): void {
    const o = this.from[k]!;
    if (o.on !== !!at) this.stale = true;
    o.on = !!at;
    if (!at) return;
    const { soup, start } = o;
    const [p, n] = [this.pos.array as Float32Array, this.nrm.array as Float32Array];
    const len = soup.pos.length;
    const [c, s] = [Math.cos(at.yaw), Math.sin(at.yaw)];
    const y0 = DEEPEST + (at.y ?? 0);
    for (let i = 0; i < len; i += 3) {
      const [x, y, z] = [soup.pos[i]!, soup.pos[i + 1]!, soup.pos[i + 2]!];
      p[start + i] = at.x + x * c + z * s;
      p[start + i + 1] = y0 + y;
      p[start + i + 2] = at.z - x * s + z * c;
      const [u, v, w] = [soup.nrm[i]!, soup.nrm[i + 1]!, soup.nrm[i + 2]!];
      n[start + i] = u * c + w * s;
      n[start + i + 1] = v;
      n[start + i + 2] = -u * s + w * c;
    }
    for (const a of [this.pos, this.nrm]) {
      a.addUpdateRange(start, len);
      a.needsUpdate = true;
    }
  }

  /** Before it is drawn: the list of the corners of whoever is there. */
  send(): void {
    if (!this.stale) return;
    this.stale = false;
    const list = this.index.array as Uint32Array;
    let n = 0;
    for (const { soup, start, on } of this.from)
      if (on) for (let i = start / 3; i < (start + soup.pos.length) / 3; i++) list[n++] = i;
    this.index.clearUpdateRanges();
    this.index.addUpdateRange(0, n);
    this.index.needsUpdate = true;
    this.mesh.geometry.setDrawRange(0, n);
    this.mesh.visible = n > 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

/** A heap of triangles as a geometry of its own. */
export function solidGeometry(soup: Soup): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, list] of [
    ['position', soup.pos],
    ['normal', soup.nrm],
    ['color', soup.col],
  ] as const)
    g.setAttribute(name, new BufferAttribute(Float32Array.from(list), 3));
  return g;
}
