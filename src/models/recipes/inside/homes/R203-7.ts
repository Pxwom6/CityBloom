import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, cloth, disc, flat, lit, matt, rope, satin, shiny } from './_tower';

/** Shuffleboard, down the hall: a triangle of numbers nobody has written in yet, and a puck that very nearly stays on. */
export const court = piece({
  id: 'in_r203_7_court',
  name: 'Shuffleboard',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How long', 5.6, 3, 8, 0.1), skin: skin('navy') },
  build(o, m) {
    // (It runs along x: they push from the right.)
    const l = o.l / 2;
    m.part(
      o.skin,
      (t) =>
        facing(
          t,
          [v(-l, 0.008, -0.62), v(l, 0.008, -0.62), v(l, 0.008, 0.62), v(-l, 0.008, 0.62)],
          [0, 1, 0],
        ),
      flat,
    );
    const line = (t: number[], x0: number, z0: number, x1: number, z1: number, w = 0.03) => {
      const [dx, dz] = [x1 - x0, z1 - z0];
      const k = w / 2 / Math.sqrt(dx * dx + dz * dz);
      facing(
        t,
        [
          v(x0 - dz * k, 0.013, z0 + dx * k),
          v(x1 - dz * k, 0.013, z1 + dx * k),
          v(x1 + dz * k, 0.013, z1 - dx * k),
          v(x0 + dz * k, 0.013, z0 - dx * k),
        ],
        [0, 1, 0],
      );
    };
    const [tip, foot, H] = [l - 0.15, l - 2.0, 0.5];
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          line(t, -l + 0.06, s * 0.56, l - 0.06, s * 0.56);
          line(t, s * (l - 0.06), -0.56, s * (l - 0.06), 0.56);
          line(t, foot, s * H, tip, 0);
        }
        line(t, foot, -H, foot, H);
        line(t, foot + 0.6, -H * 0.68, foot + 0.6, H * 0.68);
        line(t, foot + 1.2, -H * 0.35, foot + 1.2, H * 0.35);
        line(t, foot, 0, foot + 1.2, 0);
        line(t, -l + 1.0, -0.56, -l + 1.0, 0.56);
      },
      flat,
    );
    // Dots for points: one to four, and an unhappy face for the row at the back.
    m.part(
      'sunflower',
      (t) => {
        for (const [x, z, n] of [
          [foot + 0.3, 0.2, 2],
          [foot + 0.3, -0.2, 3],
          [foot + 0.88, 0.12, 4],
          [foot + 0.88, -0.12, 1],
          [foot + 1.42, 0, 5],
        ] as const)
          for (let i = 0; i < n; i++)
            disc(
              t,
              x + cos(i * (6.2832 / n)) * (n > 1 ? 0.062 : 0),
              0.014,
              z + sin(i * (6.2832 / n)) * (n > 1 ? 0.062 : 0),
              0.028,
              7,
            );
      },
      flat,
    );
    const puck = (c: string, x: number, z: number) =>
      m.part(
        c,
        (t) => {
          drum(t, x, z, 0.015, 0.075, 0.14, 16, 0.02);
          hoop(t, x, 0.078, z, 0.075, 0.012, 12, 4);
        },
        shiny,
      );
    puck('sunflower', foot + 0.95, 0.05);
    puck('tomato', foot + 0.25, -0.26);
    puck('sunflower', foot - 0.45, 0.33);
    m.toy(
      {
        name: 'shuffleboard',
        sound: 'swish',
        says: [
          'Four points! No. Three. No.',
          'It went under the fridge. That’s ten.',
          'The floor’s level. It’s the ship that leans.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [l * 2 - 2.1, 0, -0.12] }, () => puck('tomato', -l + 0.6, 0));
        // The stick that sends it.
        m.move({ k: 'open', way: [1.0, 0, 0] }, () => {
          m.part('birch', (t) => pipe(t, [v(-l + 0.36, 0.09, 0), v(-l - 0.75, 0.6, -0.05)], 0.02, 6), {
            gloss: 0.4,
          });
          m.part(
            'lagoon',
            (t) =>
              pipe(t, [v(-l + 0.42, 0.05, -0.13), v(-l + 0.34, 0.05, 0), v(-l + 0.42, 0.05, 0.13)], 0.028, 6),
            satin,
          );
        });
      },
    );
  },
});

