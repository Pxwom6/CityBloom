import { IN_FAR, type ModelBuilder } from '../assets/builder';
import type { FindKind } from './find';
import { beam, DEEPEST, EARTH, type P } from './pit';
import { before } from './stand';
import { CUP_AT, PIECES, POT, heapAt, pullAt } from './teapotPieces';
import { POT_COST, TeapotShow } from './teapotShow';

/** The giant's teapot as a find: where one stands to hold a thumb on its steam, and the bones of its hall. */

/** So far off a heap one stands (m), as `before` counts it: how big the heap is, to a person. */
const sizeOf = (wide: number): number => Math.max(0.75, wide * 0.72);

/** What stands round it as its hall goes up: hoops, over which something is going to be knitted. */
function hoops(b: ModelBuilder): void {
  b.detail(IN_FAR, () => {
    const n = 7;
    for (const [turn, r] of [
      [0, 6.4],
      [Math.PI / 3, 6.4],
      [-Math.PI / 3, 6.4],
    ] as const) {
      // prettier-ignore
      const at = (k: number): P => {
        const a = (k / n) * Math.PI;
        const out = Math.cos(a) * r;
        return [POT.x + Math.cos(turn) * out, DEEPEST + 0.1 + Math.sin(a) * 9.6, POT.z + Math.sin(turn) * out * 0.82]; // prettier-ignore
      };
      for (let k = 0; k < n; k++) beam(b, at(k), at(k + 1), 0.16, k % 2 ? EARTH.pole : EARTH.plank);
    }
    // Two needles, as long as they have to be, and what is on them so far.
    beam(b, [9.5, DEEPEST, 15.6], [14.8, 6.4, 13.2], 0.2, EARTH.pole);
    beam(b, [15.2, DEEPEST, 15.4], [10.4, 6.6, 13.4], 0.2, EARTH.pole);
    for (let k = 0; k < 4; k++) beam(b, [10.7 - k * 0.1, 4.6 - k * 0.75, 13.4 + k * 0.2], [14.2 + k * 0.1, 4.5 - k * 0.75, 13.3 + k * 0.2], 0.6, k % 2 ? EARTH.yellow : EARTH.red); // prettier-ignore
  });
}

export const teapot: FindKind = {
  show: (state, free, quality) => new TeapotShow(state, free, POT_COST[quality]),
  dugAt(state, piece) {
    const p = PIECES[state - 1]?.[piece];
    if (!p) return null;
    const h = heapAt(state, piece);
    return { x: h.x, z: h.z, size: Math.max(1, p.heap[0]), ...(p.bits.length ? {} : { wall: true }) };
  },
  standBy(state, piece) {
    const p = piece === null ? null : PIECES[state - 1]?.[piece];
    if (p) {
      const h = heapAt(state, piece!);
      return before({ x: h.x, z: h.z, size: sizeOf(p.heap[0]) }, p.from, state, 2.3);
    }
    // With nothing left to do one stands where one sees the whole of it, and is at the first rope in two steps.
    const at = pullAt('r', 8.5);
    return [(at.x + CUP_AT.x) / 2, at.z, Math.PI / 2 + 0.62];
  },
  near: 3.4,
  bones: hoops,
};
