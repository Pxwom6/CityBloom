import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  board,
  cos,
  dome,
  facing,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  prismZ,
  type V3,
} from '../../../../inside/shapes';
import { books } from '../../../kit/shelves/insideHome';
import { shiny, flat, cloth, bedding } from './_small';

/** Beams on a wall, by the picture's own two ways: along and up. Not one of them is straight, and the house has stood four hundred years. */
export const beams = piece({
  id: 'in_r012_3_beams',
  name: 'Crooked beams',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {
    w: size('Width', 7, 2, 12, 0.1),
    h: size('Height', 2.9, 2, 5, 0.1),
    way: count('Which way they lean', 0, 0, 3),
    skin: skin('walnut'),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part(
      o.skin,
      (t) => {
        const beam = (x0: number, y0: number, x1: number, y1: number, r = 0.085, z = -0.07) => {
          const [dx, dy] = [x1 - x0, y1 - y0];
          const l = Math.sqrt(dx * dx + dy * dy);
          const [nx, ny] = [(-dy / l) * r, (dx / l) * r];
          // (Bent in the middle: it was a tree, and trees have opinions.)
          const [bx, by] = [(x0 + x1) / 2 + nx * 0.7, (y0 + y1) / 2 + ny * 0.7];
          prismZ(
            t,
            [
              p(x0 + nx, y0 + ny),
              p(bx + nx, by + ny),
              p(x1 + nx, y1 + ny),
              p(x1 - nx, y1 - ny),
              p(bx - nx, by - ny),
              p(x0 - nx, y0 - ny),
            ],
            z,
            0,
          );
        };
        beam(-w, h - 0.12, w, h - 0.06, 0.1, -0.1);
        beam(-w, 1.02, w, 0.94, 0.07, -0.06);
        const n = Math.max(2, Math.round(o.w / 1.75));
        for (let i = 0; i <= n; i++) {
          const x = Math.min(w - 0.1, Math.max(-w + 0.1, -w + (i * o.w) / n));
          const q = (((i + o.way) * 7) % 5) - 2;
          beam(x + q * 0.035, 0, Math.min(w - 0.1, Math.max(-w + 0.1, x - q * 0.045)), h, 0.085);
          if (i < n) {
            const s = o.w / n;
            if ((i + o.way) % 2) beam(x + 0.12, 0.05, x + s - 0.12, 0.92, 0.055, -0.05);
            else beam(x + s - 0.1, 0.03, x + 0.14, 0.95, 0.055, -0.05);
          }
        }
      },
      { gloss: 0.15, casts: false },
    );
  },
});

/** A gutter for a marble, from `a` down to `b`, on brackets. */
function gutter(m: RoomMaker, a: V3, b: V3, c: string, out: V3 | null): void {
  m.part(
    c,
    (t) => {
      const d: V3 = [b[0] - a[0], 0, b[2] - a[2]];
      const l = Math.sqrt(d[0] * d[0] + d[2] * d[2]);
      const [nx, nz] = [(-d[2] / l) * 0.075, (d[0] / l) * 0.075];
      for (const s of [-1, 1])
        pipe(
          t,
          [v(a[0] + nx * s, a[1] + 0.03, a[2] + nz * s), v(b[0] + nx * s, b[1] + 0.03, b[2] + nz * s)],
          0.022,
          5,
        );
      facing(
        t,
        [
          v(a[0] + nx, a[1] + 0.01, a[2] + nz),
          v(a[0] - nx, a[1] + 0.01, a[2] - nz),
          v(b[0] - nx, b[1] + 0.01, b[2] - nz),
          v(b[0] + nx, b[1] + 0.01, b[2] + nz),
        ],
        [0, 1, 0],
      );
      facing(
        t,
        [
          v(a[0] + nx, a[1] - 0.01, a[2] + nz),
          v(a[0] - nx, a[1] - 0.01, a[2] - nz),
          v(b[0] - nx, b[1] - 0.01, b[2] - nz),
          v(b[0] + nx, b[1] - 0.01, b[2] + nz),
        ],
        [0, -1, 0],
      );
      if (out)
        for (let i = 0; i < 5; i++) {
          const k = (i + 0.5) / 5;
          const [x, y, z] = [a[0] + d[0] * k, a[1] + (b[1] - a[1]) * k, a[2] + d[2] * k];
          pipe(t, [v(x, y - 0.01, z), v(x + out[0], y - 0.17, z + out[2])], 0.018, 5);
        }
    },
    { gloss: 0.4 },
  );
}

