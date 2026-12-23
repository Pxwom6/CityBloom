import { BufferGeometry } from 'three';
import { WebGLAttributes } from 'three/src/renderers/webgl/WebGLAttributes.js';
import { WebGLGeometries } from 'three/src/renderers/webgl/WebGLGeometries.js';
import { describe, expect, it } from 'vitest';
import { PointList } from '../src/render/pointList';

/** three.js's own keeping of buffers, over a graphics chip that only counts them. */
function chip() {
  const held = new Set<object>();
  let made = 0;
  const gl = {
    ARRAY_BUFFER: 1,
    FLOAT: 2,
    createBuffer: () => {
      made++;
      const b = {};
      held.add(b);
      return b;
    },
    deleteBuffer: (b: object) => held.delete(b),
    bindBuffer: () => undefined,
    bufferData: () => undefined,
    bufferSubData: () => undefined,
  };
  const attributes = new (WebGLAttributes as unknown as new (gl: object) => object)(gl);
  const geometries = new (
    WebGLGeometries as unknown as new (...a: object[]) => {
      get(object: object, g: BufferGeometry): void;
      update(g: BufferGeometry): void;
    }
  )(gl, attributes, { memory: { geometries: 0 } }, { releaseStatesOfGeometry: () => undefined });
  return {
    draw: (g: BufferGeometry) => {
      geometries.get({}, g);
      geometries.update(g);
    },
    held: () => held.size,
    made: () => made,
  };
}

describe('the problem icons’ buffers', () => {
  it('are one pair, however often the icons change', () => {
    const c = chip();
    const geo = new BufferGeometry();
    const list = new PointList(geo, { position: 3, icon: 1 });
    // An hour at top speed: the icons change with every few buildings that do, and there are more and more of them.
    for (let i = 0; i < 2000; i++) {
      const n = (i % 7) + Math.floor(i / 10);
      list.fill(n, { position: new Array<number>(n * 3).fill(i), icon: new Array<number>(n).fill(i % 12) });
      if (n) c.draw(geo);
      expect(geo.drawRange.count).toBe(n);
      expect(c.held()).toBeLessThanOrEqual(2);
    }
    expect(c.made()).toBeLessThan(20);
    expect([...geo.getAttribute('icon').array.slice(0, 2)]).toEqual([1999 % 12, 1999 % 12]);
  });

  it('hold the newest icons and draw no old ones', () => {
    const geo = new BufferGeometry();
    const list = new PointList(geo, { position: 3, icon: 1 });
    list.fill(3, { position: [1, 2, 3, 4, 5, 6, 7, 8, 9], icon: [1, 2, 3] });
    list.fill(1, { position: [9, 8, 7], icon: [5] });
    expect(geo.drawRange).toMatchObject({ start: 0, count: 1 });
    expect([...geo.getAttribute('position').array.slice(0, 3)]).toEqual([9, 8, 7]);
    list.fill(0, { position: [], icon: [] });
    expect(geo.drawRange.count).toBe(0);
  });
});
