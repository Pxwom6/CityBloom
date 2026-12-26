import { catSitting, steam } from '../../../kit/shelves/insideHome';
import { penguin } from '../../../kit/shelves/insideShop';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bow,
  bx,
  chip,
  disc,
  egg,
  eyes,
  flat,
  lit,
  loop,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
} from './_shed';

/** The stove maker's, inside its own stove: the aunts stand round the wall in their hats, and each has something on. */

/** One of the aunts: a pot-bellied stove with pearls and a hat, her door her apron. */
export const aunt = piece({
  id: 'in_i002_2_aunt',
  name: 'Stove',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('How big', 1, 0.3, 1.6, 0.05),
    skin: skin('tomato'),
    has: pick('Inside', ['fire', 'buns', 'cat', 'socks', 'soup'], 'fire'),
    hat: pick('Hat', ['flowers', 'kettle', 'bow', 'pan', 'top'], 'flowers'),
    pipe: size('Pipe up to', 0, 0, 5, 0.1),
  },
  build(o, m) {
    const s = o.s;
    m.at({ scale: s }, () => {
      const c = o.skin;
      // Feet, skirt, tummy, shoulders.
      m.part('iron', (t) =>
        around(
          4,
          (a, b) =>
            pipe(
              t,
              bend([a * 0.34, 0.32, b * 0.34], [a * 0.52, 0.26, b * 0.52], [a * 0.46, 0, b * 0.46], 3),
              [0.08, 0.06, 0.085],
              7,
            ),
          0.78,
          7.06,
        ),
      );
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [
              p(0, 0.24),
              p(0.4, 0.24),
              p(0.5, 0.32),
              p(0.63, 0.62),
              p(0.62, 0.92),
              p(0.46, 1.2),
              p(0.34, 1.32),
              p(0.36, 1.44),
              p(0, 1.46),
            ],
            22,
          ),
        { gloss: 0.85 },
      );
      m.part(
        'gold',
        (t) => {
          hoop(t, 0, 0.33, 0, 0.52, 0.03, 22, 6);
          hoop(t, 0, 1.24, 0, 0.43, 0.024, 20, 5);
        },
        shiny,
      );
      // Pearls, and a face over them.
      m.part(
        'snow',
        (t) =>
          around(
            9,
            (a, b) => ball(t, a * 0.4, 1.18 - Math.abs(b) * 0.06, b * 0.4, 0.042, 1, 7, 4),
            3.4,
            6.02,
          ),
        shiny,
      );
      m.part(
        `${c}+`,
        (t) => {
          for (const k of SIDES)
            pipe(
              t,
              bend([k * 0.48, 1.08, -0.05], [k * 0.86, 0.98, -0.12], [k * 0.6, 0.66, -0.3], 5),
              [0.09, 0.075, 0.06],
              8,
            );
        },
        { gloss: 0.8 },
      );
      m.part(
        'snow',
        (t) => {
          for (const k of SIDES) ball(t, k * 0.58, 0.65, -0.32, 0.085, 1, 8, 5);
        },
        matt,
      );
      m.at({ at: [0, 1.38, 0] }, () => {
        m.part(c, (t) => ball(t, 0, 0.16, 0, 0.33, 0.8, 18, 9), { gloss: 0.85 });
        eyes(m, 0, 0.2, -0.265, 0.1, 0.055);
        smile(m, 0, 0.1, -0.325, 0.16, 0.014, 'wine');
        m.part('icing', (t) => {
          for (const k of SIDES) egg(t, k * 0.19, 0.1, -0.262, 0.045, 0.03, 0.02, 7, 4);
        });
        m.at({ at: [0, 0.4, 0] }, () => {
          if (o.hat === 'flowers') {
            m.part(
              'straw',
              (t) =>
                lathe(
                  t,
                  [p(0, -0.02), p(0.42, -0.02), p(0.43, 0.01), p(0.22, 0.03), p(0.19, 0.15), p(0, 0.17)],
                  18,
                ),
              matt,
            );
            for (const [i, q] of (['flamingo', 'sunflower', 'snow', 'tomato', 'mauve'] as const).entries())
              m.part(q, (t) => {
                const a = 3.5 + i * 0.55;
                ball(t, cos(a) * 0.26, 0.08, sin(a) * 0.26, 0.075, 0.8, 7, 4);
              });
            m.part('leaf', (t) =>
              around(4, (a, b) => egg(t, a * 0.31, 0.05, b * 0.31, 0.07, 0.02, 0.05, 6, 3), 3.7, 5.6),
            );
          } else if (o.hat === 'kettle') {
            m.part(
              'lagoon',
              (t) => {
                lathe(t, [p(0, 0), p(0.2, 0), p(0.23, 0.1), p(0.14, 0.25), p(0, 0.28)], 14);
                pipe(t, [v(0.18, 0.08, 0), v(0.3, 0.16, 0), v(0.36, 0.26, 0)], [0.05, 0.035, 0.03], 6);
                ball(t, 0, 0.3, 0, 0.035, 1, 6, 4);
              },
              shiny,
            );
            m.part('oak', (t) => pipe(t, bend([-0.16, 0.2, 0], [0, 0.6, 0], [0.16, 0.2, 0], 6), 0.022, 5));
            steam(m, 0.38, 0.3, 0, 2, 'snow', 1.3);
          } else if (o.hat === 'bow') {
            m.at({ at: [0.05, 0.06, -0.12], lean: 20, tip: 8 }, () => bow(m, 'sunflower', 0.62, 0));
          } else if (o.hat === 'pan') {
            m.part(
              'iron',
              (t) => {
                lathe(t, [p(0, 0), p(0.27, 0), p(0.31, 0.08), p(0.28, 0.08), p(0, 0.03)], 16);
                rod(t, v(-0.28, 0.06, 0), v(-0.72, 0.13, 0), 0.03, 6);
              },
              satin,
            );
            m.part('snow', (t) => egg(t, 0, 0.06, 0, 0.2, 0.02, 0.17, 10, 3), satin);
            m.part('sunflower', (t) => ball(t, 0.03, 0.08, -0.02, 0.07, 0.6, 8, 4), shiny);
          } else {
            m.part(
              'navy',
              (t) => {
                drum(t, 0, 0, -0.02, 0.02, 0.34, 18, 0.01);
                drum(t, 0, 0, 0.01, 0.38, 0.2, 16, 0.02, 0.23);
              },
              satin,
            );
            m.part('tomato', (t) => lathe(t, [p(0.207, 0.03), p(0.212, 0.12)], 16));
          }
        });
      });
      if (o.pipe > 0)
        m.part(
          'iron',
          (t) => {
            const top = o.pipe / s;
            pipe(t, [v(0, 1.2, 0.36), v(0, 1.75, 0.42), v(0, 2.0, 0.42), v(0, top, 0.42)], 0.11, 10);
            for (const y of [2.05, 2.6]) hoop(t, 0, y, 0.42, 0.12, 0.025, 12, 5);
          },
          satin,
        );
      // Her door. Behind it: well.
      const says = {
        fire: ['Ooh, the draught, dear.', 'Lit since Easter.', 'Come in, warm your hands. Not that far in.'],
        buns: ['Buns! Take two, you’re all elbows.', 'Ten more minutes, she says. She always says.'],
        cat: ['Not that one. That one’s let.', 'It’s the only place it can hear itself purr.'],
        socks: ['Sunday’s. Warm as toast.', 'That isn’t toast.'],
        soup: ['Tomato. It’s always tomato.', 'Blow on it, dear.'],
      }[o.has];
      m.toy(
        {
          name: `${o.has === 'cat' ? 'let' : o.has === 'buns' ? 'bun' : ''} stove`.trim(),
          sound: o.has === 'cat' ? 'meow' : o.has === 'fire' ? 'fire' : 'creak',
          says,
          on: o.has === 'fire',
        },
        () => {
          m.part('soot', (t) => board(t, round(18, 0.27, 0, 0.72), -0.625, 0.05), { ...flat, gloss: 0.3 });
          m.part(
            o.has === 'cat' ? 'dusk' : 'flame',
            (t) => board(t, round(16, 0.235, 0, 0.72), -0.633, 0.01),
            lit,
          );
          m.lamp([0, 0.75, -0.95], 'flame', o.has === 'cat' ? 0.4 : 1.1, 3.4);
          m.move({ k: 'open', axis: [0, 1, 0], at: [0.29, 0, -0.62], by: -2.0 }, () => {
            m.part(
              'iron',
              (t) => {
                board(t, round(18, 0.3, 0, 0.72), -0.7, 0.07, 0.02);
                for (const y of [0.55, 0.89]) bx(t, 0.3, y - 0.03, -0.655, 0.1, 0.06, 0.05, 0.012);
              },
              satin,
            );
            m.part(
              'gold',
              (t) => {
                loop(t, 0, 0.72, -0.7, 0.24, 0.022, 18, 5);
                ball(t, -0.22, 0.72, -0.74, 0.04, 1, 7, 4);
                for (const x of [-0.09, 0, 0.09]) bx(t, x, 0.6, -0.71, 0.035, 0.24, 0.02, 0.008);
              },
              shiny,
            );
          });
          appears(m, [0, 0.55, -0.62], () => {
            if (o.has === 'fire') {
              for (const [x, h, k] of [
                [-0.12, 0.26, 'flame'],
                [0.12, 0.28, 'flame'],
                [0, 0.38, 'neonyellow'],
              ] as const)
                m.move({ k: 'flicker', at: [x, 0.52, -0.68], by: 0.22, rate: 0.8 }, () =>
                  m.part(
                    k,
                    (t) =>
                      lathe(
                        t,
                        [p(0, 0.5), p(0.08, 0.57), p(0.05, 0.5 + h * 0.6), p(0, 0.5 + h)],
                        6,
                        x,
                        -0.68,
                      ),
                    lit,
                  ),
                );
            } else if (o.has === 'cat')
              m.at({ at: [0, 0.5, -0.66], scale: 0.92 }, () => catSitting(m, 'ginger'));
            else {
              m.part('chrome', (t) => bx(t, 0, 0.56, -0.8, 0.5, 0.025, 0.44, 0.01), shiny);
              if (o.has === 'buns')
                m.part(
                  'bread',
                  (t) => {
                    for (const x of [-0.15, 0, 0.15])
                      for (const z of [-0.92, -0.76]) egg(t, x, 0.61, z, 0.075, 0.06, 0.075, 8, 5);
                  },
                  satin,
                );
              if (o.has === 'soup')
                m.part(
                  'tomato2',
                  (t) => lathe(t, [p(0, 0.59), p(0.12, 0.59), p(0.17, 0.72), p(0, 0.7)], 14, 0, -0.82),
                  shiny,
                );
              if (o.has === 'socks')
                for (const [x, q] of [
                  [-0.13, 'lagoon'],
                  [0.02, 'sunflower'],
                  [0.16, 'flamingo'],
                ] as const)
                  m.part(q, (t) =>
                    pipe(
                      t,
                      [v(x, 0.62, -0.7), v(x, 0.62, -0.95), v(x, 0.44, -1.03), v(x - 0.03, 0.36, -1.12)],
                      [0.055, 0.05, 0.05, 0.04],
                      6,
                    ),
                  );
              steam(m, 0, 0.7, -0.85, 3, 'snow', 1.3);
            }
          });
        },
      );
    });
    m.solidRound(0, 0, 0.6 * s, 1.5 * s);
    m.place([0, 0, -1.45 * Math.max(0.8, s)], 'watch', 'stand', 180);
  },
});

