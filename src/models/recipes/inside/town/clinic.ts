import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { cord, knob } from '../../../kit/shelves/insidePull';
import {
  around,
  bx,
  chip,
  clipboard,
  disc,
  egg,
  face,
  flat,
  half,
  hands,
  lion,
  lit,
  plate,
  rod,
  shiny,
} from './_town';

/** The doctor's bag, seen from the bottom of it: leather all round, gold at the top, and everything in it twice life. */

/** The bag's gold frame along the top of a wall, the stitching under it, and (`clasp`) the clasp itself. */
export const rim = piece({
  id: 'in_clinic_rim',
  name: 'The bag’s gold rim',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 4, 1, 10, 0.05), clasp: yes('With the clasp', false) },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'gold',
      (t) => {
        rod(t, v(-w, 0, -0.05), v(w, 0, -0.05), 0.1, 10);
        const n = Math.round(o.w / 0.9);
        for (let i = 0; i <= n; i++) plate(t, -w + 0.15 + ((o.w - 0.3) * i) / n, -0.29, -0.04, 0.05, 0.03, 8);
      },
      shiny,
    );
    m.part('walnut', (t) => bx(t, 0, -0.42, -0.02, o.w, 0.26, 0.05, 0.015), { gloss: 0.4 });
    m.part(
      'butter',
      (t) => {
        const n = Math.round(o.w / 0.3);
        for (const y of [-0.5, -2.86])
          for (let i = 0; i < n; i++) chip(t, -w + (o.w * (i + 0.5)) / n, y, -0.012, 0.18, 0.035);
      },
      { gloss: 0.2, casts: false },
    );
    if (!o.clasp) return;
    cord(m, 0.04, -0.62, 0.1, -1.95);
    m.toy(
      {
        name: 'clasp',
        kind: 'once',
        secs: 1.4,
        sound: 'clunk',
        says: ['Click. Now it’s dark. Click. Now it isn’t.', 'Don’t do that while somebody’s carrying us.'],
      },
      () => {
        knob(m, 0.04, -0.62, -1.95);
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 0, 1], at: [s * 0.32, 0, -0.1], by: s * 0.7, time: 0.3 }, () => {
            m.part(
              'gold',
              (t) => {
                board(
                  t,
                  [
                    p(s * 0.44, -0.12),
                    p(s * 0.44, 0.12),
                    p(s * 0.05, 0.2),
                    p(-s * 0.02, 0),
                    p(s * 0.05, -0.2),
                  ],
                  -0.22,
                  0.1,
                  0.025,
                );
                ball(t, s * 0.06, 0.24, -0.17, 0.11, 1, 12, 7);
              },
              shiny,
            );
            m.part('brass-', (t) => plate(t, s * 0.28, 0, -0.22, 0.05, 0.02, 10), shiny);
          });
      },
    );
  },
});

