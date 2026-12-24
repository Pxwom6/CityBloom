import { piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  type Tris,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  asleep,
  bx,
  disc,
  egg,
  eyes,
  flat,
  lit,
  loop,
  plate,
  ring,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  TAU,
  warp,
} from './_shed';

/** The microscope lab: we are on the slide. It's somebody's birthday, and somebody is watching. */

/** A blob with a face. */
function blob(
  m: RoomMaker,
  c: string,
  x: number,
  z: number,
  r: number,
  hat: string | null,
  seed: number,
  sleepy = false,
): void {
  m.at({ at: [x, 0, z] }, () => {
    m.part(
      c,
      (t) =>
        warp(
          t,
          (q) => egg(q, 0, r * 0.62, 0, r, r * 0.72, r * 0.92, 16, 9),
          (a, y, b) => {
            const k =
              1 + 0.12 * sin(a * (4 / r) + seed) * (1 - y / (r * 1.6)) + 0.1 * cos(b * (4 / r) + seed * 2);
            return v(a * k, Math.max(0.01, y), b * k);
          },
        ),
      { gloss: 1 },
    );
    m.part(`${c}+`, (t) => egg(t, -r * 0.35, r * 1.02, r * 0.1, r * 0.22, r * 0.12, r * 0.16, 8, 4), {
      gloss: 1,
    });
    if (sleepy) m.at({ at: [0, r * 0.85, -r * 0.86] }, () => asleep(m, 0, 0, r * 0.3, r * 0.14));
    else eyes(m, 0, r * 0.88, -r * 0.8, r * 0.27, r * 0.17);
    smile(m, 0, r * 0.5, -r * 0.96, r * 0.42, r * 0.035);
    if (hat) {
      m.at({ at: [r * 0.12, r * 1.24, 0], tip: -8 }, () => {
        m.part(hat, (t) => lathe(t, [p(0, 0), p(r * 0.36, 0), p(0, r * 0.95)], 13), satin);
        m.part('snow', (t) => {
          ball(t, 0, r * 0.97, 0, r * 0.11, 1, 7, 4);
          for (let i = 0; i < 6; i++)
            ball(
              t,
              cos(i * 2.4) * r * (0.3 - i * 0.035),
              r * (0.12 + i * 0.1),
              sin(i * 2.4) * r * (0.3 - i * 0.035),
              r * 0.045,
              1,
              5,
              3,
            );
        });
      });
    }
  });
}