/** The smallest stove there is, and a penguin with his money ready. He says it's a fridge. */
export const buyer = piece({
  id: 'in_i002_2_buyer',
  name: 'Penguin buying a stove',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('walnut', (t) => drum(t, -0.42, 0, 0, 0.34, 0.32, 14, 0.03), satin);
    m.part('mintice', (t) => disc(t, -0.42, 0.343, 0, 0.27, 14), flat);
    m.at({ at: [-0.42, 0.35, 0], scale: 0.34 }, () => {
      m.part(
        'flamingo',
        (t) =>
          lathe(t, [p(0, 0.16), p(0.4, 0.16), p(0.6, 0.55), p(0.55, 0.95), p(0.33, 1.25), p(0, 1.32)], 14),
        shiny,
      );
      m.part(
        'iron',
        (t) => {
          around(
            4,
            (a, b) => rod(t, v(a * 0.32, 0.3, b * 0.32), v(a * 0.42, 0, b * 0.42), 0.07, 5),
            0.78,
            7.06,
          );
          rod(t, v(0, 1.25, 0.1), v(0, 2.1, 0.1), 0.12, 8);
          drum(t, 0, 0.1, 2.05, 2.2, 0.22, 10, 0.02);
        },
        satin,
      );
      m.part('flame', (t) => board(t, round(12, 0.24, 0, 0.62), -0.62, 0.05), { glow: 0.8 });
    });
    m.toy(
      {
        name: 'penguin',
        kind: 'once',
        secs: 2.8,
        sound: 'till',
        says: [
          '“That one. Is it cold inside? It could be colder.”',
          'He’s paying in fish. We take fish.',
          'It’s for his mother. She feels the heat.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.32, 0, 0], by: 0.14, every: 0.6 }, () => {
          m.at({ at: [0.32, 0, 0.02], deg: 34, scale: 2.1 }, () => penguin(m));
          m.part(
            'steel',
            (t) => {
              egg(t, 0.02, 0.5, -0.3, 0.13, 0.06, 0.03, 9, 5);
              board(t, [p(0.12, 0.5), p(0.22, 0.57), p(0.22, 0.43)], -0.315, 0.03);
            },
            shiny,
          );
          m.part('tomato', (t) => lathe(t, [p(0.17, 0.79), p(0.19, 0.83), p(0.17, 0.87)], 12, 0.33, 0.0));
        }),
    );
  },
});

