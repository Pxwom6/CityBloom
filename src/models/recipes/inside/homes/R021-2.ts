import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  box,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  pipe,
  p,
  rad,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, flat, show, disc, bedding } from './_small';

/** The bridge: three seats, a great many lights, and one button that does anything. It does toast. */
export const bridge = piece({
  id: 'in_r021_2_bridge',
  name: 'Bridge with a button',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Room', 3.55, 2.5, 7, 0.05), arc: size('How far round', 66, 30, 120, 2) },
  build(o, m) {
    const n = 7;
    const [r0, r1] = [o.r - 0.85, o.r - 0.05];
    const seg = o.arc / n;
    for (let i = 0; i < n; i++) {
      const a = -o.arc / 2 + (i + 0.5) * seg;
      m.at({ deg: a }, () => {
        const [w0, w1] = [r0 * rad(seg) * 0.5 + 0.006, r1 * rad(seg) * 0.5 + 0.006];
        // A desk that leans back, its front down to the floor in one curve.
        m.part(
          'snow',
          (t) => {
            const at = (s: number, k: number, y: number) =>
              v(s * (w0 + (w1 - w0) * k), y, r0 + (r1 - r0) * k);
            const line: [number, number][] = [
              [0.24, 0],
              [0.12, 0.3],
              [0, 0.66],
              [0.04, 0.7],
              [0.62, 0.92],
              [0.66, 1.06],
              [1, 1.06],
            ];
            for (let j = 0; j + 1 < line.length; j++) {
              const [[k0, y0], [k1, y1]] = [line[j]!, line[j + 1]!];
              facing(
                t,
                [at(-1, k0, y0), at(1, k0, y0), at(1, k1, y1), at(-1, k1, y1)],
                [0, k1 - k0 + 0.01, -(y1 - y0) - 0.02],
              );
            }
          },
          { gloss: 0.8 },
        );
        m.part(
          'ink',
          (t) => {
            const y = (k: number) => 0.7 + ((k - 0.04) * 0.22) / 0.58;
            const q = (s: number, k: number) =>
              v(s * (w0 + (w1 - w0) * k) * 0.9, y(k) + 0.006, r0 + (r1 - r0) * k);
            facing(t, [q(-1, 0.1), q(1, 0.1), q(1, 0.58), q(-1, 0.58)], [0, 1, -0.3]);
          },
          { gloss: 0.9, casts: false },
        );
        if (i !== 3)
          m.toy(
            {
              name: 'lights',
              on: true,
              sound: 'beep',
              says: ['Bip. Bip. Boop.', 'Nobody knows. They came with it.', 'That one’s the doorbell.'],
            },
            () => {
              for (let j = 0; j < 8; j++) {
                const [x, k] = [(((i * 3 + j * 5) % 7) / 6 - 0.5) * w0 * 1.4, 0.18 + (j % 4) * 0.1];
                const y = 0.7 + ((k - 0.04) * 0.22) / 0.58 + 0.01;
                m.part(
                  ['neonpink', 'neonblue', 'neongreen', 'neonyellow'][(i + j) % 4]!,
                  (t) =>
                    drum(
                      t,
                      x,
                      r0 + (r1 - r0) * k,
                      y - 0.01,
                      y + 0.015,
                      0.024 + ((i + j) % 3) * 0.008,
                      8,
                      0.005,
                    ),
                  { glow: 0.9, casts: false },
                );
              }
            },
          );
        m.solid(-w0, w0, r0 + 0.05, r1, 1);
      });
    }
    // The button. The toast.
    m.at({ at: [0, 0, 0] }, () => {
      const z = r0 + 0.2;
      m.part(
        'sunflower',
        (t) => {
          drum(t, 0, z, 0.74, 0.8, 0.17, 16, 0.02);
        },
        { gloss: 0.7 },
      );
      m.part('steel+', (t) => soft(t, -0.2, 0.2, 1.05, 1.32, r1 - 0.33, r1 - 0.1, 0.05), shiny);
      m.part(
        'ink',
        (t) => {
          for (const q of [-0.055, 0.055])
            box(t, -0.14, 0.14, 1.318, 1.326, r1 - 0.215 + q - 0.02, r1 - 0.215 + q + 0.02);
        },
        flat,
      );
      m.toy(
        {
          name: 'the button',
          kind: 'once',
          secs: 2.6,
          sound: 'pop',
          says: [
            'Toast.',
            'It was going to be “Launch”. We asked them to change it.',
            'Four light years, and still no jam.',
          ],
        },
        () => {
          m.move({ k: 'open', way: [0, -0.035, 0], time: 0.12 }, () =>
            m.part('poppy', (t) => dome(t, 0, 0.79, z, 0.125, 0.085, 16, 4), { gloss: 1, glow: 0.35 }),
          );
          for (const q of [-0.055, 0.055])
            m.move({ k: 'open', way: [q * 0.6, 0.36, 0], time: 0.25 }, () =>
              m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.2, 0], by: 0.12, every: 0.6 }, () => {
                m.part(
                  'bread',
                  (t) =>
                    soft(t, -0.12, 0.12, 1.07, 1.29, r1 - 0.215 + q - 0.017, r1 - 0.215 + q + 0.017, 0.012),
                  { gloss: 0 },
                );
                m.part(
                  'toast',
                  (t) => soft(t, -0.1, 0.1, 1.09, 1.27, r1 - 0.215 + q - 0.02, r1 - 0.215 + q + 0.02, 0.01),
                  { gloss: 0 },
                );
              }),
            );
        },
      );
    });
  },
});

