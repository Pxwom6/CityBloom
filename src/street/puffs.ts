import {
  Color,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  DoubleSide,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import type { Under } from './sound';

const MOST = 90;
const LASTS = 0.9;
const TINTS: Record<Under | 'leaf', string[]> = {
  stone: ['#b9b4aa'],
  wood: ['#b9b4aa'],
  grass: ['#7ea85a', '#93b865', '#6b9350'],
  leaf: ['#d98a2b', '#c65a2e', '#e2b13c', '#a8662f'],
  sand: ['#e8d6a4', '#dcc78f'],
  snow: ['#ffffff', '#eaf2f8'],
  water: ['#d8eef8', '#b9deee'],
};

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  spin: number;
  floor: number;
}

/** Leaves, grass, sand and snow thrown up by feet and wheels: little squares that tumble and are gone. */
export class Puffs {
  readonly mesh: InstancedMesh;
  private readonly bits: Bit[] = [];
  private readonly material = new MeshLambertMaterial({ side: DoubleSide });
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();
  private next = 0;
  private seed = 7;

  constructor() {
    this.mesh = new InstancedMesh(new PlaneGeometry(0.13, 0.1), this.material, MOST);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.name = 'street-puffs';
    for (let k = 0; k < MOST; k++) this.mesh.setColorAt(k, new Color('#fff'));
  }

  private roll(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2 ** 32;
  }

  /** A few thrown up at a spot, backwards along `heading`. */
  throw(
    x: number,
    y: number,
    z: number,
    heading: number,
    hard: number,
    what: Under | 'leaf',
    n: number,
  ): void {
    const tints = TINTS[what];
    for (let k = 0; k < n; k++) {
      const a = heading + Math.PI + (this.roll() - 0.5) * 1.5;
      const v = hard * (0.4 + this.roll() * 0.8);
      const bit: Bit = {
        ...{ x, y: y + 0.05, z, floor: y },
        ...{ vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.4 + this.roll() * 1.7 },
        ...{ t: 0, spin: this.roll() * 9 },
      };
      const i = this.next++ % MOST;
      this.bits[i] = bit;
      this.mesh.setColorAt(i, new Color(tints[Math.floor(this.roll() * tints.length)]!));
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }

  update(dt: number): void {
    const n = this.bits.length;
    for (let i = 0; i < n; i++) {
      const b = this.bits[i]!;
      b.t += dt;
      b.vy -= 5.5 * dt;
      const drag = Math.exp(-dt * 2.2);
      b.vx *= drag;
      b.vz *= drag;
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.y = Math.max(b.floor + 0.02, b.y + b.vy * dt);
      const size = b.t >= LASTS ? 0 : Math.min(1, (LASTS - b.t) / 0.3);
      this.q.setFromAxisAngle(AXIS, b.spin + b.t * 7);
      this.m.compose(this.p.set(b.x, b.y, b.z), this.q, this.s.setScalar(size));
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.count = n;
    if (n) this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.mesh.dispose();
  }
}

const AXIS = new Vector3(0.6, 0.5, 0.62).normalize();
