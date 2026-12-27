/**
 * Something small made of fewer corners, for whoever sees it from across a floor (the hats of the dodgems, `pieces.ts`):
 * corners of one colour that lie in the same little box become one, and what has no size any more is left out.
 */
export interface Corners {
  /** Three numbers for each corner, three corners for each face. */
  at: Float32Array;
  way: Int8Array;
  colour: Uint8Array;
}

/** `cell`: how large such a box is (m). */
export function coarser({ at, way, colour }: Corners, cell: number): Corners {
  const n = at.length / 3;
  const boxes = new Map<string, number>();
  const of = new Uint32Array(n);
  const [sum, count]: [number[], number[]] = [[], []];
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [0, 1, 2].map((k) => Math.floor(at[i * 3 + k]! / cell + 0.5));
    const key = `${a}/${b}/${c}/${colour[i * 3]}/${colour[i * 3 + 1]}/${colour[i * 3 + 2]}`;
    let k = boxes.get(key);
    if (k === undefined) {
      boxes.set(key, (k = count.length));
      count.push(0);
      sum.push(0, 0, 0);
    }
    of[i] = k;
    count[k]!++;
    for (let q = 0; q < 3; q++) sum[k * 3 + q]! += at[i * 3 + q]!;
  }
  const keep: number[] = [];
  for (let i = 0; i < n; i += 3)
    if (of[i] !== of[i + 1] && of[i + 1] !== of[i + 2] && of[i + 2] !== of[i]) keep.push(i, i + 1, i + 2);
  const out: Corners = {
    at: new Float32Array(keep.length * 3),
    way: new Int8Array(keep.length * 3),
    colour: new Uint8Array(keep.length * 3),
  };
  keep.forEach((i, j) => {
    for (let q = 0; q < 3; q++) {
      out.at[j * 3 + q] = sum[of[i]! * 3 + q]! / count[of[i]!]!;
      out.way[j * 3 + q] = way[i * 3 + q]!;
      out.colour[j * 3 + q] = colour[i * 3 + q]!;
    }
  });
  return out;
}
