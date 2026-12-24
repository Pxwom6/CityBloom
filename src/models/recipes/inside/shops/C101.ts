import { count, pick, piece, size, skin, yes } from '../../../../inside/furniture';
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
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, blot, brolly, flat, furled, patch, shiny } from './_highstreet';

/** The stair-step row: umbrellas, taller umbrellas, and through the last arch, up another step, a customer who needs one. */

const CLOTH = ['tomato', 'sunflower', 'navy', 'flamingo', 'teal', 'marigold', 'plum', 'leaf'];

/** Each shop's own front, seen from behind: a coloured wall with the top it has over the street. */
export const front = piece({
  id: 'in_c101_front',
  name: 'Shaped wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3.8, 2, 6, 0.1),
    h: size('Height', 2.8, 1.6, 4.4, 0.1),
    top: pick('Top', ['arch', 'peak', 'step'], 'arch'),
    skin: skin('sky'),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const q: P2[] = [p(-x, 0), p(x, 0), p(x, h - 0.55)];
    if (o.top === 'arch')
      for (let i = 0; i <= 10; i++)
        q.push(p(cos((i / 10) * 3.14159) * x * 0.94, h - 0.5 + sin((i / 10) * 3.14159) * 0.5));
    else if (o.top === 'peak') q.push(p(x, h - 0.5), p(0, h + 0.15), p(-x, h - 0.5));
    else
      q.push(
        p(x * 0.72, h - 0.55),
        p(x * 0.72, h - 0.25),
        p(x * 0.4, h - 0.25),
        p(x * 0.4, h + 0.05),
        p(-x * 0.4, h + 0.05),
        p(-x * 0.4, h - 0.25),
        p(-x * 0.72, h - 0.25),
        p(-x * 0.72, h - 0.55),
      );
    q.push(p(-x, h - 0.55));
    m.part(o.skin, (t) => board(t, q, -0.06, 0.06), { gloss: 0.1, crease: 20 });
    m.part(
      'trim',
      (t) =>
        pipe(
          t,
          q.slice(2).map(([a, b]) => v(a, b, -0.07)),
          0.045,
          6,
        ),
      { gloss: 0.4 },
    );
    m.part(`${o.skin}-`, (t) => soft(t, -x, x, 0, 0.16, -0.1, 0, 0.02), { gloss: 0.3 });
  },
});

/** A tub of them, rolled up, like flowers. */
export const tub = piece({
  id: 'in_c101_tub',
  name: 'Tub of umbrellas',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall they are', 0.9, 0.4, 2.2, 0.05),
    n: count('How many', 7, 3, 12),
    skin: skin('brass'),
  },
  build(o, m) {
    const r = 0.2 + o.h * 0.1;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(r * 0.8, 0),
            p(r, o.h * 0.42),
            p(r * 1.06, o.h * 0.45),
            p(r * 0.92, o.h * 0.44),
            p(r * 0.74, 0.05),
            p(0, 0.05),
          ],
          16,
        ),
      shiny,
    );
    for (let i = 0; i < o.n; i++) {
      const a = i * 2.4;
      const k = r * 0.62 * Math.sqrt((i + 0.4) / o.n);
      m.at({ at: [cos(a) * k, 0.04, sin(a) * k], deg: i * 67, tip: 4 + (i % 4) * 3 }, () =>
        furled(m, o.h * (0.94 + (i % 3) * 0.05), CLOTH[(i * 3) % 8]!, i),
      );
    }
    m.place([0, 0, -r - 0.45], 'shop', 'stand', 180);
  },
});

