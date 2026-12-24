import { Color, Euler, InstancedBufferAttribute, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Sent, sendRange } from '../src/render/geom';

/** Crowds and boats written afresh every frame, and sent to the graphics card (`src/render/geom.ts`). */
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

  it('sends a colour only when it came out different, in one stretch round those that did', () => {
    const a = make(8, 3);
    const sent = new Sent(a);
    const write = (...list: string[]) => list.forEach((c, k) => sent.colour(k * 3, new Color(c)));
    write('red', 'white', 'blue', 'green');
    sent.send();
    expect(ranges(a)).toEqual([[0, 12]]);
    // (As three.js does once the numbers have gone.)
    a.clearUpdateRanges();
    const { version } = a;
    write('red', 'white', 'blue', 'green');
    sent.send();
    expect(a.version).toBe(version);
    expect(ranges(a)).toEqual([]);
    write('red', 'gold', 'pink', 'green');
    sent.send();
    expect(a.version).toBe(version + 1);
    expect(ranges(a)).toEqual([[3, 9]]);
    expect(new Color().fromArray(a.array, 3).getHexString()).toBe(new Color('gold').getHexString());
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