/** The slide: a circle of light, with the party on it. */
export const slide = piece({
  id: 'in_i021_2_slide',
  name: 'The slide, and the party',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 2.75, 1.5, 4, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('navy', (t) => ring(t, 0, 0.01, 0, r * 0.96, r * 1.06, 40), flat);
    m.toy(
      {
        name: 'lamp under the slide',
        dusk: true,
        sound: 'click',
        says: ['Lights up! Everybody act normal.', 'Warm underfoot, isn’t it?'],
      },
      () => {
        m.part('lime', (t) => disc(t, 0, 0.016, 0, r * 0.96, 40), {
          glow: 0.5,
          casts: false,
          crease: 0,
          gloss: 0.8,
        });
        m.lamp([0, 0.35, -r * 0.5], 'neongreen', 1.2, 5);
        m.lamp([0, 0.5, r * 0.4], 'butter', 1.1, 5);
      },
    );
    m.part('mintice', (t) => disc(t, 0, 0.005, 0, r * 0.97, 40), flat);
    // The small fry, going round.
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.4;
      m.move({ k: 'bob', way: [0.12 * cos(i), 0, 0.12 * sin(i * 2)], every: 2.4 + i * 0.3 }, () =>
        m.part(
          ['aqua', 'flamingo', 'lavender', 'sunflower', 'coral'][i]!,
          (t) => {
            const [x, z] = [cos(a) * r * 0.84, sin(a) * r * 0.84];
            pipe(t, [v(x - 0.12, 0.06, z), v(x + 0.1, 0.06, z + 0.06)], 0.07, 7);
            for (const s of SIDES)
              for (const k of [-0.08, 0.02, 0.1])
                rod(t, v(x + k, 0.05, z + s * 0.05), v(x + k + 0.02, 0.012, z + s * 0.15), 0.01, 3);
          },
          shiny,
        ),
      );
    }
    // The cake.
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0.1, 0.0, 0.1, 0.62, 20, 0.02);
      },
      satin,
    );
    m.part(
      'icing',
      (t) => {
        drum(t, 0, 0.1, 0.1, 0.5, 0.52, 20, 0.05);
        drum(t, 0, 0.1, 0.5, 0.82, 0.34, 18, 0.05);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        around(10, (c, s) => ball(t, c * 0.45, 0.54, 0.1 + s * 0.45, 0.055, 1, 7, 4));
      },
      shiny,
    );
    m.part(
      'snow',
      (t) =>
        around(14, (c, s, i) =>
          pipe(
            t,
            [v(c * 0.5, 0.48, 0.1 + s * 0.5), v(c * 0.535, 0.4 - (i % 3) * 0.05, 0.1 + s * 0.535)],
            [0.05, 0.055],
            5,
          ),
        ),
      satin,
    );
    m.toy(
      {
        name: 'birthday party',
        kind: 'once',
        secs: 4,
        sound: 'cheer',
        says: [
          'Hip hip! (Bloop!) Hip hip! (Bloop!)',
          'He’s one. He’s one HOUR. They grow up so fast.',
          'Make a wish! He wished for a nucleus.',
          'Pin the tail on the bacterium!',
        ],
      },
      () => {
        for (const [i, c] of (['blue', 'sunflower', 'tomato'] as const).entries()) {
          const x = (i - 1) * 0.16;
          m.part(c, (t) => rod(t, v(x, 0.82, 0.1), v(x, 1.08, 0.1), 0.028, 6));
        }
        appears(m, [0, 1.1, 0.1], () => {
          for (let i = 0; i < 3; i++)
            m.part(
              'flame',
              (t) => lathe(t, [p(0, 1.09), p(0.045, 1.16), p(0, 1.3)], 7, (i - 1) * 0.16, 0.1),
              lit,
            );
          for (let i = 0; i < 12; i++)
            m.move(
              {
                k: 'ride',
                way: [cos(i * 2.4) * 0.7, 0.9 - (i % 3) * 0.2, sin(i * 2.4) * 0.6],
                every: 1.3,
                phase: i / 12,
              },
              () =>
                m.part(
                  ['neonpink', 'neonyellow', 'neonblue', 'neongreen'][i % 4]!,
                  (t) => bx(t, cos(i * 2.4) * 0.4, 1.3, 0.1 + sin(i * 2.4) * 0.4, 0.09, 0.09, 0.02, 0.003),
                  lit,
                ),
            );
        });
        const party: [string, number, number, number, string | null][] = [
          ['aqua', -1.55, 0.35, 0.62, 'tomato'],
          ['lavender', 1.6, 0.25, 0.66, 'sunflower'],
          ['coral', 0.55, 1.5, 0.55, 'teal'],
          ['marigold', -0.8, 1.45, 0.5, 'plum'],
          ['flamingo', 1.25, -1.15, 0.42, 'blue'],
        ];
        party.forEach(([c, x, z, r2, hat], i) =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.5 + (i % 3) * 0.12, phase: i / 5 }, () =>
            blob(m, c, x, z, r2, hat, i),
          ),
        );
      },
    );
    // The one who can't come alone.
    m.toy(
      {
        name: 'splitting blob',
        kind: 'once',
        secs: 3.4,
        sound: 'pop',
        says: [
          'Pop! “Meet my brother. As of now.”',
          'He was invited plus one.',
          '“After you.” “No, after you.”',
        ],
      },
      () => {
        m.move({ k: 'open', way: [-0.42, 0, -0.1], time: 0.4 }, () =>
          blob(m, 'leaf', -0.85, -1.25, 0.46, 'tomato', 3),
        );
        m.move({ k: 'open', way: [0.42, 0, 0.05], time: 0.4 }, () =>
          blob(m, 'leaf', -0.72, -1.2, 0.44, null, 3),
        );
      },
    );
    m.solidRound(0, 0.1, 0.62, 0.8);
    for (const [x, z, q] of [
      [-1.55, 0.35, 0.62],
      [1.6, 0.25, 0.66],
      [0.55, 1.5, 0.55],
      [-0.8, 1.45, 0.5],
      [1.25, -1.15, 0.42],
      [-0.8, -1.22, 0.5],
    ] as const)
      m.solidRound(x, z, q, 1);
  },
});

