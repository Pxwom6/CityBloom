import { box, lathe } from '../kit/geometry';
import { Crayon, orb, set } from './crayon';
import type { Coloured } from './train';

/**
 * The hen that sits down on whoever held on while a friend had both hands in the air (docs/plans/theme-park.md, "All
 * eight, one after another"). It looks along +x and sits on the ground of its own metres. Pure.
 */

/** Its eyes, from where it sits (m): what looks a player in the face as it leans over their forehead. */
export const HEN_FACE = { x: 0.2, y: 0.33 } as const;

export function henShape(): Coloured {
  const c = new Crayon();
  c.part('snow', (t) => {
    set(t, (q) => orb(q, [0, 0, 0], 0.17, 0.14, 14), [-0.01, 0.13, 0], { k: [1.12, 1, 0.9], z: 0.12 });
    // Its neck, and its head on that.
    set(t, (q) => lathe(q, [[0, -0.02], [0.1, 0], [0.07, 0.09], [0.062, 0.15], [0, 0.16]], 12), [0.1, 0.17, 0], { z: -0.28 }); // prettier-ignore
    orb(t, [0.16, HEN_FACE.y, 0], 0.074, 0.072, 12);
    // Its tail stands up like a fan.
    for (let i = -2; i <= 2; i++)
      set(t, (q) => orb(q, [0, 0.09, 0], 0.036, 0.1, 7), [-0.15, 0.16, 0], { z: 0.62, y: 0, x: i * 0.3 });
  });
  c.part('cream', (t) => {
    // Wings, a little away from its sides.
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0, 0], 0.11, 0.07, 9), [-0.03, 0.15, s * 0.145], { k: [1, 1, 0.34], z: 0.25, y: s * 0.12 }); // prettier-ignore
  });
  c.part('poppy', (t) => {
    // Its comb, and what hangs under its beak.
    for (const [x, y, r] of [
      [0.205, 0.4, 0.026],
      [0.165, 0.416, 0.032],
      [0.122, 0.403, 0.027],
    ] as const)
      set(t, (q) => orb(q, [0, 0, 0], r, r * 1.25, 8), [x, y, 0], { k: [1, 1, 0.5] });
    for (const s of [-1, 1]) orb(t, [0.222, 0.268, s * 0.014], 0.017, 0.03, 7);
  });
  c.part('marigold', (t) => {
    // Its beak, a little open: it is always just about to say something.
    set(t, (q) => lathe(q, [[0, 0], [0.032, 0], [0, 0.075]], 6), [0.222, 0.325, 0], { z: -1.5 }); // prettier-ignore
    set(t, (q) => lathe(q, [[0, 0], [0.022, 0], [0, 0.05]], 6), [0.22, 0.303, 0], { z: -1.95 }); // prettier-ignore
    for (const s of [-1, 1]) {
      set(t, (q) => box(q, -0.012, 0.075, 0, 0.014, -0.014, 0.014), [0.09, 0, s * 0.06], { y: s * -0.12 });
      for (const a of [-0.55, 0.55])
        set(t, (q) => box(q, 0, 0.06, 0, 0.013, -0.01, 0.01), [0.1, 0, s * 0.06], { y: a });
    }
  });
  // Round eyes, wide open, with a light in each: it can't believe what it has got into.
  c.part('coal', (t) => {
    for (const s of [-1, 1]) orb(t, [0.207, 0.345, s * 0.046], 0.021, 0.021, 9);
  });
  c.part('white', (t) => {
    for (const s of [-1, 1]) orb(t, [0.222, 0.354, s * 0.056], 0.007, 0.007, 6);
  });
  return c.done();
}
