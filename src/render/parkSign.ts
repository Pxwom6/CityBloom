import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  Mesh,
  SRGBColorSpace,
  Vector3,
  type MeshLambertMaterial,
} from 'three';
import type { ClientWorld } from '../client/world';
import { PLANK, PLANKS, signpostShape } from '../models/park/signpost';
import { rideName, roundOf } from '../seat/ridable';
import { Toy, ToyPaint } from '../seat/rides/machine';
import { frameOf, gateOf, toWorld, type ParkFrame, type ParkLayout } from '../sim/park/plan';
import { lampLit } from './parkTrain';

/**
 * The way to the rides, on a signpost just inside the gate (docs/plans/theme-park.md, "On foot"): a plank for each of
 * those one can sit in, the nearest at the bottom. It faces whoever comes in, so its words are read at a glance, and an
 * arrow before each shows the way; on its back the arrows are for whoever is on the way out. Nothing may be built where
 * it stands (`whyNot`: the way in).
 */

/** Beside the way in, in the park's own metres; and from how far off it is worth drawing (m). */
const STANDS = { u: 4.6, v: 11.2 } as const;
/** Where they stand who read it: between the turnstiles. */
const READ = { u: 0, v: 3 } as const;
const SEEN = 160;
/** Which way they look as they do (radians from the park's +u towards +v). */
const LOOK = Math.atan2(STANDS.v - READ.v, STANDS.u - READ.u);

export interface Finger {
  id: number;
  name: string;
  /** Which way from there for whoever reads it as they come in (radians, 0 straight on, + to the right), and how far (m). */
  way: number;
  far: number;
}

/** From the lowest plank up: the nearest first. */
export function fingersOf(park: ParkLayout): Finger[] {
  const all: Finger[] = [];
  for (const t of park.things.values()) {
    if (roundOf(t) === null) continue;
    const [u, v] = [t.u - STANDS.u, t.v - STANDS.v];
    const way = Math.atan2(v, u) - LOOK;
    all.push({ id: t.id, name: rideName(t), way: Math.atan2(Math.sin(way), Math.cos(way)), far: Math.hypot(u, v) }); // prettier-ignore
  }
  return all.sort((a, b) => a.far - b.far || a.id - b.id).slice(0, PLANKS);
}
export const signAt = (f: ParkFrame): { x: number; z: number } => toWorld(f, STANDS.u, STANDS.v);
/** Which end of a plank is the sharp one: +1 on the right of whoever comes in, 0 for what is straight on or behind them. */
export const pointOf = (way: number): number => (Math.abs(Math.sin(way)) < 0.45 ? 0 : Math.sign(way));

/** Dots to a plank in the picture of the words: one row for its front and one for its back. */
const DOTS = { w: 640, row: 104 } as const;

export class ParkSign {
  readonly group = new Group();
  private readonly paint = new ToyPaint();
  private post: Toy | null = null;
  private words: { mesh: Mesh; mat: MeshLambertMaterial; tex: CanvasTexture } | null = null;
  private said = -1;
  private stale = true;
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
    // (Its +z towards the turnstiles.)
    this.group.rotation.y = -(f!.angle + LOOK + Math.PI) + Math.PI / 2;
    this.post = new Toy(signpostShape(all.map((o) => pointOf(o.way))), this.paint);
    this.group.add(this.post.group);
    const pic = written(all);
    if (!pic) return;
    const tex = new CanvasTexture(pic);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = lampLit({ map: tex, transparent: true, depthWrite: false });
    const mesh = new Mesh(lettersOn(all.length), mat);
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

/** A row of the picture on the front of each plank, and one on its back, that read from left to right on both. */
export function lettersOn(planks: number): BufferGeometry {
  const at: number[] = [];
  const uv: number[] = [];
  const [x, h] = [PLANK.long / 2, PLANK.high / 2];
  for (let i = 0; i < planks; i++)
    for (const side of [1, -1]) {
      const y = PLANK.low + i * PLANK.next;
      const row = i * 2 + (side > 0 ? 0 : 1);
      const [low, high] = [1 - (row + 1) / (planks * 2), 1 - row / (planks * 2)];
      const corner = (k: number, up: number, u: number, w: number) => {
        at.push(k * side * x, y + up * h, side * (PLANK.thick + 0.012));
        uv.push(u, w);
      };
      corner(-1, -1, 0, low);
      corner(1, -1, 1, low);
      corner(1, 1, 1, high);
      corner(-1, -1, 0, low);
      corner(1, 1, 1, high);
      corner(-1, 1, 0, high);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(at), 3));
  g.setAttribute('uv', new BufferAttribute(Float32Array.from(uv), 2));
  g.computeVertexNormals();
  return g;
}

/** The names one under the other, each as large as it fits, with its arrow. (Null: no page to draw on, as in the tests.) */
function written(all: readonly Finger[]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = DOTS.w;
  c.height = DOTS.row * all.length * 2;
  const x = c.getContext('2d')!;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = x.lineCap = 'round';
  all.forEach(({ name, way }, i) => {
    for (const back of [0, 1]) {
      const y = DOTS.row * (i * 2 + back + 0.5);
      const to = way + back * Math.PI;
      // The arrow on the side that it points to; the name has the rest.
      const right = pointOf(Math.atan2(Math.sin(to), Math.cos(to))) > 0;
      const ax = right ? DOTS.w - 92 : 92;
      arrow(x, ax, y, to);
      const room = DOTS.w - 92 - 46 - 62;
      const mid = right ? 62 + room / 2 : DOTS.w - 62 - room / 2;
      let size = 68;
      const font = () => (x.font = `800 ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`);
      font();
      const wide = x.measureText(name).width;
      if (wide > room) {
        size = Math.floor((size * room) / wide);
        font();
      }
      x.strokeStyle = 'rgba(40, 24, 48, 0.5)';
      x.lineWidth = 8;
      x.strokeText(name, mid, y + 3);
      x.fillStyle = '#ffffff';
      x.fillText(name, mid, y + 3);
    }
  });
  return c;
}

/** `to`: 0 straight up, + clockwise. */
function arrow(x: CanvasRenderingContext2D, ax: number, ay: number, to: number): void {
  x.save();
  x.translate(ax, ay);
  x.rotate(to);
  for (const [style, wide] of [
    ['rgba(40, 24, 48, 0.5)', 20],
    ['#ffffff', 12],
  ] as const) {
    x.strokeStyle = style;
    x.lineWidth = wide;
    x.beginPath();
    x.moveTo(0, 27);
    x.lineTo(0, -27);
    x.moveTo(-21, -7);
    x.lineTo(0, -28);
    x.lineTo(21, -7);
    x.stroke();
  }
  x.restore();
}