/** A deck chair with a rug on it and somebody's book, in a wind there isn't. */
export const lounger = piece({
  id: 'in_r203_7_lounger',
  name: 'Deck chair with a rug',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('larch'), rug: skin('tomato', 'Rug') },
  build(o, m) {
    m.solid(-0.34, 0.34, -0.8, 0.62, 0.45);
    // (Its feet to the front.)
    const seat = (t: number[], z0: number, y0: number, z1: number, y1: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1);
        const [z, y] = [z0 + (z1 - z0) * k, y0 + (y1 - y0) * k];
        soft(t, -0.29, 0.29, y - 0.015, y + 0.015, z - 0.035, z + 0.035, 0.008);
      }
    };
    m.part(
      o.skin,
      (t) => {
        seat(t, -0.8, 0.3, -0.3, 0.42, 6);
        seat(t, -0.24, 0.42, 0.18, 0.34, 5);
        seat(t, 0.24, 0.4, 0.66, 1.06, 8);
        for (const s of [-1, 1]) {
          pipe(
            t,
            [
              v(s * 0.31, 0.28, -0.84),
              v(s * 0.31, 0.42, -0.28),
              v(s * 0.31, 0.32, 0.2),
              v(s * 0.31, 1.1, 0.7),
            ],
            0.026,
            6,
          );
          pipe(t, [v(s * 0.31, 0, -0.62), v(s * 0.31, 0.34, -0.56)], 0.026, 6);
          pipe(
            t,
            [v(s * 0.31, 0, 0.6), v(s * 0.31, 0.6, 0.02), v(s * 0.31, 0.6, -0.3), v(s * 0.31, 0, -0.1)],
            0.026,
            6,
          );
          soft(t, s * 0.32 - 0.05, s * 0.32 + 0.05, 0.6, 0.635, -0.36, 0.2, 0.015);
        }
      },
      { gloss: 0.4 },
    );
    // The rug: checked, over the knees.
    const at = (x: number, k: number): V3 => {
      const z = -0.78 + k * 0.72;
      return [x * 0.36, (k < 0.7 ? 0.36 + k * 0.13 : 0.45) + (Math.abs(x) > 0.9 ? -0.2 : 0.02), z];
    };
    const xs = [-1.05, -0.88, -0.45, 0, 0.45, 0.88, 1.05];
    for (const q of [0, 1])
      m.part(
        q ? 'cream' : o.rug,
        (t) => {
          for (let i = 0; i < xs.length - 1; i++)
            for (let k = 0; k < 6; k++)
              if ((i + k) % 2 === q)
                cloth(t, [
                  [at(xs[i]!, k / 6), at(xs[i + 1]!, k / 6)],
                  [at(xs[i]!, (k + 1) / 6), at(xs[i + 1]!, (k + 1) / 6)],
                ]);
        },
        matt,
      );
    m.part('trim', (t) => soft(t, -0.22, 0.22, 0.86, 1.02, 0.48, 0.68, 0.05), matt);
    m.place([0, 0.44, 0.02], 'rest', 'sit');
  },
});

