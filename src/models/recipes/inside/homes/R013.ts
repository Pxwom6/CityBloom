import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  pipe,
  p,
  rad,
  round,
  sin,
  soft,
  v,
  prismY,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, hull, mouse } from './_small';
import { laid, mat } from './_pair';

/** The lamp, at the top of its own small lighthouse, and the stair that winds up to it. */
export const lighthouse = piece({
  id: 'in_r013_lighthouse',
  name: 'Lamp and winding stair',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { up: size('How high', 1.6, 1, 2.2, 0.05) },
  build(o, m) {
    const [R, top] = [0.48, o.up];
    // The tower, in its two colours.
    for (let i = 0; i < 4; i++) {
      const [y0, y1] = [(i * top) / 4, ((i + 1) * top) / 4];
      m.part(
        i % 2 ? 'snow' : 'tomato',
        (t) => lathe(t, [p(R - i * 0.02, y0), p(R - (i + 1) * 0.02, y1)], 20),
        { gloss: 0.5 },
      );
    }
    m.solidRound(0, 0, R, top - 0.05);
    m.part(
      'teal',
      (t) => {
        board(
          t,
          [p(-0.16, 0), p(0.16, 0), p(0.16, 0.36), p(0.11, 0.47), p(0, 0.52), p(-0.11, 0.47), p(-0.16, 0.36)],
          -R - 0.02,
          0.05,
          0.01,
        );
      },
      { gloss: 0.6 },
    );
    m.part('brass', (t) => ball(t, 0.1, 0.24, -R - 0.035, 0.02, 1, 6, 4), shiny);
    // The stair: nine treads, starting by the front and going up round the left of it.
    const n = 9;
    const r = 0.98;
    for (let i = 0; i < n; i++) {
      const a = -62 + i * 27;
      const y = ((i + 1) * top) / n;
      const A = rad(a);
      const pie: P2[] = [];
      for (const [q, k] of [
        [R - 0.06, -1],
        [r, -1],
        [r + 0.03, 0],
        [r, 1],
        [R - 0.06, 1],
      ] as const)
        pie.push(p(cos(A + rad(14.5) * k) * q, sin(A + rad(14.5) * k) * q));
      m.part(i % 2 ? 'larch' : 'larch+', (t) => prismY(t, pie, y - 0.07, y), { gloss: 0.4 });
      m.part('snow', (t) =>
        pipe(
          t,
          [
            v(cos(A) * (r - 0.04), y - 0.02, sin(A) * (r - 0.04)),
            v(cos(A) * (r - 0.04), y + 0.62, sin(A) * (r - 0.04)),
          ],
          0.018,
          5,
        ),
      );
      m.at({ at: [cos(A) * 0.73, 0, sin(A) * 0.73], deg: 90 - a }, () => m.step(-0.24, 0.24, -0.28, 0.28, y));
    }
    m.part(
      'snow',
      (t) =>
        pipe(
          t,
          Array.from({ length: n * 2 - 1 }, (_, i) => {
            const A = rad(-62 + i * 13.5);
            return v(cos(A) * (r - 0.04), ((i / 2 + 1) * top) / n + 0.62, sin(A) * (r - 0.04));
          }),
          0.026,
          6,
        ),
      { gloss: 0.4 },
    );
    // The gallery and the lantern.
    m.part(
      'snow',
      (t) => {
        lathe(
          t,
          [p(0, top - 0.02), p(0.42, top - 0.1), p(0.66, top - 0.02), p(0.66, top + 0.04), p(0, top + 0.04)],
          20,
        );
        for (let i = 0; i < 14; i++) {
          const A = i * 0.4488;
          pipe(
            t,
            [v(cos(A) * 0.62, top + 0.03, sin(A) * 0.62), v(cos(A) * 0.62, top + 0.32, sin(A) * 0.62)],
            0.012,
            4,
          );
        }
        hoop(t, 0, top + 0.33, 0, 0.62, 0.02, 22, 5);
      },
      { gloss: 0.4 },
    );
    m.solidRound(0, 0, 0.6, top + 0.9, top);
    m.part(
      'ink',
      (t) => {
        lathe(
          t,
          [p(0, top + 0.04), p(0.4, top + 0.04), p(0.4, top + 0.16), p(0.36, top + 0.18), p(0, top + 0.18)],
          16,
        );
        for (let i = 0; i < 8; i++)
          pipe(
            t,
            [
              v(cos(i * 0.7854) * 0.38, top + 0.16, sin(i * 0.7854) * 0.38),
              v(cos(i * 0.7854) * 0.38, top + 0.82, sin(i * 0.7854) * 0.38),
            ],
            0.014,
            4,
          );
      },
      { gloss: 0.6 },
    );
    m.part(
      'tomato',
      (t) => {
        lathe(
          t,
          [p(0.47, top + 0.8), p(0.44, top + 0.86), p(0.2, top + 1.1), p(0.05, top + 1.18), p(0, top + 1.18)],
          16,
        );
        lathe(t, [p(0, top + 0.8), p(0.47, top + 0.8)], 16);
        ball(t, 0, top + 1.22, 0, 0.06, 1, 9, 5);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'lamp',
        dusk: true,
        sound: 'hum',
        says: [
          'Two flashes, then a pause. That’s us.',
          'Ships: that way. Moths: also that way.',
          'Mind your eyes.',
        ],
      },
      () => {
        const Y = top + 0.48;
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.11 }, () => {
          m.part(
            'lemon',
            (t) => {
              ball(t, 0, Y, 0, 0.2, 1.25, 14, 8);
            },
            { glow: 1, casts: false },
          );
          m.part(
            'brass',
            (t) => {
              for (const q of [-0.14, 0, 0.14])
                hoop(t, 0, Y + q, 0, 0.215 - Math.abs(q) * 0.35, 0.014, 16, 4);
            },
            shiny,
          );
          // The beams themselves: long cones of light, which are there only when it is lit.
          show(m, [0, Y, 0], () =>
            m.part(
              'neonyellow',
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.24, Y, 0), v(s * 1.9, Y - 0.12, 0)], [0.1, 0.46], 14);
              },
              { clear: true, glow: 0.4, casts: false, gloss: 0 },
            ),
          );
        });
        m.lamp([0, Y, -0.6], 'bulb', 1.5, 7);
      },
    );
  },
});