/** A strap with loops in it, for things a doctor needs: all of them taller than a doctor. */
export const loops = piece({
  id: 'in_clinic_loops',
  name: 'Loops for instruments',
  shelf: 'civic',
  zero: 'back',
  params: { w: size('Width', 3.2, 2.4, 5, 0.1) },
  build(o, m) {
    const w = o.w;
    const at = (i: number) => w / 2 - ((i + 0.5) * w) / 4;
    // Wooden stick, thermometer, torch, tweezers; left to right as you look.
    m.part(
      'birch',
      (t) =>
        board(
          t,
          [...round(16, 0.17, at(0), 2.25).slice(0, 9), ...round(16, 0.17, at(0), 0.2).slice(8, 17)] as P2[],
          -0.16,
          0.07,
          0.02,
        ),
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'thermometer',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: ['Exactly right. It’s never been so proud.', 'Say “ah”. No, you’re thinking of the stick.'],
      },
      () => {
        const x = at(1);
        m.part('snow', (t) => bx(t, x, 0.5, -0.1, 0.34, 2, 0.05, 0.03), { gloss: 0.6 });
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 9; i++)
              bx(t, x + 0.1, 0.75 + i * 0.18, -0.135, i % 2 ? 0.06 : 0.1, 0.018, 0.006, 0.002);
          },
          flat,
        );
        m.part(
          'tomato',
          (t) => {
            ball(t, x, 0.4, -0.15, 0.17, 1, 12, 7);
            rod(t, v(x, 0.5, -0.16), v(x, 1.15, -0.16), 0.045, 8);
          },
          shiny,
        );
        m.move({ k: 'flicker', at: [x, 0.6, -0.16], by: 0, rate: 1 }, () =>
          m.part('tomato+', (t) => rod(t, v(x, 0.6, -0.16), v(x, 2.32, -0.16), 0.052, 8), {
            gloss: 1,
            glow: 0.3,
          }),
        );
        m.part(
          'ice',
          (t) => pipe(t, [v(x, 0.45, -0.16), v(x, 2.3, -0.16), v(x, 2.42, -0.16)], [0.085, 0.085, 0.04], 10),
          {
            clear: true,
            gloss: 1,
          },
        );
      },
    );
    m.toy(
      {
        name: 'torch',
        sound: 'click',
        dusk: true,
        says: ['For looking in ears. Also for reading after bedtime.'],
      },
      () => {
        const x = at(2);
        m.part(
          'teal',
          (t) => {
            drum(t, x, -0.2, 0.25, 1.7, 0.14, 14, 0.03);
          },
          shiny,
        );
        m.part(
          'chrome',
          (t) => {
            lathe(
              t,
              [p(0.15, 1.68), p(0.15, 1.78), p(0.25, 2.0), p(0.25, 2.12), p(0.21, 2.12), p(0.12, 1.86)],
              16,
              x,
              -0.2,
            );
            bx(t, x, 1.15, -0.35, 0.07, 0.22, 0.05, 0.02);
          },
          shiny,
        );
        m.part('bulb', (t) => dome(t, x, 1.98, -0.2, 0.2, 0.17, 14, 4), { glow: 1, casts: false });
        m.lamp([x, 2.3, -0.5], 'bulb', 1.3, 5);
      },
    );
    m.part(
      'chrome',
      (t) => {
        const x = at(3);
        for (const s of [-1, 1])
          pipe(
            t,
            bend([x + s * 0.02, 2.25, -0.15], [x + s * 0.27, 1.6, -0.15], [x + s * 0.03, 0.3, -0.15], 6),
            [0.05, 0.06, 0.065, 0.06, 0.05, 0.04, 0.025],
            7,
          );
        ball(t, x, 2.25, -0.15, 0.08, 1, 9, 5);
      },
      shiny,
    );
    // The strap itself, let out over each of them.
    m.part(
      'walnut',
      (t) => {
        for (const y of [0.95, 1.55]) {
          for (let i = 0; i < 4; i++) {
            const x = at(i);
            const [r, d] = [0.26, i === 2 ? 0.38 : 0.28];
            pipe(t, bend([x - r, y, -0.03], [x, y, -d * 2 + 0.03], [x + r, y, -0.03], 6), 0.055, 5);
          }
          bx(t, 0, y - 0.07, -0.02, w, 0.14, 0.03, 0.012);
        }
      },
      { gloss: 0.4 },
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [0.95, 1.55])
          for (let i = 0; i <= 4; i++)
            plate(t, w / 2 - (i * w) / 4 + (i ? (i > 3 ? 0.08 : 0) : -0.08), y, -0.035, 0.05, 0.02, 10);
      },
      shiny,
    );
    m.solid(-w / 2, w / 2, -0.4, 0, 2.2);
    m.place([0.4, 0, -0.85], 'work', 'work', 180);
  },
});