/** A row of black ones hung up by their handles. One of them is not an umbrella. */
export const row = piece({
  id: 'in_c101_row',
  name: 'Umbrellas on a rail',
  shelf: 'shop',
  zero: 'wall',
  params: {
    w: size('Width', 3, 1, 5, 0.1),
    h: size('How long', 0.9, 0.4, 2, 0.05),
    n: count('How many', 9, 3, 16),
    bat: yes('One is asleep', false),
    dark: yes('Black ones', false),
  },
  build(o, m) {
    m.part(
      'brass',
      (t) => pipe(t, [v(-o.w / 2 - 0.08, 0, -0.16), v(o.w / 2 + 0.08, 0, -0.16)], 0.024, 6),
      shiny,
    );
    m.part('oak', (t) => {
      for (const s of [-1, 1])
        soft(t, s * (o.w / 2) - 0.03, s * (o.w / 2) + 0.03, -0.05, 0.05, -0.18, 0, 0.01);
    });
    const who = Math.floor(o.n * 0.35);
    for (let i = 0; i < o.n; i++) {
      const x = o.w / 2 - ((i + 0.5) * o.w) / o.n;
      if (o.bat && i === who) continue;
      m.at({ at: [x, -o.h * 0.97, -0.16], deg: 90 }, () =>
        furled(m, o.h, o.dark ? (i % 4 === 2 ? 'navy' : 'iron') : CLOTH[(i * 5 + 1) % 8]!, i % 3),
      );
    }
    if (!o.bat) return;
    const x = o.w / 2 - ((who + 0.5) * o.w) / o.n;
    m.toy(
      {
        name: 'black umbrella',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        says: [
          'That one isn’t for sale. That one is asleep.',
          'It came in with the others. Nobody liked to say.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, -0.18], by: 0.2, every: 1.3 }, () => {
          m.part(
            'iron',
            (t) => {
              ball(t, x, -0.4, -0.2, 0.12, 1.5, 10, 6);
              ball(t, x, -0.66, -0.21, 0.09, 1, 9, 5);
              for (const s of [-1, 1]) {
                lathe(t, [p(0.034, -0.8), p(0.045, -0.7), p(0, -0.68)].reverse(), 6, x + s * 0.06, -0.21);
                pipe(t, [v(x + s * 0.03, -0.24, -0.19), v(x + s * 0.03, 0, -0.17)], 0.014, 5);
              }
            },
            { gloss: 0.3 },
          );
          m.part('ink', (t) => ball(t, x - 0.045, -0.4, -0.225, 0.115, 1.5, 9, 6), { gloss: 0.4 });
          m.part('ink', (t) => ball(t, x + 0.045, -0.4, -0.225, 0.115, 1.5, 9, 6), { gloss: 0.4 });
          m.part('icing', (t) => ball(t, x, -0.655, -0.3, 0.016, 1, 5, 3));
        });
        appears(m, [x, -0.67, -0.29], () =>
          m.part(
            'neonyellow',
            (t) => {
              for (const s of [-1, 1]) ball(t, x + s * 0.035, -0.68, -0.285, 0.026, 1, 7, 4);
            },
            { glow: 0.8 },
          ),
        );
      },
    );
  },
});

/** One up, on a string from the ceiling. */
export const open = piece({
  id: 'in_c101_open',
  name: 'Umbrella, up',
  shelf: 'show',
  zero: 'ceiling',
  params: {
    drop: size('Hangs down', 0.4, 0.1, 2, 0.05),
    r: size('How big', 0.7, 0.2, 1.8, 0.05),
    a: skin('tomato'),
    b: skin('snow', 'And'),
    lean: count('Leans', 12, 0, 60),
  },
  build(o, m) {
    m.part('iron', (t) => pipe(t, [v(0, 0, 0), v(0, -o.drop, 0)], 0.006, 3), { casts: false });
    m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.4, every: 9 + o.r * 3, phase: o.drop }, () =>
      m.at({ at: [0, -o.drop - o.r * 1.35, 0], lean: o.lean }, () => brolly(m, o.r, o.r * 1.35, o.a, o.b)),
    );
  },
});

