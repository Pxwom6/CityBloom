import { JOINTS, PIVOT, type Held } from './figure';

/** Three columns and a shift. */
type Mat = number[];
const mat = (): Mat => new Array<number>(12).fill(0);
const [root, laid, body, joint] = [mat(), mat(), mat(), mat()];

/** `to` = `on`, then turned by `x` and after that by `z` about the axes of the same names through `p` (its own z is 0). */
function turned(to: Mat, on: Readonly<Mat>, p: readonly number[], x: number, z: number): void {
  const px = p[0]!;
  const py = p[1]!;
  const cx = Math.cos(x);
  const sx = Math.sin(x);
  const cz = Math.cos(z);
  const sz = Math.sin(z);
  // (The turn's first two columns below their tops; the third is 0, -sx, cx. Then what brings `p` back to its place.)
  const a1 = sz * cx;
  const a2 = sz * sx;
  const b1 = cz * cx;
  const b2 = cz * sx;
  const tx = px - cz * px + sz * py;
  const ty = py - a1 * px - b1 * py;
  const tz = -a2 * px - b2 * py;
  for (let r = 0; r < 3; r++) {
    const i = on[r]!;
    const j = on[3 + r]!;
    const k = on[6 + r]!;
    to[r] = i * cz + j * a1 + k * a2;
    to[3 + r] = -i * sz + j * b1 + k * b2;
    to[6 + r] = -j * sx + k * cx;
    to[9 + r] = i * tx + j * ty + k * tz + on[9 + r]!;
  }
}

/**
 * Where each joint of somebody is (`JOINTS`, in their order), standing at `at` with their face to `face` (degrees), `k`
 * times a grown-up's size: `put` is told each one's place, in the same twelve numbers every time. This is done for
 * everybody in a room each frame, so nothing is left behind for the page to clear up.
 */
export function stance(
  at: readonly number[],
  face: number,
  k: number,
  held: Held,
  put: (joint: number, m: Readonly<Mat>) => void,
): void {
  const a = (face * Math.PI) / 180;
  const c = Math.cos(a) * k;
  const s = Math.sin(a) * k;
  root[0] = root[8] = c;
  root[2] = -s;
  root[6] = s;
  root[4] = k;
  root[9] = at[0]!;
  root[10] = at[1]! + held.up * k;
  root[11] = at[2]!;
  let on = root;
  if (held.laid) {
    // On their back: feet towards where the face was, a little up and along.
    for (let r = 0; r < 3; r++) {
      laid[r] = root[r]!;
      laid[3 + r] = -root[6 + r]!;
      laid[6 + r] = root[3 + r]!;
      laid[9 + r] = root[9 + r]! + root[3 + r]! * 0.2 + root[6 + r]! * 0.75;
    }
    on = laid;
  }
  for (let j = 0; j < JOINTS.length; j++) {
    const name = JOINTS[j]!;
    const turn = held.turns[j]!;
    // (The legs stay under them, whichever way the body leans.)
    const to = j ? joint : body;
    turned(to, !j || name === 'legL' || name === 'legR' ? on : body, PIVOT[name], turn[0], turn[1]);
    put(j, to);
  }
}
