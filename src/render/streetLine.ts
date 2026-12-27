import type { ClientWorld } from '../client/world';
import { onStreet, type Street } from './festivalPlan';

/** The middle of a street, a sample a metre, so a hundred strollers don't each search the curve every frame. */
export class StreetLine {
  private readonly at: Float32Array;
  private readonly n: number;
  constructor(world: ClientWorld, st: Street) {
    this.n = Math.max(2, Math.ceil(st.curve.length) + 1);
    this.at = new Float32Array(this.n * 5);
    for (let i = 0; i < this.n; i++) {
      const s = Math.min(st.curve.length, i);
      const p = onStreet(world, st, s, 0);
      const t = st.curve.tangentAt(s);
      this.at.set([p.x, p.y, p.z, t.x, t.z], i * 5);
    }
  }
  place(s: number, v: number, out: { x: number; y: number; z: number; angle: number }): void {
    const f = Math.max(0, Math.min(this.n - 1.001, s));
    const i = Math.floor(f);
    const k = f - i;
    const a = this.at;
    const j = i * 5;
    const tx = a[j + 3]! + (a[j + 8]! - a[j + 3]!) * k;
    const tz = a[j + 4]! + (a[j + 9]! - a[j + 4]!) * k;
    out.x = a[j]! + (a[j + 5]! - a[j]!) * k - tz * v;
    out.y = a[j + 1]! + (a[j + 6]! - a[j + 1]!) * k;
    out.z = a[j + 2]! + (a[j + 7]! - a[j + 2]!) * k + tx * v;
    out.angle = Math.atan2(tz, tx);
  }
}
