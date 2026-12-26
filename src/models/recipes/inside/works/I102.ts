import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { fire, steam } from '../../../kit/shelves/insideHome';
import { appears, eyes, flat, mouth, shiny, TAU } from './_works-one';

/** The engine works: the new engine has been given a face, and is trying it out. */

type Look = 'smile' | 'oh' | 'sleepy' | 'wink' | 'tongue' | 'thinking';
/** An engine's face on its round front, `r` across half of it, looking along −z from `z`. */
function faceOn(m: RoomMaker, look: Look, r: number, y: number, z: number): void {
  const [ex, ey, er] = [r * 0.8, y + r * 0.2, r * 0.25];
  if (look === 'smile' || look === 'oh' || look === 'tongue')
    eyes(m, 0, ey, z, er, ex, look === 'oh' ? [0, 0.4] : [-0.3, 0]);
  if (look === 'thinking') eyes(m, 0, ey, z, er, ex, [0.8, 0.8]);
  if (look === 'sleepy' || look === 'wink') {
    if (look === 'wink') {
      m.part('paper', (t) => ball(t, -ex / 2, ey, z, er, 1.12, 10, 6), shiny);
      m.part('ink', (t) => ball(t, -ex / 2, ey, z - er * 0.62, er * 0.5, 1.1, 8, 5), shiny);
    }
    m.part('ink', (t) => {
      for (const s of look === 'wink' ? [1] : [-1, 1])
        pipe(
          t,
          bend(
            [(s * ex) / 2 - er, ey, z - 0.02],
            [(s * ex) / 2, ey - er * 0.9, z - 0.02],
            [(s * ex) / 2 + er, ey, z - 0.02],
            5,
          ),
          r * 0.045,
          5,
        );
    });
  }
  // Its eyes are lamps, with brass round them; its nose is the third.
  m.part(
    'brass',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          Array.from({ length: 15 }, (_, i) =>
            v((s * ex) / 2 + cos((i / 14) * TAU) * er * 1.16, ey + sin((i / 14) * TAU) * er * 1.3, z - 0.01),
          ),
          r * 0.05,
          5,
        );
    },
    shiny,
  );
  m.part('tomato', (t) => ball(t, 0, y - r * 0.06, z - r * 0.05, r * 0.15, 0.9, 9, 6), shiny);
  m.part(
    'tangerine',
    (t) => {
      for (const s of [-1, 1]) board(t, round(12, r * 0.13, s * r * 0.66, y - r * 0.24), z - 0.012, 0.014);
    },
    flat,
  );
  m.part(
    'ink',
    (t) => {
      if (look === 'oh') board(t, round(14, r * 0.17, 0, y - r * 0.42, 1.2), z - 0.03, 0.03);
      else if (look === 'thinking')
        pipe(t, [v(-r * 0.26, y - r * 0.44, z - 0.015), v(r * 0.12, y - r * 0.36, z - 0.015)], r * 0.05, 5);
      else if (look === 'sleepy') board(t, round(10, r * 0.09, 0, y - r * 0.4), z - 0.02, 0.02);
      else mouth(t, 0, y - r * 0.22, z - 0.015, r * 0.85, 0.8, r * 0.05);
    },
    { gloss: 0.5 },
  );
  if (look === 'tongue')
    m.part(
      'rose',
      (t) =>
        board(
          t,
          [
            p(-r * 0.13, y - r * 0.46),
            p(r * 0.13, y - r * 0.46),
            ...round(6, r * 0.13, 0, y - r * 0.66).filter(([, q]) => q <= y - r * 0.62),
          ],
          z - 0.03,
          0.03,
        ),
      { gloss: 0.6 },
    );
}

