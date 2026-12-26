import { Color, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { GeoBuffer, mergeChunks, type GeoChunk } from '../src/render/geoBuffer';

const RED = new Color(0.8, 0.1, 0.05);
const GREEN = new Color(0.1, 0.6, 0.2);

/** A ramp of `n` steps from (x, 0), each a square of two triangles, laid the wrong way round and put right. */
function ramp(x: number, n: number, col: Color): GeoChunk {
  // (Room for two triangles, so it has to grow on the way.)
  const buf = new GeoBuffer(6);
  for (let k = 0; k < n; k++)
    buf.quad([x, k, k], [x + 1, k, k], [x + 1, k + 0.5, k + 1], [x, k + 0.5, k + 1], col);
  return buf.trimmed();
}

/** Every corner of a mesh: where it is, which way it faces, its colour and whose it is. */
function corners(g: BufferGeometry) {
  const of = (name: string, v: number) => {
    const a = g.getAttribute(name);
    return a ? Array.from({ length: a.itemSize }, (_, k) => a.array[v * a.itemSize + k]!) : [];
  };
  return Array.from({ length: g.getAttribute('position').count }, (_, v) => ({
    at: of('position', v),
    up: of('normal', v),
    col: of('color', v),
    tag: of('aTag', v)[0],
  }));
}

describe('pieces of a mesh kept and merged', () => {
  it('a merged mesh has the piece’s own colour and the triangle’s own normal at every corner', () => {
    const parts = [ramp(0, 5, RED), ramp(10, 3, GREEN)];
    const all = corners(mergeChunks(parts));
    expect(all.length).toBe((5 + 3) * 6);
    all.forEach((c, v) => {
      const want = v < 30 ? RED : GREEN;
      expect(c.at[0]! < 5, `corner ${v} is the ${v < 30 ? 'first' : 'second'} ramp’s`).toBe(v < 30);
      for (const [k, x] of [want.r, want.g, want.b].entries()) expect(c.col[k]).toBeCloseTo(x, 6);
      // Half a metre up for each along: every triangle faces up, whichever way round it was given.
      expect(c.up[0]).toBeCloseTo(0, 6);
      expect(c.up[1]).toBeCloseTo(1 / Math.hypot(1, 0.5), 6);
      expect(c.up[2]).toBeCloseTo(-0.5 / Math.hypot(1, 0.5), 6);
    });
    // And its corners go round the way it faces, or it would not be drawn from above.
    for (let t = 0; t < all.length; t += 3) {
      const [a, b, c] = [all[t]!.at, all[t + 1]!.at, all[t + 2]!.at] as [number[], number[], number[]];
      const up = (b[2]! - a[2]!) * (c[0]! - a[0]!) - (b[0]! - a[0]!) * (c[2]! - a[2]!);
      expect(up).toBeGreaterThan(0);
    }
  });

  it('whose a corner is comes with it, and −1 where a piece says nothing', () => {
    const all = corners(
      mergeChunks([{ ...ramp(0, 2, RED), tag: 7 }, ramp(5, 1, GREEN), { ...ramp(9, 1, RED), tag: 0 }]),
    );
    expect(all.map((c) => c.tag)).toEqual([...Array(12).fill(7), ...Array(6).fill(-1), ...Array(6).fill(0)]);
    expect(corners(mergeChunks([ramp(0, 1, RED)]))[0]!.tag).toBeUndefined();
  });

  it('a kept piece is half of what it is drawn with', () => {
    const piece = { ...ramp(0, 40, RED), tag: 3 };
    const kept = piece.pos.byteLength + piece.nrm.byteLength + piece.col.byteLength;
    const drawn = Object.values(mergeChunks([piece]).attributes).reduce((n, a) => n + a.array.byteLength, 0);
    expect(kept / drawn).toBeLessThanOrEqual(0.5);
  });
});