/** A fridge with a porthole, and the sea in it: they have it delivered. */
export const fridge = piece({
  id: 'in_r203_7_fridge',
  name: 'Fridge with a porthole',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.42, 0.42, 0.04, 1.75, -0.62, 0, 0.12);
      },
      shiny,
    );
    m.part('ink', (t) => box(t, -0.38, 0.38, 0, 0.05, -0.56, -0.04), matt);
    m.part(
      'chrome',
      (t) => {
        pipe(
          t,
          [v(-0.33, 0.85, -0.65), v(-0.33, 0.85, -0.7), v(-0.33, 0.45, -0.7), v(-0.33, 0.45, -0.65)],
          0.02,
          6,
        );
      },
      shiny,
    );
    m.at({ at: [0.02, 1.16, -0.62] }, () => {
      m.part(
        'brass',
        (t) => {
          pipe(
            t,
            Array.from({ length: 25 }, (_, i) => v(cos(i * 0.2618) * 0.27, sin(i * 0.2618) * 0.27, -0.02)),
            0.045,
            7,
          );
          around(8, (c, s) => ball(t, c * 0.27, s * 0.27, -0.065, 0.017, 1, 6, 3));
        },
        shiny,
      );
      m.toy(
        {
          name: 'porthole',
          on: true,
          sound: 'bubbles',
          says: [
            'Fish fingers. They wave.',
            'Shut the fridge: the tide’s going out.',
            'The milk’s behind the reef.',
          ],
        },
        () => {
          m.part(
            'pool',
            (t) => {
              facing(
                t,
                Array.from({ length: 20 }, (_, i) =>
                  v(cos(i * 0.31416) * 0.25, sin(i * 0.31416) * 0.25, -0.012),
                ),
                [0, 0, -1],
              );
            },
            { glow: 0.45, casts: false },
          );
          m.part(
            'sunflower',
            (t) => {
              const ring: V3[] = [];
              for (let i = 0; i <= 8; i++) {
                const a = 3.5 + i * 0.285;
                ring.push(v(cos(a) * 0.25, sin(a) * 0.25, -0.016));
              }
              facing(t, ring, [0, 0, -1]);
            },
            flat,
          );
          m.move({ k: 'ride', way: [-0.42, 0, 0], every: 5, phase: 0.2 }, () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.4 }, () => {
              m.part(
                'tomato',
                (t) => {
                  ball(t, 0.21, 0.02, -0.04, 0.062, 0.75, 10, 6);
                  board(t, [p(0.27, 0.02), p(0.35, 0.085), p(0.35, -0.045)], -0.05, 0.02);
                },
                shiny,
              );
              m.part('snow', (t) => ball(t, 0.175, 0.035, -0.09, 0.018, 1, 6, 4), shiny);
            }),
          );
          for (let i = 0; i < 3; i++)
            m.move({ k: 'ride', way: [0, 0.3, 0], every: 2.6, phase: i / 3 }, () =>
              m.part(
                'snow',
                (t) => ball(t, -0.1 + i * 0.09, -0.16, -0.03, 0.016 + i * 0.004, 1, 6, 4),
                shiny,
              ),
            );
          m.lamp([0, 0, -0.4], 'pool', 0.7, 2.6);
        },
      );
    });
  },
});