/** A steam engine, its front at z 0 and its cab behind. */
function engineOn(m: RoomMaker, c: string, trim: string, spinning: number): void {
  m.part('coal', (t) => soft(t, -0.62, 0.62, 0.52, 0.72, 0.1, 3.5, 0.03), { gloss: 0.5 });
  m.part('tomato', (t) => soft(t, -0.85, 0.85, 0.42, 0.76, -0.06, 0.12, 0.03), { gloss: 0.7 });
  m.part(
    'chrome',
    (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.55, 0.6, -0.05), v(s * 0.55, 0.6, -0.24)], 0.07, 8);
        pipe(t, [v(s * 0.55, 0.6, -0.24), v(s * 0.55, 0.6, -0.31)], 0.17, 14);
      }
    },
    shiny,
  );
  for (const s of [-1, 1])
    for (const z of [0.75, 1.65, 2.55]) {
      const r = 0.44;
      const make = () =>
        m.at({ at: [s * 0.68, r + 0.06, z], tip: 90 }, () => {
          m.part(
            'coal',
            (t) => {
              drum(t, 0, 0, -0.07, 0.07, r, 18, 0.02);
            },
            { gloss: 0.7 },
          );
          m.part(
            trim,
            (t) => {
              for (const y of [-0.075, 0.075])
                for (let i = 0; i < 5; i++) {
                  const a = (i / 5) * TAU;
                  pipe(
                    t,
                    [v(cos(a) * 0.08, y, sin(a) * 0.08), v(cos(a) * r * 0.86, y, sin(a) * r * 0.86)],
                    0.035,
                    4,
                  );
                }
            },
            { gloss: 0.6 },
          );
          m.part('chrome', (t) => drum(t, 0, 0, -0.12, 0.12, 0.09, 10, 0.02), shiny);
        });
      m.move({ k: 'spin', axis: [1, 0, 0], at: [0, r + 0.06, z], rate: -spinning }, make);
    }
  m.part(
    'chrome',
    (t) => {
      for (const s of [-1, 1]) soft(t, s * 0.83 - 0.03, s * 0.83 + 0.03, 0.4, 0.5, 0.62, 2.7, 0.015);
    },
    shiny,
  );
  const y = 1.42;
  m.part(
    c,
    (t) => {
      pipe(t, [v(0, y, 0.35), v(0, y, 2.5)], 0.7, 22);
      soft(t, -0.78, 0.78, 0.7, 2.05, 2.45, 3.5, 0.05);
    },
    { gloss: 0.9 },
  );
  m.part(
    trim,
    (t) => {
      for (const z of [0.98, 1.72, 2.36]) pipe(t, [v(0, y, z - 0.035), v(0, y, z + 0.035)], 0.725, 22);
    },
    shiny,
  );
  m.part(
    'coal',
    (t) => {
      pipe(t, [v(0, y, -0.02), v(0, y, 0.4)], 0.78, 22);
      lathe(
        t,
        [
          p(0.16, 2.1),
          p(0.2, 2.14),
          p(0.17, 2.3),
          p(0.18, 2.72),
          p(0.29, 2.86),
          p(0.29, 2.98),
          p(0.2, 2.98),
          p(0.16, 2.86),
          p(0, 2.84),
        ],
        16,
        0,
        0.2,
      );
    },
    { gloss: 0.6 },
  );
  m.part(
    'brass',
    (t) => {
      lathe(t, [p(0.24, 2.02), p(0.22, 2.2), p(0.2, 2.34), p(0.1, 2.44), p(0, 2.46)], 14, 0, 1.35);
      pipe(t, [v(0.1, 2.05, 2.1), v(0.1, 2.36, 2.1)], 0.045, 7);
      lathe(t, [p(0.12, 2.05), p(0.1, 2.2), p(0, 2.26)], 10, -0.16, 2.1);
    },
    shiny,
  );
  // The cab: posts, a roof, and a window each side that is not for looking through.
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1])
        for (const z of [2.52, 3.42])
          soft(t, s * 0.72 - 0.05, s * 0.72 + 0.05, 2, 2.78, z - 0.06, z + 0.06, 0.02);
    },
    { gloss: 0.9 },
  );
  m.part(
    'cream',
    (t) => {
      soft(t, -0.92, 0.92, 2.74, 2.88, 2.3, 3.62, 0.06);
    },
    { gloss: 0.5 },
  );
  m.part(
    trim,
    (t) => {
      for (const s of [-1, 1]) soft(t, s * 0.79 - 0.012, s * 0.79 + 0.012, 0.95, 1.8, 2.6, 3.35, 0.01);
    },
    { gloss: 0.6 },
  );
  // Where its face goes.
  m.part('honey', (t) => pipe(t, [v(0, y, -0.02), v(0, y, -0.09)], 0.68, 26), { gloss: 0.6 });
}