/** Bands of iron round the inside, with rivets as big as plates. */
export const band = piece({
  id: 'in_i002_2_band',
  name: 'Iron band',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2.2, 0.5, 6, 0.02),
    h: size('How high', 0.2, 0.1, 0.6, 0.02),
    n: count('Rivets', 3, 0, 9),
  },
  build(o, m) {
    m.part('iron', (t) => soft(t, -o.w / 2, o.w / 2, 0, o.h, -0.07, 0, 0.02), satin);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++)
          ball(t, -o.w / 2 + ((i + 0.5) / o.n) * o.w, o.h / 2, -0.075, 0.055, 1, 7, 4);
      },
      shiny,
    );
  },
});

/** The stove's own fire door, from the inside: bars, and the evening glow behind them. */
export const grate = piece({
  id: 'in_i002_2_grate',
  name: 'Fire bars',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.4, 1, 4, 0.1), h: size('Height', 1.5, 0.6, 2.4, 0.1) },
  build(o, m) {
    const { w, h } = o;
    m.part(
      'iron',
      (t) => {
        soft(t, -w / 2 - 0.12, w / 2 + 0.12, -0.14, 0.02, -0.16, 0, 0.03);
        soft(t, -w / 2 - 0.12, w / 2 + 0.12, h - 0.02, h + 0.14, -0.16, 0, 0.03);
        for (const s of SIDES)
          soft(t, s * (w / 2 + 0.05) - 0.08, s * (w / 2 + 0.05) + 0.08, -0.1, h + 0.1, -0.16, 0, 0.03);
      },
      satin,
    );
    m.part('soot', (t) => chip(t, 0, 0, -0.02, w, h), flat);
    m.toy(
      {
        name: 'big fire',
        on: true,
        sound: 'fire',
        says: ['That’s the building’s own. We just work here.', 'It’s snoring. Listen. Hrrrrmmm.'],
      },
      () => {
        for (let i = 0; i < 7; i++) {
          const x = (-0.42 + i * 0.14) * w;
          const k = 0.6 + ((i * 5) % 4) * 0.12;
          m.move({ k: 'flicker', at: [x, 0, -0.05], by: 0.2, rate: 0.5 + (i % 3) * 0.2 }, () => {
            m.part(
              i % 2 ? 'flame' : 'marigold',
              (t) =>
                board(
                  t,
                  [
                    p(x - 0.2, 0),
                    p(x + 0.2, 0),
                    p(x + 0.17, h * k * 0.4),
                    p(x + 0.02, h * k),
                    p(x - 0.15, h * k * 0.5),
                  ],
                  -0.05 - (i % 2) * 0.01,
                  0.01,
                ),
              lit,
            );
            m.part(
              'neonyellow',
              (t) =>
                board(
                  t,
                  [
                    p(x - 0.1, 0),
                    p(x + 0.1, 0),
                    p(x + 0.07, h * k * 0.3),
                    p(x, h * k * 0.55),
                    p(x - 0.08, h * k * 0.3),
                  ],
                  -0.068,
                  0.006,
                ),
              lit,
            );
          });
        }
        m.lamp([0, h * 0.4, -0.9], 'flame', 1.7, 6);
      },
    );
    m.part(
      'iron',
      (t) => {
        for (let i = 0; i <= 6; i++)
          rod(t, v((-0.5 + i / 6) * w, -0.05, -0.12), v((-0.5 + i / 6) * w, h + 0.05, -0.12), 0.045, 6);
      },
      satin,
    );
  },
});