/** A seal, for whom somebody always finds a ball. */
export const seal = piece({
  id: 'in_r013_seal',
  name: 'Seal with a ball',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 2, 0.05), skin: skin('gunmetal') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.solidRound(0, 0.05, 0.24, 0.7);
      m.toy(
        {
          name: 'seal',
          kind: 'once',
          secs: 3,
          sound: 'honk',
          then: [
            ['boing', 0.5],
            ['boing', 1.25, 3],
            ['boing', 2, 5],
          ],
          says: [
            'Arf! She’s never dropped it. Don’t look at her.',
            'She does birthdays, and the washing-up.',
            '“Arf,” says the seal. That’s “fish, please.”',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.3, every: 0.75 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  bend([0, 0.13, 0.55], [0, 0.1, -0.02], [0, 0.52, -0.06], 6),
                  [0.05, 0.12, 0.17, 0.2, 0.18, 0.14, 0.12],
                  11,
                );
                ball(t, 0, 0.6, -0.09, 0.145, 0.95, 12, 7);
                for (const q of [-1, 1]) {
                  pipe(t, [v(q * 0.14, 0.28, -0.05), v(q * 0.3, 0.06, -0.12)], [0.06, 0.025], 6);
                  pipe(t, [v(0, 0.12, 0.52), v(q * 0.15, 0.1, 0.72)], [0.045, 0.05], 6);
                }
              },
              { gloss: 0.6 },
            );
            m.part('mist', (t) => {
              for (const q of [-1, 1]) ball(t, q * 0.05, 0.57, -0.215, 0.06, 0.8, 8, 5);
            });
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.625, -0.25, 0.032, 0.8, 7, 4);
                for (const q of [-1, 1]) ball(t, q * 0.075, 0.66, -0.2, 0.024, 1.1, 7, 4);
              },
              shiny,
            );
          });
          m.move({ k: 'bob', way: [0, 0.75, 0], every: 0.75 }, () =>
            m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.93, -0.13], rate: 0.7 }, () => {
              m.part('sunflower', (t) => ball(t, 0, 0.93, -0.13, 0.185, 1, 14, 8), shiny);
              m.part('tomato', (t) => hoop(t, 0, 0.93, -0.13, 0.182, 0.022, 16, 5), shiny);
            }),
          );
        },
      );
    }),
});