/** Drop a marble anywhere in this house and it goes all the way round. So they put up gutters for it. */
export const marbles = piece({
  id: 'in_r012_3_marbles',
  name: 'Marble run',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 7.4, 4, 14, 0.05), d: size('Depth', 5.6, 4, 12, 0.05) },
  build(o, m) {
    const [x, z] = [o.w / 2 - 0.14, o.d / 2 - 0.14];
    const runs: [V3, V3, string, V3 | null][] = [
      [v(x, 2.12, -z + 0.45), v(x, 1.86, z), 'larch', v(0.13, 0, 0)],
      [v(x, 1.84, z), v(-x, 1.36, z), 'larch', v(0, 0, 0.13)],
      [v(-x, 1.34, z), v(-x, 0.82, -z), 'larch', v(-0.13, 0, 0)],
    ];
    const T = 5;
    const marble = (c: string, a: V3, b: V3, q: number) =>
      m.move({ k: 'ride', way: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], every: T, phase: q }, () =>
        m.part(c, (t) => ball(t, a[0], a[1] + 0.075, a[2], 0.07, 1, 10, 6), shiny),
      );
    for (const r of runs) gutter(m, r[0], r[1], r[2], r[3]);
    // Down off the last one into a gramophone horn, along the floor, and up again by the lift.
    m.part(
      'brass',
      (t) =>
        pipe(t, [v(-x, 0.86, -z), v(-x + 0.02, 0.62, -z), v(-x + 0.05, 0.12, -z)], [0.17, 0.1, 0.09], 12),
      shiny,
    );
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          soft(t, -x + 0.1, x - 0.1, 0, 0.035, -z + s * 0.09 - 0.018, -z + s * 0.09 + 0.018, 0.008);
        for (const s of [-1, 1])
          soft(
            t,
            x - 0.14,
            x + 0.1,
            0,
            2.3,
            -z + 0.12 + s * 0.13 - 0.025,
            -z + 0.12 + s * 0.13 + 0.025,
            0.012,
          );
        soft(t, x - 0.16, x + 0.12, 2.28, 2.36, -z - 0.05, -z + 0.29, 0.02);
      },
      { gloss: 0.4 },
    );
    m.solid(x - 0.16, x + 0.1, -z - 0.05, -z + 0.3, 2.3);
    m.toy(
      {
        name: 'marble run',
        on: true,
        sound: 'slide',
        says: [
          'All the way round, and home in time for tea.',
          'Nobody is pushing it. It’s the floor.',
          'It goes through the chimney. It comes out warmer.',
        ],
      },
      () => {
        const cs = ['lagoon', 'tomato', 'leaf', 'sunflower', 'plum'];
        runs.forEach((r, i) => {
          marble(cs[i]!, r[0], r[1], 0);
          marble(cs[(i + 3) % 5]!, r[0], r[1], 0.5);
        });
        marble(cs[3]!, v(-x + 0.1, 0.0, -z), v(x - 0.1, 0.0, -z), 0);
        marble(cs[1]!, v(-x + 0.1, 0.0, -z), v(x - 0.1, 0.0, -z), 0.5);
        for (const q of [0, 0.25, 0.5, 0.75]) {
          m.move({ k: 'ride', way: [0, 2.05, 0], every: T, phase: q }, () => {
            m.part('tomato', (t) => soft(t, x - 0.12, x + 0.06, 0.03, 0.06, -z + 0.02, -z + 0.22, 0.01), {
              gloss: 0.6,
            });
            m.part(cs[Math.round(q * 4)]!, (t) => ball(t, x - 0.02, 0.13, -z + 0.12, 0.07, 1, 10, 6), shiny);
          });
        }
      },
    );
  },
});

