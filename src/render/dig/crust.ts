import { DoubleSide, Matrix4, Mesh, MeshLambertMaterial, Vector3 } from 'three';
import { warmed } from './lamplight';
import { solidGeometry } from './bunch';
import { face, platesOf, type Lump, type Plate } from './lump';
import { Soup, type P } from './soup';

/**
 * The earth on one piece of a find while somebody is at it: a crust in so many bits, each of which comes off whole when it is
 * knocked. In the metres of whatever holds the mesh.
 */

/** How many bits, and how fine the plates are they are made of. */
const BITS = 9;
const PLATES = { across: 10, along: 6 };

interface Bit {
  plates: Plate[];
  at: Vector3;
}

export class Crust {
  readonly mesh: Mesh;
  /** The bits, from the left to the right of whoever looks at it from `toward`. */
  private readonly bits: (Bit | null)[];
  /** Where each of them is, or was: all of that is to be in the picture of whoever knocks. */
  readonly places: readonly Vector3[];
  private readonly material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  private shaken = 0;

  constructor(lumps: readonly Lump[], toward: Vector3) {
    const plates = lumps.flatMap((l) => {
      const m = new Matrix4().makeRotationY(l.yaw ?? 0);
      const put = (p: P): P => {
        const v = new Vector3(...p).applyMatrix4(m);
        return [v.x + l.at[0], v.y + l.at[1], v.z + l.at[2]];
      };
      return platesOf(l, PLATES.across, PLATES.along).map((o): Plate => {
        const n = new Vector3(...o.n).applyMatrix4(m);
        return { p: o.p.map(put) as unknown as Plate['p'], at: put(o.at), n: [n.x, n.y, n.z], col: o.col };
      });
    });
    // Its bits lie on the side one sees, as far from one another as they can; each has with it what is behind.
    const at = (o: Plate) => new Vector3(...o.at);
    const front = plates.filter((o) => new Vector3(...o.n).dot(toward) > 0.25);
    const seeds: Vector3[] = [];
    const from = front.length ? front : plates;
    while (seeds.length < Math.min(BITS, from.length)) {
      let [best, far] = [at(from[0]!), -1];
      for (const o of from) {
        const p = at(o);
        const d = seeds.length ? Math.min(...seeds.map((s) => s.distanceTo(p))) : p.length() * 1e-3;
        if (d > far) [best, far] = [p, d];
      }
      seeds.push(best);
    }
    const right = new Vector3(toward.z, 0, -toward.x);
    seeds.sort((a, b) => a.dot(right) - b.dot(right));
    const bits = seeds.map((s): Bit => ({ plates: [], at: s }));
    for (const o of plates) {
      const p = at(o);
      let k = 0;
      seeds.forEach((s, i) => s.distanceToSquared(p) < seeds[k]!.distanceToSquared(p) && (k = i));
      bits[k]!.plates.push(o);
    }
    this.bits = bits;
    this.places = seeds;
    this.mesh = new Mesh(solidGeometry(this.soup()), this.material);
    this.mesh.name = 'dig-crust';
  }

  get triangles(): number {
    return this.mesh.geometry.getAttribute('position').count / 3;
  }
  /** As many as there were, and as there still are. */
  readonly all = BITS;
  get left(): number {
    return this.bits.reduce((n, b) => n + (b ? 1 : 0), 0);
  }
  /** The first that is still on, from the left. */
  get first(): number | null {
    const k = this.bits.findIndex((b) => b);
    return k < 0 ? null : k;
  }

  private soup(): Soup {
    const s = new Soup();
    for (const b of this.bits) for (const o of b?.plates ?? []) face(s, o.p, o.n, o.col);
    return s;
  }

  /** The bit a finger is on, or all but on (m). */
  under(from: Vector3, way: Vector3, reach = 0.35): number | null {
    let [best, near] = [null as number | null, Infinity];
    this.bits.forEach((b, k) => {
      for (const o of b?.plates ?? []) {
        const t = through(from, way, o.p);
        if (t !== null && t < near) [best, near] = [k, t];
      }
    });
    if (best !== null) return best;
    near = reach;
    this.bits.forEach((b, k) => {
      if (!b) return;
      const to = b.at.clone().sub(from);
      const off = to.sub(way.clone().multiplyScalar(to.dot(way))).length();
      if (off < near) [best, near] = [k, off];
    });
    return best;
  }

  /** One of them comes off: its plates. */
  off(k: number): readonly Plate[] {
    const b = this.bits[k];
    if (!b) return [];
    this.bits[k] = null;
    this.shaken = 1;
    this.mesh.geometry.dispose();
    this.mesh.geometry = solidGeometry(this.soup());
    return b.plates;
  }

  update(dt: number): void {
    this.shaken = Math.max(0, this.shaken - dt * 5);
    this.mesh.position.set(Math.sin(this.shaken * 40) * 0.02 * this.shaken, 0, 0);
  }

  /** By the lamps' light. */
  lit(on: number): void {
    warmed(this.material.color, on);
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/** How far along a ray a plate is hit, if it is. */
function through(from: Vector3, way: Vector3, p: Plate['p']): number | null {
  for (const [a, b, c] of [
    [p[0], p[1], p[2]],
    [p[0], p[2], p[3]],
  ] as const) {
    const e1 = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const e2 = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    const h = way.clone().cross(e2);
    const det = e1.dot(h);
    if (Math.abs(det) < 1e-9) continue;
    const s = new Vector3(from.x - a[0], from.y - a[1], from.z - a[2]);
    const u = s.dot(h) / det;
    if (u < 0 || u > 1) continue;
    const q = s.cross(e1);
    const v = way.dot(q) / det;
    if (v < 0 || u + v > 1) continue;
    const t = e2.dot(q) / det;
    if (t > 0) return t;
  }
  return null;
}