/** A tall clock being listened to: the stethoscope goes from its chest to whoever is next. */
export const clock = piece({
  id: 'in_clinic_clock',
  name: 'Clock with a good heart',
  shelf: 'civic',
  zero: 'back',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, -0.24, 0.92, 0.3, 0.48, 0.03);
        bx(t, 0, 0.28, -0.1, 0.74, 1.2, 0.18, 0.03);
        for (const s of [-1, 1]) bx(t, s * 0.33, 0.28, -0.24, 0.1, 1.2, 0.3, 0.03);
        bx(t, 0, 1.42, -0.24, 0.96, 0.84, 0.48, 0.05);
        board(t, [p(-0.5, 2.24), p(0.5, 2.24), p(0.3, 2.42), p(0, 2.5), p(-0.3, 2.42)], -0.46, 0.42, 0.03);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        ball(t, 0, 2.55, -0.25, 0.07, 1, 10, 6);
        for (const s of [-1, 1]) ball(t, s * 0.42, 2.31, -0.25, 0.055, 1, 9, 5);
      },
      shiny,
    );
    face(m, 0, 1.84, -0.47, 0.32, 'gold');
    hands(m, 0, 1.84, -0.56, 0.32);
    m.part('butter', (t) => bx(t, 0, 0.32, -0.13, 0.52, 1.08, 0.04, 0.01), { gloss: 0.2 });
    m.toy(
      {
        name: 'clock’s heart',
        kind: 'once',
        secs: 4,
        sound: 'drum',
        says: ['Tick. Tock. Strong as an ox. Slightly fast.', 'It has been told to rest at half past.'],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, 1.4, -0.2], by: 0.2, every: 1.6 },
          () => {
            m.part('gold', (t) => rod(t, v(0, 1.4, -0.2), v(0, 0.75, -0.2), 0.018, 6), shiny);
            m.part('tomato', (t) => board(t, heart(0.36, 0, 0.68), -0.26, 0.12, 0.04), {
              gloss: 0.9,
              glow: 0.25,
            });
          },
          false,
        );
        m.move({ k: 'flicker', at: [0, 0.68, -0.27], by: 0.3, rate: 0.8 }, () =>
          m.part('neonpink', (t) => board(t, heart(0.5, 0, 0.68), -0.24, 0.02), lit),
        );
        m.lamp([0, 0.8, -0.6], 'coral', 0.6, 2.4);
      },
    );
    // The stethoscope, taped to its door.
    m.part(
      'ink',
      (t) => {
        pipe(t, bend([-0.02, 1.2, -0.34], [0.5, 0.2, -0.75], [0.72, 1.0, -0.62], 8), 0.032, 7);
        pipe(t, bend([0.72, 1.0, -0.62], [0.6, 1.25, -0.6], [0.62, 1.42, -0.6], 4), 0.026, 6);
        pipe(t, bend([0.72, 1.0, -0.62], [0.88, 1.25, -0.6], [0.9, 1.42, -0.6], 4), 0.026, 6);
      },
      { gloss: 0.8 },
    );
    m.part(
      'chrome',
      (t) => {
        plate(t, -0.02, 1.2, -0.3, 0.12, 0.06, 16);
        for (const x of [0.62, 0.9])
          pipe(t, [v(x, 1.4, -0.6), v(x, 1.62, -0.6), v(x === 0.62 ? 0.68 : 0.84, 1.7, -0.6)], 0.03, 6);
      },
      shiny,
    );
    // Its stand, where the next listener finds it.
    m.part(
      'chrome',
      (t) => {
        rod(t, v(0.76, 0, -0.62), v(0.76, 1.02, -0.62), 0.025, 7);
        drum(t, 0.76, -0.62, 0, 0.05, 0.2, 14, 0.015);
      },
      shiny,
    );
    m.solid(-0.48, 0.48, -0.5, 0, 2.3);
    m.solidRound(0.76, -0.62, 0.14, 1.4);
  },
});