/** A seat for a small captain: an egg on a stalk, open at the front, and it goes round. */
export const egg = piece({
  id: 'in_r021_2_seat',
  name: 'Egg seat',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: {
    skin: skin('one'),
    use: { kind: 'pick', name: 'For', of: ['resting', 'eating'], def: 'resting' },
    s: size('How big', 1, 0.7, 1.3, 0.05),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'steel',
        (t) => lathe(t, [p(0, 0), p(0.26, 0), p(0.24, 0.03), p(0.05, 0.07), p(0.035, 0.3), p(0, 0.3)], 16),
        shiny,
      );
      const shell = (t: Tris, R: number, s: number) => {
        const [rows, cols] = [7, 16];
        const at = (i: number, j: number): V3 => {
          const u = -1.25 + (i / rows) * 2.5;
          // (Open towards −z: wider at the lap than over the head.)
          const gap = 0.62 + (i / rows) * 0.16;
          const a = -Math.PI / 2 + gap + (j / cols) * (2 * Math.PI - gap * 2);
          return v(cos(a) * cos(u) * R, 0.74 + sin(u) * R * 1.13, sin(a) * cos(u) * R);
        };
        for (let i = 0; i < rows; i++)
          for (let j = 0; j < cols; j++) {
            const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
            const c = at(i + 0.5, j + 0.5);
            facing(t, q, [c[0] * s, (c[1] - 0.74) * s, c[2] * s]);
          }
      };
      m.part('snow', (t) => shell(t, 0.47, 1), shiny);
      m.part(
        o.skin,
        (t) => {
          shell(t, 0.42, -1);
          soft(t, -0.27, 0.27, 0.36, 0.47, -0.32, 0.25, 0.05);
          soft(t, -0.24, 0.24, 0.5, 0.95, 0.18, 0.34, 0.07);
        },
        { gloss: 0.1 },
      );
    });
    m.place([0, 0.47 * o.s, -0.04], o.use === 'eating' ? 'eat' : 'rest', 'sit');
  },
});