/** The new engine: a face, wheels, a whistle, and nerves. */
export const engine = piece({
  id: 'in_i102_engine',
  name: 'New engine',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum'), trim: skin('apricot', 'Trimmings') },
  build(o, m) {
    m.part('oak', (t) => {
      for (let z = -2.6; z < 3.7; z += 0.62) soft(t, -1, 1, 0, 0.035, z - 0.11, z + 0.11, 0.01);
    });
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.68 - 0.04, s * 0.68 + 0.04, 0.02, 0.07, -2.75, 3.75, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'new engine',
        kind: 'once',
        secs: 4,
        sound: 'toot',
        says: [
          'Choo? …Choo. CHOO!',
          '“Was that my happy one or my surprised one?”',
          'It practises in the shunter’s window.',
          'The moustache was its own idea.',
        ],
      },
      () => {
        engineOn(m, o.skin, o.trim, 0.9);
        const [y, z] = [1.42, -0.1];
        faceOn(m, 'smile', 0.66, y, z);
        m.part(
          'coal',
          (t) => {
            for (const q of [-1, 1])
              pipe(
                t,
                bend(
                  [0, y - 0.12, z - 0.13],
                  [q * 0.26, y - 0.34, z - 0.12],
                  [q * 0.5, y - 0.05, z - 0.07],
                  6,
                ),
                [0.05, 0.075, 0.08, 0.07, 0.05, 0.035, 0.015],
                7,
              );
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.8 }, () =>
          m.part('ink', (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                bend(
                  [s * 0.12, y + 0.43, z - 0.05],
                  [s * 0.27, y + 0.5, z - 0.07],
                  [s * 0.42, y + 0.4, z - 0.04],
                  4,
                ),
                0.032,
                5,
              );
          }),
        );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'flicker', at: [0, 3, 0.2], by: 0.1, rate: 0.6 + i * 0.12, rise: 0.95 }, () =>
            m.part('snow', (t) => ball(t, (i % 3) * 0.12 - 0.12, 3.02, 0.2, 0.22, 1, 8, 5), { casts: false }),
          );
        appears(m, [0.1, 2.4, 2.1], () =>
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 3; i++)
                ball(t, 0.1 + i * 0.1, 2.5 + i * 0.1, 2.1, 0.07 + i * 0.03, 1, 7, 4);
            },
            { casts: false },
          ),
        );
      },
    );
    m.solid(-0.9, 0.9, -0.3, 3.6, 2.8);
    m.place([-1.35, 0, 0.5], 'work', 'work', -90);
    m.place([0.1, 0, -1.25], 'watch', 'stand', 180);
  },
});

/** Faces it hasn't tried yet. */
export const faces = piece({
  id: 'in_i102_faces',
  name: 'Spare faces',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.46, 0.2, 0.8, 0.02) },
  build(o, m) {
    const { r } = o;
    const looks: Look[] = ['oh', 'wink', 'sleepy', 'tongue', 'thinking'];
    m.part('wood', (t) => soft(t, -r * 6.1, r * 6.1, r * 1.3, r * 1.5, -0.14, 0, 0.02), { gloss: 0.4 });
    looks.forEach((l, i) => {
      const x = (i - 2) * r * 2.36;
      m.toy(
        {
          name: ['surprised face', 'winking face', 'sleepy face', 'cheeky face', 'thinking face'][i]!,
          kind: 'once',
          secs: 2,
          sound: 'squeak',
          note: i * 2,
          says: [
            ['For tunnels.', 'Oh!'],
            ['For the signalman. He knows why.', 'You saw nothing.'],
            ['For the 5:15. In the morning.', 'Shh.'],
            ['Not for passengers.', 'Thhhp.'],
            ['For crossword puzzles and points.', 'Hmm.'],
          ][i],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, r * 1.4, 0], by: 0.2, every: 0.8 }, () => {
            m.part('iron', (t) => pipe(t, [v(x, r * 1.42, -0.12), v(x, r * 0.9, -0.1)], 0.018, 5));
            m.part(
              ['pool', 'tomato', 'plum', 'leaf', 'teal'][i]!,
              (t) => board(t, round(24, r * 1.08, x, 0), -0.12, 0.1, 0.02),
              { gloss: 0.8 },
            );
            m.at({ at: [x, 0, 0] }, () => {
              m.part('honey', (t) => board(t, round(24, r * 0.95), -0.15, 0.04, 0.01), { gloss: 0.5 });
              faceOn(m, l, r * 0.92, 0, -0.155);
            });
          }),
      );
    });
  },
});

