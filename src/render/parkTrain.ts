import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  DetachedBindMode,
  Group,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Vector3,
  type MeshLambertMaterialParameters,
} from 'three';
import {
  ARMS,
  emptyCar,
  trainShapes,
  type CarKind,
  type Coloured,
  type TrainLook,
} from '../models/park/train';
import { along, placeAt, spotAt, TRAIN, type Ride, type Track } from '../sim/park/track';

/**
 * A coaster's train on its track (docs/plans/theme-park.md): where every car is comes from the ride's own clock, so all
 * players see it at the same place without a word sent. Riders put their arms up before a drop and hold on through
 * brakes and in the station. Drawing only.
 */

/**
 * Where the camera sits at the front: over the rails (higher behind the caterpillar's big head), back from the front
 * car's middle, and how far ahead it looks (m).
 */
export const FRONT = { up: { caterpillar: 2.75, dipper: 1.72, noodle: 1.8 }, back: -0.15, ahead: 9 } as const;

const KINDS: readonly CarKind[] = Array.from({ length: TRAIN.cars }, (_, i) =>
  i === 0 ? 'front' : i === TRAIN.cars - 1 ? 'back' : 'middle',
);

/** How much the park's lamps light up what moves in it (0 by day … 1 at night). */
export const byLamps = { value: 0 };
/** By day a photographer's flash does the same, while a picture is taken (`ParkSeat.snap`). */
export const flashed = { value: 0 };

/** Plain colours, that shine a little of themselves after dark as the rides do (or whenever `lamps` say so). */
export function lampLit(o: MeshLambertMaterialParameters, lamps = byLamps): MeshLambertMaterial {
  const mat = new MeshLambertMaterial(o);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLamps = lamps;
    sh.fragmentShader = `uniform float uLamps;\n${sh.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.84, 0.62) * 0.26 * uLamps;`,
    );
  };
  mat.customProgramCacheKey = () => 'park-lamp-lit';
  return mat;
}