/** The eye. */
export const eye = piece({
  id: 'in_i021_2_eye',
  name: 'Somebody, looking down',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.35, 0.6, 2, 0.05) },
  build(o, m) {
    const r = o.r;
    const disk = (t: Tris, q: number, x: number, y: number, z: number): void =>
      facing(
        t,
        round(34, q, x, y).map(([a, b]) => v(a, b, z)),
        [0, 0, -1],
      );
    m.part('peach', (t) => disk(t, r, 0, 0, -0.02), { gloss: 0.1, casts: false });
    m.part(
      'snow',
      (t) =>
        facing(
          t,
          Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * TAU;
            return v(cos(a) * r * 0.9, sin(a) * r * 0.52, -0.03);
          }),
          [0, 0, -1],
        ),
      { gloss: 0.8, casts: false },
    );
    m.toy(
      {
        name: 'enormous eye',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Everybody wave!',
          'Blink. (Whoosh.)',
          'He’s writing something down. Look interesting.',
          'It’s only Professor Marsh. Wave at the professor.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, r * 2.2, 0], by: 0.1, every: 0.8 }, () => {
          m.part('teal', (t) => disk(t, r * 0.47, 0, -r * 0.03, -0.04), shiny);
          m.part(
            'lagoon',
            (t) =>
              around(16, (c, s) =>
                facing(
                  t,
                  [
                    v(c * r * 0.24 - s * 0.03, -r * 0.03 + s * r * 0.24 + c * 0.03, -0.045),
                    v(c * r * 0.44, -r * 0.03 + s * r * 0.44, -0.045),
                    v(c * r * 0.24 + s * 0.03, -r * 0.03 + s * r * 0.24 - c * 0.03, -0.045),
                  ],
                  [0, 0, -1],
                ),
              ),
            flat,
          );
          m.part('ink', (t) => disk(t, r * 0.23, 0, -r * 0.03, -0.05), shiny);
          m.part(
            'snow',
            (t) => {
              disk(t, r * 0.09, r * 0.13, r * 0.13, -0.055);
              disk(t, r * 0.045, -r * 0.1, -r * 0.13, -0.055);
            },
            flat,
          );
        });
        // The lid comes down.
        appears(m, [0, r * 0.4, -0.06], () =>
          m.move({ k: 'flicker', at: [0, r * 0.75, 0], by: 0.75, rate: 0.6 }, () =>
            m.part(
              'blush',
              (t) =>
                facing(
                  t,
                  Array.from({ length: 20 }, (_, i) => {
                    const a = (i / 19) * (TAU / 2);
                    return v(cos(a) * r * 0.93, r * 0.05 + sin(a) * r * 0.68, -0.07);
                  }),
                  [0, 0, -1],
                ),
              { gloss: 0.1, casts: false },
            ),
          ),
        );
      },
    );
    m.part('walnut', (t) => {
      for (let i = 0; i < 7; i++) {
        const a = 0.55 + i * 0.34;
        pipe(
          t,
          [v(cos(a) * r * 0.86, sin(a) * r * 0.52, -0.05), v(cos(a) * r * 0.99, sin(a) * r * 0.7, -0.09)],
          [0.03, 0.008],
          4,
        );
      }
    });
    // The barrel of the thing he's looking down.
    m.part('ink', (t) => loop(t, 0, 0, -0.08, r * 1.05, 0.12, 38, 8), shiny);
    m.part('chrome', (t) => loop(t, 0, 0, -0.03, r * 1.19, 0.06, 38, 6), shiny);
  },
});