/** The doctor is a lion. The patient has a bandage on one ear and is telling him where it hurts. */
export const surgery = piece({
  id: 'in_clinic_surgery',
  name: 'The doctor and his patient',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two'), s: size('How big', 1.35, 1, 2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      // The couch: a roll of cotton wool on its side.
      m.part('snow', (t) => bx(t, -0.75, 0.18, 0, 1.15, 0.36, 0.85, 0.16), { gloss: 0 });
      m.part(
        o.skin,
        (t) => {
          for (const x of [-1.22, -0.28]) bx(t, x, 0.17, 0, 0.16, 0.39, 0.89, 0.05);
          for (const x of [-1.2, -0.3]) for (const z of [-0.3, 0.3]) bx(t, x, 0, z, 0.1, 0.2, 0.1, 0.02);
        },
        half,
      );
      m.toy(
        {
          name: 'teddy',
          kind: 'once',
          secs: 3.2,
          sound: 'squeak',
          says: [
            '“It hurts here. And here. Mostly at bath time.”',
            '“He says it’s a dropped stitch. I’m to have two biscuits.”',
            '“It’s not my ear. I just like the bandage.”',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.75, 0.52, 0], by: 0.12, every: 0.8 }, () =>
            m.at({ at: [-0.75, 0.52, -0.05], deg: -38, scale: 1.75 }, () => {
              m.part('ginger', (t) => {
                egg(t, 0, 0.13, 0, 0.12, 0.14, 0.11);
                ball(t, 0, 0.33, 0, 0.11, 0.95, 11, 7);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.088, 0.42, 0, 0.04, 1, 8, 5);
                  rod(t, v(s * 0.07, 0.04, -0.03), v(s * 0.085, 0.02, -0.17), 0.048, 7);
                }
                rod(t, v(-0.1, 0.2, -0.02), v(-0.05, 0.13, -0.13), 0.038, 7);
                rod(t, v(0.1, 0.2, -0.02), v(0.17, 0.26, -0.11), 0.038, 7);
              });
              m.part('birch', (t) => ball(t, 0, 0.305, -0.085, 0.048, 0.75, 8, 5));
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.042, 0.36, -0.096, 0.014, 1, 6, 4);
                  ball(t, 0, 0.32, -0.132, 0.015, 0.8, 6, 4);
                },
                shiny,
              );
              // The bandage: round the head and over one ear, with a pink plaster for luck.
              m.at({ at: [0, 0.345, 0], tip: 24 }, () =>
                m.part(
                  'snow',
                  (t) => {
                    hoop(t, 0, 0.03, 0, 0.092, 0.036, 14, 5);
                    ball(t, 0.1, 0.07, 0, 0.052, 1, 8, 5);
                  },
                  { gloss: 0 },
                ),
              );
              m.part('flamingo', (t) => bx(t, 0.02, 0.15, -0.118, 0.1, 0.035, 0.02, 0.008), { gloss: 0.2 });
            }),
          );
        },
      );
      m.at({ at: [0.55, 0, -0.05], deg: 52 }, () => {
        m.part(
          'chrome',
          (t) => {
            drum(t, 0, 0.05, 0, 0.05, 0.26, 14, 0.015);
            rod(t, v(0, 0, 0.05), v(0, 0.3, 0.05), 0.04, 7);
          },
          shiny,
        );
        m.part('teal', (t) => drum(t, 0, 0.05, 0.28, 0.38, 0.28, 16, 0.04), half);
        m.at({ at: [0, 0.36, 0.02] }, () => {
          lion(m);
          // His head mirror, his coat's collar, and what he has written down.
          m.part('ink', (t) => hoop(t, 0, 0.86, -0.05, 0.165, 0.018, 16, 5), half);
          m.part('chrome', (t) => plate(t, 0, 0.93, -0.215, 0.075, 0.025, 16), shiny);
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  [v(0, 0.36, -0.2), v(s * 0.13, 0.58, -0.13), v(s * 0.2, 0.44, -0.12)],
                  [s * 0.2, 0.1, -1],
                );
              lathe(
                t,
                [p(0.15, 0.56), p(0.2, 0.5), p(0.245, 0.36), p(0.235, 0.36), p(0.17, 0.52)],
                12,
                0,
                0.07,
              );
            },
            { gloss: 0.1 },
          );
          m.at({ at: [0.02, 0.2, -0.33], lean: -28 }, () => clipboard(m, 1.1));
        });
      });
    });
    const k = o.s;
    m.solid(-1.32 * k, -0.2 * k, -0.45 * k, 0.45 * k, 0.9);
    m.solidRound(0.55 * k, 0, 0.34 * k, 1.4);
  },
});

