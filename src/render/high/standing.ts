import { BufferAttribute, BufferGeometry, Mesh, type Material } from 'three';

/**
 * Many things that stand still, in one draw call, each as it looks from close to or as a thinner shape from further off:
 * a street of tables, stalls and lanterns is twenty thousand triangles from close to and a few thousand from a rooftop.
 * Both shapes of every thing are in one buffer, and which corners are drawn is told by the index, written anew when
 * somebody comes nearer or goes away.
 */

/** Where a thing stands, and which corners of the buffer are its two shapes: from, and how many. */
export interface Thing {
  x: number;
  y: number;
  z: number;
  near: readonly [number, number];
  far: readonly [number, number];
  /** How many times further than the others it keeps its near shape (1). */
  keeps?: number;
  /** It has just been paid for, and comes up out of the street (`rise.ts`). */
  fresh?: boolean;
  /** It never fades before the camera (`seeUnder`): a post. */
  whole?: boolean;
}

/** What `Merger.build` makes. */
type Painted = 'position' | 'normal' | 'color' | 'aSway';

/** How a thing is drawn now. */
const [FAR, NEAR] = [0, 1];
/** Once near it stays so for this much further, so that nothing flickers between the two. */
const STAYS = 1.15;

export class Standing {
  readonly mesh: Mesh;
  /** How many triangles are drawn, for the test API. */
  triangles = 0;
  private readonly how: Uint8Array;
  private readonly away: Uint8Array;
  private readonly index: BufferAttribute;
  private stale = true;

  constructor(
    painted: BufferGeometry,
    private readonly things: readonly Thing[],
    material: Material,
    name: string,
  ) {
    const geometry = slim(painted);
    const most = things.reduce((n, t) => n + Math.max(t.near[1], t.far[1]), 0);
    this.index = new BufferAttribute(new Uint32Array(most), 1);
    geometry.setIndex(this.index);
    for (const [name, is] of [
      ['aNew', 'fresh'],
      ['aWhole', 'whole'],
    ] as const) {
      if (!things.some((t) => t[is])) continue;
      const marks = new Uint8Array(geometry.getAttribute('position').count);
      for (const t of things)
        if (t[is]) for (const [from, many] of [t.near, t.far]) marks.fill(1, from, from + many);
      geometry.setAttribute(name, new BufferAttribute(marks, 1));
    }
    this.how = new Uint8Array(things.length).fill(FAR);
    this.away = new Uint8Array(things.length);
    this.mesh = new Mesh(geometry, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.name = name;
    this.write();
  }

  /** It isn't there now (it is on the move, and drawn by itself), or it is again. */
  gone(i: number, is: boolean): void {
    if (this.away[i] === +is) return;
    this.away[i] = +is;
    this.stale = true;
  }

  /** Seen from here: whatever is within `reach` metres of it as it looks from close to. */
  seen(eye: { x: number; y: number; z: number }, reach: number): void {
    for (const [i, t] of this.things.entries()) {
      const was = this.how[i]!;
      const r = reach * (t.keeps ?? 1) * (was === NEAR ? STAYS : 1);
      const d = (t.x - eye.x) ** 2 + (t.y - eye.y) ** 2 + (t.z - eye.z) ** 2;
      const now = d < r * r ? NEAR : FAR;
      if (now === was) continue;
      this.how[i] = now;
      if (!this.away[i]) this.stale = true;
    }
    if (this.stale) this.write();
  }

  private write(): void {
    const { array } = this.index;
    let n = 0;
    for (const [i, t] of this.things.entries()) {
      if (this.away[i]) continue;
      const [from, many] = this.how[i] === NEAR ? t.near : t.far;
      for (let k = 0; k < many; k++) array[n++] = from + k;
    }
    this.stale = false;
    this.triangles = n / 3;
    this.mesh.geometry.setDrawRange(0, n);
    this.index.clearUpdateRanges();
    this.index.addUpdateRange(0, n);
    this.index.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

/** The same corners in 28 bytes each instead of 40: a normal needs no more than a byte a way, nor a colour than two. */
function slim(g: BufferGeometry): BufferGeometry {
  const [nrm, col, sway] = (['normal', 'color', 'aSway'] as Painted[]).map((k) => g.getAttribute(k).array);
  const n = g.getAttribute('position').count;
  const n8 = new Int8Array(n * 4);
  const c16 = new Uint16Array(n * 4);
  const s8 = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      n8[i * 4 + k] = Math.round(nrm![i * 3 + k]! * 127);
      c16[i * 4 + k] = Math.round(Math.max(0, Math.min(1, col![i * 3 + k]!)) * 65535);
    }
    c16[i * 4 + 3] = 65535;
    s8[i * 4] = Math.round(sway![i]! * 255);
  }
  const out = new BufferGeometry();
  out.setAttribute('position', g.getAttribute('position'));
  out.setAttribute('normal', new BufferAttribute(n8, 4, true));
  out.setAttribute('color', new BufferAttribute(c16, 4, true));
  out.setAttribute('aSway', new BufferAttribute(s8, 4, true));
  out.computeBoundingSphere();
  return out;
}