/** A shelf, by the house's idea of level. The books are held by a wedge, and the wedge is held by hope. */
export const shelf_ = piece({
  id: 'in_r012_3_shelf',
  name: 'Sloping shelf',
  shelf: 'storage',
  zero: 'wall',
  params: {
    w: size('Width', 1.6, 0.8, 3, 0.1),
    tip: size('How far out', 9, -15, 15, 1),
    n: count('Shelves', 2, 1, 3),
  },
  build(o, m) {
    const w = o.w / 2;
    for (let i = 0; i < o.n; i++) {
      const s = i % 2 ? -0.6 : 1;
      m.at({ at: [0, i * 0.52, 0], tip: o.tip * s }, () => {
        m.part('wood', (t) => soft(t, -w, w, -0.05, 0, -0.27, -0.01, 0.015), { gloss: 0.3 });
        books(m, -w + 0.22, w - 0.22, 0, -0.04, 0.32, 11 + i * 5);
        m.part(
          'tomato',
          (t) => {
            for (const e of [-1, 1])
              prismZ(t, [p(e * (w - 0.04), 0), p(e * (w - 0.2), 0), p(e * (w - 0.2), 0.2)], -0.22, -0.06);
          },
          { gloss: 0.5 },
        );
      });
    }
  },
});

/** The case leans with the house. The pendulum doesn't, and says so. */
export const clock_ = piece({
  id: 'in_r012_3_clock',
  name: 'Leaning clock',
  shelf: 'fun',
  zero: 'back',
  params: { tip: size('How far it leans', -8, -12, 12, 1), skin: skin('teal') },
  build(o, m) {
    m.at({ at: [0, 0, 0], tip: o.tip }, () => {
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.28, 0.28, 0, 0.5, -0.36, -0.02, 0.025);
          for (const s of [-1, 1]) soft(t, s * 0.17 - 0.05, s * 0.17 + 0.05, 0.48, 1.5, -0.32, -0.04, 0.015);
          soft(t, -0.2, 0.2, 0.48, 1.5, -0.08, -0.04, 0.01);
          soft(t, -0.29, 0.29, 1.46, 2.02, -0.36, -0.02, 0.025);
          prismZ(t, [p(-0.33, 2.0), p(0.33, 2.0), p(0.2, 2.18), p(0, 2.26), p(-0.2, 2.18)], -0.38, -0.02);
        },
        { gloss: 0.5 },
      );
      m.part('cream2', (t) => board(t, round(20, 0.215, 0, 1.74), -0.365, 0.015), { gloss: 0.4 });
      m.part(
        'brass',
        (t) =>
          pipe(
            t,
            Array.from({ length: 21 }, (_, i) =>
              v(cos(i * 0.314) * 0.22, 1.74 + sin(i * 0.314) * 0.22, -0.375),
            ),
            0.016,
            5,
          ),
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 12; i++)
            ball(
              t,
              cos(i * 0.5236) * 0.175,
              1.74 + sin(i * 0.5236) * 0.175,
              -0.378,
              i % 3 ? 0.009 : 0.016,
              1,
              5,
              3,
            );
        },
        flat,
      );
      m.move({ k: 'hand', axis: [0, 0, 1], at: [0, 1.74, 0], of: 'hour' }, () =>
        m.part('ink', (t) => pipe(t, [v(0, 1.74, -0.385), v(0, 1.84, -0.385)], 0.013, 4), flat),
      );
      m.move({ k: 'hand', axis: [0, 0, 1], at: [0, 1.74, 0], of: 'minute' }, () =>
        m.part('tomato', (t) => pipe(t, [v(0, 1.74, -0.392), v(0, 1.9, -0.392)], 0.009, 4), flat),
      );
      // Hung true, which in here looks like showing off.
      m.at({ at: [0, 1.44, -0.2], tip: -o.tip }, () =>
        m.toy(
          {
            name: 'clock',
            on: true,
            sound: 'chime',
            says: [
              'Tick. Bonk. Tick. Bonk.',
              'The pendulum is the only straight thing in the house.',
              'Leaning past four.',
            ],
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.08, every: 1.5 }, () => {
              m.part(
                'brass',
                (t) => {
                  pipe(t, [v(0, 0, 0), v(0, -0.72, 0)], 0.01, 4);
                  board(t, round(16, 0.085, 0, -0.76), -0.015, 0.03, 0.008);
                },
                shiny,
              );
            }),
        ),
      );
    });
    m.solid(-0.35, 0.35, -0.36, 0, 2.2);
  },
});

