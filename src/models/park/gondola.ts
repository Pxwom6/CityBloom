import { nearer } from '../kit/drawing';
import { box, rect, type Tris, type V3 } from '../kit/geometry';
import { ball, folk, out, put, rod, SHIRTS, solid, TURN, type Folk } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * The ring of the drop tower as somebody sits in it (docs/plans/theme-park.md, "The other rides, sat in"): the tower's
 * own (`park_tower`) is made to be seen from the path. This one is square, so that friends sit in one line and see each
 * other: four benches of four seats about the mast, each with a back, a bar to hold on to, and nothing at all under one's
 * feet. The first bench looks to −z; the next ones go round to the right of whoever sits there. Its middle is as high as
 * the middle of the tower's own.
 */

/**
 * Where its people sit (m): how far out from the mast their hips are, how high the soles would be if they stood, and
 * where across the bench each seat is (to their right): the first two in the middle, side by side.
 */
export const BENCH = { out: 1.62, feet: -0.84, seats: [-0.33, 0.33, -0.99, 0.99] } as const;
/** The bar across everybody's lap: how far out, and how high (m). */
export const LAP = { out: 2.06, y: 0.07 } as const;

/** The seats' colours, one after the other. */
const PADS: readonly Role[] = ['awning', 'sign', 'frame', 'accent'];
const HAIRS: readonly Role[] = ['wood', 'metal', 'sign', 'awning'];

/** `players`: how many of its benches are kept free for them; on the others sit the park's own guests. */
export function gondolaShape(players: number): Coloured {
  const m = new Maker(true);
  /** On each side of it in turn. */
  const round = (t: Tris, make: (t: Tris, k: number) => void) => {
    for (let k = 0; k < 4; k++) put(t, [0, 0, 0], (-k * TURN) / 4, (q) => make(q, k));
  };
  m.part('ring', 'door', (t) => {
    round(t, (q) => box(q, -1.36, 1.36, -0.62, 1.3, -1.36, -1.12));
  });
  m.part('ring_seat', 'trim', (t) => round(t, (q) => box(q, -1.3, 1.3, -0.4, -0.27, -1.8, -1.34)));
  m.part('ring_top', 'sign', (t) => {
    const at = (h: number, y: number): V3[] => rect(h * 2, h * 2).map(([x, z]) => [x, y, z]);
    // (Open in the middle, where the mast goes through: nobody looks in from above.)
    solid(t, [at(1.4, 1.3), at(1.46, 1.38), at(1.4, 1.46)], [0, -1, 0], [0, 1, 0]);
  });
  // A pad for every back and every seat.
  for (const [i, role] of PADS.entries())
    nearer(m, 'ring_pad', role, (t) =>
      round(t, (q, k) => {
        const x = BENCH.seats[(i + k) % 4]!;
        box(q, x - 0.25, x + 0.25, -0.2, 1.16, -1.44, -1.34);
        box(q, x - 0.25, x + 0.25, -0.3, -0.2, -1.84, -1.4);
      }),
    );
  // The bar, on an arm at either end of the bench.
  nearer(m, 'ring_bar', 'metal', (t) =>
    round(t, (q) => {
      for (const s of [-1, 1]) rod(q, [s * 1.33, 0.12, -1.36], [s * 1.33, LAP.y, -LAP.out], 0.035, 5);
    }),
  );
  nearer(m, 'ring_grip', 'accent', (t) =>
    round(t, (q) => rod(q, [-1.36, LAP.y, -LAP.out], [1.36, LAP.y, -LAP.out], 0.055, 7)),
  );
  nearer(m, 'ring_lamp', 'light', (t) =>
    round(t, (q) => {
      for (const x of [-1.02, -0.34, 0.34, 1.02]) ball(q, [x, 1.38, -1.5], 0.07, 6);
    }),
  );
  const guests: Folk[] = [];
  for (let k = Math.max(1, players); k < 4; k++)
    BENCH.seats.forEach((x, i) => {
      if ((k + i) % 4 === 3) return;
      const a = (-k * TURN) / 4;
      const [p, q] = [out(a, BENCH.out, -0.2), out(a - TURN / 4, x, 0)];
      guests.push({
        at: [p[0] + q[0], p[1], p[2] + q[2]],
        yaw: a,
        shirt: SHIRTS[(k * 3 + i) % SHIRTS.length]!,
        hair: HAIRS[(k + i) % 4],
        arms: 'up',
        k: 0.95,
      });
    });
  folk(m, guests);
  return coloured(aloft(m), FAIR);
}

/**
 * What the player holds on to as they see it, in metres about the eye (x right, y up, −z ahead): a handle under both hands
 * (`Hands`), on a post that comes up from between their knees, with a bell on it that nobody can resist.
 */
export function handleShape(): Coloured {
  const m = new Maker(true);
  const [y, z] = [-0.5, -0.87];
  m.part('handle_post', 'trim', (t) => rod(t, [0, -1.25, -0.42], [0, y, z], 0.042, 8, 0.034));
  m.part('handle', 'accent', (t) => {
    rod(t, [-0.36, y, z], [0.36, y, z], 0.03, 8);
    for (const s of [-1, 1]) ball(t, [s * 0.37, y, z], 0.05, 8);
  });
  m.part('handle_bell', 'sign', (t) => ball(t, [0, y + 0.045, z], 0.055, 8, 0.045));
  return coloured(aloft(m), FAIR);
}