/** A small one, in the bath, being done behind the domes. */
export const bath = piece({
  id: 'in_i102_bath',
  name: 'Engine in the bath',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('pool') },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        for (const [r, y0, y1] of [[0.78, 0.2, 0.78]] as const) {
          const q = (k: number, y: number) =>
            Array.from({ length: 22 }, (_, i) => {
              const a = (i / 22) * TAU;
              const [c, s] = [cos(a), sin(a)];
              return v(
                Math.sign(c) * Math.sqrt(Math.abs(c)) * r * 1.5 * k,
                y,
                Math.sign(s) * Math.sqrt(Math.abs(s)) * r * k,
              );
            });
          const rings = [
            q(0.72, y0),
            q(0.9, y0 + 0.14),
            q(1, y1),
            q(1.05, y1 + 0.02),
            q(1.04, y1 + 0.07),
            q(0.94, y1 + 0.06),
            q(0.9, y1 - 0.1),
          ];
          for (let j = 0; j + 1 < rings.length; j++)
            for (let i = 0; i < 22; i++) {
              const [a, b, c, d] = [
                rings[j]![i]!,
                rings[j]![(i + 1) % 22]!,
                rings[j + 1]![(i + 1) % 22]!,
                rings[j + 1]![i]!,
              ];
              t.push(...a, ...c, ...b, ...a, ...d, ...c);
            }
        }
      },
      shiny,
    );
    m.part(
      'brass',
      (t) => {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            ball(t, a * 0.75, 0.09, b * 0.38, 0.1, 1, 8, 5);
            pipe(t, [v(a * 0.75, 0.12, b * 0.38), v(a * 0.68, 0.3, b * 0.34)], 0.06, 6);
          }
        pipe(t, [v(1.24, 0.5, 0.2), v(1.24, 1.16, 0.2), v(1.04, 1.2, 0.18), v(0.98, 1.06, 0.18)], 0.04, 7);
      },
      shiny,
    );
    m.toy(
      {
        name: 'small engine',
        kind: 'once',
        secs: 4,
        sound: 'splash',
        says: [
          '“That TICKLES.”',
          'Behind the domes, too.',
          '“Five more minutes.” It’s been an hour.',
          'It goes green if you leave it. Then it’s a different engine.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0], by: 0.07, every: 0.8 }, () =>
          m.at({ at: [0.05, 0.28, -0.42], deg: 8, scale: 0.46 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0, 1.42, 0), v(0, 1.42, 1.6)], 0.72, 18);
                soft(t, -0.76, 0.76, 0.8, 2.5, 1.5, 2.2, 0.08);
                lathe(t, [p(0.17, 2), p(0.17, 2.5), p(0.28, 2.66), p(0.28, 2.76), p(0, 2.7)], 12, 0, 0.35);
              },
              { gloss: 0.9 },
            );
            m.part(
              'brass',
              (t) => {
                dome(t, 0, 2.06, 0.95, 0.24, 0.3, 11, 4);
              },
              shiny,
            );
            m.part('snow', (t) => soft(t, -0.86, 0.86, 2.48, 2.62, 1.4, 2.32, 0.05), { gloss: 0.6 });
            m.part('honey', (t) => pipe(t, [v(0, 1.42, -0.09), v(0, 1.42, 0)], 0.68, 20), { gloss: 0.6 });
            faceOn(m, 'smile', 0.66, 1.42, -0.1);
            // A shower cap.
            m.part(
              'flamingo',
              (t) => {
                dome(t, 0, 2.72, 0.35, 0.36, 0.26, 12, 4);
                hoop(t, 0, 2.72, 0.35, 0.35, 0.05, 14, 5);
              },
              { gloss: 0.7 },
            );
          }),
        );
        // The brush.
        m.move({ k: 'bob', way: [0.34, 0.03, 0], every: 0.5 }, () =>
          m.at({ at: [-0.42, 1.18, 0.12], tip: 58 }, () => {
            m.part('wood', (t) => pipe(t, [v(0, 0.02, 0), v(0, 0.86, 0)], 0.028, 6));
            m.part('wood', (t) => soft(t, -0.06, 0.06, -0.14, 0.08, -0.05, 0.05, 0.02));
            m.part('birch', (t) => soft(t, 0.05, 0.13, -0.13, 0.07, -0.05, 0.05, 0.01));
          }),
        );
        for (let i = 0; i < 6; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 1.7) * 0.7, 0.85, sin(i * 1.7) * 0.4],
              by: 0,
              rate: 0.35 + i * 0.05,
              rise: 1.1,
            },
            () =>
              m.part('ice', (t) => ball(t, cos(i * 1.7) * 0.7, 0.88, sin(i * 1.7) * 0.4, 0.09, 1, 8, 5), {
                clear: true,
                gloss: 1,
              }),
          );
      },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 17; i++) {
          const a = i * 2.4;
          const k = 0.95 * Math.sqrt((i + 1) / 17);
          ball(
            t,
            cos(a) * k * 1.02,
            0.8 + (i % 3) * 0.02,
            sin(a) * k * 0.64,
            0.15 + (i % 4) * 0.025,
            0.7,
            7,
            4,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.at({ at: [-0.86, 0.94, -0.3], deg: 40 }, () => {
      m.part(
        'lemon',
        (t) => {
          ball(t, 0, 0.05, 0, 0.12, 0.75, 9, 5);
          ball(t, 0, 0.18, -0.07, 0.08, 1, 8, 5);
        },
        shiny,
      );
      m.part('marigold', (t) => pipe(t, [v(0, 0.17, -0.13), v(0, 0.16, -0.21)], [0.035, 0.015], 5));
    });
    m.place([-0.55, 0, -1.2], 'work', 'work', 180);
  },
});