/** Our own microscope: it's looking at something smaller. */
export const scope = piece({
  id: 'in_i021_2_scope',
  name: 'Microscope',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'teal',
        (t) => {
          bx(t, 0, 0, 0.15, 1.2, 0.2, 1.4, 0.08);
          pipe(
            t,
            bend([0, 0.15, 0.62], [0, 1.4, 1.0], [0, 2.05, 0.35], 8),
            [0.24, 0.22, 0.2, 0.2, 0.2, 0.19, 0.18, 0.17],
            10,
          );
          bx(t, 0, 0.88, 0.0, 0.95, 0.1, 0.85, 0.03);
          rod(t, v(0, 0.92, 0.6), v(0, 0.92, 0.2), 0.1, 8);
        },
        shiny,
      );
      m.at({ at: [0, 1.55, 0.05], lean: 20 }, () => {
        m.part('snow', (t) => drum(t, 0, 0, 0, 1.0, 0.2, 16, 0.03), shiny);
        m.part(
          'ink',
          (t) => {
            drum(t, 0, 0, 0.98, 1.2, 0.15, 14, 0.02);
            drum(t, 0, 0, 0.3, 0.38, 0.215, 16, 0.01);
          },
          satin,
        );
        m.part(
          'gold',
          (t) => {
            lathe(t, [p(0, -0.42), p(0.07, -0.42), p(0.12, -0.1), p(0.2, 0.0), p(0, 0.02)], 13);
            for (const s of SIDES) plate(t, s * 0.0, 0.1, s * 0.2, 0.05, 0.05, 8);
          },
          shiny,
        );
      });
      m.part(
        'gold',
        (t) => {
          for (const s of SIDES) {
            rod(t, v(s * 0.16, 1.35, 0.72), v(s * 0.38, 1.35, 0.72), 0.13, 12);
          }
        },
        shiny,
      );
      // What's on it: a crumb, with its own lab.
      m.toy(
        {
          name: 'microscope',
          kind: 'once',
          secs: 3,
          sound: 'whirr',
          says: [
            'It’s a crumb. It’s ENORMOUS.',
            '…there’s a smaller room in there. With a party.',
            'Who’s looking at who? Whom. Who’s looking at whom?',
          ],
        },
        () => {
          m.part('ice', (t) => bx(t, 0, 0.99, -0.12, 0.6, 0.03, 0.24, 0.005), { gloss: 1 });
          m.part('crust', (t) => ball(t, 0, 1.04, -0.12, 0.05, 0.7, 7, 4));
          appears(m, [0, 1.1, -0.1], () => {
            m.lamp([0, 1.2, -0.5], 'neongreen', 0.8, 2.6);
            for (let i = 0; i < 6; i++)
              m.move(
                { k: 'ride', way: [cos(i * 1.05) * 0.5, 0.5, sin(i * 1.05) * 0.5], every: 1.1, phase: i / 6 },
                () =>
                  m.part(
                    'neongreen',
                    (t) => ball(t, cos(i * 1.05) * 0.12, 1.05, -0.12 + sin(i * 1.05) * 0.12, 0.045, 1, 6, 4),
                    lit,
                  ),
              );
          });
        },
      );
    });
    const k = o.s;
    m.solid(-0.6 * k, 0.6 * k, -0.55 * k, 0.85 * k, 2.2);
    m.place([0, 0, -0.95 * k], 'work', 'work', 180);
  },
});

