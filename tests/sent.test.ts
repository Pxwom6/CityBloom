import { Euler, InstancedBufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Sent, sendRange } from '../src/render/geom';

/** What is written afresh every frame and only sent to the graphics card where it changed (`src/render/geom.ts`). */
describe('sending only what changed', () => {
  const make = (n: number, size: number) => new InstancedBufferAttribute(new Float32Array(n * size), size);
  const ranges = (a: InstancedBufferAttribute) => a.updateRanges.map((r) => [r.start, r.start + r.count]);

  it('stands a thing where three.js would, to the last bit of a 32-bit number or so', () => {
    const a = make(1, 16);
    const sent = new Sent(a);
    let seed = 1;
    const r = (lo: number, hi: number) => {
      seed = (seed * 16807) % 2147483647;
      return lo + (seed / 2147483647) * (hi - lo);
    };
    for (let k = 0; k < 500; k++) {
      const [x, y, z] = [r(0, 2048), r(-5, 60), r(0, 2048)];
      const [yaw, pitch, roll] = [r(-9, 9), k % 3 ? r(-1, 1) : 0, k % 5 ? r(-1, 1) : 0];
      const s = [r(0.1, 3), r(0.1, 3), r(0.1, 3)] as const;
      new Matrix4().identity().toArray(a.array);
      sent.place(0, x, y, z, yaw, pitch, roll, ...s);
      const want = new Matrix4().compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(roll, yaw, pitch, 'YZX')),
        new Vector3(...s),
      );
      for (let i = 0; i < 16; i++)
        expect(Math.abs(a.array[i]! - want.elements[i]!), `number ${i}`).toBeLessThan(i < 12 ? 1e-6 : 2e-4);
    }
  });

  it('sends nothing when nothing changed, and one stretch round what did', () => {
    const a = make(8, 3);
    const sent = new Sent(a);
    const write = (list: number[]) => list.forEach((v, k) => sent.put(k, v));
    write([1, 2, 3, 4, 5, 6]);
    sent.send();
    expect(ranges(a)).toEqual([[0, 6]]);
    // (As three.js does once the numbers have gone.)
    a.clearUpdateRanges();
    const { version } = a;
    write([1, 2, 3, 4, 5, 6]);
    sent.send();
    expect(a.version).toBe(version);
    expect(ranges(a)).toEqual([]);
    write([1, 2, 9, 4, 8, 6]);
    sent.send();
    expect(a.version).toBe(version + 1);
    expect(ranges(a)).toEqual([[2, 5]]);
  });

  it('keeps what a mesh out of sight hasn’t sent yet, in one stretch however long it is hidden', () => {
    const a = make(8, 3);
    sendRange(a, 6, 9);
    sendRange(a, 3, 4);
    sendRange(a, 12, 12);
    sendRange(a, 10, 15);
    expect(ranges(a)).toEqual([[3, 15]]);
  });
});