/** The big wheel, on its stand, being shone. It has been shone since Easter. */
export const polish = piece({
  id: 'in_i102_wheel',
  name: 'Wheel being shone',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.15, 0.5, 1.6, 0.05), skin: skin('tomato') },
  build(o, m) {
    const { r } = o;
    const y = r + 0.3;
    m.part(
      'gunmetal',
      (t) => {
        for (const z of [-0.34, 0.34])
          for (const s of [-1, 1]) pipe(t, [v(s * r * 0.75, 0, z), v(0, y, z * 0.7)], 0.06, 7);
        soft(t, -r * 0.95, r * 0.95, 0, 0.1, -0.44, 0.44, 0.03, true);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'big wheel',
        on: true,
        sound: 'whirr',
        says: [
          'You can see your face in it. Going round.',
          'It’s been shiny since Easter. We’re just making sure.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.22 }, () =>
          m.at({ at: [0, y, 0] }, () => {
            m.at({ lean: 90 }, () => {
              m.part('chrome', (t) => hoop(t, 0, 0, 0, r, 0.085, 30, 8), shiny);
              m.part(
                o.skin,
                (t) => {
                  hoop(t, 0, 0, 0, r * 0.88, 0.06, 28, 5);
                  drum(t, 0, 0, -0.14, 0.14, 0.19, 14, 0.03);
                },
                shiny,
              );
            });
            m.part(
              o.skin,
              (t) => {
                for (let i = 0; i < 9; i++) {
                  const a = (i / 9) * TAU;
                  pipe(
                    t,
                    [v(cos(a) * 0.15, sin(a) * 0.15, 0), v(cos(a) * r * 0.88, sin(a) * r * 0.88, 0)],
                    0.045,
                    5,
                  );
                }
              },
              shiny,
            );
            m.part('brass', (t) => board(t, star(8, 0.13, 0.08), -0.17, 0.04), shiny);
          }),
        );
        m.at({ at: [-r - 0.32, 0, 0] }, () => {
          m.part(
            'pool',
            (t) => {
              soft(t, -0.22, 0.22, 0, 0.95, -0.24, 0.24, 0.05);
            },
            { gloss: 0.7 },
          );
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 1.15, 0], rate: -1.4 }, () =>
            m.part(
              'butter',
              (t) => {
                board(t, star(9, 0.33, 0.25, 0, 1.15), -0.12, 0.24, 0.02);
              },
              { gloss: 0.1 },
            ),
          );
        });
        for (let i = 0; i < 5; i++)
          m.move(
            { k: 'flicker', at: [-r + 0.02, 1.2, -0.1], by: 0, rate: 1 + i * 0.23, rise: 0.4 + i * 0.12 },
            () =>
              m.part(
                'neonyellow',
                (t) =>
                  board(t, star(4, 0.075, 0.02, -r + 0.02 + (i - 2) * 0.12, 1.25), -0.16 - i * 0.02, 0.012),
                { glow: 1, casts: false },
              ),
          );
      },
    );
    m.solid(-r - 0.55, r, -0.44, 0.44, 1.6);
    m.place([-r - 0.3, 0, -0.85], 'work', 'work', 180);
  },
});