const ringOf = (r: number, n = 34, wave = 0): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.28319;
    const k = r * (1 + wave * sin(a * 7));
    return p(cos(a) * k, sin(a) * k);
  });

/**
 * The sea that the lighthouse stands in, as far as the carpet, and its two lights: red for one side, green for the other.
 * A ship comes in when it can see both.
 */
export const harbour = piece({
  id: 'in_r013_harbour',
  name: 'Harbour with two lights',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { up: size('How high the lights are', 1.55, 1, 2.2, 0.05), skin: skin('tomato', 'Ship') },
  build(o, m) {
    m.part('snow', (t) => laid(t, ringOf(1.98, 42, 0.012), 0.006), flat);
    m.part('blue', (t) => laid(t, ringOf(1.92, 42, 0.012), 0.009), { ...flat, gloss: 0.8 });
    m.part('pool', (t) => laid(t, ringOf(1.36, 34, 0.03), 0.012), { ...flat, gloss: 0.8 });
    m.part('snow', (t) => laid(t, ringOf(1.18, 34, 0.035), 0.015), flat);
    m.part('stone', (t) => prismY(t, ringOf(1.08, 13, 0.03), 0, 0.06), { crease: 20 });
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 11; i++) {
          const a = i * 0.571;
          const r = 1.5 + (i % 3) * 0.13;
          const at = (q: number, k: number) => p(cos(a + q) * (r + k), sin(a + q) * (r + k));
          laid(t, [at(-0.1, 0), at(0, 0.035), at(0.1, 0), at(0, -0.015)], 0.013);
        }
      },
      flat,
    );
    const lights = ([1, -1] as const).map((s) => {
      const c = s > 0 ? 'poppy' : 'lime';
      return m.toy(
        {
          name: s > 0 ? 'the red light' : 'the green light',
          kind: 'once',
          secs: 9,
          sound: 'click',
          tread: true,
          note: s > 0 ? 0 : 5,
          then: [['horn', 1, 7]],
          says: [
            'Something out there said toot.',
            'Red one side, green the other, and home between them.',
            'One light is a lamp. Two is a harbour.',
            'It’s waiting for the other one. Ships are fussy.',
          ],
        },
        () => {
          mat(m, s * 0.8, -2.42, s > 0 ? 'poppy' : 'green');
          const at = v(s * 0.68, o.up + 0.18, -0.2);
          m.part(
            'ink',
            (t) => {
              drum(t, at[0], at[2], at[1] - 0.16, at[1] - 0.12, 0.1, 10, 0.01);
              drum(t, at[0], at[2], at[1] + 0.12, at[1] + 0.16, 0.11, 10, 0.02);
            },
            { gloss: 0.6 },
          );
          m.part(c, (t) => drum(t, at[0], at[2], at[1] - 0.12, at[1] + 0.12, 0.085, 12, 0.02), {
            glow: 1,
            casts: false,
          });
          m.move({ k: 'swing', axis: [0, 1, 0], at, by: 0.22, every: 3 }, () =>
            show(m, at, () =>
              m.part(
                c,
                (t) =>
                  pipe(
                    t,
                    [
                      v(at[0] + s * 0.06, at[1] - 0.03, at[2] - 0.1),
                      v(at[0] + s * 0.95, at[1] - 0.75, at[2] - 1.9),
                    ],
                    [0.08, 0.42],
                    14,
                  ),
                { clear: true, glow: 0.45, casts: false, gloss: 0 },
              ),
            ),
          );
          m.lamp([s * 1.1, 1.2, -1.4], c, 0.9, 3.4);
        },
      );
    }) as [number, number];
    m.pair(
      lights[0],
      lights[1],
      {
        at: [0, 0.05, -1.55],
        after: 0.6,
        then: [
          ['horn', 0.6],
          ['water', 1],
          ['cheer', 1.4],
          ['horn', 5, 4],
        ],
        says: [
          'She’s seen you both! Here she comes!',
          'The 4 o’clock from the kitchen. All mice ashore.',
          'Once round the lighthouse, and home for tea.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.14 }, () =>
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 1 }, () =>
            m.at({ at: [0, 0.03, -1.58], deg: 90 }, () => {
              hull(m, 1.25, 0.56, 0.36, o.skin, 'snow');
              m.part('larch', (t) => soft(t, -0.2, 0.2, 0.26, 0.3, -0.36, 0.42, 0.01), { gloss: 0.3 });
              m.part(
                'snow',
                (t) => {
                  soft(t, -0.17, 0.17, 0.3, 0.6, -0.08, 0.36, 0.03);
                  soft(t, -0.14, 0.14, 0.6, 0.78, -0.05, 0.14, 0.03);
                },
                { gloss: 0.4 },
              );
              m.part(
                'navy',
                (t) => {
                  for (const q of [-1, 1])
                    for (const z of [0.02, 0.24])
                      soft(t, q * 0.172 - 0.008, q * 0.172 + 0.008, 0.42, 0.53, z - 0.05, z + 0.05, 0.004);
                  soft(t, -0.1, 0.1, 0.65, 0.74, -0.062, -0.045, 0.004);
                },
                shiny,
              );
              m.part(
                'sunflower',
                (t) => lathe(t, [p(0.085, 0.58), p(0.085, 0.92), p(0.06, 0.92)], 12, 0, 0.25),
                shiny,
              );
              m.part('ink', (t) => lathe(t, [p(0.088, 0.84), p(0.092, 0.93), p(0, 0.93)], 12, 0, 0.25), {
                gloss: 0.4,
              });
              for (let i = 0; i < 4; i++)
                m.move({ k: 'ride', way: [0, 0.75, 0.55], every: 2, phase: i / 4 }, () =>
                  m.part('snow', (t) => ball(t, 0, 1.02, 0.27, 0.075 + 0.02 * (i % 2), 1, 8, 5), {
                    casts: false,
                    gloss: 0,
                  }),
                );
              m.part('gold', (t) => pipe(t, [v(0, 0.3, -0.5), v(0, 1.1, -0.5)], 0.013, 5), shiny);
              for (const [c, k] of [
                ['tomato', 0],
                ['sunflower', 1],
                ['green', 2],
              ] as const)
                m.part(
                  c,
                  (t) => {
                    for (let i = k; i < 6; i += 3) {
                      const u = (i + 0.5) / 6;
                      const [y, z] = [1.08 - 0.12 * u - 0.24 * u * (1 - u), -0.5 + 0.75 * u];
                      for (const q of [-1, 1])
                        facing(t, [v(0, y, z - 0.05), v(0, y, z + 0.05), v(0, y - 0.12, z)], [q, 0, 0]);
                    }
                  },
                  flat,
                );
              m.at({ at: [0, 0.3, -0.27] }, () => mouse(m, 'steel', 'tomato', 1.15));
              m.at({ at: [0, 0.78, 0.05], deg: 80 }, () => mouse(m, 'oak', 'blue', 0.9));
              // The wave she pushes in front of her.
              m.part(
                'snow',
                (t) => {
                  for (const q of [-1, 1])
                    pipe(
                      t,
                      bend([0, 0.03, -0.74], [q * 0.3, 0.02, -0.45], [q * 0.5, 0.01, 0.35], 5),
                      [0.05, 0.045, 0.035, 0.025, 0.015, 0.005],
                      5,
                    );
                },
                { ...flat, gloss: 0.5 },
              );
            }),
          ),
        ),
    );
  },
});