/** A four-poster, level at last: two books under one foot, four under the next, and the fourth on a tortoise. */
export const poster = piece({
  id: 'in_r012_3_bed',
  name: 'Bed on books',
  shelf: 'beds',
  zero: 'back',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    const [w, l, y] = [0.82, 1.95, 0.42];
    m.part(
      'walnut',
      (t) => {
        soft(t, -w, w, y - 0.1, y + 0.02, -l, -0.02, 0.02);
        soft(t, -w, w, y, y + 0.72, -0.1, -0.02, 0.03);
        for (const s of [-1, 1]) {
          pipe(t, [v(s * w, 0.22, -0.08), v(s * (w - 0.03), 2.25, -0.1)], 0.05, 7);
          pipe(t, [v(s * w, 0.22, -l + 0.05), v(s * (w + 0.03), 1.2, -l + 0.05)], [0.055, 0.045], 7);
          ball(t, s * (w + 0.03), 1.24, -l + 0.05, 0.075, 1, 8, 5);
        }
      },
      { gloss: 0.4 },
    );
    let k = 0;
    for (const [x, z, n] of [
      [-w, -0.1, 2],
      [w, -0.1, 1],
      [-w, -l + 0.05, 4],
    ] as const)
      for (let i = 0; i < n; i++)
        m.part(['tomato', 'teal', 'sunflower', 'plum', 'moss', 'navy', 'coral'][k++ % 7]!, (t) =>
          soft(
            t,
            x - 0.14 + (i % 2) * 0.03,
            x + 0.14,
            (i * 0.22) / n,
            ((i + 1) * 0.22) / n - 0.004,
            z - 0.1,
            z + 0.09 + (i % 2) * 0.02,
            0.01,
          ),
        );
    m.toy(
      {
        name: 'tortoise',
        kind: 'once',
        secs: 4.4,
        sound: 'creak',
        then: [
          ['slide', 0.5],
          ['crash', 2.3],
          ['giggle', 3],
        ],
        says: [
          'He moved. He MOVED!',
          'So that’s where the marbles went.',
          'Don’t get up. Hold on to something.',
        ],
      },
      () => {
        // He takes one step, and everything they ever lost under the bed goes where the house leans.
        m.far(() => {
          const cs = ['lagoon', 'tomato', 'leaf', 'sunflower', 'plum', 'flamingo', 'snow'];
          for (let i = 0; i < 16; i++) {
            const r = 0.09 + ((i * 5) % 7) * 0.014;
            const z = -l + 0.25 + ((i * 7) % 16) * 0.1;
            const far = 5.4 + (i % 3) * 0.2;
            m.passes(
              [far, 0, -0.1 - ((i * 3) % 8) * 0.21],
              () =>
                m.move({ k: 'spin', axis: [0, 0, 1], at: [w - 0.3, r, z], rate: -1.6 }, () => {
                  m.part(cs[i % 7]!, (t) => ball(t, w - 0.3, r, z, r, 1, 9, 6), shiny);
                  m.part('snow', (t) => ball(t, w - 0.3, r + r * 0.62, z, r * 0.5, 0.9, 6, 3), shiny);
                }),
              { after: 0.45 + i * 0.11, lasts: 1.5 + (i % 4) * 0.25 },
            );
          }
        });
        m.at({ at: [w, 0, -l + 0.03] }, () => {
          m.part('moss', (t) => dome(t, 0, 0.045, 0, 0.19, 0.175, 10, 4), { gloss: 0.5, crease: 20 });
          m.move({ k: 'open', way: [0, 0.03, -0.13] }, () => {
            m.part('sage', (t) => {
              ball(t, 0, 0.1, -0.2, 0.062, 0.9, 8, 5);
              pipe(t, [v(0, 0.07, -0.1), v(0, 0.09, -0.2)], 0.04, 6);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.03, 0.12, -0.248, 0.01, 1, 5, 3);
              },
              shiny,
            );
          });
          m.part('sage', (t) => {
            for (const sx of [-1, 1])
              for (const z of [-0.11, 0.1]) ball(t, sx * 0.14, 0.035, z, 0.05, 0.8, 6, 4);
          });
        });
      },
    );
    m.at({ at: [0, y + 0.02, -0.12] }, () =>
      bedding(m, w * 2 - 0.12, l - 0.2, 0, o.quilt, { c2: 'cream2', kind: 'stripes' }),
    );
    m.part(`${o.quilt}-`, (t) => {
      const row = (z: number, dy: number) =>
        Array.from({ length: 7 }, (_, i) =>
          v(-w + 0.02 + (i * (w * 2 - 0.04)) / 6, 2.22 + dy - 0.05 * sin((i / 6) * Math.PI), z),
        );
      cloth(t, [row(-0.06, -0.9), row(-0.075, 0), row(-0.5, 0.03)]);
      cloth(t, [row(-0.5, 0.03), row(-0.52, -0.13)]);
    });
  },
});