/** Balls of cotton wool, to wait on. You go in a long way before you stop. */
export const cotton = piece({
  id: 'in_clinic_cotton',
  name: 'Cotton-wool seats',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How many', 3, 1, 5) },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const [x, z] = [(i - (o.n - 1) / 2) * 0.86, i % 2 ? -0.22 : 0.1];
      m.toy(
        { name: 'cotton wool', kind: 'once', secs: 1.2, sound: 'boing', note: i * 4, says: ['Poff.'] },
        () =>
          m.move({ k: 'bob', way: [0, -0.1, 0], every: 0.4 }, () =>
            m.part(
              ['snow', 'shell', 'powder'][i % 3]!,
              (t) => {
                egg(t, x, 0.25, z, 0.38, 0.26, 0.36, 12, 7);
                around(5, 0.24, (a, b) => ball(t, x + a, 0.33, z + b, 0.15, 0.8, 8, 5), i);
              },
              { gloss: 0 },
            ),
          ),
      );
      m.solidRound(x, z, 0.36, 0.45);
      m.place([x, 0.44, z], 'rest', 'sit');
    }
  },
});

/** A tin of plasters with its lid up, which is the front desk. A bell, and a jar of what you get for being brave. */
export const tin = piece({
  id: 'in_clinic_tin',
  name: 'Front desk, a tin of plasters',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.4, 1.8, 3.2, 0.1), skin: skin('tomato') },
  build(o, m) {
    const w = o.w;
    m.part(o.skin, (t) => bx(t, 0, 0, 0, w, 0.86, 0.66, 0.07), { gloss: 0.9 });
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.86, 0, w + 0.06, 0.05, 0.74, 0.02);
        board(t, heart(0.62, 0, 0.45), -0.36, 0.05, 0.02);
      },
      half,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        bx(t, 0, 0.29, -0.365, 0.1, 0.36, 0.03, 0.01);
        bx(t, 0, 0.42, -0.365, 0.36, 0.1, 0.03, 0.01);
      },
      half,
    );
    // Plasters, stood in a row where a tin's lid would be.
    m.part(
      'flamingo+',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 2; i++) bx(t, s * (0.55 + i * 0.36), 0.12, -0.345, 0.24, 0.62, 0.04, 0.02);
      },
      { gloss: 0.2 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 2; i++) bx(t, s * (0.55 + i * 0.36), 0.31, -0.37, 0.18, 0.22, 0.02, 0.008);
      },
      { gloss: 0.1 },
    );
    m.toy({ name: 'bell', kind: 'once', secs: 1, sound: 'ring', says: ['Next! Oh. It’s you. Lovely.'] }, () =>
      m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.25 }, () => {
        m.part(
          'gold',
          (t) => {
            dome(t, 0.15, 0.93, -0.12, 0.1, 0.09, 14, 4);
            ball(t, 0.15, 1.03, -0.12, 0.03, 1, 7, 4);
          },
          shiny,
        );
        m.part('ink', (t) => drum(t, 0.15, -0.12, 0.91, 0.935, 0.115, 14, 0.008), half);
      }),
    );
    m.at({ at: [-w / 2 + 0.36, 0.91, 0] }, () => {
      m.toy(
        {
          name: 'jar of lollies',
          kind: 'once',
          secs: 2,
          sound: 'pop',
          says: ['For being brave. Or for asking.', 'One each. Two if it’s raining.'],
        },
        () => {
          const c = ['tomato', 'sunflower', 'leaf', 'pool', 'flamingo', 'marigold'];
          for (let i = 0; i < 6; i++) {
            const [x, z] = [0.09 * cos(i * 1.05), 0.09 * sin(i * 1.05)];
            const lolly = () => {
              m.part('snow', (t) =>
                rod(t, v(x * 0.4, 0.04, z * 0.4), v(x * 1.5, 0.44 + (i % 2) * 0.07, z * 1.5), 0.012, 5),
              );
              m.part(c[i]!, (t) => ball(t, x * 1.6, 0.5 + (i % 2) * 0.07, z * 1.6, 0.082, 1, 10, 6), shiny);
            };
            if (i === 5) m.move({ k: 'open', way: [0, 0.32, -0.08] }, lolly);
            else lolly();
          }
        },
      );
      m.part(
        'ice',
        (t) =>
          lathe(
            t,
            [
              p(0, 0.005),
              p(0.17, 0.005),
              p(0.2, 0.06),
              p(0.2, 0.3),
              p(0.16, 0.36),
              p(0.18, 0.39),
              p(0.15, 0.39),
              p(0.14, 0.35),
            ],
            16,
          ),
        { clear: true, gloss: 1 },
      );
    });
    m.at({ at: [w / 2 - 0.4, 0.91, 0.05], deg: 20, lean: 16 }, () => clipboard(m, 1.3));
    m.solid(-w / 2, w / 2, -0.35, 0.35, 0.95);
    m.place([0, 0, 0.75], 'serve', 'serve');
    m.place([-0.4, 0, -0.9], 'watch', 'stand', 180);
  },
});