/** Everything against a round wall has to be round: the bed was steamed for a week, and so was whoever slept in it first. */
export const bed_ = piece({
  id: 'in_r013_bed',
  name: 'Curved bed',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Room', 3.55, 2.5, 7, 0.05), quilt: skin('navy', 'Quilt') },
  build(o, m) {
    // (Its zero is the middle of the room; it lies along the wall round 0° = +z.)
    const [r1, r0, a0, a1] = [o.r, o.r - 1.05, -20, 20];
    const n = 10;
    const at = (k: number, r: number, y: number): V3 => {
      const a = rad(a0 + (a1 - a0) * k);
      return v(sin(a) * r, y, cos(a) * r);
    };
    const slab = (
      c: string,
      k0: number,
      k1: number,
      q0: number,
      q1: number,
      y0: number,
      y1: number,
      gloss = 0.1,
    ) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++) {
            const [a, b] = [k0 + ((k1 - k0) * i) / n, k0 + ((k1 - k0) * (i + 1)) / n];
            const mid = rad(a0 + ((a1 - a0) * (a + b)) / 2);
            facing(t, [at(a, q0, y1), at(b, q0, y1), at(b, q1, y1), at(a, q1, y1)], [0, 1, 0]);
            facing(
              t,
              [at(a, q0, y0), at(b, q0, y0), at(b, q0, y1), at(a, q0, y1)],
              [-sin(mid), 0, -cos(mid)],
            );
            facing(t, [at(a, q1, y0), at(b, q1, y0), at(b, q1, y1), at(a, q1, y1)], [sin(mid), 0, cos(mid)]);
          }
          for (const [k, s] of [
            [k0, -1],
            [k1, 1],
          ] as const)
            facing(t, [at(k, q0, y0), at(k, q1, y0), at(k, q1, y1), at(k, q0, y1)], [s, 0, 0]);
        },
        { gloss },
      );
    slab('wood', -0.03, 1.03, r0 - 0.03, r1, 0.0, 0.3, 0.4);
    slab('snow', 0, 1, r0, r1, 0.3, 0.48);
    slab(o.quilt, 0, 0.7, r0 - 0.04, r1 + 0.01, 0.34, 0.54);
    for (let i = 0; i < 4; i++)
      slab('snow', 0.05 + i * 0.17, 0.1 + i * 0.17, r0 - 0.045, r1 + 0.012, 0.34, 0.545);
    slab('wood', -0.05, 0, r0 - 0.03, r1, 0, 0.62, 0.4);
    slab('wood', 1, 1.05, r0 - 0.03, r1, 0, 0.95, 0.4);
    m.part('butter', (t) => {
      const c = at(0.87, (r0 + r1) / 2, 0.55);
      ball(t, c[0], c[1], c[2], 0.27, 0.45, 12, 5);
    });
    for (let i = 0; i < 4; i++) {
      const a = a0 + ((i + 0.5) * (a1 - a0)) / 4;
      m.at({ at: [sin(rad(a)) * (o.r - 0.52), 0, cos(rad(a)) * (o.r - 0.52)], deg: a }, () =>
        m.solid(-0.33, 0.33, -0.5, 0.45, 0.6),
      );
      m.part(
        'brass',
        (t) => {
          const c = at((i + 0.5) / 4, r0 - 0.05, 0.15);
          ball(t, c[0], c[1], c[2], 0.03, 1, 7, 4);
        },
        shiny,
      );
    }
    const s = at(0.62, (r0 + r1) / 2, 0.52);
    m.place(s, 'sleep', 'lie', 90);
  },
});

