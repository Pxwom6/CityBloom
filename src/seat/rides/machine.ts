import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Sphere,
  Vector3,
  type Material,
  type MeshLambertMaterial,
} from 'three';
import type { Coloured } from '../../models/park/train';
import type { ModelData } from '../../render/assets/builder';
import { Arrays, appendModel } from '../../render/modelMerge';
import { byLamps, lampLit } from '../../render/parkTrain';

/**
 * What turns on a ride, in a hand of its own (docs/plans/theme-park.md, "The other rides, sat in"). In the city a wheel
 * goes round in the graphics card, by a clock that nobody can stop (`TurnTable`). One with a player on it goes by the
 * ride's own time, so its moving parts are drawn here instead, one mesh for each thing that turns, and those of the city
 * are put away meanwhile (`ParkPicture.hand`). What stands still stays where it is.
 */

/** A model's moving parts, one shape for each of its turns, in the model's own metres; kept while anybody draws them. */
const MADE = new WeakMap<ModelData, { shapes: (BufferGeometry | null)[]; users: number }>();

function shapesOf(m: ModelData): (BufferGeometry | null)[] {
  const all = new Arrays(false);
  appendModel(all, m, 0, 0, 0, 0, false, undefined, 1);
  const whole = all.geometry();
  const at = whole.attributes.position!.array;
  const lists = (m.turns ?? []).map((): number[] => []);
  m.turning?.forEach((n, t) => n && lists[n - 1]!.push(t * 3, t * 3 + 1, t * 3 + 2));
  return lists.map((of) => {
    if (!of.length) return null;
    // (The corners are the whole model's, once on the graphics card; a part is a list of its own among them.)
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(whole.attributes)) g.setAttribute(name, a);
    g.setIndex(new BufferAttribute(Uint32Array.from(of), 1));
    let [x, y, z, far] = [0, 0, 0, 0];
    for (const k of of) {
      x += at[k * 3]! / of.length;
      y += at[k * 3 + 1]! / of.length;
      z += at[k * 3 + 2]! / of.length;
    }
    for (const k of of)
      far = Math.max(far, (at[k * 3]! - x) ** 2 + (at[k * 3 + 1]! - y) ** 2 + (at[k * 3 + 2]! - z) ** 2);
    g.boundingSphere = new Sphere(new Vector3(x, y, z), Math.sqrt(far));
    return g;
  });
}

const BACK = new Matrix4();

export class Machine {
  readonly group = new Group();
  /** What carries each turn's things about, in the model's own metres. */
  readonly carries: Matrix4[];
  private readonly parts: (Mesh | null)[];

  constructor(
    readonly model: ModelData,
    material: Material,
  ) {
    let made = MADE.get(model);
    if (!made) MADE.set(model, (made = { shapes: shapesOf(model), users: 0 }));
    made.users++;
    this.parts = made.shapes.map((g) => {
      if (!g) return null;
      const mesh = new Mesh(g, material);
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    });
    this.carries = this.parts.map(() => new Matrix4());
  }

  /** Every turn at its angle (radians, the right-hand way about its axle), each carried by what it hangs on. */
  set(angles: readonly number[]): void {
    (this.model.turns ?? []).forEach((t, i) => {
      const m = this.carries[i]!;
      m.makeRotationAxis(AXLE.set(...t.axis), angles[i] ?? 0);
      m.setPosition(...t.at).multiply(BACK.makeTranslation(-t.at[0], -t.at[1], -t.at[2]));
      if (t.on) m.premultiply(this.carries[t.on - 1]!);
      const part = this.parts[i];
      if (!part) return;
      part.matrix.copy(m);
      part.matrixWorldNeedsUpdate = true;
    });
  }

  /** One of its things is there, or somebody else's is in its place. */
  shows(i: number, yes: boolean): void {
    const part = this.parts[i];
    if (part) part.visible = yes;
  }

  dispose(): void {
    this.group.removeFromParent();
    const made = MADE.get(this.model);
    if (!made || --made.users > 0) return;
    for (const g of made.shapes) g?.dispose();
    MADE.delete(this.model);
  }
}
const AXLE = new Vector3();