/** The beam. It is for coming and going by. A cow got in it in March, and nobody likes to turn it off. */
export const beam = piece({
  id: 'in_r021_2_beam',
  name: 'Beam with a cow in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { c: { kind: 'pick', name: 'Light', of: ['neongreen', 'neonblue', 'neonpink'], def: 'neongreen' } },
  build(o, m) {
    m.solidRound(0, 0, 0.75, 0.09);
    const H = m.high - 0.15;
    m.part(
      'steel',
      (t) => {
        lathe(t, [p(0, 0.02), p(0.72, 0.02), p(0.78, 0.04), p(0.74, 0.09), p(0.66, 0.09)], 24);
        lathe(t, [p(0, H + 0.13), p(0.2, H + 0.12), p(0.46, H), p(0.42, H - 0.03), p(0, H - 0.01)], 20);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            bend(
              [cos(i * 2.094 + 1.57) * 0.4, H + 0.02, sin(i * 2.094 + 1.57) * 0.4],
              [cos(i * 2.094 + 1.57) * 0.95, H + 0.1, sin(i * 2.094 + 1.57) * 0.95],
              [cos(i * 2.094 + 1.57) * 1.05, H - 0.5, sin(i * 2.094 + 1.57) * 1.05],
              5,
            ),
            [0.05, 0.045, 0.04, 0.03, 0.02, 0.01],
            6,
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'beam',
        on: true,
        sound: 'hum',
        says: [
          'Moo?',
          'She likes it. She can see the park.',
          'Take me to your dairy.',
          'Up. Down. Up. It’s only the lamp, really.',
        ],
      },
      () => {
        m.part(
          o.c,
          (t) => {
            disc(t, 0, 0.095, 0, 0.64, 24);
            disc(t, 0, H - 0.035, 0, 0.36, 18);
          },
          { glow: 1, casts: false },
        );
        show(m, [0, 0.1, 0], () =>
          m.part(o.c, (t) => lathe(t, [p(0.64, 0.1), p(0.36, H - 0.05)], 24), {
            clear: true,
            glow: 0.35,
            casts: false,
            gloss: 0,
          }),
        );
        for (let i = 0; i < 3; i++)
          m.move({ k: 'ride', way: [0, H - 0.3, 0], every: 3.6, phase: i / 3 }, () =>
            m.part(o.c, (t) => hoop(t, 0, 0.15, 0, 0.5, 0.012, 24, 4), { glow: 1, casts: false }),
          );
        m.lamp([0, 1.2, -0.7], o.c, 1.1, 5);
        m.move({ k: 'bob', way: [0, 0.35, 0], every: 5.5 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.09 }, () =>
            m.at({ at: [0, 0.95, 0], tip: 12 }, () => cow(m)),
          ),
        );
      },
    );
  },
});
function cow(m: RoomMaker): void {
  m.part(
    'snow',
    (t) => {
      pipe(
        t,
        [v(0, 0.3, 0.3), v(0, 0.3, 0.16), v(0, 0.31, -0.14), v(0, 0.33, -0.24)],
        [0.12, 0.17, 0.165, 0.1],
        12,
      );
      ball(t, 0, 0.46, -0.32, 0.105, 1, 10, 6);
      for (const s of [-1, 1])
        for (const z of [-0.12, 0.2])
          pipe(t, [v(s * 0.09, 0.22, z), v(s * 0.13, 0.03, z + (z > 0 ? 0.06 : -0.06))], [0.05, 0.034], 7);
    },
    { gloss: 0.3 },
  );
  m.part(
    'ink',
    (t) => {
      for (const [x, y, z, r] of [
        [0.13, 0.36, 0.08, 0.075],
        [-0.12, 0.34, -0.06, 0.08],
        [0.02, 0.44, 0.17, 0.08],
        [0.1, 0.42, -0.12, 0.05],
        [0.07, 0.52, -0.34, 0.05],
      ] as const)
        ball(t, x, y, z, r, 0.8, 8, 4);
      for (const s of [-1, 1]) {
        for (const z of [-0.12, 0.2])
          pipe(
            t,
            [v(s * 0.128, 0.05, z + (z > 0 ? 0.055 : -0.055)), v(s * 0.135, 0, z + (z > 0 ? 0.07 : -0.07))],
            0.037,
            7,
          );
        ball(t, s * 0.05, 0.49, -0.415, 0.014, 1, 6, 3);
      }
    },
    { gloss: 0.4 },
  );
  m.part(
    'icing',
    (t) => {
      ball(t, 0, 0.42, -0.405, 0.07, 0.75, 9, 5);
      ball(t, 0, 0.16, 0.14, 0.07, 0.7, 8, 4);
      for (const s of [-1, 1]) pipe(t, [v(s * 0.09, 0.51, -0.29), v(s * 0.2, 0.5, -0.27)], [0.025, 0.035], 5);
    },
    { gloss: 0.3 },
  );
  m.part(
    'brass',
    (t) => {
      lathe(t, [p(0.045, 0.27), p(0.035, 0.34), p(0, 0.35)], 8, 0, -0.27);
      for (const s of [-1, 1]) pipe(t, [v(s * 0.05, 0.55, -0.3), v(s * 0.09, 0.63, -0.3)], [0.018, 0.006], 5);
    },
    shiny,
  );
  m.part('snow', (t) => pipe(t, bend([0, 0.36, 0.4], [0.05, 0.5, 0.52], [0.12, 0.34, 0.56], 5), 0.013, 4));
}