/** Try before you buy: a small cloud, a pull cord and a tray for what comes out of it. */
export const cloud = piece({
  id: 'in_c101_cloud',
  name: 'Rain, to try them in',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 2.5, 1.6, 3.4, 0.1), r: size('Tray', 0.75, 0.5, 1.4, 0.05) },
  build(o, m) {
    m.part(
      'verdigris',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(o.r, 0), p(o.r + 0.05, 0.12), p(o.r - 0.05, 0.13), p(o.r - 0.08, 0.05), p(0, 0.05)],
          20,
        ),
      shiny,
    );
    m.part('pool', (t) => patch(t, blot(o.r - 0.06, 0, 0, 1, 18), 0.08), { ...flat, gloss: 1 });
    // Somebody was already in it.
    m.at({ at: [o.r * 0.38, 0.07, o.r * 0.2], deg: 130 }, () => {
      m.part(
        'sunflower',
        (t) => {
          ball(t, 0, 0.09, 0.02, 0.12, 0.75, 10, 5);
          ball(t, 0, 0.22, -0.07, 0.075, 1, 9, 5);
        },
        { gloss: 0.8 },
      );
      m.part('marigold', (t) => soft(t, -0.03, 0.03, 0.2, 0.225, -0.19, -0.12, 0.01));
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.04, 0.245, -0.125, 0.011, 1, 5, 3);
        },
        shiny,
      );
      m.at({ at: [0.12, 0.05, 0], tip: -10 }, () => brolly(m, 0.2, 0.44, 'tomato', 'snow', 6));
    });
    const y = o.h;
    m.part(
      'snow',
      (t) => {
        for (const [x, q, z, r] of [
          [0, 0.05, 0, 0.36],
          [-0.36, -0.02, 0.03, 0.26],
          [0.36, -0.02, -0.02, 0.28],
          [0.14, 0.2, 0.05, 0.25],
          [-0.16, 0.16, -0.08, 0.22],
        ] as const)
          ball(t, x, y + q, z, r, 0.78, 12, 6);
      },
      { gloss: 0.1 },
    );
    m.part('iron', (t) => pipe(t, [v(0, y + 0.2, 0), v(0, m.high - 0.3, 0)], 0.008, 3), { casts: false });
    m.toy(
      {
        name: 'cloud',
        kind: 'once',
        secs: 5,
        sound: 'water',
        says: [
          'Light drizzle. We can do you a downpour on Thursdays.',
          'Every umbrella tried by hand. And by duck.',
        ],
      },
      () => {
        m.part('marigold', (t) => {
          pipe(t, [v(-0.42, y - 0.15, -0.1), v(-0.42, 1.25, -0.1)], 0.01, 4);
          ball(t, -0.42, 1.22, -0.1, 0.045, 1, 8, 5);
        });
        for (let i = 0; i < 16; i++) {
          const a = i * 2.4;
          const k = o.r * 0.62 * Math.sqrt((i + 0.5) / 16);
          const [x, z] = [cos(a) * k, sin(a) * k];
          m.move({ k: 'ride', way: [0, -(y - 0.3), 0], every: 0.7, phase: (i * 0.37) % 1 }, () =>
            appears(m, [x, y - 0.14, z], () =>
              m.part('pool', (t) => lathe(t, [p(0, y - 0.24), p(0.024, y - 0.2), p(0, y - 0.1)], 5, x, z), {
                gloss: 1,
                casts: false,
              }),
            ),
          );
        }
      },
    );
    m.solidRound(0, 0, o.r, 0.5);
    m.place([-o.r - 0.35, 0, -0.1], 'play', 'stand', -90);
  },
});