/** What toys of one and the same shape are drawn with, made once; kept while there is one of them. */
const SHAPES = new WeakMap<Coloured, { sharp?: Shape; round?: Shape }>();
interface Shape {
  /** What the lamps shine on, and the lamps. */
  parts: { geometry: BufferGeometry; lamp: boolean }[];
  users: number;
}
function shapeOf(c: Coloured, round: boolean): Shape {
  const parts: Shape['parts'] = [];
  for (const [a, b, lamp] of [
    [0, c.lamps, false],
    [c.lamps, c.at.length / 3, true],
  ] as const) {
    if (b <= a) continue;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(c.at.slice(a * 3, b * 3), 3));
    geometry.setAttribute('color', new BufferAttribute(c.colour.slice(a * 3, b * 3), 3));
    if (round) geometry.setAttribute('normal', new BufferAttribute(rounded(c.at.subarray(a * 3, b * 3)), 3));
    else geometry.computeVertexNormals();
    parts.push({ geometry, lamp });
  }
  return { parts, users: 0 };
}

/**
 * What is made for whoever is just getting on: one thing after another, a few with every picture, while the camera is still on
 * its way there (`ParkSeat`). All of it at the press was a fifth of a second on a phone. For everybody else it is there at once.
 */
export const making = {
  later: false,
  jobs: [] as (() => void)[],
  /** Now, or when its turn comes. */
  do(job: () => void): void {
    if (this.later) this.jobs.push(job);
    else job();
  },
  /** On with it, for so many ms: one thing at least. */
  some(ms: number): void {
    const till = performance.now() + ms;
    do this.jobs.shift()?.();
    while (this.jobs.length && performance.now() < till);
  },
};

/** A toy's shape before it is made: no corners, but all that the graphics chip has to know of them beforehand. */
export function unmade(): BufferGeometry {
  const g = new BufferGeometry();
  for (const what of ['position', 'normal', 'color'])
    g.setAttribute(what, new BufferAttribute(new Float32Array(0), 3));
  return g;
}

/** The same shape for all who ask, made for the first of them. */
export function once(make: () => Coloured): () => Coloured {
  let c: Coloured | null = null;
  return () => (c ??= make());
}

/** A toy made for whoever sits in it, in the park's colours: its lamps are lit by themselves. */
export class Toy {
  readonly group = new Group();
  private drop: (() => void) | null = null;
  private gone = false;

  /**
   * `c`: its shape, or how to make it; `round`: its edges are smooth, but for the sharp ones; `made`: it is there now. (Two of
   * the very same shape cost one.)
   */
  constructor(
    c: Coloured | (() => Coloured),
    paint: ToyPaint,
    round = false,
    made?: (g: BufferGeometry) => void,
  ) {
    this.group.matrixAutoUpdate = false;
    // (Its shape first, and then what it is drawn with: a cup's two were too much for one picture.)
    let shape: Coloured;
    making.do(() => void (this.gone || (shape = typeof c === 'function' ? c() : c)));
    making.do(() => {
      if (this.gone) return;
      this.make(shape, paint, round);
      made?.((this.group.children[0] as Mesh).geometry as BufferGeometry);
    });
  }

  /** Is it there yet (`making`)? Until then the city's own stays in its place. */
  get here(): boolean {
    return !!this.drop;
  }

  private make(c: Coloured, paint: ToyPaint, round: boolean): void {
    let had = SHAPES.get(c);
    if (!had) SHAPES.set(c, (had = {}));
    const which = round ? 'round' : 'sharp';
    const shape = (had[which] ??= shapeOf(c, round));
    shape.users++;
    for (const { geometry, lamp } of shape.parts) {
      const mesh = new Mesh(geometry, lamp ? paint.lamp : paint.lit);
      mesh.castShadow = !lamp;
      // (As with a train's: seen from its own seat, the shadow of its rim on itself is a row of squares.)
      mesh.receiveShadow = false;
      this.group.add(mesh);
    }
    this.drop = () => {
      if (--shape.users > 0) return;
      for (const { geometry } of shape.parts) geometry.dispose();
      delete had[which];
    };
  }

