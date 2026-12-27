/**
 * Where the words go when a toy is set going, or somebody speaks: near what they are about, and never over it. All of it
 * is arithmetic on parts of the canvas (left, top, right, bottom, in CSS px), so that a test can measure it in every room.
 */

export type Frame = readonly [number, number, number, number];
export type Side = 'above' | 'below' | 'left' | 'right';

export interface Asked {
  /** The part of the canvas words may be in, and the buttons in it. */
  within: Frame;
  keep: readonly Frame[];
  /** What they are about. */
  at: readonly [number, number];
  /** How wide and high they are, the best shape first. */
  shapes: readonly (readonly [number, number])[];
  /** Where everything of the toys in use is, or is about to be; four numbers each. */
  busy: ArrayLike<number>;
  /** What had better be seen as well: people, and the furniture a toy is part of. */
  others: ArrayLike<number>;
}

export interface Placed {
  /** Its left and its top. */
  x: number;
  y: number;
  shape: number;
  /** Which side of the thing it is on, and where along its own edge its tail is (from the middle of it, px). */
  side: Side;
  tail: number;
  /** How much of it lies over what is busy: 0 to 1. */
  covers: number;
}

/** The canvas in squares this wide (px). */
const CELL = 6;
/** How far words keep from the edge, from a button and from what is busy (px). */
const EDGE = 4;
const CLEAR = 6;
/** How far from what it is about its nearest edge is at the least: its tail is there. */
const TAIL = 8;
/** What it is worth not to be over what is busy or a button, and over the others (all of the words over it), in px of way. */
const OVER = 6000;
const HIDES = 260;
/** Above is best, then beside; a narrow shape is harder to read. */
const WAY = { above: 0, left: 24, right: 24, below: 44 } as const;
const NARROW = 30;

/** How much of any part of the canvas is taken: a count for each corner of the squares, of all above and left of it. */
export class Taken {
  private readonly nx: number;
  private readonly ny: number;
  private readonly sum: Float32Array;

  constructor(
    private readonly within: Frame,
    frames: ArrayLike<number>,
    pad = 0,
  ) {
    const [x0, y0, x1, y1] = within;
    const nx = (this.nx = Math.max(1, Math.ceil((x1 - x0) / CELL)));
    const ny = (this.ny = Math.max(1, Math.ceil((y1 - y0) / CELL)));
    const on = new Uint8Array(nx * ny);
    for (let i = 0; i + 3 < frames.length; i += 4) {
      const c0 = Math.max(0, Math.floor((frames[i]! - pad - x0) / CELL));
      const r0 = Math.max(0, Math.floor((frames[i + 1]! - pad - y0) / CELL));
      const c1 = Math.min(nx - 1, Math.floor((frames[i + 2]! + pad - x0) / CELL));
      const r1 = Math.min(ny - 1, Math.floor((frames[i + 3]! + pad - y0) / CELL));
      for (let r = r0; r <= r1; r++) if (c1 >= c0) on.fill(1, r * nx + c0, r * nx + c1 + 1);
    }
    const sum = (this.sum = new Float32Array((nx + 1) * (ny + 1)));
    for (let r = 0; r < ny; r++)
      for (let c = 0, row = 0; c < nx; c++) {
        row += on[r * nx + c]!;
        sum[(r + 1) * (nx + 1) + c + 1] = sum[r * (nx + 1) + c + 1]! + row;
      }
  }

  /** The share of a part of the canvas that is taken: 0 to 1. */
  of(x0: number, y0: number, x1: number, y1: number): number {
    const { nx, ny, sum, within } = this;
    const at = (v: number, from: number, n: number) => Math.min(n, Math.max(0, v - from));
    const c0 = Math.floor(at((x0 - within[0]) / CELL, 0, nx));
    const c1 = Math.ceil(at((x1 - within[0]) / CELL, 0, nx));
    const r0 = Math.floor(at((y0 - within[1]) / CELL, 0, ny));
    const r1 = Math.ceil(at((y1 - within[1]) / CELL, 0, ny));
    const w = nx + 1;
    const n = sum[r1 * w + c1]! - sum[r0 * w + c1]! - sum[r1 * w + c0]! + sum[r0 * w + c0]!;
    return n / Math.max(1, (c1 - c0) * (r1 - r0));
  }
}

/** Which side of a spot something is on, and how far along its edge the spot is. */
export function tailOf(
  [px, py]: readonly [number, number],
  x: number,
  y: number,
  w: number,
  h: number,
): { side: Side; tail: number } {
  const [dx, dy] = [px - (x + w / 2), py - (y + h / 2)];
  // (By how far outside it the spot is, each way.)
  const [out, up] = [Math.abs(dx) - w / 2, Math.abs(dy) - h / 2];
  if (up >= out || out < 0)
    return { side: dy > 0 ? 'above' : 'below', tail: Math.max(-w / 2 + 22, Math.min(w / 2 - 22, dx)) };
  return { side: dx > 0 ? 'left' : 'right', tail: Math.max(-h / 2 + 14, Math.min(h / 2 - 14, dy)) };
}

/** The best place for some words. */
export function placeWords(a: Asked): Placed {
  const [x0, y0, x1, y1] = a.within;
  const busy = new Taken(a.within, a.busy, CLEAR);
  const others = new Taken(a.within, a.others);
  const keep = new Taken(
    a.within,
    a.keep.flatMap((k) => [...k]),
    CLEAR,
  );
  const [px, py] = a.at;
  let best: Placed | null = null;
  let least = Infinity;
  a.shapes.forEach(([w, h], shape) => {
    const [left, right] = [x0 + EDGE, Math.max(x0 + EDGE, x1 - EDGE - w)];
    const [top, foot] = [y0 + EDGE, Math.max(y0 + EDGE, y1 - EDGE - h)];
    const offer = (x: number, y: number) => {
      x = Math.min(right, Math.max(left, x));
      y = Math.min(foot, Math.max(top, y));
      // How far it is from what it is about: from its edge, and a little from its middle, so that it stands over it.
      const [dx, dy] = [Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h)];
      const off = Math.hypot(dx, dy);
      const { side, tail } = tailOf(a.at, x, y, w, h);
      const along = side === 'above' || side === 'below' ? px - x - w / 2 : py - y - h / 2;
      let cost =
        off +
        Math.abs(along) * 0.12 +
        WAY[side] +
        (shape ? NARROW : 0) +
        (off < TAIL ? (TAIL - off) * 12 : 0);
      if (cost >= least) return;
      const covers = busy.of(x, y, x + w, y + h);
      const over = covers + keep.of(x, y, x + w, y + h);
      cost += (over ? 400 + over * OVER : 0) + others.of(x, y, x + w, y + h) * HIDES;
      if (cost < least) [least, best] = [cost, { x, y, shape, side, tail, covers }];
    };
    // (Right over it first, as anybody would.)
    offer(px - w / 2, py - TAIL - h);
    for (let y = top; y < foot + CELL; y += CELL) for (let x = left; x < right + CELL; x += CELL) offer(x, y);
  });
  return best!;
}