/** The customer in the third shop. It opened at the first try and fits, apart from the neck. */
export const giraffe = piece({
  id: 'in_c101_giraffe',
  name: 'Giraffe',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('How tall', 2.5, 1.6, 3.4, 0.1),
    up: size('Umbrella higher', 1.2, 0, 2, 0.05),
    a: skin('tomato'),
    b: skin('butter', 'And'),
  },
  build(o, m) {
    const k = o.h / 2.5;
    m.at({ scale: k }, () => {
      const hide = 'honey';
      // Legs, a long way down.
      m.part(
        hide,
        (t) => {
          for (const [x, z] of [
            [-0.17, -0.34],
            [0.17, -0.3],
            [-0.17, 0.36],
            [0.17, 0.32],
          ] as const)
            pipe(t, [v(x, 1.05, z * 0.9), v(x * 1.05, 0.55, z), v(x * 1.05, 0.08, z)], [0.1, 0.066, 0.06], 8);
          lathe(t, [p(0, 0), p(0, 0)], 3);
        },
        { gloss: 0.2 },
      );
      m.part(
        'walnut',
        (t) => {
          for (const [x, z] of [
            [-0.17, -0.34],
            [0.17, -0.3],
            [-0.17, 0.36],
            [0.17, 0.32],
          ] as const)
            drum(t, x * 1.05, z, 0, 0.12, 0.085, 9, 0.02, 0.07);
        },
        { gloss: 0.5 },
      );
      m.part(
        hide,
        (t) => {
          m.at({}, () => undefined);
          ball(t, 0, 1.14, 0.05, 0.36, 0.86, 13, 8);
          ball(t, 0, 1.2, -0.2, 0.28, 0.95, 12, 7);
          ball(t, 0, 1.12, 0.26, 0.27, 0.9, 12, 7);
        },
        { gloss: 0.2 },
      );
      const spots: [number, number, number, number][] = [
        [0.33, 1.2, 0.02, 0.09],
        [0.3, 1.02, 0.2, 0.08],
        [0.26, 1.32, 0.2, 0.08],
        [0.27, 1.05, -0.12, 0.07],
        [-0.33, 1.2, 0.02, 0.09],
        [-0.3, 1.02, 0.2, 0.08],
        [-0.26, 1.32, 0.2, 0.08],
        [-0.27, 1.05, -0.12, 0.07],
        [0.08, 1.42, 0.1, 0.09],
        [-0.1, 1.4, -0.02, 0.08],
        [0.02, 1.36, 0.34, 0.08],
        [0.24, 1.2, -0.3, 0.07],
        [-0.24, 1.2, -0.3, 0.07],
      ];
      m.part(
        'toast',
        (t) => {
          for (const [x, y, z, r] of spots) ball(t, x, y, z, r, 0.9, 7, 4);
        },
        { gloss: 0.2 },
      );
      m.move(
        { k: 'swing', axis: [1, 0, 0], at: [0, 1.3, 0.45], by: 0.25, every: 1.7 },
        () => {
          m.part(hide, (t) => pipe(t, [v(0, 1.24, 0.48), v(0, 0.95, 0.58)], 0.022, 5));
          m.part('walnut', (t) => ball(t, 0, 0.88, 0.6, 0.05, 1.7, 7, 5));
        },
        false,
      );
      m.toy(
        {
          name: 'giraffe',
          on: true,
          sound: 'swish',
          says: [
            '“Do you have it in a longer?”',
            'It keeps the ears dry. The knees are on their own.',
            'It has asked for the one in the window. The one in the next street’s window.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.3, -0.3], by: 0.045, every: 3.6 }, () => {
            const top = v(0, 2.2, -0.52);
            m.part(
              hide,
              (t) => {
                pipe(t, [v(0, 1.22, -0.28), v(0, 1.7, -0.42), top], [0.17, 0.125, 0.1], 9);
                ball(t, 0, 2.3, -0.56, 0.135, 0.92, 10, 6);
                soft(t, -0.09, 0.09, 2.17, 2.33, -0.88, -0.56, 0.06);
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.055, 2.38, -0.5), v(s * 0.07, 2.52, -0.48)], 0.02, 5);
                  pipe(t, [v(s * 0.1, 2.36, -0.5), v(s * 0.26, 2.42, -0.46)], [0.05, 0.02], 6);
                }
              },
              { gloss: 0.2 },
            );
            m.part('toast', (t) => {
              for (const [x, y, z, r] of [
                [0.12, 1.55, -0.38, 0.05],
                [-0.12, 1.62, -0.4, 0.05],
                [0.1, 1.82, -0.45, 0.045],
                [-0.09, 1.92, -0.47, 0.045],
                [0.02, 1.7, -0.53, 0.05],
                [0, 2.02, -0.6, 0.04],
              ] as const)
                ball(t, x, y, z, r, 1.1, 6, 4);
              for (const s of [-1, 1]) ball(t, s * 0.07, 2.54, -0.48, 0.035, 1, 7, 4);
              soft(t, -0.02, 0.02, 1.35, 2.35, -0.36, -0.3, 0.015);
            });
            m.part('cream2', (t) => soft(t, -0.095, 0.095, 2.16, 2.27, -0.9, -0.74, 0.05), { gloss: 0.3 });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.115, 2.34, -0.65, 0.026, 1.2, 7, 5);
                  ball(t, s * 0.04, 2.26, -0.905, 0.012, 1, 5, 3);
                }
              },
              shiny,
            );
            // A scarf: it has been out in all weathers.
            m.part(
              'teal',
              (t) => {
                hoop(t, 0, 1.98, -0.475, 0.12, 0.05, 12, 6);
                soft(t, 0.04, 0.15, 1.6, 1.98, -0.66, -0.6, 0.02);
              },
              { gloss: 0 },
            );
            // What it came for, up.
            m.at({ at: [0, 2.12, -0.88] }, () => {
              m.part(
                'oak',
                (t) => pipe(t, [v(0, 0, 0), ...bend([0, 0, 0], [0, -0.2, 0], [0, -0.03, -0.18], 4)], 0.03, 6),
                shiny,
              );
              m.part('chrome', (t) => pipe(t, [v(0, 0, 0), v(0, 0.95 + o.up, 0.35)], 0.024, 6), shiny);
              appears(m, [0, 0.95 + o.up, 0.35], () =>
                m.at({ at: [0, o.up + 0.02, 0.27], lean: 9 }, () => brolly(m, 1.0, 1.0, o.a, o.b, 10)),
              );
            });
          }),
      );
      m.solidRound(0, -0.05, 0.5, 2.3);
      m.place([0.85, 0, -0.7], 'serve', 'serve', 120);
    });
  },
});

