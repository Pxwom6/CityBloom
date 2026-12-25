import {
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';

/**
 * The player's own two arms, as they see them from the front seat: toy sleeves in what they wear and round toy hands,
 * on the bar or up in the air. In the car's own metres, about the eye (x right, y up, −z ahead).
 */

/** From the shoulder to the hand (m): on the bar, and in the air. */
const REST = { x: 0.2, y: -0.33, z: -0.62 };
const HIGH = { x: 0.4, y: 0.2, z: -0.6 };
const SHOULDER = { x: 0.34, y: -0.56, z: -0.12 };

const A = new Vector3();
const B = new Vector3();
const UP = new Vector3(0, 1, 0);

export class Hands {
  readonly group = new Group();
  private readonly shapes: BufferGeometry[] = [];
  private readonly cloth: MeshLambertMaterial;
  private readonly skin: MeshLambertMaterial;
  private readonly arms: { sleeve: Mesh; hand: Group }[] = [];

  constructor(shirt: string, skin: string) {
    this.cloth = new MeshLambertMaterial({ color: shirt });
    this.skin = new MeshLambertMaterial({ color: skin });
    // (A metre long, from its foot up: scaled to fit.)
    const tube = new CylinderGeometry(0.058, 0.09, 1, 12).translate(0, 0.5, 0);
    const cuff = new CylinderGeometry(0.068, 0.068, 0.05, 12);
    const palm = new SphereGeometry(0.082, 14, 10);
    const thumb = new SphereGeometry(0.036, 8, 6);
    this.shapes.push(tube, cuff, palm, thumb);
    for (const s of [-1, 1]) {
      const sleeve = new Mesh(tube, this.cloth);
      const hand = new Group();
      const p = new Mesh(palm, this.skin);
      p.scale.set(1, 1.15, 0.8);
      const t = new Mesh(thumb, this.skin);
      t.position.set(-s * 0.075, -0.01, -0.01);
      const c = new Mesh(cuff, this.cloth);
      c.position.y = -0.085;
      hand.add(p, t, c);
      this.arms.push({ sleeve, hand });
      this.group.add(sleeve, hand);
    }
    this.group.matrixAutoUpdate = false;
  }

  /**
   * Where the arms are: `up` 0 on the bar, 1 in the air; `time` for the wave of them; `wide` how much of the picture's
   * width there is to hold them in (1: a phone on its side; less when it is upright).
   */
  pose(up: number, time: number, wide: number, at: Matrix4): void {
    for (const [i, s] of [-1, 1].entries()) {
      const { sleeve, hand } = this.arms[i]!;
      const wave = up * Math.sin(time * 7.5 + i * 2.2);
      B.set(
        s * (REST.x + (HIGH.x - REST.x) * up) * Math.min(1, wide) + wave * 0.035,
        REST.y + (HIGH.y - REST.y) * up + wave * 0.02,
        REST.z + (HIGH.z - REST.z) * up,
      );
      A.set(s * SHOULDER.x * Math.min(1, wide), SHOULDER.y, SHOULDER.z);
      sleeve.position.copy(A);
      const along = A.subVectors(B, A);
      const long = along.length();
      sleeve.scale.set(1, long - 0.08, 1);
      sleeve.quaternion.setFromUnitVectors(UP, along.divideScalar(long));
      hand.position.copy(B);
      hand.quaternion.copy(sleeve.quaternion);
    }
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