/** Seven clocks: one for each tide, one for the ferry, one for tea. They agree about tea. */
export const clocks = piece({
  id: 'in_r013_clocks',
  name: 'Seven clocks',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {},
  build(_o, m) {
    const at = [
      [-0.62, 0.22, 0.17, 'tomato'],
      [-0.2, 0.32, 0.2, 'brass'],
      [0.25, 0.2, 0.16, 'teal'],
      [0.62, 0.3, 0.18, 'sunflower'],
      [-0.44, -0.2, 0.19, 'navy'],
      [0.04, -0.16, 0.15, 'plum'],
      [0.44, -0.2, 0.2, 'lagoon'],
    ] as const;
    m.toy(
      {
        name: 'seven clocks',
        kind: 'once',
        secs: 3.4,
        sound: 'cuckoo',
        says: [
          'High tide. Low tide. High tide. Tea.',
          'The small one is for the ferry. There is no ferry.',
          'Cuckoo-ding-bong-tring. It’s about four.',
        ],
      },
      () => {
        at.forEach(([x, y, r, c], i) =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, 0], by: 0.16, every: 0.24 + i * 0.03 }, () => {
            m.part(c, (t) => board(t, round(18, r, x, y), -0.07, 0.07, 0.015), { gloss: 0.7 });
            m.part('snow', (t) => board(t, round(18, r * 0.82, x, y), -0.078, 0.012), flat);
            m.part(
              c,
              (t) => {
                for (const s of [-1, 1]) ball(t, x + s * r * 0.55, y + r * 0.98, -0.045, r * 0.24, 0.8, 7, 4);
              },
              shiny,
            );
            if (i === 5) {
              // The seventh has a fish on it, and is always right about fish.
              m.part(
                'marigold',
                (t) => {
                  board(t, round(10, r * 0.4, x + 0.01, y, 0.6), -0.084, 0.006);
                  board(
                    t,
                    [p(x - r * 0.3, y), p(x - r * 0.62, y + r * 0.25), p(x - r * 0.62, y - r * 0.25)],
                    -0.084,
                    0.006,
                  );
                },
                flat,
              );
              return;
            }
            m.part(
              'ink',
              (t) => {
                for (let k = 0; k < 4; k++)
                  ball(
                    t,
                    x + cos(k * 1.571) * r * 0.66,
                    y + sin(k * 1.571) * r * 0.66,
                    -0.082,
                    0.011,
                    1,
                    5,
                    3,
                  );
              },
              flat,
            );
            m.move(
              { k: 'hand', axis: [0, 0, 1], at: [x, y, 0], of: 'hour' },
              () =>
                m.part('ink', (t) => pipe(t, [v(x, y, -0.086), v(x, y + r * 0.42, -0.086)], 0.011, 4), flat),
              false,
            );
            m.move(
              { k: 'hand', axis: [0, 0, 1], at: [x, y, 0], of: 'minute' },
              () =>
                m.part('ink', (t) => pipe(t, [v(x, y, -0.09), v(x, y + r * 0.66, -0.09)], 0.007, 4), flat),
              false,
            );
          }),
        );
      },
    );
  },
});

