import { BufferAttribute, type BufferGeometry, DynamicDrawUsage } from 'three';

/**
 * Points whose number changes as the city does (the problem icons), in one set of buffers filled again each time.
 * A new attribute in place of the last leaves the last one's buffer on the graphics chip: three.js frees a
 * geometry's buffers when the geometry goes, and those only that are still its own. In a busy city that was a pair
 * of them thirty times a minute, all evening, for the garbage collector to find.
 */
export class PointList {
  private room = 0;

  constructor(
    readonly geo: BufferGeometry,
    /** The attributes, by how many numbers each point has in them. */
    private readonly parts: Readonly<Record<string, number>>,
  ) {}

  fill(count: number, values: Readonly<Record<string, readonly number[]>>): void {
    if (count > this.room) {
      // Half as much again, so that a growing city doesn't outgrow it at every new house.
      this.room = Math.max(64, Math.ceil(count * 1.5));
      this.geo.dispose();
      for (const [name, n] of Object.entries(this.parts))
        this.geo.setAttribute(
          name,
          new BufferAttribute(new Float32Array(this.room * n), n).setUsage(DynamicDrawUsage),
        );
    }
    for (const [name, n] of count ? Object.entries(this.parts) : []) {
      const a = this.geo.getAttribute(name) as BufferAttribute;
      (a.array as Float32Array).set(values[name]!);
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * n);
      a.needsUpdate = true;
    }
    this.geo.setDrawRange(0, count);
  }
}
