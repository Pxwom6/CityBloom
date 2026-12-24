import {
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { ARMS, trainShapes, type CarKind, type Coloured, type TrainLook } from '../models/park/train';
import { along, placeAt, spotAt, TRAIN, type Ride, type Track } from '../sim/park/track';

/**
 * A coaster's train on its track (docs/plans/theme-park.md): where every car is comes from the ride's own clock, so all
 * players see it at the same place without a word sent. Riders put their arms up before a drop and hold on through
 * brakes and in the station. Drawing only. Not in the game yet: the park's pictures bring it along.
 */

/** Where the camera sits at the front: over the rails, back from the front car's middle, and how far ahead it looks (m). */
export const FRONT = { up: 1.72, back: -0.15, ahead: 9 } as const;

const KINDS: readonly CarKind[] = Array.from({ length: TRAIN.cars }, (_, i) =>
  i === 0 ? 'front' : i === TRAIN.cars - 1 ? 'back' : 'middle',
);

function geometry(c: Coloured, lamps: boolean): BufferGeometry | null {
  const [a, b] = lamps ? [c.lamps, c.at.length / 3] : [0, c.lamps];
  if (a >= b) return null;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(c.at.slice(a * 3, b * 3), 3));
  g.setAttribute('color', new BufferAttribute(c.colour.slice(a * 3, b * 3), 3));
  g.computeVertexNormals();
  return g;
}

const RIGHT = new Vector3();
const UP = new Vector3();
const WAY = new Vector3();
const AT = new Vector3();

/** A place on the track as a matrix: x to the rider's right, y up, −z the way it goes. */
export function carMatrix(track: Track, s: number, out: Matrix4): Matrix4 {
  const p = spotAt(track, s);
  WAY.set(...p.way);
  UP.set(...p.up);
  RIGHT.crossVectors(WAY, UP).normalize();
  UP.crossVectors(RIGHT, WAY);
  out.makeBasis(RIGHT, UP, WAY.negate());
  return out.setPosition(AT.set(...p.at));
}

/** How far up the arms are at a place (0 to 1): up for whatever goes down fast or over the top, down to hold on. */
export function armsUp(track: Track, s: number): number {
  const kind = track.plan.pieces[spotAt(track, s).piece]?.p;
  if (kind === 'station' || kind === 'brakes') return 0;
  // What is coming: a second or so ahead.
  const now = spotAt(track, s + 2);
  const next = spotAt(track, s + 7);
  const fall = Math.max(-now.way[1], -next.way[1]);
  const over = kind === 'loop' || kind === 'corkscrew' || kind === 'hill' ? 0.75 : 0;
  return Math.min(1, Math.max(0, fall * 2.2 - 0.25, over));
}

export class ParkTrain {
  readonly group = new Group();
  private cars: { mesh: InstancedMesh; which: number[] }[] = [];
  private arms: InstancedMesh;
  private raised = KINDS.map(() => 0);
  private lit = new MeshLambertMaterial({ vertexColors: true });
  private lamp = new MeshBasicMaterial({ vertexColors: true });
  private m = new Matrix4();
  private arm = new Matrix4();

  constructor(
    readonly track: Track,
    readonly ride: Ride,
    look: TrainLook,
    far = false,
  ) {
    const shapes = trainShapes(look);
    for (const kind of ['front', 'middle', 'back'] as const) {
      const which = KINDS.flatMap((k, i) => (k === kind ? [i] : []));
      const shape = shapes.cars[kind][far ? 'far' : 'near'];
      for (const lamps of [false, true]) {
        const g = geometry(shape, lamps);
        if (g) this.cars.push({ mesh: this.add(g, lamps ? this.lamp : this.lit, which.length), which });
      }
    }
    this.arms = this.add(geometry(shapes.arms, false)!, this.lit, KINDS.length);
    this.arms.visible = !far;
  }

  private add(g: BufferGeometry, mat: MeshLambertMaterial | MeshBasicMaterial, n: number): InstancedMesh {
    const mesh = new InstancedMesh(g, mat, n);
    // (It goes all over the park: never looked for in one place.)
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = mat === this.lit;
    this.group.add(mesh);
    return mesh;
  }

  /** Metres along the track of the train's middle, `t` seconds after it set out. */
  at(t: number): number {
    return placeAt(this.track, this.ride, t);
  }

  /** Puts every car where it is with the train's middle `s` metres along; `dt` since the last time (0: at once). */
  update(s: number, dt = 0, time = 0): void {
    const place = (i: number) => along(this.track, s + ((KINDS.length - 1) / 2 - i) * TRAIN.gap);
    for (const { mesh, which } of this.cars) {
      which.forEach((i, k) => mesh.setMatrixAt(k, carMatrix(this.track, place(i), this.m)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < KINDS.length; i++) {
      const want = armsUp(this.track, place(i));
      this.raised[i] = dt ? this.raised[i]! + (want - this.raised[i]!) * Math.min(1, dt * 7) : want;
      const up = this.raised[i]!;
      // In the air they wave a little, no two rows alike.
      const a = up * (ARMS.up + Math.sin(time * 9 + i * 2.1) * 0.13);
      carMatrix(this.track, place(i), this.m);
      this.arm.makeRotationX(a).setPosition(0, ARMS.y, ARMS.z);
      this.arms.setMatrixAt(i, this.m.multiply(this.arm));
    }
    this.arms.instanceMatrix.needsUpdate = true;
  }

  /** The eyes of whoever sits at the front, and where they look, with the train's middle `s` metres along. */
  front(s: number, eye: Vector3, look: Vector3, up: Vector3): void {
    const at = along(this.track, s + ((KINDS.length - 1) / 2) * TRAIN.gap + FRONT.back);
    const p = spotAt(this.track, at);
    const q = spotAt(this.track, at + FRONT.ahead);
    eye.set(...p.at).addScaledVector(up.set(...p.up), FRONT.up);
    look.set(...q.at).addScaledVector(AT.set(...q.up), FRONT.up * 0.75);
  }

  dispose(): void {
    for (const c of [...this.cars, { mesh: this.arms }]) {
      c.mesh.geometry.dispose();
      c.mesh.dispose();
    }
    this.lit.dispose();
    this.lamp.dispose();
    this.group.removeFromParent();
  }
}
