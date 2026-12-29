import type { ModelData } from './assets/builder';

/** One patch of a lot is so wide (m). */
const PATCH = 2;

/**
 * How high a model stands over each patch of its lot: for whoever points at it. As a box of its full height over the whole
 * lot a hat on a lawn, or a hole with a lamp beside it, took what was meant for the houses behind it.
 */
export class Tops {
  private readonly nx: number;
  private readonly nz: number;
  private readonly high: Float32Array;

  constructor(
    model: Pick<ModelData, 'pos'>,
    private readonly w: number,
    private readonly d: number,
  ) {
    this.nx = Math.ceil(w / PATCH);
    this.nz = Math.ceil(d / PATCH);
    this.high = new Float32Array(this.nx * this.nz);
    const { pos } = model;
    for (let t = 0; t < pos.length; t += 9) {
      const of = (k: number, most: typeof Math.min) => most(pos[t + k]!, pos[t + 3 + k]!, pos[t + 6 + k]!);
      const top = of(1, Math.max);
      if (top <= 0) continue;
      const [i0, i1] = [this.column(of(0, Math.min)), this.column(of(0, Math.max))];
      const [j0, j1] = [this.row(of(2, Math.min)), this.row(of(2, Math.max))];
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++)
          this.high[j * this.nx + i] = Math.max(this.high[j * this.nx + i]!, top);
    }
  }

  private column(u: number): number {
    return Math.max(0, Math.min(this.nx - 1, Math.floor((u + this.w / 2) / PATCH)));
  }
  private row(v: number): number {
    return Math.max(0, Math.min(this.nz - 1, Math.floor((v + this.d / 2) / PATCH)));
  }

  /** At a place of the lot (its own metres, 0, 0 its middle). */
  at(u: number, v: number): number {
    return this.high[this.row(v) * this.nx + this.column(u)]!;
  }
}