/** The hedge along the rail, cut into waves by somebody who misses them; and on the crest, the lookout. */
export const waves = piece({
  id: 'in_r203_7_waves',
  name: 'Hedge cut into waves',
  shelf: 'show',
  zero: 'back',
  params: { l: size('How long', 4.2, 1.5, 8, 0.1), cat: skin('white', 'Lookout') },
  build(o, m) {
    const l = o.l / 2;
    m.part('trim', (t) => soft(t, -l, l, 0, 0.34, -0.5, -0.02, 0.05), satin);
    m.part('navy', (t) => soft(t, -l + 0.03, l - 0.03, 0.12, 0.18, -0.515, -0.48, 0.01), satin);
    // A row of breakers: each a hump that curls over at the top (towards the right of the picture).
    const n = Math.max(2, Math.round(o.l / 0.95));
    const w = (o.l - 0.12) / n;
    for (const [c, z0, z1, k] of [
      ['leaf-', -0.24, -0.06, 1.12],
      ['leaf', -0.46, -0.22, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++) {
            const x = l - 0.06 - (i + 0.5) * w;
            const half = w / 2;
            board(
              t,
              [
                p(x + half, 0.3),
                p(x + half, 0.44),
                p(x + half * 0.62, 0.52 * k),
                p(x + half * 0.28, 0.74 * k),
                p(x - half * 0.1, 0.93 * k),
                p(x - half * 0.52, 0.96 * k),
                p(x - half * 0.9, 0.82 * k),
                p(x - half * 0.98, 0.64 * k),
                p(x - half * 0.78, 0.72 * k),
                p(x - half * 0.5, 0.74 * k),
                p(x - half * 0.34, 0.62 * k),
                p(x - half * 0.42, 0.5),
                p(x - half, 0.42),
                p(x - half, 0.3),
              ],
              z0,
              z1 - z0,
            );
          }
        },
        matt,
      );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = l - 0.06 - (i + 0.5) * w;
          for (const [dx, y, r] of [
            [-0.44, 0.96, 0.045],
            [-0.7, 0.92, 0.05],
            [-0.9, 0.82, 0.045],
            [-0.97, 0.7, 0.035],
          ] as const)
            ball(t, x + dx * (w / 2), y, -0.34, r, 1, 6, 4);
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'lookout',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: [
          'Land! (It’s the carpet.)',
          'Nothing to report. Nothing to report. Fish!',
          'He has been at sea since lunch.',
        ],
      },
      () => {
        const x = l - 0.06 - 1.5 * w - w * 0.22;
        m.move({ k: 'swing', axis: [0, 1, 0], at: [x, 0, -0.34], by: 0.7, every: 1.3 }, () =>
          m.at({ at: [x, 0.92, -0.32], scale: 1.25 }, () => {
            catSitting(m, o.cat);
            m.part(
              'navy',
              (t) => {
                drum(t, 0, -0.02, 0.37, 0.42, 0.085, 12, 0.02);
                box(t, -0.06, 0.06, 0.365, 0.38, -0.14, -0.08);
              },
              satin,
            );
            m.part(
              'brass',
              (t) =>
                pipe(
                  t,
                  [v(0.02, 0.27, -0.1), v(0.03, 0.29, -0.24), v(0.035, 0.3, -0.36)],
                  [0.022, 0.03, 0.036],
                  8,
                ),
              shiny,
            );
          }),
        );
      },
    );
  },
});

/** Portlights: a row of round lamps, as on a ship's side at night. */
export const ports = piece({
  id: 'in_r203_7_ports',
  name: 'Row of round lamps',
  shelf: 'lights',
  zero: 'wall',
  params: { n: count('How many', 4, 1, 8), gap: size('How far apart', 0.75, 0.4, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'portlights',
        sound: 'click',
        dusk: true,
        says: ['Lit from stem to stern. It’s a short ship.', 'You can see us from the bakery.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = ((o.n - 1) / 2 - i) * o.gap;
          m.part(
            'brass',
            (t) =>
              pipe(
                t,
                Array.from({ length: 19 }, (_, k) =>
                  v(x + cos(k * 0.349) * 0.16, sin(k * 0.349) * 0.16, -0.03),
                ),
                0.032,
                6,
              ),
            shiny,
          );
          m.part(
            'bulb',
            (t) =>
              facing(
                t,
                Array.from({ length: 16 }, (_, k) =>
                  v(x + cos(k * 0.3927) * 0.15, sin(k * 0.3927) * 0.15, -0.02),
                ),
                [0, 0, -1],
              ),
            lit,
          );
        }
        m.lamp([((o.n - 1) / 4) * o.gap, 0, -0.35], 'bulb', 0.9, 4);
        if (o.n > 2) m.lamp([-((o.n - 1) / 4) * o.gap, 0, -0.35], 'bulb', 0.9, 4);
      },
    );
  },
});

