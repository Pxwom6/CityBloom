import type { Colour } from '../kit/colours';
import { nearer } from '../kit/drawing';
import type { Tris, V3 } from '../kit/geometry';
import { ball, rod, solid, star } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * The signpost inside the park's gate: a plank for every ride one can sit in, one over the other, with a point at the
 * end that shows the way there. In metres from its foot, y up; whoever comes in reads the side towards +z. The words are the
 * picture’s own (`src/render/parkSign.ts`).
 */

/** A plank: how long, high and thick it is, how far up the next one is, and how high the lowest (m, to its middle). */
export const PLANK = { long: 3, high: 0.52, thick: 0.1, next: 0.6, low: 1.95, point: 0.34 } as const;
/** As many as there is room for. */
export const PLANKS = 6;

const PAINTS: readonly Role[] = ['awning', 'door', 'accent', 'frame', 'metal', 'wood'];
const WEARS: Partial<Record<Role, Colour>> = { ...FAIR, metal: 'violet', wood: 'marigold' };

/** `points`: which end of each is the sharp one, from the lowest up: 1 at +x, −1 at −x, 0 neither. */
export function signpostShape(points: readonly number[]): Coloured {
  const m = new Maker(true);
  const top = PLANK.low + (points.length - 1) * PLANK.next + PLANK.high / 2 + 0.2;
  m.part('post', 'trim', (t) => rod(t, [0, 0, 0], [0, top, 0], 0.085, 8, 0.07));
  nearer(m, 'post_foot', 'sign', (t) => rod(t, [0, 0, 0], [0, 0.34, 0], 0.19, 8, 0.13));
  nearer(m, 'post_star', 'sign', (t) => star(t, [0, top + 0.36, 0], 0.42, 0.13));
  points.forEach((point, i) => {
    const y = PLANK.low + i * PLANK.next;
    m.part('post_plank', PAINTS[i % PAINTS.length]!, (t) => plank(t, y, point));
    for (const s of [-1, 1])
      nearer(m, 'post_nail', 'sign', (t) => ball(t, [0, y + PLANK.high / 2 - 0.02, s * PLANK.thick], 0.05, 6)); // prettier-ignore
  });
  return coloured(aloft(m), WEARS);
}

/** Pointed at one end, with a notch in the other; or straight at both. */
function plank(t: Tris, y: number, point: number): void {
  const [x, h, p] = [PLANK.long / 2, PLANK.high / 2, PLANK.point];
  const line: [x: number, up: number][] = point
    ? [
        [-x, -h],
        [x - p, -h],
        [x, 0],
        [x - p, h],
        [-x, h],
        [-x + 0.16, 0],
      ]
    : [
        [-x + 0.1, -h],
        [x - 0.1, -h],
        [x - 0.1, h],
        [-x + 0.1, h],
      ];
  const at = (z: number) => line.map(([a, up]): V3 => [point < 0 ? -a : a, y + up, z]);
  solid(t, [at(-PLANK.thick), at(PLANK.thick)], [0, 0, -1], [0, 0, 1]);
}
