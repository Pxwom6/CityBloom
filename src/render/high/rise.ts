import { Vector4, type MeshLambertMaterial } from 'three';

/**
 * A step of the High Street that has just been paid for comes up out of the street (docs/plans/high-street.md): one thing
 * after another from the near end to the far one, each with a hop. Until its turn it is under the paving.
 */
export const RISE = {
  /** Before the first of them: the view is on its way there (s). And from the first to the last. */
  wait: 0.7,
  runs: 3.2,
  /** One thing by itself (s). */
  one: 2,
  /** So long is the stretch of street in which things are on their way up (m). */
  reach: 16,
  /** How far under the street they start (m): a pole is less, and the clock is more. */
  deep: 7.5,
  clock: 19,
};
const HOP = 1.70158;

/** From 0 to 1, and a little over it on the way. */
const up = (k: number): number => 1 + (HOP + 1) * (k - 1) ** 3 + HOP * (k - 1) ** 2;

export class Rise {
  /** Which step comes up; 0: none does. */
  step = 0;
  private t = 0;
  private long = 1;
  private runs = RISE.runs;
  private readonly wave = { value: 1e6 };
  private readonly line = { value: new Vector4(0, 0, 1, 0) };
  private readonly deep = { value: RISE.deep };

  /** From one place on to another; null: only what stands at the first one. */
  begin(
    step: number,
    from: { x: number; z: number },
    to: { x: number; z: number } | null,
    deep: number,
  ): void {
    const [dx, dz] = to ? [to.x - from.x, to.z - from.z] : [0, 0];
    this.long = Math.hypot(dx, dz);
    const by = Math.max(1, this.long);
    this.line.value.set(from.x, from.z, dx / by, dz / by);
    this.runs = to ? RISE.runs : RISE.one;
    this.deep.value = deep;
    this.step = step;
    this.t = 0;
    this.go();
  }

  /** So much later (s); true: it has just come up, all of it. */
  later(dt: number): boolean {
    if (!this.step) return false;
    this.t += dt;
    if (this.share < 1) return (this.go(), false);
    this.stop();
    return true;
  }
  stop(): void {
    this.step = 0;
    this.wave.value = 1e6;
  }
  private go(): void {
    // (Slower at first: what is near fills most of the picture, and all of that was up within half a second.)
    this.wave.value = this.share ** 1.6 * (this.long + RISE.reach) - 0.001;
  }
  /** How much of it is over. */
  get share(): number {
    return Math.max(0, Math.min(1, (this.t - RISE.wait) / this.runs));
  }

  /** How far up something that stands at (x, z) has come: 0, not yet; 1, all the way. */
  private at(x: number, z: number): number {
    if (!this.step) return 1;
    const l = this.line.value;
    const along = (x - l.x) * l.z + (z - l.y) * l.w;
    return Math.max(0, Math.min(1, (this.wave.value - along) / RISE.reach));
  }
  /** Is it still under the street, or hardly out of it? */
  hides(o: { x: number; z: number }): boolean {
    return this.at(o.x, o.z) < 0.35;
  }
  /** How far under where it belongs it is now (m). */
  under(o: { x: number; z: number }): number {
    return (1 - up(this.at(o.x, o.z))) * this.deep.value;
  }

  /** For what is painted by its corners in the city's own metres: those marked (`aNew`) come up. */
  lift<M extends MeshLambertMaterial>(m: M): M {
    const [before, key] = [m.onBeforeCompile, m.customProgramCacheKey()];
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      Object.assign(s.uniforms, { uWave: this.wave, uLine: this.line, uDeep: this.deep });
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nattribute float aNew;\nuniform float uWave;\nuniform vec4 uLine;\nuniform float uDeep;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          if (aNew > 0.5) {
            float k = clamp((uWave - dot(position.xz - uLine.xy, uLine.zw)) / ${RISE.reach.toFixed(1)}, 0.0, 1.0) - 1.0;
            transformed.y += k * k * (${(HOP + 1).toFixed(5)} * k + ${HOP.toFixed(5)}) * uDeep;
          }`,
        );
    };
    m.customProgramCacheKey = () => `${key}-rise`;
    return m;
  }
}