  at(m: Matrix4): void {
    this.group.matrix.copy(m);
    this.group.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    this.group.removeFromParent();
    this.drop?.();
  }
}

/** Faces that meet at less than this (its cosine: about 50 degrees) are one curve. */
const SHARP = 0.64;
/** The way every corner of a list of triangles looks: that of its own face, evened out with those it runs on into. */
export function rounded(at: Float32Array): Float32Array {
  const faces = at.length / 9;
  // Each face's own way to look, and that as long as the face is large.
  const way = new Float32Array(faces * 3);
  const heavy = new Float32Array(faces * 3);
  // Corners at the same spot (to the fifth of a millimetre) are one; the faces that meet there, one after another.
  const spots = new Map<number, number>();
  const last: number[] = [];
  const spot = new Int32Array(faces * 3);
  const next = new Int32Array(faces * 3);
  for (let f = 0; f < faces; f++) {
    const i = f * 9;
    const [x, y, z] = [at[i]!, at[i + 1]!, at[i + 2]!];
    const [bx, by, bz] = [at[i + 3]! - x, at[i + 4]! - y, at[i + 5]! - z];
    const [cx, cy, cz] = [at[i + 6]! - x, at[i + 7]! - y, at[i + 8]! - z];
    const [nx, ny, nz] = [by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx];
    const long = Math.sqrt(nx * nx + ny * ny + nz * nz);
    heavy.set([nx, ny, nz], f * 3);
    if (long) way.set([nx / long, ny / long, nz / long], f * 3);
    for (let k = 0; k < 3; k++) {
      const j = i + k * 3;
      // (Good for toys up to 26 m from their middle, and 13 m up.)
      const key = ((Math.round(at[j]! * 5e3) + 131072) * 262144 + Math.round(at[j + 2]! * 5e3) + 131072) * 131072 + Math.round(at[j + 1]! * 5e3) + 65536; // prettier-ignore
      let n = spots.get(key);
      if (n === undefined) {
        spots.set(key, (n = last.length));
        last.push(-1);
      }
      spot[f * 3 + k] = n;
      next[f * 3 + k] = last[n]!;
      last[n] = f * 3 + k;
    }
  }
  const out = new Float32Array(at.length);
  for (let q = 0; q < faces * 3; q++) {
    const f = Math.floor(q / 3) * 3;
    const [ax, ay, az] = [way[f]!, way[f + 1]!, way[f + 2]!];
    let [x, y, z] = [0, 0, 0];
    for (let o = last[spot[q]!]!; o >= 0; o = next[o]!) {
      const g = Math.floor(o / 3) * 3;
      if (ax * way[g]! + ay * way[g + 1]! + az * way[g + 2]! <= SHARP) continue;
      x += heavy[g]!;
      y += heavy[g + 1]!;
      z += heavy[g + 2]!;
    }
    const long = Math.sqrt(x * x + y * y + z * z);
    out.set(long > 1e-6 ? [x / long, y / long, z / long] : [ax, ay, az], q * 3);
  }
  return out;
}

/** The two paints of such toys. */
export class ToyPaint {
  /** How bright its lamps are: its own, or the park's. */
  readonly lamps: { value: number };
  readonly lit: MeshLambertMaterial;
  /** `shade`: it stands under a roof, with lamps lit by day as well, so bright (0 to 1). */
  constructor(private readonly shade = 0) {
    this.lamps = shade ? { value: 0 } : byLamps;
    this.lit = lampLit({ vertexColors: true }, this.lamps);
  }
  /** Before every picture, for one with lamps of its own. */
  lights(): void {
    this.lamps.value = Math.max(this.shade, byLamps.value);
  }
  /** So bright, whatever the hour (for one with lamps of its own). */
  shines(much: number): void {
    this.lamps.value = much;
  }
  readonly lamp = new MeshBasicMaterial({ vertexColors: true });
  dispose(): void {
    this.lit.dispose();
    this.lamp.dispose();
  }
}
