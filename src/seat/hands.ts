import {
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type MeshLambertMaterial,
} from 'three';
import { lampLit } from '../render/parkTrain';

/**
 * The player's own two arms, as they see them from the front seat: toy sleeves in what they wear and round toy hands,
 * on the bar or up in the air. In metres about the eye (x right, y up, −z ahead), as far as they can reach: a train's
 * nose and the way ahead are what there is to see.
 */

/** Where each hand is (m): on the bar, and in the air. */
const REST = { x: 0.25, y: -0.45, z: -0.86 };
const HIGH = { x: 0.52, y: 0.24, z: -0.88 };
const SHOULDER = { x: 0.62, y: -0.74, z: -0.42 };
/** An arm up beside the head: its hand and its elbow, where nobody sees them who doesn't look for them. */
const BESIDE = { x: 0.4, y: 0.6, z: -0.1, low: -0.4 };

const A = new Vector3();
const B = new Vector3();
const ASIDE = new Vector3();
const UP = new Vector3(0, 1, 0);

export class Hands {
  readonly group = new Group();
  private readonly shapes: BufferGeometry[] = [];
  private readonly cloth: MeshLambertMaterial;
  private readonly skin: MeshLambertMaterial;
  private readonly fingers: Mesh[] = [];
  private readonly arms: { sleeve: Mesh; hand: Group }[] = [];

  constructor(shirt: string, skin: string) {
    this.cloth = lampLit({ color: shirt });
    this.skin = lampLit({ color: skin });
    // (A metre long, from its foot up: scaled to fit.)
    const tube = new CylinderGeometry(0.046, 0.066, 1, 12).translate(0, 0.5, 0);
    const cuff = new CylinderGeometry(0.056, 0.056, 0.04, 12);
    const palm = new SphereGeometry(0.062, 14, 10);
    const finger = new CapsuleGeometry(0.0185, 0.042, 4, 8);
    this.shapes.push(tube, cuff, palm, finger);
    for (const s of [-1, 1]) {
      const sleeve = new Mesh(tube, this.cloth);
      const hand = new Group();
      const p = new Mesh(palm, this.skin);
      p.scale.set(1, 1.05, 0.72);
      const c = new Mesh(cuff, this.cloth);
      c.position.y = -0.066;
      hand.add(p, c);
      // Three fingers and a thumb, spread a little, as a toy has them.
      for (const [x, y, lean] of [
        [-0.036, 0.066, 0.3],
        [0, 0.078, 0],
        [0.036, 0.066, -0.3],
        [-s * 0.066, 0.012, s * 1.05],
      ] as const) {
        const f = new Mesh(finger, this.skin);
        f.position.set(x, y, 0);
        f.rotation.z = lean;
        hand.add(f);
        this.fingers.push(f);
      }
      this.arms.push({ sleeve, hand });
      this.group.add(sleeve, hand);
    }
    this.group.matrixAutoUpdate = false;
  }

  /**
   * Where the arms are: `up` 0 on the bar, 1 in the air; `time` for the wave of them; `wide` how much of the picture's
   * width there is to hold them in (1: a phone on its side; less when it is upright); `past`: how much further out the
   * right one is (m), where somebody's face is, and the table between them; `beside`: how far one of them goes up beside
   * their own head instead (0 to 1; the right one, or below 0 the left).
   */
  pose(up: number, time: number, wide: number, at: Matrix4, past = 0, beside = 0): void {
    for (const [i, s] of [-1, 1].entries()) {
      const wave = up * Math.sin(time * 7.5 + i * 2.2);
      const out = i * past;
      B.set(
        s * (REST.x + (HIGH.x - REST.x) * up) * Math.min(1, wide) + wave * 0.035 + out,
        REST.y + (HIGH.y - REST.y) * up + wave * 0.02,
        REST.z + (HIGH.z - REST.z) * up,
      );
      A.set(s * SHOULDER.x * Math.min(1, wide) + out * 0.7, SHOULDER.y, SHOULDER.z);
      const k = Math.max(0, beside * s) * up;
      B.lerp(ASIDE.set(s * BESIDE.x, BESIDE.y, BESIDE.z), k);
      A.lerp(ASIDE.set(s * BESIDE.x, BESIDE.low, BESIDE.z), k);
      this.arm(i);
    }
    this.closed(1 - up, at);
  }

  /** On a ride that gives them something else to hold: where their left hand is, and their right one, both closed. */
  hold(at: Matrix4, left: Vector3, right: Vector3): void {
    for (const [i, s] of [-1, 1].entries()) {
      B.copy(i ? right : left);
      A.set(s * SHOULDER.x * 0.8, SHOULDER.y, SHOULDER.z);
      this.arm(i);
    }
    this.closed(1, at);
  }

  /** From `A` to `B`. */
  private arm(i: number): void {
    const { sleeve, hand } = this.arms[i]!;
    sleeve.position.copy(A);
    const along = A.subVectors(B, A);
    const long = along.length();
    sleeve.scale.set(1, long - 0.06, 1);
    sleeve.quaternion.setFromUnitVectors(UP, along.divideScalar(long));
    hand.position.copy(B);
    hand.quaternion.copy(sleeve.quaternion);
  }
  /** (About a bar, or open in the air.) */
  private closed(how: number, at: Matrix4): void {
    for (const f of this.fingers) f.scale.y = 1 - 0.55 * how;
    this.group.matrix.copy(at);
    this.group.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.shapes) g.dispose();
    this.cloth.dispose();
    this.skin.dispose();
  }
}