/** A scuttle with a shovel in it; the coal has eyes, somewhere. */
export const scuttle = piece({
  id: 'in_i002_2_scuttle',
  name: 'Coal scuttle',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0, 0), p(0.26, 0), p(0.38, 0.42), p(0.35, 0.42), p(0, 0.3)], 14);
        pipe(t, bend([-0.34, 0.4, 0], [0, 0.95, 0], [0.34, 0.4, 0], 7), 0.022, 5);
      },
      shiny,
    );
    m.part(
      'slate',
      (t) => {
        around(7, (c, s, i) => egg(t, c * 0.2, 0.42 + (i % 2) * 0.05, s * 0.2, 0.12, 0.09, 0.11, 6, 4));
        egg(t, 0, 0.52, 0, 0.14, 0.1, 0.12, 6, 4);
      },
      { gloss: 0.7, crease: 15 },
    );
    m.toy(
      {
        name: 'coal',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          'Put me back, please, I’m having a rest.',
          'One of them blinked.',
          'Three hundred million years old and not up yet.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.1, 0] }, () => {
          m.part('slate-', (t) => egg(t, 0.03, 0.56, -0.12, 0.13, 0.11, 0.1, 7, 5), {
            gloss: 0.7,
            crease: 15,
          });
          eyes(m, 0.03, 0.6, -0.2, 0.045, 0.034);
        });
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I002-2',
  name: 'Stove maker',
  w: 10.4,
  d: 7.4,
  h: 3.6,
  shape: 'round',
  floor: 'tiles',
  paper: 'plain',
  dim: 0.3,
  paint: {
    floor: 'larch',
    floor2: 'crust',
    wall: 'rose',
    wall2: 'rose',
    trim: 'slate',
    wood: 'walnut',
    one: 'lagoon',
    two: 'sunflower',
    three: 'tomato',
  },
  says: [
    'We work inside. It’s cosy. Don’t touch the walls.',
    'Say hello to the big one first or there’s a mood.',
    'She takes logs, coal and compliments.',
    'Winter? We don’t get winter in here.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, c: 'navy' },
    { kind: 'window', wall: 3, along: 0, w: 1.2, h: 1.3, up: 1.3, top: 'round', c: 'slate' },
    { kind: 'window', wall: 11, along: 0, w: 1.2, h: 1.3, up: 1.3, top: 'round', c: 'slate' },
  ],
  pieces: [
    { p: 'in_i002_2_grate', wall: ['back', 0, 0.95], o: { w: 2, h: 1.5 } },
    {
      p: 'in_i002_2_aunt',
      at: [2.55, 0, 1.55],
      deg: 32,
      o: { s: 1.25, skin: 'teal', has: 'buns', hat: 'flowers', pipe: 3.5 },
    },
    {
      p: 'in_i002_2_aunt',
      at: [3.75, 0, -0.3],
      deg: 62,
      o: { s: 0.95, skin: 'plum', has: 'fire', hat: 'kettle' },
    },
    {
      p: 'in_i002_2_aunt',
      at: [-2.55, 0, 1.6],
      deg: -30,
      o: { s: 1.1, skin: 'navy', has: 'cat', hat: 'bow', pipe: 3.5 },
    },
    {
      p: 'in_i002_2_aunt',
      at: [-3.85, 0, -0.1],
      deg: -58,
      o: { s: 0.9, skin: 'sunflower', has: 'socks', hat: 'pan' },
    },
    { p: 'in_i002_2_buyer', at: [1.9, 0, -1.35], deg: 6 },
    { p: 'in_i002_2_scuttle', at: [0.95, 0, 2.3] },
    {
      p: 'in_rug',
      at: [-0.1, 0, 0.35],
      o: { w: 2.6, d: 2.2, round: true, kind: 'rings', a: 'tomato', b: 'cream' },
    },
    { p: 'in_rocker', at: [-0.75, 0, 0.75], deg: -165, o: { skin: 'walnut', pillow: 'teal' } },
    { p: 'in_workbench', wall: [2, 0.1], o: { w: 1.6, of: 'teapots', tools: false } },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((w) => ({
      p: 'in_i002_2_band',
      wall: [w, 0, 2.95] as [number, number, number],
      o: { w: 2.3, n: 3 },
    })),
    { p: 'in_doormat', at: [0, 0, -3.3], o: { w: 1.2 } },
  ],
};
export default room;