/** Somebody dropped a plaster, sticky side down. It is the rug now. */
export const plaster = piece({
  id: 'in_clinic_plaster',
  name: 'Plaster on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 3.4, 1.6, 5, 0.1), w: size('Width', 1.15, 0.6, 2, 0.05) },
  build(o, m) {
    const [l, w] = [o.l / 2, o.w / 2];
    m.part(
      'flamingo',
      (t) => {
        const q: P2[] = [];
        for (const s of [1, -1])
          for (const a of round(16, w).slice(0, 9)) q.push([s * (l - w) + s * a[1], s * a[0]]);
        facing(
          t,
          q.map(([x, z]) => v(x, 0.012, z)),
          [0, 1, 0],
        );
      },
      flat,
    );
    m.part(
      'shell',
      (t) =>
        facing(
          t,
          [
            v(-w * 0.95, 0.03, -w * 0.86),
            v(w * 0.95, 0.03, -w * 0.86),
            v(w * 0.95, 0.03, w * 0.86),
            v(-w * 0.95, 0.03, w * 0.86),
          ],
          [0, 1, 0],
        ),
      flat,
    );
    m.part(
      'flamingo-',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            for (const k of [-1, 0, 1])
              disc(t, s * (w * 1.25 + (i * 0.2 * o.l) / 3.4), 0.03, k * w * 0.42, 0.034, 8);
      },
      flat,
    );
  },
});