/** The smallest ones there are, each in the drink it was made for. */
export const drinks = piece({
  id: 'in_c101_drinks',
  name: 'Very small umbrellas',
  shelf: 'shop',
  zero: 'middle',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.62, 0.62, 0.56, 0.64, -0.36, 0.36, 0.03);
        for (const x of [-0.5, 0.5])
          for (const z of [-0.26, 0.26]) pipe(t, [v(x, 0, z), v(x * 0.95, 0.57, z * 0.9)], 0.035, 6);
      },
      { gloss: 0.6 },
    );
    for (let i = 0; i < 6; i++)
      m.at({ at: [((i % 3) - 1) * 0.38, 0.64, i < 3 ? -0.16 : 0.17], deg: i * 40 }, () => {
        m.part(
          ['jam', 'marigold', 'lettuce', 'neonpink', 'pool', 'cheese'][i]!,
          (t) => lathe(t, [p(0, 0.02), p(0.07, 0.03), p(0.085, 0.17), p(0, 0.17)], 10),
          shiny,
        );
        m.part('ice', (t) => lathe(t, [p(0.075, 0), p(0.1, 0.24), p(0.092, 0.24), p(0.07, 0.02)], 10), {
          clear: true,
          gloss: 1,
        });
        m.at({ at: [0.02, 0.1, 0], tip: 16 }, () => brolly(m, 0.15, 0.3, CLOTH[i]!, CLOTH[(i + 3) % 8]!, 6));
      });
    m.place([0, 0, -0.85], 'shop', 'stand', 180);
  },
});

/** One upside down, and who has moved in. */
export const nest = piece({
  id: 'in_c101_nest',
  name: 'Umbrella, upside down',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { a: skin('navy'), b: skin('butter', 'And') },
  build(o, m) {
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: [
          'It came in out of the rain. In March.',
          'Sold, one umbrella, with cat. The cat won’t be parted.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.09, every: 1.2 }, () => {
          m.at({ at: [0, 0.72, 0], tip: 180 }, () => brolly(m, 0.66, 0.72, o.a, o.b));
          m.part('ginger', (t) => {
            ball(t, 0, 0.42, 0.04, 0.28, 0.6, 12, 6);
            ball(t, -0.16, 0.52, -0.16, 0.14, 0.9, 10, 6);
            for (const s of [-1, 1])
              lathe(t, [p(0.05, 0.6), p(0.03, 0.68), p(0, 0.72)], 5, -0.16 + s * 0.08, -0.15);
            pipe(
              t,
              bend([0.2, 0.44, 0.1], [0.3, 0.5, -0.24], [-0.02, 0.46, -0.28], 6),
              [0.055, 0.05, 0.05, 0.045, 0.04, 0.03, 0.02],
              6,
            );
          });
        }),
    );
  },
});