/** The hatch in the floor. Whoever has the slippers is in. */
export const hatch = piece({
  id: 'in_r021_2_hatch',
  name: 'Hatch with somebody in',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'steel',
      (t) => {
        hoop(t, 0, 0.025, 0, 0.42, 0.035, 22, 6);
        for (let i = 0; i < 6; i++)
          ball(t, cos(i * 1.047) * 0.42, 0.055, sin(i * 1.047) * 0.42, 0.02, 0.8, 6, 3);
      },
      shiny,
    );
    m.part('ink', (t) => disc(t, 0, 0.012, 0, 0.4, 20), flat);
    m.toy(
      {
        name: 'hatch',
        kind: 'once',
        secs: 3.6,
        sound: 'zap',
        says: ['Zorp.', 'He pays half the rent. In zorps.', 'Has anybody seen some slippers? About so big?'],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.03, 0.4], by: 1.75, time: 0.35 }, () => {
          m.part('steel+', (t) => drum(t, 0, 0, 0.018, 0.05, 0.38, 20, 0.012), shiny);
          m.part(
            'sunflower',
            (t) => {
              for (let i = 0; i < 4; i++) box(t, -0.26, 0.26, 0.05, 0.054, -0.2 + i * 0.13, -0.15 + i * 0.13);
            },
            flat,
          );
        });
        show(m, [0, 0, 0], () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.09, every: 1.1 }, () => {
            m.part(
              'neongreen',
              (t) => {
                lathe(t, [p(0, 0), p(0.15, 0), p(0.13, 0.2), p(0.08, 0.32), p(0, 0.34)], 12);
                ball(t, 0, 0.47, 0, 0.2, 0.86, 13, 7);
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    bend([s * 0.12, 0.22, 0], [s * 0.3, 0.2, -0.05], [s * 0.3, 0.42, -0.06], 4),
                    [0.04, 0.035, 0.03, 0.03, 0.035],
                    6,
                  );
                  pipe(t, bend([s * 0.07, 0.62, 0], [s * 0.09, 0.76, 0], [s * 0.17, 0.8, 0], 4), 0.014, 5);
                }
              },
              { gloss: 0.7 },
            );
            m.part(
              'neonpink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.17, 0.81, 0, 0.036, 1, 7, 4);
              },
              { glow: 0.8 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.085, 0.49, -0.165, 0.05, 1.25, 9, 5);
                pipe(t, bend([-0.05, 0.385, -0.17], [0, 0.35, -0.185], [0.05, 0.385, -0.17], 4), 0.008, 4);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.075, 0.52, -0.208, 0.014, 1, 6, 3);
              },
              shiny,
            );
          }),
        );
      },
    );
    // The slippers. Three of them.
    for (const [i, x] of [-0.13, 0, 0.13].entries())
      m.at({ at: [0.62 + x, 0, -0.18 + (i % 2) * 0.05], deg: (i - 1) * 10 }, () => {
        m.part(
          'neongreen',
          (t) => {
            soft(t, -0.045, 0.045, 0.004, 0.028, -0.09, 0.08, 0.012);
            ball(t, 0, 0.03, -0.05, 0.05, 0.75, 8, 4);
          },
          { gloss: 0.1 },
        );
        m.part('neonpink', (t) => ball(t, 0, 0.068, -0.07, 0.018, 1, 6, 3));
      });
  },
});