/** Shapes in one mesh, each moved by a bone of its own: their corners that are lamps, or those that aren't. */
function geometry(
  shapes: readonly { shape: Coloured; bone: number }[],
  lamps: boolean,
): BufferGeometry | null {
  const part = ({ shape: c }: { shape: Coloured }) =>
    lamps ? [c.lamps, c.at.length / 3] : ([0, c.lamps] as const);
  const count = shapes.reduce((n, q) => n + part(q)[1]! - part(q)[0]!, 0);
  if (!count) return null;
  const at = new Float32Array(count * 3);
  const colour = new Float32Array(count * 3);
  const bone = new Uint8Array(count * 4);
  const whole = new Uint8Array(count * 4);
  let n = 0;
  for (const q of shapes) {
    const [a, b] = part(q);
    at.set(q.shape.at.subarray(a! * 3, b! * 3), n * 3);
    colour.set(q.shape.colour.subarray(a! * 3, b! * 3), n * 3);
    for (let i = a!; i < b!; i++, n++) [bone[n * 4], whole[n * 4]] = [q.bone, 255];
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('color', new BufferAttribute(colour, 3));
  g.setAttribute('skinIndex', new BufferAttribute(bone, 4));
  g.setAttribute('skinWeight', new BufferAttribute(whole, 4, true));
  g.computeVertexNormals();
  return g;
}

/** How long a train stands in its station while people get off and on (s). */
export const WAIT = 11;

/**
 * Where a train is by the city's clock (`t`, seconds): the seconds into its round, or null while it stands in its
 * station. A coaster that is shut, or has no power, lets its train come home first and keeps it there; when it opens
 * again the train sets out with the next round of the clock, so everybody in a shared city sees it at the same place.
 */
export function roundAt(
  ride: Ride,
  t: number,
  open: boolean,
  kept: boolean,
): { on: number | null; kept: boolean } {
  const all = ride.seconds + WAIT;
  const q = ((t % all) + all) % all;
  const on = q < WAIT ? null : q - WAIT;
  // (It is only ever kept, and let go, in the station.)
  const stays = on === null ? !open : kept;
  return { on: stays ? null : on, kept: stays };
}

const RIGHT = new Vector3();
const UP = new Vector3();
const WAY = new Vector3();
const AT = new Vector3();
const STRETCH = new Vector3();
const ANYWHERE = new Sphere(new Vector3(), Infinity);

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
  /** Where each car is, and then each row's arms: one drawing for the whole train, and one for its lamps. */
  readonly bones = Array.from({ length: KINDS.length * 2 }, () => new Bone());
  private skeleton = new Skeleton(
    this.bones,
    this.bones.map(() => new Matrix4()),
  );
  private raised = KINDS.map(() => 0);
  private stays = false;
  private lit = lampLit({ vertexColors: true });
  private lamp = new MeshBasicMaterial({ vertexColors: true });

  constructor(
    readonly track: Track,
    readonly ride: Ride,
    private look: TrainLook,
    far = false,
    /** So many cars from the front are kept for players: none of the park's own guests is in them (`src/seat`). */
    public kept = 0,
  ) {
    this.make(far);
  }

  /** The first so many cars are for players from now on. */
  keep(cars: number): void {
    if (cars === this.kept) return;
    this.kept = cars;
    for (const mesh of [...this.group.children] as SkinnedMesh[]) {
      mesh.geometry.dispose();
      this.group.remove(mesh);
    }
    this.make(false);
  }

  private make(far: boolean): void {
    const { look, kept } = this;
    const { cars, arms } = trainShapes(look);
    const shapes = KINDS.map((k, bone) => ({ shape: cars[k][far ? 'far' : 'near'], bone }));
    for (let i = 0; i < kept; i++) shapes[i]!.shape = emptyCar(look, KINDS[i]!);
    if (!far) KINDS.forEach((_, i) => i >= kept && shapes.push({ shape: arms, bone: KINDS.length + i }));
    for (const [lamps, mat] of [
      [false, this.lit],
      [true, this.lamp],
    ] as const) {
      const g = geometry(shapes, lamps);
      if (!g) continue;
      const mesh = new SkinnedMesh(g, mat);
      mesh.bindMode = DetachedBindMode;
      mesh.bind(this.skeleton, new Matrix4());
      // (It goes all over the park: never looked for in one place.)
      mesh.frustumCulled = false;
      // (three would ask every corner where it is, only to know what to draw first.)
      mesh.boundingSphere = ANYWHERE;
      mesh.castShadow = !lamps;
      // (Seen from its own front seat, the shadow of its rim on itself is a row of squares.)
      mesh.receiveShadow = !lamps && !kept;
      this.group.add(mesh);
    }
  }

  /** Metres along the track of the train's middle, `t` seconds after it set out. */
  at(t: number): number {
    return placeAt(this.track, this.ride, t);
  }

  /** Puts it where the city's clock says (seconds), its coaster open and with power or not; `dt` since the last time. */
  run(clock: number, open: boolean, dt: number): void {
    const { on, kept } = roundAt(this.ride, clock, open, this.stays);
    this.stays = kept;
    this.update(this.at(on ?? 0), dt, clock);
  }

  /** Puts every car where it is with the train's middle `s` metres along; `dt` since the last time (0: at once). */
  update(s: number, dt = 0, time = 0): void {
    for (let i = 0; i < KINDS.length; i++) {
      const at = along(this.track, s + ((KINDS.length - 1) / 2 - i) * TRAIN.gap);
      const car = carMatrix(this.track, at, this.bones[i]!.matrixWorld);
      const want = armsUp(this.track, at);
      this.raised[i] = dt ? this.raised[i]! + (want - this.raised[i]!) * Math.min(1, dt * 7) : want;
      const up = this.raised[i]!;
      // In the air they wave a little, no two rows alike.
      const a = up * (ARMS.up + Math.sin(time * 9 + i * 2.1) * 0.13);
      const arms = this.bones[KINDS.length + i]!.matrixWorld;
      if (i < this.kept) arms.makeScale(0, 0, 0);
      else {
        // (Toy arms: short enough for the bar, and as long as it takes to wave over a head.)
        arms.makeRotationX(a).scale(STRETCH.set(1, 1, 1 + up * (ARMS.reach - 1)));
        arms.setPosition(0, ARMS.y, ARMS.z);
      }
      arms.premultiply(car);
    }
  }

  /** The eyes of whoever sits at the front, and where they look, with the train's middle `s` metres along. */
  front(s: number, eye: Vector3, look: Vector3, up: Vector3): void {
    const at = along(this.track, s + ((KINDS.length - 1) / 2) * TRAIN.gap + FRONT.back);
    const p = spotAt(this.track, at);
    const q = spotAt(this.track, at + FRONT.ahead);
    const high = FRONT.up[this.look];
    eye.set(...p.at).addScaledVector(up.set(...p.up), high);
    look.set(...q.at).addScaledVector(AT.set(...q.up), high * 0.75);
  }

  dispose(): void {
    for (const mesh of this.group.children as SkinnedMesh[]) mesh.geometry.dispose();
    this.skeleton.dispose();
    this.lit.dispose();
    this.lamp.dispose();
    this.group.removeFromParent();
  }
}