/** The bunk of a cabin that never sails: a rounded box in the wall, a drawer under it, a rail for the big waves. */
export const berth = piece({
  id: 'in_r203_7_berth',
  name: 'Liner’s berth',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('navy', 'Quilt') },
  build(o, m) {
    // (Along the wall: its head to the left.)
    const [W, D] = [2.2, 1.45];
    m.solid(-W / 2, W / 2, -D, 0, 0.7);
    m.part(
      'snow',
      (t) => {
        soft(t, -W / 2, W / 2, 0, 0.46, -D, 0, 0.14);
      },
      satin,
    );
    m.part(
      'navy',
      (t) => {
        soft(t, -W / 2 + 0.06, W / 2 - 0.06, 0.33, 0.38, -D - 0.012, -D + 0.05, 0.01);
      },
      satin,
    );
    m.part(
      'larch',
      (t) => {
        for (const x of [-0.5, 0.5]) soft(t, x - 0.42, x + 0.42, 0.06, 0.28, -D - 0.02, -D + 0.02, 0.02);
      },
      { gloss: 0.5 },
    );
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.5, 0.5]) hoop2(t, x, 0.17, -D - 0.035, 0.05, 0.012);
      },
      shiny,
    );
    m.at({ at: [W / 2 - 0.1, 0, -D / 2], deg: -90 }, () =>
      m.at({ deg: 180 }, () => bedding(m, D - 0.16, W - 0.2, 0.42, o.quilt, { kind: 'stripes', c2: 'snow' })),
    );
    // Two rails, in case.
    m.part(
      'brass',
      (t) => {
        pipe(
          t,
          bend([-0.62, 0.45, -D + 0.06], [-0.62, 0.86, -D + 0.06], [-0.3, 0.84, -D + 0.06], 4).concat(
            [v(0.1, 0.84, -D + 0.06)],
            bend([0.1, 0.84, -D + 0.06], [0.36, 0.86, -D + 0.06], [0.36, 0.45, -D + 0.06], 4),
          ),
          0.022,
          6,
        );
      },
      shiny,
    );
    // A lifebelt on the wall over it. It has been used for quoits.
    for (const q of [0, 1])
      m.part(
        q ? 'tomato' : 'snow',
        (t) => {
          for (let i = q; i < 8; i += 2)
            pipe(
              t,
              Array.from({ length: 5 }, (_, k) => {
                const a = ((i + k / 4) / 8) * 6.28319;
                return v(cos(a) * 0.3, 1.35 + sin(a) * 0.3, -0.09);
              }),
              0.085,
              8,
            );
        },
        satin,
      );
    rope(
      m,
      Array.from({ length: 17 }, (_, i) =>
        v(
          cos((i / 16) * 6.28319) * (0.4 + 0.035 * (i % 4 ? 0 : -1)),
          1.35 + sin((i / 16) * 6.28319) * (0.4 - 0.035 * (i % 4 ? 0 : 1)),
          -0.09,
        ),
      ),
      'linen',
      0.014,
    );
  },
});
const hoop2 = (t: number[], x: number, y: number, z: number, R: number, r: number) =>
  pipe(
    t,
    Array.from({ length: 11 }, (_, i) =>
      v(x + cos((i / 10) * 6.28319) * R, y + sin((i / 10) * 6.28319) * R, z),
    ),
    r,
    5,
  );

