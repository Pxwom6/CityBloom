import { BufferAttribute, BufferGeometry, DoubleSide, Matrix4, Mesh, MeshLambertMaterial } from 'three';
import { linear } from '../../models/kit/colours';
import { BED, PATCHES } from '../../models/park/bed';
import { lampLit } from '../../render/parkTrain';

/**
 * The patchwork quilt over everybody's legs (docs/plans/theme-park.md, "The haunted house"): it lies over their knees and
 * toes, and over whatever else is under it, and moves with them. One mesh, its corners put where they are every frame.
 */

/** So many squares along and across, and how far it reaches from the middle of the bed (m). */
const [ALONG, ACROSS] = [26, 22];
const HALF = { x: 0.84, z: BED.wide + 0.05 } as const;
/** Patches are so many squares wide. */
const PATCH = 2;
const TOP = BED.top + 0.035;
/** It hangs over the sides so far down (m). */
const HANGS = 0.24;

/** What moves under it: where, how wide and how high (m). */
export interface Lump {
  x: number;
  z: number;
  r: number;
  high: number;
}

const near = (d: number, r: number): number => Math.exp(-((d / r) ** 2));

export class Quilt {
  readonly mesh: Mesh;
  private readonly mat: MeshLambertMaterial;
  private readonly at: BufferAttribute;
  private readonly grid = new Float32Array((ALONG + 1) * (ACROSS + 1) * 3);

  /** `lamps`: how bright those are that shine on it. */
  constructor(lamps: { value: number }) {
    this.mat = lampLit({ vertexColors: true, side: DoubleSide }, lamps);
    const g = new BufferGeometry();
    const n = ALONG * ACROSS * 6;
    this.at = new BufferAttribute(new Float32Array(n * 3), 3);
    const colour = new Float32Array(n * 3);
    for (let i = 0; i < ALONG; i++)
      for (let j = 0; j < ACROSS; j++) {
        const edge = i === 0 || i === ALONG - 1;
        const [p, q] = [Math.floor((i - 1) / PATCH), Math.floor(j / PATCH)];
        const c = linear(edge ? 'milk' : PATCHES[(p * 3 + q * 5 + ((p * q) % 3)) % PATCHES.length]!);
        for (let k = 0; k < 6; k++) colour.set(c, (i * ACROSS + j) * 18 + k * 3);
      }
    g.setAttribute('position', this.at);
    g.setAttribute('color', new BufferAttribute(colour, 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3));
    this.mesh = new Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.name = 'quilt';
  }

  /** `taken`: which of the four seats somebody's legs are in; `time`: for their toes (0: they keep still). */
  lies(m: Matrix4, taken: readonly boolean[], lumps: readonly Lump[], time: number): void {
    const { grid } = this;
    for (let i = 0; i <= ALONG; i++)
      for (let j = 0; j <= ACROSS; j++) {
        const x = (i / ALONG - 0.5) * 2 * HALF.x;
        // (Its last squares on either side hang down.)
        const u = (j / ACROSS - 0.5) * 2;
        const over = Math.max(0, Math.abs(u) - 0.86) / 0.14;
        const z =
          Math.sign(u) * Math.min(Math.abs(u) / 0.86, 1) * (HALF.z - 0.02) + Math.sign(u) * over * 0.02;
        let y = TOP + 0.012 * Math.sin(x * 9 + z * 4);
        taken.forEach((yes, seat) => {
          if (!yes) return;
          const [s, o] = SEATS[seat]!;
          for (const leg of [-1, 1]) {
            const side = Math.abs(z - o * BED.aside - leg * 0.1);
            // Along their shins, and up over their toes.
            const along = Math.min(1, Math.max(0, (s * x - 0.26) / 0.12));
            const toes = time ? 0.03 * Math.sin(time * 3.1 + seat * 2 + leg) : 0;
            y = Math.max(
              y,
              TOP + 0.19 * near(side, 0.13) * along,
              TOP + (0.31 + toes) * near(side, 0.12) * near(s * x - 0.36, 0.13),
            );
          }
        });
        for (const l of lumps) y = Math.max(y, TOP + l.high * near(Math.hypot(x - l.x, z - l.z), l.r));
        const k = (i * (ACROSS + 1) + j) * 3;
        grid[k] = x;
        grid[k + 1] = y - over * HANGS;
        grid[k + 2] = z;
      }
    const a = this.at.array as Float32Array;
    let n = 0;
    for (let i = 0; i < ALONG; i++)
      for (let j = 0; j < ACROSS; j++)
        for (const [di, dj] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const) {
          const k = ((i + di) * (ACROSS + 1) + j + dj) * 3;
          a[n++] = grid[k]!;
          a[n++] = grid[k + 1]!;
          a[n++] = grid[k + 2]!;
        } // prettier-ignore
    this.at.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.matrix.copy(m);
    this.mesh.matrixWorldNeedsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

/**
 * Where the four sit: at the back of the bed or the front (−1, 1), and on its left or its right (−1, 1). The second one
 * is face to face with the first.
 */
export const SEATS: readonly (readonly [end: -1 | 1, side: -1 | 1])[] = [
  [-1, 1],
  [1, 1],
  [-1, -1],
  [1, -1],
];