/** A gull. He pays no rent, and that is his cup. */
export const gull = piece({
  id: 'in_r013_gull',
  name: 'Gull with a cup',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.5, 0.6, 3, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'gull',
          kind: 'once',
          secs: 2.4,
          sound: 'quack',
          says: ['Mine.', 'Mine. Mine.', 'That was your sandwich.'],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.14, 0], by: 0.16, every: 0.45 }, () => {
            m.part(
              'snow',
              (t) => {
                pipe(
                  t,
                  [v(0, 0.2, 0.2), v(0, 0.2, 0.06), v(0, 0.235, -0.06), v(0, 0.33, -0.12)],
                  [0.035, 0.1, 0.105, 0.07],
                  10,
                );
                ball(t, 0, 0.385, -0.13, 0.08, 1, 11, 6);
              },
              { gloss: 0.3 },
            );
            m.part(
              'steel',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.085, 0.24, -0.06), v(s * 0.105, 0.225, 0.08), v(s * 0.04, 0.22, 0.29)],
                    [0.045, 0.05, 0.012],
                    6,
                  );
              },
              { gloss: 0.3 },
            );
            m.part(
              'marigold',
              (t) =>
                pipe(t, [v(0, 0.38, -0.19), v(0, 0.375, -0.27), v(0, 0.35, -0.3)], [0.03, 0.02, 0.008], 6),
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.062, 0.405, -0.175, 0.012, 1, 6, 3);
              },
              shiny,
            );
          }),
      );
      m.part('marigold', (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.04, 0.14, 0), v(s * 0.04, 0.01, -0.01)], 0.011, 5);
          prismY(t, [p(s * 0.04, 0.02), p(s * 0.04 - 0.04, -0.07), p(s * 0.04 + 0.04, -0.07)], 0, 0.012);
        }
      });
    });
    m.at({ at: [0.28 * o.s * 0.8, 0, -0.18], scale: 1.5 }, () => cup(m, 0, 0, 0, 'tomato'));
  },
});