/** The whole ship leans a little, and the drinks trolley knows. */
export const trolley = piece({
  id: 'in_r203_7_trolley',
  name: 'Trolley that rolls',
  shelf: 'tables',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('brass') },
  build(o, m) {
    m.toy(
      {
        name: 'trolley',
        on: true,
        sound: 'clunk',
        says: [
          'That’s only the swell.',
          'It comes to you. Then it goes.',
          'We’re moored to a street. Tell the trolley.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-0.5, 0, 0], every: 6 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (const x of [-0.28, 0.28])
                for (const z of [-0.18, 0.18]) pipe(t, [v(x, 0.07, z), v(x, 0.78, z)], 0.018, 6);
              pipe(t, bend([0.28, 0.78, -0.18], [0.42, 0.86, 0], [0.28, 0.78, 0.18], 5), 0.018, 5);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const y of [0.26, 0.66]) soft(t, -0.32, 0.32, y, y + 0.035, -0.22, 0.22, 0.015);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const x of [-0.28, 0.28])
                for (const z of [-0.18, 0.18])
                  pipe(t, [v(x, 0.05, z - 0.015), v(x, 0.05, z + 0.015)], 0.05, 9);
            },
            satin,
          );
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0, 0.695), p(0.035, 0.695), p(0.05, 0.86), p(0, 0.85)], 9, -0.18, 0.02);
              lathe(t, [p(0, 0.295), p(0.1, 0.295), p(0.12, 0.4), p(0, 0.4)], 11, 0.1, 0);
            },
            shiny,
          );
          m.part(
            'lemon',
            (t) => {
              lathe(
                t,
                [p(0, 0.695), p(0.06, 0.695), p(0.07, 0.88), p(0.045, 0.94), p(0.045, 1), p(0, 1)],
                10,
                0.05,
                0.03,
              );
            },
            shiny,
          );
          m.part(
            'ice',
            (t) => {
              for (const [x, z] of [
                [0.2, -0.1],
                [0.22, 0.09],
                [-0.06, -0.12],
              ] as const)
                lathe(t, [p(0, 0.7), p(0.03, 0.7), p(0.04, 0.8), p(0.032, 0.8), p(0, 0.72)], 8, x, z);
            },
            { clear: true, gloss: 1 },
          );
        }),
    );
  },
});

/** Rounded terraces: a cabin on a liner that never sails, and has never been late. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203-7',
  name: 'Rounded terraces',
  w: 9.4,
  d: 6.4,
  h: 3.2,
  shape: 'cut',
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'cream',
    wall2: 'navy',
    floor: 'larch',
    floor2: 'birch',
    trim: 'snow',
    wood: 'oak',
    one: 'navy',
    two: 'tomato',
    three: 'lagoon',
  },
  openings: [
    { kind: 'door', wall: 0, along: -1.2, w: 1.1, h: 2.2, top: 'round', c: 'navy' },
    { kind: 'window', wall: 0, along: 1.6, w: 1.7, h: 1.2 },
    {
      kind: 'window',
      wall: 3,
      along: 1.5,
      w: 0.85,
      h: 0.85,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 3,
      along: 0.25,
      w: 0.85,
      h: 0.85,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 3,
      along: -1.0,
      w: 0.85,
      h: 0.85,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    { kind: 'window', wall: 4, along: 0, w: 0.85, h: 0.85, up: 1.45, top: 'round', bars: 'none', c: 'brass' },
    {
      kind: 'window',
      wall: 5,
      along: 0.3,
      w: 0.85,
      h: 0.85,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
  ],
  pieces: [
    { p: 'in_r203_7_waves', wall: [3, 0.45], o: { l: 4.0 } },
    { p: 'in_r203_7_court', at: [0.2, 0, -0.1], o: { l: 5.6 } },
    { p: 'in_r203_7_lounger', at: [1.55, 0, 1.45], deg: 8 },
    { p: 'in_r203_7_lounger', at: [0.55, 0, 1.45], deg: 4, o: { rug: 'lagoon' } },
    { p: 'in_r203_7_trolley', at: [-0.3, 0, 1.45] },
    { p: 'in_r203_7_berth', wall: [2, 0] },
    { p: 'in_r203_7_fridge', wall: [5, 1.0] },
    { p: 'in_counter', wall: [5, -0.35], o: { w: 1.7, skin: 'two', has: 'both' } },
    { p: 'in_r203_7_ports', wall: [3, 0.25, 2.65], o: { n: 5, gap: 0.9 } },
    { p: 'in_flag', wall: [1, 0, 2.6], o: { w: 3, kind: 'bunting' } },
    { nook: 'table', at: [2.6, 0, -1.8] },
    { p: 'in_pendant', at: [2.6, 0, -1.8], o: { kind: 'ball', drop: 1.2, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: [1, 0.35] },
    { nook: 'small', wall: [1, 1.55] },
    { nook: 'fond', at: [-2.9, 0, -2.15], deg: -80 },
    { p: 'in_doormat', at: [-1.2, 0, -2.8] },
    { nook: 'two', at: [0.35, 0, -1.35] },
  ],
};
export default room;
