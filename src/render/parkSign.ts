import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  Matrix4,
  Mesh,
  SRGBColorSpace,
  Vector3,
  type MeshLambertMaterial,
} from 'three';
import type { ClientWorld } from '../client/world';
import { ARM, ARMS, signpostShape } from '../models/park/signpost';
import { rideName, roundOf } from '../seat/ridable';
import { Toy, ToyPaint } from '../seat/rides/machine';
import { frameOf, gateOf, toWorld, type ParkFrame, type ParkLayout } from '../sim/park/plan';
import { lampLit } from './parkTrain';

/**
 * The way to the rides, on a signpost just inside the gate (docs/plans/theme-park.md, "On foot"): an arm for each of
 * those one can sit in, the nearest at the bottom. Nothing may be built where it stands (`whyNot`: the way in).
 */

/** Beside the way in, in the park's own metres; and from how far off it is worth drawing (m). */
const STANDS = { u: 6.3, v: 6.4 } as const;
const SEEN = 160;

export interface Finger {
  id: number;
  name: string;
  /** Which way (radians from the park's +u towards +v), and how far off (m). */
  way: number;
  far: number;
}

/** From the top of the post down: the farthest first. */
export function fingersOf(park: ParkLayout): Finger[] {
  const all: Finger[] = [];
  for (const t of park.things.values()) {
    if (roundOf(t) === null) continue;
    const [u, v] = [t.u - STANDS.u, t.v - STANDS.v];
    all.push({ id: t.id, name: rideName(t), way: Math.atan2(v, u), far: Math.hypot(u, v) });
  }
  return all
    .sort((a, b) => a.far - b.far || a.id - b.id)
    .slice(0, ARMS)
    .reverse();
}
export const signAt = (f: ParkFrame): { x: number; z: number } => toWorld(f, STANDS.u, STANDS.v);

/** Words on both sides of an arm: so much of its length, and as many dots to them in their picture. */
const WORDS = { from: 0.14, to: ARM.long - 0.34, high: 0.3 } as const;
const DOTS = { w: 512, row: 80 } as const;

export class ParkSign {
  readonly group = new Group();
  private readonly paint = new ToyPaint();
  private post: Toy | null = null;
  private words: { mesh: Mesh; mat: MeshLambertMaterial; tex: CanvasTexture } | null = null;
  private said = -1;
  private any = false;
  /** What somebody on foot walks into: corners in the city's own metres. */
  standing: Float32Array = new Float32Array();

  constructor(private readonly world: ClientWorld) {
    this.group.name = 'park-sign';
    this.group.visible = false;
  }

  /** Once a frame: made anew when the way to a ride has changed. */
  update(eye: Vector3): void {
    const { park } = this.world;
    const f = frameOf(park);
    const gate = gateOf(park);
    const at = f && signAt(f);
    if (this.said !== this.world.parkVersion) {
      this.said = this.world.parkVersion;
      this.stale = true;
      this.any = !!at && !!gate && fingersOf(park!).length > 0;
      this.standing = this.any ? pole(at!.x, gate!.y, at!.z) : new Float32Array();
    }
    const near = this.any && Math.hypot(eye.x - at!.x, eye.y - gate!.y, eye.z - at!.z) < SEEN;
    this.group.visible = near;
    if (!near || !this.stale) return;
    this.stale = false;
    this.clear();
    const all = fingersOf(park!);
    this.group.position.set(at!.x, gate!.y + 0.02, at!.z);
    this.group.rotation.y = -f!.angle;
    this.post = new Toy(signpostShape(all.map((o) => o.way)), this.paint);
    this.group.add(this.post.group);
    this.letter(all);
  }

  private stale = true;

  private letter(all: readonly Finger[]): void {
    const pic = written(all.map((o) => o.name));
    if (!pic) return;
    const tex = new CanvasTexture(pic);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = lampLit({ map: tex, transparent: true, depthWrite: false });
    const mesh = new Mesh(lettersOn(all.map((o) => o.way)), mat);
    mesh.receiveShadow = true;
    this.words = { mesh, mat, tex };
    this.group.add(mesh);
  }

  private clear(): void {
    this.post?.dispose();
    this.post = null;
    if (!this.words) return;
    const { mesh, mat, tex } = this.words;
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mat.dispose();
    tex.dispose();
    this.words = null;
  }
}

/** The post itself, four walls round it, as high as anybody can walk into it. */
function pole(x: number, y: number, z: number): Float32Array {
  const [r, h] = [0.12, 2.6];
  const ring = [[-r, -r], [r, -r], [r, r], [-r, r]] as const; // prettier-ignore
  return Float32Array.from(
    ring.flatMap(([a, b], i) => {
      const [c, d] = ring[(i + 1) % 4]!;
      const [p, q] = [
        [x + a, z + b],
        [x + c, z + d],
      ] as const;
      return [
        ...[p[0], y, p[1], q[0], y + h, q[1], q[0], y, q[1]],
        ...[p[0], y, p[1], p[0], y + h, p[1], q[0], y + h, q[1]],
      ];
    }),
  );
}

/** A row of the picture for each arm, on either side of it, that reads from left to right on both. */
export function lettersOn(ways: readonly number[]): BufferGeometry {
  const at: number[] = [];
  const uv: number[] = [];
  const v = new Vector3();
  const turn = new Matrix4();
  ways.forEach((way, i) => {
    const [y, h] = [ARM.top - i * ARM.next, WORDS.high / 2];
    const [low, high] = [1 - (i + 1) / ways.length, 1 - i / ways.length];
    turn.makeRotationY(-way);
    for (const side of [1, -1]) {
      // (Looked at from +z the arm points to the right, and from −z to the left.)
      const [left, right] = side > 0 ? [WORDS.from, WORDS.to] : [WORDS.to, WORDS.from];
      const z = side * (ARM.thick + 0.012);
      const corner = (x: number, up: number, u: number, w: number) => {
        v.set(x, y + up, z).applyMatrix4(turn);
        at.push(v.x, v.y, v.z);
        uv.push(u, w);
      };
      corner(left, -h, 0, low);
      corner(right, -h, 1, low);
      corner(right, h, 1, high);
      corner(left, -h, 0, low);
      corner(right, h, 1, high);
      corner(left, h, 0, high);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(at), 3));
  g.setAttribute('uv', new BufferAttribute(Float32Array.from(uv), 2));
  g.computeVertexNormals();
  return g;
}

/** The names one under the other, each as large as it fits. (Null: no page to draw on, as in the tests.) */
function written(names: readonly string[]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = DOTS.w;
  c.height = DOTS.row * names.length;
  const x = c.getContext('2d')!;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  names.forEach((name, i) => {
    let size = 60;
    const font = () => (x.font = `800 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`);
    font();
    const wide = x.measureText(name).width;
    if (wide > DOTS.w - 24) {
      size = Math.floor((size * (DOTS.w - 24)) / wide);
      font();
    }
    const y = DOTS.row * (i + 0.53);
    x.strokeStyle = 'rgba(40, 24, 48, 0.55)';
    x.lineWidth = 9;
    x.strokeText(name, DOTS.w / 2, y);
    x.fillStyle = '#ffffff';
    x.fillText(name, DOTS.w / 2, y);
  });
  return c;
}
