// Dev (theme park): lines as somebody's finger draws them, none too neatly, for the pictures of what becomes of them.
import type { P2 } from '../../../src/sim/park/ring';

/** A hand isn't a pair of compasses: it wanders off by a metre or three, and the ends don't quite meet. */
const wobbly = (way: (a: number) => P2): P2[] =>
  Array.from({ length: 80 }, (_, i) => {
    const a = (i / 81) * Math.PI * 2;
    const [x, z] = way(a);
    return [
      x + Math.sin(a * 5 + 1) * 1.6 + Math.sin(a * 11) * 0.7,
      z + Math.cos(a * 7) * 1.4 + Math.sin(a * 13 + 2) * 0.6,
    ];
  });

export const LINES: Record<string, { name: string; line: P2[] }> = {
  egg: { name: 'An egg', line: wobbly((a) => [Math.cos(a) * 62, Math.sin(a) * (36 - Math.cos(a) * 9)]) },
  eight: { name: 'An eight', line: wobbly((a) => [Math.sin(a) * 62, Math.sin(2 * a) * 33]) },
  heart: {
    name: 'A heart',
    line: wobbly((t) => {
      const a = t + 0.5;
      return [
        62 * Math.sin(a) ** 3,
        3.4 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) + 8,
      ];
    }),
  },
  star: {
    name: 'A star',
    line: wobbly((a) => {
      const r = 52 + 15 * Math.cos(5 * a);
      return [Math.sin(a + 0.3) * r, -Math.cos(a + 0.3) * r];
    }),
  },
};
