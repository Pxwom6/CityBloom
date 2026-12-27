import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, sin } from '../../maths';
import { fine, hoop } from '../drawing';
import { box, cap, lathe, ngon, prismX, prismZ, type P2, type Tris, type V3 } from '../geometry';
import { pick, piece, size, yes, type Maker } from '../piece';

/**
 * The 8:14, once it has been dug up (docs/plans/the-dig.md): the roof of a tram for a house to wear, wheels for its walls,
 * and a stop whose clock has never got past 8:13.
 */

const ROOFS = ['trim', 'roof', 'awning', 'accent', 'metal', 'sign', 'wood'] as const;
const COLOUR = ['accent', 'awning', 'sign', 'metal', 'door', 'wood', 'trim'] as const;

const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);
const disc = (n: number, r: number, x: number, y: number): P2[] =>
  ngon(n, r).map(([a, b]): P2 => [x + a, y + b]);

/** Figures of three by five: the strokes of those there are in the time it is late for. */
const FIGURES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  '8': [[0, 0, 1, 5], [2, 0, 3, 5], [1, 0, 2, 1], [1, 2, 2, 3], [1, 4, 2, 5]],
  ':': [[1, 1, 2, 2], [1, 3, 2, 4]],
  '1': [[1, 0, 2, 5], [0, 3, 1, 4]],
  '4': [[2, 0, 3, 5], [0, 2, 2, 3], [0, 3, 1, 5]],
}; // prettier-ignore
/** The time, on a face that looks at the road: read from +x to −x, as whoever comes up the road has it. */
function time(t: Tris, y: number, z: number, h: number): void {
  const u = h / 5;
  const text = '8:14';
  const wide = (c: string) => (c === ':' ? 2.6 : 4) * u;
  let x = ([...text].reduce((n, c) => n + wide(c), 0) - u) / 2;
  for (const c of text) {
    const from = c === ':' ? x + u * 0.7 : x;
    for (const [a, b, c1, d] of FIGURES[c]!)
      cap(t, [[from - a * u, b], [from - c1 * u, b], [from - c1 * u, d], [from - a * u, d]].map(([p, q]): V3 => [p!, y + (q! - 2.5) * u, z]), [0, 0, -1]); // prettier-ignore
    x -= wide(c);
  }
}

/** Two tiers, a row of small panes between them, a lamp at either end, and a pole that has let go of its wire. */
export const digTramRoof = piece({
  id: 'dig_tram_roof',
  name: 'Tram roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    l: size('Length', 14, 4, 44),
    w: size('Width', 6, 2, 16),
    h: size('Height', 2.5, 1, 6),
    lamps: size('Lamps', 1, 0, 3),
    board: yes('Says when it goes', true),
    pole: yes('Pole', true),
    skin: pick('Colour', ROOFS, 'trim'),
    side: pick('Between the tiers', COLOUR, 'accent'),
    lamp: pick('Lamps’ colour', COLOUR, 'sign'),
  },
  build(o, m) {
    const { l, w, h } = o;
    const [x, z] = [l / 2 + Math.min(0.6, l * 0.03), w / 2 + Math.min(0.5, w * 0.06)];
    const [a, b] = [w * 0.3, h * 0.42];
    // (On a roof wider than it is long the upper tier is still there, and its lamps fit on it.)
    const up = Math.max(l * 0.3, l / 2 - w * 0.16);
    m.part('roof', o.skin, (t) => {
      prismX(t, [[-z, 0], [-z, h * 0.12], [-a, b], [a, b], [z, h * 0.12], [z, 0]], -x, x); // prettier-ignore
      prismX(t, [[-a - w * 0.05, h * 0.78], [-a * 0.6, h], [a * 0.6, h], [a + w * 0.05, h * 0.78]], -up - 0.2, up + 0.2); // prettier-ignore
    });
    m.part('wall_alt', o.side, (t) => box(t, -up, up, b, h * 0.78, -a, a, ['y-', 'y+']));
    near(m, () => {
      m.stay(() =>
        m.part('window_band', 'glass', (t) => {
          const n = Math.max(3, Math.round((up * 2) / 2.4));
          for (let k = 0; k < n; k++) {
            const [p, q] = [-up + ((k + 0.12) / n) * up * 2, -up + ((k + 0.88) / n) * up * 2];
            for (const s of [-1, 1])
              cap(t, [[p, b + h * 0.08], [q, b + h * 0.08], [q, h * 0.72], [p, h * 0.72]].map(([u, y]): V3 => [u!, y!, s * (a + 0.05)]), [0, 0, s]); // prettier-ignore
          }
        }),
      );
      if (o.board) {
        const [bw, bh] = [Math.min(l * 0.3, h * 2.6), h * 0.62];
        m.part('board', 'door', (t) => box(t, -bw / 2, bw / 2, -h * 0.1, bh, -z - 0.3, -z));
        // (Four figures are 2.7 times as wide as they are high.)
        m.stay(() =>
          m.part('time', 'trim', (t) => time(t, bh * 0.44, -z - 0.33, Math.min(bh * 0.66, bw * 0.31))),
        );
      }
      const r = Math.min(o.lamps * 0.55, up * 0.45);
      if (r > 0)
        for (const s of [-1, 1]) {
          const at = s * (up + 0.2 - r);
          m.part('lamp_post', 'metal', (t) => box(t, at - r * 0.2, at + r * 0.2, h * 0.95, h + r * 0.6, -r * 0.2, r * 0.2, ['y-'])); // prettier-ignore
          m.at({ at: [at, h + r * 1.4, 0], turn: s > 0 ? 6 : 2 }, () => {
            m.part('lamp', o.lamp, (t) => prismZ(t, disc(10, r, 0, 0), -r * 0.9, r * 0.7));
            m.stay(() => m.part('lamp_glass', 'glass', (t) => cap(t, disc(10, r * 0.78, 0, 0).map(([p, q]): V3 => [p, q, -r * 0.93]), [0, 0, -1]))); // prettier-ignore
          });
        }
      if (o.pole)
        m.part('pole', 'metal', (t) => {
          // (From the middle of the roof, back and up; a wheel for a wire at the end of it.)
          const [q, e] = [h * 0.045, h * 1.9];
          prismZ(t, [[-l * 0.06, h], [-l * 0.06 + q * 4, h], [l * 0.3 + q, e], [l * 0.3 - q, e + q]], -q, q); // prettier-ignore
          hoop(t, [l * 0.3, e + q * 3], q * 4, q * 2, -q, q, 8);
        });
    });
    afar(m, () => {
      if (o.lamps)
        m.part('lamp', o.lamp, (t) => {
          for (const s of [-1, 1]) box(t, s * up - 0.6, s * up + 0.6, h, h + o.lamps * 1.4, -0.6, 0.6);
        });
    });
  },
});

