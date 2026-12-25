import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type Material,
  type MeshLambertMaterial,
} from 'three';
import type { Coloured } from '../../models/park/train';
import type { ModelData } from '../../render/assets/builder';
import { Arrays, appendModel } from '../../render/modelMerge';
import { lampLit } from '../../render/parkTrain';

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
  const { position } = whole.attributes;
  return (m.turns ?? []).map((_, i) => {
    const of: number[] = [];
    m.turning?.forEach((n, t) => n === i + 1 && of.push(t * 3, t * 3 + 1, t * 3 + 2));
    if (!of.length) return null;
    // (The corners are the whole model's, once on the graphics card; a part is a list of its own among them.)
    const g = new BufferGeometry();
    for (const [name, a] of Object.entries(whole.attributes)) g.setAttribute(name, a);
    g.setIndex(new BufferAttribute(Uint32Array.from(of), 1));
    const [mid, v] = [new Vector3(), new Vector3()];
    for (const k of of) mid.add(v.fromBufferAttribute(position!, k));
    mid.divideScalar(of.length);
    g.computeBoundingSphere();
    const ball = g.boundingSphere!;
    ball.center.copy(mid);
    ball.radius = 0;
    for (const k of of)
      ball.radius = Math.max(ball.radius, mid.distanceTo(v.fromBufferAttribute(position!, k)));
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

/** A toy made for whoever sits in it, in the park's colours: its lamps are lit by themselves. */
export class Toy {
  readonly group = new Group();
  private readonly shapes: BufferGeometry[] = [];

  constructor(c: Coloured, paint: ToyPaint) {
    for (const [a, b, mat] of [
      [0, c.lamps, paint.lit],
      [c.lamps, c.at.length / 3, paint.lamp],
    ] as const) {
      if (b <= a) continue;
      const g = new BufferGeometry();
      g.setAttribute('position', new BufferAttribute(c.at.slice(a * 3, b * 3), 3));
      g.setAttribute('color', new BufferAttribute(c.colour.slice(a * 3, b * 3), 3));
      g.computeVertexNormals();
      const mesh = new Mesh(g, mat);
      mesh.castShadow = mat === paint.lit;
      // (As with a train's: seen from its own seat, the shadow of its rim on itself is a row of squares.)
      mesh.receiveShadow = false;
      this.shapes.push(g);
      this.group.add(mesh);
    }
    this.group.matrixAutoUpdate = false;
  }

  at(m: Matrix4): void {
    this.group.matrix.copy(m);
    this.group.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.shapes) g.dispose();
  }
}

/** The two paints of such toys. */
export class ToyPaint {
  readonly lit: MeshLambertMaterial = lampLit({ vertexColors: true });
  readonly lamp = new MeshBasicMaterial({ vertexColors: true });
  dispose(): void {
    this.lit.dispose();
    this.lamp.dispose();
  }
}