/** Breakfast as engine drivers have it: on the shovel. */
export const shovel = piece({
  id: 'in_i102_lunch',
  name: 'Breakfast on a shovel',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('oak') },
  build(o, m) {
    m.part(
      'iron',
      (t) => {
        for (const x of [-0.45, 0.45]) {
          pipe(t, [v(x, 0, -0.28), v(x, 0.5, 0)], 0.03, 5);
          pipe(t, [v(x, 0, 0.28), v(x, 0.5, 0)], 0.03, 5);
        }
        drum(t, 0, 0, 0, 0.12, 0.4, 14, 0.03, 0.46);
      },
      { gloss: 0.6 },
    );
    m.at({ at: [0, 0.1, 0] }, () => fire(m, 0, 0, 0, true, 0.75));
    m.toy(
      {
        name: 'breakfast',
        kind: 'once',
        secs: 3,
        sound: 'sizzle',
        says: [
          'Two eggs, one shovel. As it should be.',
          'Hint of coal. Don’t knock it.',
          'Sunny side up, buffer side down.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.35 }, () => {
          m.part(
            'steel',
            (t) => {
              soft(t, -0.62, 0.42, 0.5, 0.54, -0.34, 0.34, 0.02);
              for (const z of [-0.34, 0.34]) soft(t, -0.62, 0.42, 0.5, 0.62, z - 0.02, z + 0.02, 0.012);
              soft(t, 0.4, 0.44, 0.5, 0.62, -0.34, 0.34, 0.012);
            },
            shiny,
          );
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(0.4, 0.56, 0), v(1.5, 0.78, 0)], 0.04, 7);
              pipe(t, [v(1.5, 0.78, -0.14), v(1.5, 0.78, 0.14)], 0.04, 7);
            },
            { gloss: 0.4 },
          );
          m.part(
            'paper',
            (t) => {
              for (const [x, z] of [
                [-0.36, -0.08],
                [0.02, 0.1],
              ] as const) {
                drum(t, x, z, 0.54, 0.565, 0.19, 12, 0.008);
                drum(t, x + 0.1, z + 0.08, 0.54, 0.56, 0.1, 9, 0.008);
              }
            },
            { gloss: 0.7 },
          );
          m.part(
            'marigold',
            (t) => {
              for (const [x, z] of [
                [-0.36, -0.08],
                [0.02, 0.1],
              ] as const)
                dome(t, x, 0.56, z, 0.085, 0.06, 10, 3);
            },
            shiny,
          );
          m.part(
            'toast',
            (t) => pipe(t, bend([0.12, 0.58, -0.22], [0.2, 0.58, -0.08], [0.32, 0.58, -0.2], 4), 0.045, 7),
            { gloss: 0.8 },
          );
        });
        steam(m, -0.2, 0.62, 0, 3, 'snow', 1.6);
      },
    );
    m.place([0.2, 0, -0.95], 'eat', 'stand', 180);
  },
});