/** Beds for the long way home: a capsule, with a lid, a light and a teddy. */
export const pod_ = piece({
  id: 'in_r021_2_pod',
  name: 'Sleeping capsule',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { quilt: skin('one', 'Quilt') },
  build(o, m) {
    const [w, l] = [0.62, 2.1];
    m.solid(-w, w, -l, 0, 0.75);
    m.part(
      'snow',
      (t) => {
        const ring = (k: number, y: number): V3[] =>
          Array.from({ length: 24 }, (_, i) => {
            const a = (i / 24) * 6.28319;
            const [c, s] = [cos(a), sin(a)];
            return v(c * w * k, y, -l / 2 + (s > 0 ? 1 : -1) * (l / 2 - w) + s * w * k);
          });
        const rows = [
          ring(0.7, 0.06),
          ring(0.95, 0.2),
          ring(1, 0.4),
          ring(0.95, 0.54),
          ring(0.84, 0.54),
          ring(0.82, 0.44),
        ];
        for (let j = 0; j + 1 < rows.length; j++)
          for (let i = 0; i < 24; i++) {
            const a = ((i + 0.5) / 24) * 6.28319;
            const out = j < 3 ? 1 : j === 3 ? 0 : -1;
            facing(
              t,
              [rows[j]![i]!, rows[j]![(i + 1) % 24]!, rows[j + 1]![(i + 1) % 24]!, rows[j + 1]![i]!],
              [cos(a) * out, out ? 0.05 : 1, sin(a) * out],
            );
          }
      },
      shiny,
    );
    m.toy(
      {
        name: 'capsule light',
        dusk: true,
        sound: 'beep',
        says: ['Good night, crew.', 'Wake me at Saturn. Or eight.'],
      },
      () => {
        m.part(
          'neonblue',
          (t) => {
            const pts = Array.from({ length: 25 }, (_, i) => {
              const a = (i / 24) * 6.28319;
              return v(
                cos(a) * w * 0.8,
                0.09,
                -l / 2 + (sin(a) > 0 ? 1 : -1) * (l / 2 - w) + sin(a) * w * 0.8,
              );
            });
            pipe(t, pts, 0.03, 5);
          },
          { glow: 1, casts: false },
        );
        m.lamp([0, 0.25, -l - 0.1], 'neonblue', 0.8, 2.6);
      },
    );
    m.at({ at: [0, 0.32, -0.12] }, () =>
      bedding(m, w * 1.5, l - 0.26, 0, o.quilt, { c2: 'snow', kind: 'plain', two: false }),
    );
    m.part(
      'ice',
      (t) => {
        const n = 10;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * Math.PI, ((i + 1) / n) * Math.PI];
          const P = (q: number, z: number) => v(cos(q) * w * 0.9, 0.54 + sin(q) * 0.52, z);
          facing(
            t,
            [P(a, -0.12), P(b, -0.12), P(b, -0.85), P(a, -0.85)],
            [cos((a + b) / 2), sin((a + b) / 2), 0],
          );
        }
      },
      { clear: true, gloss: 1, casts: false },
    );
    m.part(
      'steel',
      (t) => {
        for (const z of [-0.12, -0.85])
          pipe(
            t,
            Array.from({ length: 11 }, (_, i) =>
              v(cos((i / 10) * Math.PI) * w * 0.9, 0.54 + sin((i / 10) * Math.PI) * 0.52, z),
            ),
            0.022,
            5,
          );
      },
      shiny,
    );
  },
});

/** The flying-saucer house: they were only going to stop for directions. */
const room: RoomRecipe = {
  v: 1,
  id: 'R021-2',
  name: 'Flying-saucer house',
  w: 7.4,
  d: 7.4,
  h: 2.9,
  shape: 'round',
  floor: 'concrete',
  paper: 'half',
  dim: 0.25,
  paint: {
    floor: 'dusk',
    floor2: 'dusk',
    wood: 'snow',
    trim: 'steel',
    wall: 'snow',
    wall2: 'chrome',
    metal: 'chrome',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.1, h: 2.1, glass: true, c: 'sunflower' },
    ...[5, 6, 7, 8, 9].map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 1.35,
      h: 0.8,
      up: 1.45,
      bars: 'none' as const,
      c: 'chrome',
    })),
    { kind: 'window', wall: 12, along: 0, w: 0.9, h: 0.9, up: 1.15, top: 'round', bars: 'none', c: 'chrome' },
  ],
  pieces: [
    { p: 'in_r021_2_bridge', at: [0, 0, 0], o: { r: 3.58, arc: 70 } },
    { p: 'in_r021_2_seat', at: [0, 0, 2.05], deg: 180, o: { skin: 'one' } },
    { p: 'in_r021_2_seat', at: [1.2, 0, 1.75], deg: 205, o: { skin: 'two' } },
    { p: 'in_r021_2_seat', at: [-1.2, 0, 1.75], deg: 155, o: { skin: 'three' } },
    { p: 'in_r021_2_beam', at: [-0.55, 0, 0.05] },
    { p: 'in_counter', wall: [11, 0], o: { w: 1.5, skin: 'snow', top: 'steel', has: 'both' } },
    { p: 'in_fridge', wall: [10, 0.1], o: { skin: 'steel', who: 'penguin' } },
    { nook: 'table', at: [1.5, 0, -1.15] },
    { p: 'in_pendant', at: [1.5, 0, -1.15], o: { kind: 'ball', drop: 0.75 } },
    { p: 'in_r021_2_hatch', at: [-0.7, 0, -2.15], deg: 5 },
    { p: 'in_r021_2_pod', wall: [4, 0], o: { quilt: 'one' } },
    { nook: 'bed', wall: [2, 0.1] },
    { nook: 'fond', at: [2.3, 0, 0.55], deg: 60 },
  ],
};
export default room;
