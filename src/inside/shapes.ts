import { lathe as turned, type P2, type Tris } from '../models/kit/rounded';

/**
 * The shapes furniture is made of: the kit's rounded ones, which what people wear (`src/look`) is made of too. Two of
 * them are the rooms' own, because a room is looked at from all sides and its recipes are written by many hands.
 */
export * from '../models/kit/rounded';

/**
 * A round shape turned about an upright axis: [radius, y] points, `n` sides. A shape that is closed (its line begins
 * and ends on the axis, or where it began) is seen from outside whichever way its line was told; an open one is seen
 * from outside if the line goes up, from inside if it goes down.
 */
export function lathe(out: Tris, line: readonly P2[], n: number, cx = 0, cz = 0, twist = 0.5): void {
  const [a, b] = [line[0]!, line[line.length - 1]!];
  const shut = (a[0] < 1e-6 && b[0] < 1e-6) || (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6);
  let holds = 0;
  if (shut)
    line.forEach((p, i) => {
      const q = line[(i + 1) % line.length]!;
      holds += p[0] * q[1] - q[0] * p[1];
    });
  turned(out, holds < -1e-9 ? [...line].reverse() : line, n, cx, cz, twist);
}

/**
 * What `make` makes, its outside out: for a shape whose corners were moved in a way that turned it round (two of its
 * numbers changed places, or one its sign). It must be closed.
 */
export function outward(out: Tris, make: (t: Tris) => void): void {
  const t: Tris = [];
  make(t);
  let holds = 0;
  for (let i = 0; i < t.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = t.slice(i, i + 9) as [
      ...[number, number, number],
      ...[number, number, number],
      ...[number, number, number],
    ];
    holds += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  for (let i = 0; i < t.length; i += 9)
    for (const k of holds < 0 ? [0, 6, 3] : [0, 3, 6]) out.push(t[i + k]!, t[i + k + 1]!, t[i + k + 2]!);
}