/** Soap. On a chain. Nobody's allowed to say the word. */
export const soap = piece({
  id: 'in_i021_2_soap',
  name: 'Bar of soap, on guard',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'soap',
        kind: 'once',
        secs: 2.6,
        sound: 'woof',
        says: [
          'Woof! (Bubbles.)',
          'He’s never bitten anyone. He’s wiped out millions.',
          'DOWN, Lavender! Down!',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0.4], by: 0.1, every: 0.3 }, () => {
          m.part(
            'mauve',
            (t) => {
              warp(
                t,
                (q) => egg(q, 0, 0.42, 0, 0.52, 0.32, 0.42, 16, 8),
                (x, y, z) => v(x, y, z),
              );
              for (const s of SIDES)
                for (const z of [-0.22, 0.22]) pipe(t, [v(s * 0.3, 0.22, z), v(s * 0.32, 0.05, z)], 0.09, 8);
              pipe(
                t,
                bend([0, 0.55, 0.38], [0, 0.85, 0.6], [0.1, 0.95, 0.5], 4),
                [0.07, 0.06, 0.05, 0.04],
                6,
              );
              for (const s of SIDES) egg(t, s * 0.42, 0.66, -0.12, 0.09, 0.19, 0.13, 8, 5);
            },
            { gloss: 1 },
          );
          m.part('lilac', (t) => board(t, heart(0.3, 0, 0.36), -0.44, 0.05, 0.01), satin);
          eyes(m, 0, 0.64, -0.34, 0.13, 0.065);
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0.5, 0.2), p(0.54, 0.23), p(0.5, 0.28)], 18);
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              for (const [x, y, z, r] of [
                [0.3, 0.76, -0.05, 0.1],
                [0.18, 0.82, 0.08, 0.08],
                [-0.25, 0.78, 0.1, 0.09],
              ] as const)
                ball(t, x, y, z, r, 1, 8, 5);
            },
            shiny,
          );
        });
        appears(m, [0, 0.9, 0], () => {
          for (let i = 0; i < 7; i++)
            m.move(
              { k: 'ride', way: [cos(i * 0.9) * 0.6, 0.9, sin(i * 0.9) * 0.5], every: 1.4, phase: i / 7 },
              () =>
                m.part(
                  'ice',
                  (t) =>
                    ball(t, cos(i * 0.9) * 0.25, 0.8, sin(i * 0.9) * 0.25, 0.06 + (i % 3) * 0.03, 1, 8, 5),
                  { clear: true, gloss: 1, casts: false },
                ),
            );
        });
      },
    );
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < 7; i++)
          loop(t, 0.5 + i * 0.13, 0.05 + (i < 2 ? 0.1 - i * 0.05 : 0), 0.35, 0.06, 0.016, 9, 4);
        rod(t, v(1.4, 0, 0.35), v(1.4, 0.5, 0.35), 0.04, 6);
      },
      shiny,
    );
    m.solidRound(0, 0, 0.5, 0.8);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I021-2',
  name: 'Microscope lab',
  w: 10.4,
  d: 6.8,
  h: 3.6,
  shape: 'cut',
  floor: 'concrete',
  paper: 'half',
  dim: 0.45,
  paint: {
    floor: 'snow',
    floor2: 'mist',
    wall: 'pistachio',
    wall2: 'teal',
    trim: 'snow',
    wood: 'larch',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Don’t look up. All right, look up.',
    'Wipe your feet. Actually, no. Never do that.',
    'They’ve had cake. They’ve doubled.',
    'He’s been watching since breakfast.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.3, w: 1.8, h: 1.5, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.3, w: 1.8, h: 1.5, up: 0.9 },
    { kind: 'window', wall: 5, along: -0.2, w: 1.7, h: 1.4, up: 1.25 },
  ],
  pieces: [
    { p: 'in_i021_2_eye', wall: [3, 0.2, 2.0], o: { r: 1.15 } },
    { p: 'in_i021_2_slide', at: [0.1, 0, -0.3], o: { r: 2.7 } },
    { p: 'in_i021_2_scope', at: [3.75, 0, 0.9], deg: 34, o: { s: 1.25 } },
    { p: 'in_i021_2_soap', at: [-3.55, 0, -0.7], deg: -24 },
    { p: 'in_lab_bench', at: [-3.6, 0, 1.55], deg: -45, o: { w: 1.8, skin: 'teal' } },
    { p: 'in_pegs', wall: [5, 1.3, 1.35], o: { n: 3, of: 'aprons', boots: false } },
    { p: 'in_pendant', at: [3.3, 0, -0.9], o: { skin: 'butter', drop: 1.0, kind: 'ball' } },
    { p: 'in_pendant', at: [-3.4, 0, -0.1], o: { skin: 'butter', drop: 1.0, kind: 'ball' } },
  ],
};
export default room;