/** A bench round the wall, with cushions, a chart left on it and a pair of binoculars. */
export const bench_ = piece({
  id: 'in_r013_bench',
  name: 'Curved bench',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('Room', 3.55, 2.5, 7, 0.05),
    arc: size('How far round', 50, 20, 120, 2),
    skin: skin('two', 'Cushion'),
  },
  build(o, m) {
    const n = Math.max(3, Math.round(o.arc / 9));
    const [r0, r1] = [o.r - 0.58, o.r - 0.02];
    for (let i = 0; i < n; i++) {
      const a = -o.arc / 2 + ((i + 0.5) * o.arc) / n;
      m.at({ deg: a }, () => {
        const w = ((o.arc / n / 2) * Math.PI * r0) / 180 + 0.012;
        const w1 = w * (r1 / r0);
        const pie = (q: number, k: number): P2[] => [
          p(-w * k, r0 + q),
          p(w * k, r0 + q),
          p(w1 * k, r1),
          p(-w1 * k, r1),
        ];
        m.part(
          'snow',
          (t) => {
            prismY(t, pie(0.06, 1), 0, 0.38);
            prismY(t, pie(0, 1), 0.38, 0.43);
          },
          { gloss: 0.3 },
        );
        m.part(i % 2 ? o.skin : 'cream2', (t) => prismY(t, pie(0.03, 0.96), 0.43, 0.52), { gloss: 0 });
        m.solid(-w, w, r0, r1, 0.5);
        if (i === 1 || i === n - 2) m.place([0, 0.52, r0 + 0.26], 'rest', 'sit');
        if (i === n >> 1) {
          m.at({ at: [0, 0.53, r0 + 0.25], deg: 25 }, () => {
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [v(s * 0.055, 0.05, 0.09), v(s * 0.055, 0.05, -0.02), v(s * 0.07, 0.055, -0.13)],
                    [0.035, 0.04, 0.055],
                    9,
                  );
                }
                pipe(t, [v(-0.05, 0.06, 0), v(0.05, 0.06, 0)], 0.018, 5);
              },
              { gloss: 0.6 },
            );
          });
        }
      });
    }
  },
});

/** The lighthouse keeper's house: round, and tidy, as anywhere is with nowhere to hide things behind. */
const room: RoomRecipe = {
  v: 1,
  id: 'R013',
  name: 'Lighthouse keeper’s house',
  w: 7.4,
  d: 7.4,
  h: 3.1,
  shape: 'round',
  floor: 'carpet',
  paper: 'half',
  dim: 0.2,
  paint: {
    floor: 'navy',
    floor2: 'navy',
    wood: 'mahogany',
    trim: 'snow',
    wall: 'pool',
    wall2: 'snow',
    one: 'tomato',
    two: 'sunflower',
    three: 'green',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.3, h: 2.35, top: 'round', c: 'navy' },
    { kind: 'window', wall: 7, along: 0, w: 1, h: 1.3, up: 1.15, c: 'snow' },
    { kind: 'window', wall: 9, along: 0, w: 1, h: 1.3, up: 1.15 },
    { kind: 'window', wall: 12, along: 0, w: 1, h: 1.3, up: 1.05 },
    { kind: 'window', wall: 4, along: 0, w: 1, h: 1.3, up: 1.05 },
  ],
  pieces: [
    { p: 'in_r013_harbour', at: [0, 0, 1], o: { up: 1.55 } },
    { p: 'in_r013_lighthouse', at: [0, 0, 1], o: { up: 1.55 } },
    { p: 'in_r013_seal', at: [-0.72, 0.05, 0.5], deg: 25, o: { s: 0.95 } },
    { p: 'in_r013_bed', at: [0, 0, 0], deg: -50, o: { r: 3.6, quilt: 'tomato' } },
    { p: 'in_r013_bench', at: [0, 0, 0], deg: 3, o: { r: 3.62, arc: 42, skin: 'tomato' } },
    { p: 'in_r013_clocks', wall: [6, 0, 2.05] },
    { p: 'in_counter', wall: [11, 0], o: { w: 1.55, skin: 'one', has: 'both' } },
    { p: 'in_fridge', wall: [12, 0.2], o: { skin: 'sunflower' } },
    {
      p: 'in_table',
      at: [1.7, 0, -1.8],
      o: { w: 1.05, d: 1.05, round: true, laid: 'tea', places: 3, cloth: false },
    },
    { p: 'in_chair', at: [2, 0, -2.6], deg: 20, o: { skin: 'larch', seat: 'two', back: 'round' } },
    { p: 'in_chair', at: [0.95, 0, -2.2], deg: -60, o: { skin: 'larch', seat: 'one', back: 'round' } },
    { p: 'in_r013_gull', at: [-1.75, 0, -1.55], deg: 28 },
    { nook: 'bed', wall: [3, 0.1] },
    { nook: 'fond', at: [-1.2, 0, -2.45], deg: 190 },
    { p: 'in_globe', at: [2.6, 0, 2.2] },
  ],
};
export default room;
