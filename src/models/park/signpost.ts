import { cos, sin } from '../maths';
import type { Colour } from '../kit/colours';
import { nearer } from '../kit/drawing';
import type { Tris, V3 } from '../kit/geometry';
import { ball, rod, solid, star } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * The signpost inside the park's gate: an arm for every ride one can sit in, each pointing the way there. In metres from
 * its foot, y up. The words on the arms are the picture's own (`src/render/parkSign.ts`).
 */

/** An arm: how long, high and thick it is, how far down the next one hangs, and how high the first (m). */
export const ARM = { long: 2.3, high: 0.4, thick: 0.09, next: 0.47, top: 3.6 } as const;
/** As many as there is room for. */
export const ARMS = 6;

const PAINTS: readonly Role[] = ['awning', 'door', 'accent', 'frame', 'metal', 'wood'];
const WEARS: Partial<Record<Role, Colour>> = { ...FAIR, metal: 'violet', wood: 'marigold' };

/** `ways`: which way each arm points (radians from +x towards +z), from the top down. */
export function signpostShape(ways: readonly number[]): Coloured {
  const m = new Maker(true);
  const foot = ARM.top + 0.35;
  m.part('post', 'trim', (t) => rod(t, [0, 0, 0], [0, foot, 0], 0.085, 8, 0.07));
  nearer(m, 'post_foot', 'sign', (t) => rod(t, [0, 0, 0], [0, 0.32, 0], 0.17, 8, 0.12));
  nearer(m, 'post_star', 'sign', (t) => star(t, [0, foot + 0.32, 0], 0.36, 0.12));
  ways.forEach((a, i) => {
    const y = ARM.top - i * ARM.next;
    const put = (x: number, up: number, out: number): V3 => [
      cos(a) * x - sin(a) * out,
      y + up,
      sin(a) * x + cos(a) * out,
    ];
    m.part('post_arm', PAINTS[i % PAINTS.length]!, (t) => board(t, put));
    nearer(m, 'post_nail', 'sign', (t) => ball(t, put(0, ARM.high / 2 + 0.05, 0), 0.075, 7));
  });
  return coloured(aloft(m), WEARS);
}

/** A board with a point at its far end, from a little behind the post. */
function board(t: Tris, put: (x: number, up: number, out: number) => V3): void {
  const h = ARM.high / 2;
  const line = [
    [-0.28, -h],
    [ARM.long - 0.3, -h],
    [ARM.long, 0],
    [ARM.long - 0.3, h],
    [-0.28, h],
    [-0.14, 0],
  ] as const;
  const side = (out: number) => line.map(([x, up]) => put(x, up, out));
  const [a, b] = [side(-ARM.thick), side(ARM.thick)];
  const way = (s: number): V3 => {
    const [p, q] = [put(0, 0, 0), put(0, 0, s)];
    return [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  };
  solid(t, [a, b], way(-1), way(1));
}