/** The eye test: a star, two fish, three hearts… and at the bottom something only the cat has ever read. */
export const chart = piece({
  id: 'in_clinic_chart',
  name: 'Eye test',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('Size', 1, 0.6, 1.8, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('snow', (t) => bx(t, 0, -0.62, -0.02, 0.8, 1.24, 0.035, 0.012), { gloss: 0.3 });
      m.part(
        'walnut',
        (t) => {
          for (const y of [-0.66, 0.6]) rod(t, v(-0.46, y, -0.03), v(0.46, y, -0.03), 0.035, 7);
        },
        half,
      );
      m.toy(
        {
          name: 'eye test',
          kind: 'once',
          secs: 2.4,
          sound: 'chime',
          says: [
            'Star. Fish, fish. Heart, heart… and that’s a very small cheese.',
            'Now with the other eye. No, open it.',
          ],
        },
        () => {
          // It is looking at you.
          m.appear([0, 0.62, -0.05], () => {
            m.part(
              'snow',
              (t) => {
                for (const q of [-1, 1]) ball(t, q * 0.17, 0.72, -0.08, 0.16, 1, 11, 7);
              },
              { gloss: 1 },
            );
            m.move({ k: 'bob', way: [0.13, 0, 0], every: 0.9 }, () =>
              m.part(
                'ink',
                (t) => {
                  for (const q of [-1, 1]) ball(t, q * 0.17 - 0.065, 0.71, -0.2, 0.065, 1, 8, 5);
                },
                { gloss: 1 },
              ),
            );
          });
          const rows: [number, number, number][] = [
            [1, 0.17, 0.38],
            [2, 0.1, 0.1],
            [3, 0.075, -0.13],
            [4, 0.05, -0.32],
            [6, 0.028, -0.48],
          ];
          rows.forEach(([n, r, y], j) => {
            for (let i = 0; i < n; i++) {
              const x = (i - (n - 1) / 2) * r * 2.7;
              m.part(
                j ? 'ink' : 'tomato',
                (t) => {
                  const q = (i + j) % 3;
                  if (j === 0 || q === 2) board(t, star(5, r, r * 0.45, x, y), -0.048, 0.012);
                  else if (q === 0) board(t, heart(r * 1.8, x, y), -0.048, 0.012);
                  else
                    board(
                      t,
                      [
                        p(x + r, y),
                        p(x + r * 0.3, y + r * 0.55),
                        p(x - r * 0.5, y),
                        p(x - r, y + r * 0.5),
                        p(x - r, y - r * 0.5),
                        p(x - r * 0.5, y),
                        p(x + r * 0.3, y - r * 0.55),
                      ],
                      -0.048,
                      0.012,
                    );
                },
                flat,
              );
            }
          });
          m.move({ k: 'bob', way: [0, -0.86, 0], every: 2.4 }, () =>
            m.part('sunflower', (t) => bx(t, 0.36, 0.34, -0.06, 0.1, 0.07, 0.03, 0.01), shiny),
          );
        },
      );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'clinic',
  name: 'Doctor’s bag',
  w: 10.4,
  d: 6.8,
  h: 3.6,
  shape: 'cut',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'crust',
    wall2: 'crust',
    trim: 'walnut',
    floor: 'linen',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    wood: 'walnut',
  },
  says: [
    'Say “ah”. Lovely. Now say something interesting.',
    'It’s nothing a plaster can’t fix. We’ve got one that’s three metres long.',
    'He’s a very good doctor. He only roars on Fridays.',
    'Two biscuits, and come back if you want two more.',
    'The bag’s bigger on the inside. So’s the doctor.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.3, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.2, h: 1.6, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.2, h: 1.6, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 3, along: -2.55, w: 1.15, h: 1.65, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 3, along: 2.55, w: 1.15, h: 1.65, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.35, w: 1.15, h: 1.65, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 'left', along: -1.55, w: 1.15, h: 1.65, up: 0.95, top: 'arch' },
  ],
  pieces: [
    // The bag: its frame, and its clasp in the middle of the back.
    { p: 'in_clinic_rim', wall: [3, 0, 3.5], o: { w: 7, clasp: true } },
    { p: 'in_clinic_rim', wall: [2, 0, 3.5], o: { w: 2.3 } },
    { p: 'in_clinic_rim', wall: [4, 0, 3.5], o: { w: 2.3 } },
    { p: 'in_clinic_rim', wall: ['left', 0, 3.5], o: { w: 5.1 } },
    { p: 'in_clinic_rim', wall: ['right', 0, 3.5], o: { w: 5.1 } },
    { p: 'in_clinic_loops', wall: [3, 0], o: { w: 3.2 } },
    { p: 'in_clinic_clock', wall: [4, 0.1] },
    // Being seen.
    { p: 'in_clinic_surgery', at: [1.9, 0, 0.55], deg: 8 },
    { p: 'in_clinic_chart', wall: ['left', -0.1, 1.9], o: { s: 1 } },
    { p: 'in_clinic_tin', at: [-2.9, 0, 1.15], deg: -28, o: { w: 2.3 } },
    { p: 'in_hospital_bed', wall: ['right', 1.2], o: { who: 'robot', skin: 'one' } },
    // Waiting.
    { p: 'in_clinic_cotton', at: [3.4, 0, -2.2], deg: -170, o: { n: 3 } },
    { p: 'in_clinic_plaster', at: [-0.35, 0, -1.2], deg: 16 },
    { p: 'in_giant', at: [-4.2, 0, 0.1], deg: -30, o: { of: 'medicine', s: 4, i: 1 } },
    { p: 'in_plant', at: [4.7, 0, -0.55], o: { h: 1, kind: 3 } },
    { p: 'in_pendant', at: [-2.9, 0, 0.6], o: { kind: 'ball', skin: 'cream2', drop: 0.8 } },
    { p: 'in_pendant', at: [2.2, 0, -0.6], o: { kind: 'ball', skin: 'cream2', drop: 0.8 } },
  ],
};
export default room;