/** Whistles in a row, from a mouse's to a mainline's: tapped, they are a tune. */
export const whistles = piece({
  id: 'in_i102_whistles',
  name: 'Row of whistles',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -1.15, 1.15, 0.5, 0.72, -0.16, 0.16, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.9 - 0.07, s * 0.9 + 0.07, 0, 0.54, -0.14, 0.14, 0.02);
      },
      { gloss: 0.7 },
    );
    [0, 2, 4, 5, 7].forEach((note, i) => {
      const x = 0.88 - i * 0.44;
      const h = 0.72 - i * 0.1;
      const r = 0.1 - i * 0.011;
      m.toy(
        {
          name: 'whistle',
          kind: 'once',
          secs: 1.1,
          sound: 'toot',
          note,
          says: i
            ? []
            : ['Do, re, mi, fa, toot.', 'Three goes is “Three Blind Mice”. Eleven is a complaint.'],
        },
        () => {
          m.part(
            'brass',
            (t) => {
              lathe(
                t,
                [
                  p(r * 0.6, 0.7),
                  p(r * 0.6, 0.78),
                  p(r * 1.3, 0.8),
                  p(r * 1.3, 0.86),
                  p(r, 0.88),
                  p(r, 0.94 + h * 0.2),
                  p(r * 0.5, 0.95 + h * 0.2),
                  p(r * 0.5, 1 + h * 0.2),
                  p(r * 1.05, 1.02 + h * 0.2),
                  p(r * 1.05, 0.9 + h),
                  p(r * 0.4, 0.97 + h),
                  p(0, 1.02 + h),
                ],
                12,
                x,
                0,
              );
            },
            shiny,
          );
          for (let k = 0; k < 3; k++)
            m.move({ k: 'flicker', at: [x, 1.04 + h, 0], by: 0.1, rate: 0.9 + k * 0.2, rise: 0.5 }, () =>
              m.part('snow', (t) => ball(t, x + (k - 1) * 0.06, 1.06 + h, 0, 0.09, 1, 7, 4), {
                casts: false,
              }),
            );
        },
      );
    });
    m.place([0, 0, -0.75], 'play', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I102',
  name: 'Engine works',
  w: 13,
  d: 7.8,
  h: 4,
  floor: 'stone',
  paper: 'half',
  paint: { floor: 'oat', floor2: 'linen', wall2: 'teal', two: 'marigold' },
  says: [
    'It’s all in the eyebrows.',
    'They come out grumpy if you rush the paint.',
    'Toot? We don’t say “toot”. That’s for boats.',
    'Do you want the smile or the good smile?',
    'Mind the rails. They’re the shiny bits.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.75, w: 2.8, h: 3, c: 'sunflower' },
    { kind: 'window', wall: 'back', along: 0.75, w: 1.3, h: 2, up: 1.2, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0.9, w: 1.4, h: 2, up: 1.2, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.6, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: 5, w: 1.4, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i102_engine', at: [1.75, 0, -0.1], deg: 5 },
    { p: 'in_i102_faces', wall: ['back', 3.9, 2.85], o: { r: 0.4 } },
    { p: 'in_i102_wheel', at: [-1.35, 0, 2.7], o: { r: 1.05 } },
    { p: 'in_i102_bath', at: [-4.35, 0, 0.9], deg: 14 },
    { p: 'in_i102_whistles', at: [-3.3, 0, -1.9], deg: 12 },
    { p: 'in_i102_lunch', at: [5, 0, -1.2], deg: -52 },
    { p: 'in_workbench', wall: ['left', 1.6, 0], o: { w: 2.2, of: 'gears', skin: 'oak' } },
    { p: 'in_w1_lamp', at: [4.6, 0, -0.6], o: { drop: 0.9, skin: 'one' } },
    { p: 'in_w1_lamp', at: [1.7, 0, -1.7], o: { drop: 0.7, skin: 'one', power: 1.9 } },
    { p: 'in_w1_lamp', at: [-2.1, 0, 0.9], o: { drop: 0.9, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4.4, 0, -0.9], o: { drop: 0.9, skin: 'one' } },
  ],
};
export default room;