/** A wheel that stands out of a wall, its foot on the ground. */
export const digWheel = piece({
  id: 'dig_wheel',
  name: 'Tram wheel',
  shelf: 'walls',
  sits: 'wall',
  params: {
    r: size('Radius', 1, 0.5, 5),
    out: size('Stands out', 0.35, 0.1, 1, 0.05),
    skin: pick('Colour', COLOUR, 'metal'),
    hub: pick('Hub', COLOUR, 'sign'),
  },
  build(o, m) {
    const { r, out } = o;
    m.part('wheel', o.skin, (t) => prismZ(t, disc(14, r * 0.98, 0, r), -out, 0));
    fine(m, o.skin, (t) => hoop(t, [0, r], r, r * 0.82, -out - 0.12, -out + 0.02, 14));
    m.part('hub', o.hub, (t) => prismZ(t, disc(8, r * 0.26, 0, r), -out - 0.18, -out, { open: 'end' }));
  },
});

/** A stop: a post, a board that says when, and a clock over it. It is 8:13 there. It always is. */
export const digStop = piece({
  id: 'dig_stop',
  name: 'Tram stop',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 3.5, 2, 12),
    skin: pick('Post', COLOUR, 'accent'),
    rim: pick('Clock’s rim', COLOUR, 'sign'),
    board: pick('Board', COLOUR, 'door'),
  },
  build(o, m) {
    const { h } = o;
    const r = h * 0.15;
    const y = h - r;
    m.part('post', o.skin, (t) => {
      lathe(t, [[0, 0], [h * 0.06, 0], [h * 0.06, h * 0.03], [h * 0.022, h * 0.05], [h * 0.018, y - r * 0.6], [0, y - r * 0.6]], 8); // prettier-ignore
    });
    m.part('board', o.board, (t) => box(t, -h * 0.2, h * 0.2, h * 0.47, h * 0.62, -h * 0.03, h * 0.03));
    m.stay(() => m.part('time', 'trim', (t) => time(t, h * 0.545, -h * 0.035, h * 0.1)));
    m.part('clock_rim', o.rim, (t) => prismZ(t, disc(14, r, 0, y), -h * 0.035, h * 0.035));
    m.stay(() =>
      m.part('clock_face', 'trim', (t) => {
        for (const s of [-1, 1])
          cap(t, disc(14, r * 0.82, 0, y).map(([p, q]): V3 => [p, q, s * h * 0.038]), [0, 0, s]); // prettier-ignore
      }),
    );
    m.stay(() =>
      m.part('clock_hands', 'door', (t) => {
        // (Clockwise is to the right of whoever reads it: on the road's side that is −x.)
        const hand = (turn: number, long: number, thick: number) => {
          const [c, s] = [cos(turn * Math.PI * 2), sin(turn * Math.PI * 2)];
          for (const side of [-1, 1]) {
            const at = (u: number, v: number): V3 => [
              side * (s * u + c * v),
              y + c * u - s * v,
              side * h * 0.042,
            ];
            cap(t, [at(-r * 0.1, -thick), at(-r * 0.1, thick), at(long, thick * 0.6), at(long, -thick * 0.6)], [0, 0, side]); // prettier-ignore
          }
        };
        hand((8 + 13 / 60) / 12, r * 0.45, r * 0.07);
        hand(13 / 60, r * 0.7, r * 0.05);
      }),
    );
  },
});