/** A looking-glass for somebody with a long way to look. */
export const glass = piece({
  id: 'in_c101_glass',
  name: 'Tall mirror',
  shelf: 'shop',
  zero: 'wall',
  params: { h: size('Height', 2.6, 1, 4, 0.1), w: size('Width', 0.6, 0.4, 2, 0.05) },
  build(o, m) {
    m.part('gold', (t) => soft(t, -o.w / 2, o.w / 2, 0, o.h, -0.08, 0, 0.03), shiny);
    m.part(
      'powder',
      (t) => soft(t, -o.w / 2 + 0.07, o.w / 2 - 0.07, 0.07, o.h - 0.07, -0.095, -0.07, 0.01),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        board(
          t,
          [p(-0.12, o.h * 0.62), p(-0.05, o.h * 0.62), p(0.14, o.h * 0.8), p(0.07, o.h * 0.8)],
          -0.1,
          0.004,
        );
        board(
          t,
          [p(-0.14, o.h * 0.5), p(-0.11, o.h * 0.5), p(0.14, o.h * 0.73), p(0.11, o.h * 0.73)],
          -0.1,
          0.004,
        );
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C101',
  name: 'Stair-step row',
  w: 10.8,
  d: 6,
  h: 3.9,
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'oat',
    wall2: 'sky',
    floor: 'pinewood',
    floor2: 'larch',
    trim: 'snow',
    one: 'red',
    two: 'navy',
    three: 'honey',
    wood: 'oak',
  },
  says: [
    'Small ones here, tall ones up there, very tall ones up there.',
    'It isn’t bad luck indoors if you work here.',
    'Somebody left theirs. We’ve had it nine years. It has never rained since.',
    'Mind the step. And the other step.',
    'Would you like to try it in the rain? Pull the cord.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.7, w: 1.4, h: 2.4, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 0, w: 2.4, h: 1.6, up: 1, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.7, w: 2.4, h: 1.6, up: 1.2, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.8, w: 1.5, h: 1.5, up: 0.95, bars: 'cross' },
  ],
  pieces: [
    // Up a step, and up another.
    { p: 'in_hs_dais', at: [0.02, 0, 0], o: { w: 3.6, d: 6, h: 0.24, skin: 'powder', edge: 'navy' } },
    { p: 'in_hs_dais', at: [-3.6, 0, 0], o: { w: 3.6, d: 6, h: 0.48, skin: 'terracotta', edge: 'red' } },
    {
      p: 'in_hs_arches',
      at: [1.86, 0, 1.45],
      deg: 90,
      o: { w: 2.3, h: 2.7, pier: 0.4, deep: 0.24, skin: 'sky' },
    },
    {
      p: 'in_hs_arches',
      at: [-1.86, 0.24, 1.45],
      deg: 90,
      o: { w: 2.3, h: 2.9, pier: 0.4, deep: 0.24, skin: 'honey' },
    },
    { p: 'in_c101_front', wall: ['back', -3.62, 0], o: { w: 3.3, h: 2.6, top: 'arch', skin: 'sky' } },
    { p: 'in_c101_front', wall: ['back', 0, 0.24], o: { w: 3.4, h: 2.9, top: 'peak', skin: 'lilac' } },
    { p: 'in_c101_front', wall: ['back', 3.65, 0.48], o: { w: 3.4, h: 3.2, top: 'step', skin: 'honey' } },
    // The first shop: small.
    { p: 'in_c101_row', wall: ['back', -3.65, 1.85], o: { w: 2.7, h: 0.75, n: 9 } },
    { p: 'in_c101_drinks', at: [3.95, 0, 0.55], deg: -12 },
    { p: 'in_c101_tub', at: [4.75, 0, 2.35], o: { h: 0.8, n: 8, skin: 'red' } },
    { p: 'in_c101_tub', at: [2.6, 0, 2.45], o: { h: 0.8, n: 8, skin: 'sunflower' } },
    { p: 'in_c101_open', at: [4.5, 0, 1.6], o: { drop: 0.3, r: 0.62, a: 'sunflower', b: 'teal', lean: 10 } },
    { p: 'in_c101_open', at: [3.3, 0, 0.9], o: { drop: 0.55, r: 0.45, a: 'flamingo', b: 'snow', lean: 14 } },
    { p: 'in_doormat', at: [3.7, 0, -2.4], o: { w: 1.3, skin: 'navy' } },
    // The second: as you'd expect, but for the weather.
    { p: 'in_c101_row', wall: ['back', 0, 2.55], o: { w: 2.9, h: 1.25, n: 8, dark: true, bat: true } },
    { p: 'in_c101_cloud', at: [-0.75, 0.24, 1.35], o: { h: 2.2, r: 0.8 } },
    { p: 'in_till', at: [0.75, 0.24, -0.35], deg: -62, o: { w: 1.7, skin: 'navy', front: 'star' } },
    { p: 'in_c101_tub', at: [1.15, 0.24, 2.4], o: { h: 1.25, n: 7, skin: 'verdigris' } },
    { p: 'in_c101_nest', at: [-0.95, 0.24, -1.75] },
    // The third: for the taller customer.
    { p: 'in_c101_giraffe', at: [-3.9, 0.48, 0.2], deg: -50, o: { h: 2.35, up: 1 } },
    { p: 'in_c101_tub', at: [-4.7, 0.48, 2.3], o: { h: 2.1, n: 6, skin: 'plum' } },
    { p: 'in_c101_glass', wall: ['back', 2.7, 0.62], o: { h: 2.5, w: 0.7 } },
    {
      p: 'in_rug',
      at: [-3.75, 0.48, 0],
      o: { w: 2.6, d: 2.6, round: true, kind: 'rings', a: 'red', b: 'butter' },
    },
    { p: 'in_pendant', at: [2.7, 0, -0.9], o: { kind: 'cone', drop: 1, skin: 'red' } },
    { p: 'in_pendant', at: [0.7, 0, -0.2], o: { kind: 'cone', drop: 1.1, skin: 'navy' } },
    { p: 'in_floor_lamp', at: [-4.9, 0.48, -1.5], o: { kind: 'globe', skin: 'red' } },
  ],
};
export default room;