/** The timbered house: everything in it was put up level, once. */
const room: RoomRecipe = {
  v: 1,
  id: 'R012-3',
  name: 'Timbered house',
  w: 7.6,
  d: 5.7,
  h: 2.9,
  floor: 'parquet',
  paper: 'plain',
  paint: { floor: 'toast', floor2: 'bread', wood: 'larch', wall: 'cream2' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.25, h: 2.25, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: 1.3, w: 2, h: 1.4, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.05, w: 1.2, h: 1.2, up: 1.05 },
    { kind: 'window', wall: 'back', along: 0.75, w: 1.3, h: 1.35, up: 1.05, bars: 'grid' },
    { kind: 'window', wall: 'right', along: 0.6, w: 1.2, h: 1.2, up: 1.05 },
  ],
  pieces: [
    { p: 'in_r012_3_beams', wall: ['back', 0, 0], o: { w: 7.5, h: 2.9 } },
    { p: 'in_r012_3_beams', wall: ['left', 0, 0], o: { w: 5.6, h: 2.9, way: 1 } },
    { p: 'in_r012_3_marbles', at: [0, 0, 0], o: { w: 7.6, d: 5.7 } },
    { p: 'in_fireplace', wall: ['back', -1.95], o: { bent: true, skin: 'brick', on: 'clock' } },
    { p: 'in_r012_3_clock', wall: ['back', -0.65], o: { tip: -7, skin: 'teal' } },
    { p: 'in_r012_3_shelf', wall: ['back', 2.45, 1.65], o: { w: 1.7, tip: 8, n: 2 } },
    { p: 'in_counter', wall: ['left', -1.05], o: { w: 1.9, skin: 'one', has: 'both' } },
    { p: 'in_armchair', at: [2.55, 0, 0.95], deg: -150, o: { skin: 'two' } },
    { p: 'in_book_pile', at: [3.35, 0, 0.75], o: { n: 9 } },
    { p: 'in_rug', at: [1.7, 0, 1.15], deg: 7, o: { w: 2, d: 1.3, kind: 'stripes', a: 'one', b: 'cream2' } },
    { nook: 'table', at: [1.35, 0, -1.05] },
    { p: 'in_pendant', at: [1.35, 0, -1.05], o: { kind: 'cone', drop: 0.95, skin: 'three' } },
    { p: 'in_r012_3_bed', wall: ['back', 2.45], o: { quilt: 'two' } },
    { nook: 'bed', wall: ['right', 1.1] },
    { p: 'in_picture', wall: ['left', 1.25, 1.35], o: { of: 'boat', w: 0.62, h: 0.48 } },
    { nook: 'fond', at: [-0.5, 0, 0.9] },
    { nook: 'pet', at: [0.95, 0.02, 0.9], deg: 40 },
    { nook: 'two', at: [-1.0, 0, -0.75] },
  ],
};
export default room;
