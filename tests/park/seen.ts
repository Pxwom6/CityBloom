import {
  BufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Vector3,
  type Object3D,
  type Skeleton,
} from 'three';
import type { ModelData } from '../../src/render/assets/builder';
import { Arrays, appendModel } from '../../src/render/modelMerge';
import { eyesFor, turnHead } from '../../src/seat/eyes';
import type { Ridden, Sat } from '../../src/seat/ridden';

/**
 * What a player sees, reckoned without a screen: every face between them and the sky, on a coarse picture. It says how
 * much of the picture is what, and what is where in it.
 */
export interface Seen {
  w: number;
  h: number;
  /** What each place of the picture shows, row by row from the top; '' for whatever is behind all of it. */
  at: string[];
  /** How much of the picture shows this (0 to 1), all of it or a piece of it (0 to 1 across and down). */
  part(kind: string, across?: readonly [number, number], down?: readonly [number, number]): number;
}
/** Across and up in the picture (its own places), and one over how far off. */
type Spot = readonly [number, number, number];

const V = new Vector3();

/** `kinds`: what there is to see, and what each of it is called. */
export function seenBy(
  cam: PerspectiveCamera,
  kinds: readonly (readonly [string, Object3D])[],
  w = 60,
): Seen {
  const h = Math.max(8, Math.round(w / cam.aspect));
  const at: string[] = Array.from({ length: w * h }, () => '');
  const off = new Float32Array(w * h);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  const tall = Math.tan((cam.fov * Math.PI) / 360);
  const wide = tall * cam.aspect;

  /** One face: wherever nothing nearer has been. */
  const fill = (a: Spot, b: Spot, c: Spot, kind: string) => {
    const whole = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(whole) < 1e-9) return;
    const span = (k: 0 | 1, n: number) => [
      Math.max(0, Math.floor(Math.min(a[k], b[k], c[k]))),
      Math.min(n - 1, Math.floor(Math.max(a[k], b[k], c[k]))),
    ];
    const [x0, x1] = span(0, w) as [number, number];
    const [y0, y1] = span(1, h) as [number, number];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const [px, py] = [x + 0.5, y + 0.5];
        const u = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / whole;
        const v = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / whole;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const near = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
        if (near <= off[y * w + x]!) continue;
        off[y * w + x] = near;
        at[y * w + x] = kind;
      }
  };
  const draw = (o: Mesh, world: Matrix4, kind: string) => {
    const g = o.geometry;
    const p = g.getAttribute('position');
    const to = world.clone().premultiply(cam.matrixWorldInverse);
    // (Somebody's limbs go by a table, each corner by one of them.)
    const limbs = (o as Mesh & { skeleton?: Skeleton }).skeleton;
    limbs?.update();
    const e = limbs?.boneTexture?.image.data as Float32Array | undefined;
    const bone = g.getAttribute('skinIndex');
    const corner = (k: number): Vector3 => {
      const i = g.index ? g.index.getX(k) : k;
      const q = new Vector3().fromBufferAttribute(p, i);
      if (e) {
        const b = bone!.getX(i) * 16;
        V.copy(q);
        q.fromArray([0, 1, 2].map((r) => e[b + r]! * V.x + e[b + 4 + r]! * V.y + e[b + 8 + r]! * V.z + e[b + 12 + r]!)); // prettier-ignore
      }
      return q.applyMatrix4(to);
    };
    const n = g.index ? g.index.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const tri = [corner(i), corner(i + 1), corner(i + 2)];
      // Cut off where it comes nearer than the eye sees.
      const cut: Vector3[] = [];
      tri.forEach((a, j) => {
        const b = tri[(j + 1) % 3]!;
        const [ia, ib] = [-a.z >= cam.near, -b.z >= cam.near];
        if (ia) cut.push(a);
        if (ia !== ib) cut.push(a.clone().lerp(b, (-cam.near - a.z) / (b.z - a.z)));
      });
      const flat = cut.map(({ x, y, z }): Spot => [
        (x / -z / wide + 1) * 0.5 * w,
        (1 - y / -z / tall) * 0.5 * h,
        -1 / z,
      ]);
      for (let j = 1; j + 1 < flat.length; j++) fill(flat[0]!, flat[j]!, flat[j + 1]!, kind);
    }
  };
  for (const [kind, root] of kinds) {
    root.updateMatrixWorld(true);
    root.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return;
      // (One shape many times over: one after the other.)
      if (o instanceof InstancedMesh) {
        const [at, m] = [new Matrix4(), new Mesh(o.geometry)];
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, at);
          draw(m, at.premultiply(o.matrixWorld), kind);
        }
        return;
      }
      draw(o as Mesh, o.matrixWorld, kind);
    });
  }
  const part: Seen['part'] = (kind, across = [0, 1], down = [0, 1]) => {
    let [n, all] = [0, 0];
    at.forEach((k, i) => {
      const [x, y] = [((i % w) + 0.5) / w, (Math.floor(i / w) + 0.5) / h];
      if (x < across[0] || x > across[1] || y < down[0] || y > down[1]) return;
      all++;
      if (k === kind) n++;
    });
    return n / all;
  };
  return { w, h, at, part };
}

/** What of a ride stands still: the rest of its model, in the model's own metres. (Or what goes with its turn `with_`.) */
export function standing(model: ModelData, with_ = -1): Mesh {
  const all = new Arrays(false);
  appendModel(all, model, 0, 0, 0, 0, false, undefined, 1);
  const g = all.geometry();
  const of: number[] = [];
  for (let t = 0; t < g.getAttribute('position').count / 3; t++)
    if ((model.turning?.[t] ?? 0) === with_ + 1) of.push(t * 3, t * 3 + 1, t * 3 + 2);
  g.setIndex(new BufferAttribute(Uint32Array.from(of), 1));
  return new Mesh(g);
}

/** Held sideways and upright. */
export const HELD = { sideways: 844 / 390, upright: 390 / 844 } as const;

export const EYES = eyesFor();
/** The camera where the player's eyes are on a ride, as the seat itself has it (`ParkSeat.ahead`). */
export function eyeOn(on: Ridden, s: Sat, dt: number, aspect: number): PerspectiveCamera {
  on.eyes(s, EYES, dt, aspect);
  turnHead(EYES, on.turned(s, aspect), on.nod?.(s, aspect) ?? 0);
  const cam = new PerspectiveCamera(on.view(s, aspect), aspect, 0.12, 1000);
  cam.position.copy(EYES.at);
  cam.up.copy(EYES.up);
  cam.lookAt(EYES.look.clone().add(EYES.at));
  return cam;
}
