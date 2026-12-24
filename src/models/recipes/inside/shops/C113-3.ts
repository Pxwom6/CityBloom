import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  rad,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { appears, flat, gores, shiny, someone, squiggle, tagOn, TAU } from './_highstreet';

/** The mansard store: gloves, veils and scent downstairs, and up on the iron balcony a scone, divided fairly. */

/** A glove with a hand's idea of itself, fingers up, `s` tall, its palm to the street. */
function glove(m: RoomMaker, s: number, c: string, side: 1 | -1): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        pipe(t, [v(0, 0, 0), v(0, 0.36, 0)], [0.15, 0.115], 9);
        soft(t, -0.15, 0.15, 0.34, 0.66, -0.065, 0.065, 0.06);
        for (let i = 0; i < 4; i++) {
          const x = -0.112 + i * 0.075;
          pipe(t, [v(x, 0.6, 0), v(x * 1.25, 0.86 + (i === 1 || i === 2 ? 0.08 : 0), 0)], [0.042, 0.036], 6);
        }
        pipe(
          t,
          [v(side * 0.12, 0.44, 0), v(side * 0.23, 0.6, -0.02), v(side * 0.24, 0.7, -0.02)],
          [0.05, 0.042, 0.036],
          6,
        );
      },
      { gloss: 0.35 },
    );
    m.part(
      `${c}-`,
      (t) => {
        hoop(t, 0, 0.02, 0, 0.15, 0.022, 12, 4);
        for (const x of [-0.05, 0, 0.05]) box(t, x - 0.007, x + 0.007, 0.42, 0.58, 0.066, 0.072);
      },
      flat,
    );
  });
}

/** Gloves on a round counter. They're a warm audience. */
export const gloves = piece({
  id: 'in_c113_3_gloves',
  name: 'Gloves that clap',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.95, 0.6, 1.6, 0.05), n: count('Pairs', 4, 1, 6), skin: skin('teal') },
  build(o, m) {
    const { r } = o;
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(r * 0.86, 0),
            p(r * 0.86, 0.08),
            p(r * 0.74, 0.16),
            p(r * 0.78, 0.72),
            p(r * 0.96, 0.8),
            p(r, 0.88),
            p(0, 0.88),
          ],
          26,
        );
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.86, 0, r, 0.028, 28, 5);
        hoop(t, 0, 0.12, 0, r * 0.82, 0.022, 26, 4);
      },
      shiny,
    );
    m.part('blush', (t) => drum(t, 0, 0, 0.88, 0.94, r * 0.86, 26, 0.03), { gloss: 0.05 });
    const cs = ['tomato', 'sunflower', 'plum', 'pool', 'flamingo', 'navy'];
    m.toy(
      {
        name: 'gloves',
        kind: 'once',
        secs: 3,
        sound: 'cheer',
        says: [
          'They clap for everyone. It’s still nice.',
          'Bravo! Encore! What did you do?',
          'Try the left one. The right one bites its nails.',
        ],
      },
      () => {
        const pair = (x: number, z: number, y: number, s: number, i: number) => {
          m.at({ at: [x, y, z] }, () => {
            for (const k of [-1, 1] as const)
              m.move(
                {
                  k: 'swing',
                  axis: [0, 0, 1],
                  at: [k * 0.2, 0, 0],
                  by: k * 0.3,
                  every: 0.34 + (i % 3) * 0.03,
                },
                () => {
                  m.part('gold', (t) => pipe(t, [v(k * 0.2, 0, 0), v(k * 0.2, 0.12, 0)], 0.03, 6), shiny);
                  m.at({ at: [k * 0.2, 0.1, 0], deg: k * 62 }, () =>
                    glove(m, s, cs[i % 6]!, k === 1 ? -1 : 1),
                  );
                },
              );
          });
        };
        pair(0, 0.2, 1.3, 0.95, 0);
        m.part('ivory', (t) => drum(t, 0, 0.2, 0.94, 1.32, r * 0.36, 18, 0.03), { gloss: 0.5 });
        for (let i = 1; i < o.n; i++) {
          const a = rad(270 + (i - o.n / 2) * 62);
          pair(cos(a) * r * 0.62, sin(a) * r * 0.62, 0.94, 0.72, i);
        }
      },
    );
    m.place([0.35, 0, -r - 0.55], 'shop', 'stand', 170);
    m.place([-r - 0.5, 0, 0.25], 'serve', 'serve', -70);
  },
});

/** The scent. Nobody is wearing it; it's just about. */
export const mist = piece({
  id: 'in_c113_3_mist',
  name: 'Scent with a cat in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      'ivory',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.36, 0),
            p(0.36, 0.08),
            p(0.24, 0.18),
            p(0.22, 0.66),
            p(0.36, 0.76),
            p(0.36, 0.82),
            p(0, 0.82),
          ],
          18,
        ),
      { gloss: 0.6 },
    );
    m.part(
      o.skin,
      (t) => {
        ball(t, 0, 1.04, 0, 0.24, 0.92, 14, 9);
      },
      shiny,
    );
    m.part('icing', (t) => hoop(t, 0, 1.04, 0, 0.235, 0.02, 20, 4), shiny);
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 1.24, 1.32, 0.07, 10, 0.01);
        pipe(t, [v(0, 1.32, 0), v(0, 1.42, 0), v(-0.14, 1.42, 0)], 0.028, 6);
        pipe(t, [v(0.05, 1.3, 0), v(0.24, 1.32, -0.06), v(0.32, 1.12, -0.16)], 0.018, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'scent',
        kind: 'once',
        secs: 4.2,
        sound: 'swish',
        says: [
          'Notes of rose, rain, and somebody’s cat.',
          'Pfff. Oh, there he is.',
          'It lasts all day. It wants its dinner at six.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.32, 1.12, -0.16], by: 0.3, every: 0.5 }, () =>
          m.part('flamingo', (t) => ball(t, 0.33, 1.02, -0.2, 0.1, 1.15, 10, 6), { gloss: 0.3 }),
        );
        // Puffs, which happen to stand like that.
        const [x, y, z] = [-1.0, 1.7, 0.1];
        const puffs: readonly (readonly [number, number, number])[] = [
          [0, 0, 0.27],
          [0.2, -0.02, 0.24],
          [0.38, -0.04, 0.22],
          [-0.24, 0.26, 0.21],
          [-0.36, 0.47, 0.08],
          [-0.13, 0.49, 0.08],
          [0.56, 0.12, 0.09],
          [0.62, 0.3, 0.085],
          [0.55, 0.46, 0.08],
          [-0.06, -0.28, 0.09],
          [0.12, -0.29, 0.085],
          [0.34, -0.28, 0.09],
          [0.48, -0.25, 0.085],
        ];
        m.move({ k: 'ride', way: [-0.35, 0.7, 0], every: 4.2, phase: 0 }, () => {
          puffs.forEach(([a, b, r], i) =>
            m.move({ k: 'flicker', at: [x + a, y + b, z], by: 0.1, rate: 0.8 + (i % 3) * 0.2 }, () =>
              appears(m, [x + a, y + b, z], () =>
                m.part(
                  i % 3 ? 'icing' : 'lilac',
                  (t) =>
                    i === 4 || i === 5
                      ? pipe(t, [v(x + a, y + b - 0.1, z), v(x + a * 1.08, y + b + 0.1, z)], [0.1, 0.01], 7)
                      : ball(t, x + a, y + b, z, r, 0.9, 9, 6),
                  {
                    gloss: 0,
                    casts: false,
                  },
                ),
              ),
            ),
          );
          for (const s of [-1, 1])
            appears(m, [x - 0.24, y + 0.28, z - 0.2], () =>
              m.part('plum', (t) => ball(t, x - 0.24 + s * 0.075, y + 0.3, z - 0.2, 0.026, 1.3, 6, 4), {
                casts: false,
              }),
            );
        });
      },
    );
    m.place([0.1, 0, -0.95], 'shop', 'stand', 175);
  },
});

/** A hat, and its veil, and its veil, and its veil. */
export const veil = piece({
  id: 'in_c113_3_veil',
  name: 'Hat with a long veil',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Trails', 4, 1, 8, 0.1), skin: skin('wine') },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.26, 16, 0.015);
        pipe(t, [v(0, 0.04, 0), v(0, 1.35, 0)], 0.03, 7);
      },
      shiny,
    );
    m.part(
      'ivory',
      (t) => {
        ball(t, 0, 1.45, 0, 0.17, 1.2, 12, 8);
        pipe(t, [v(0, 1.18, 0), v(0, 1.35, 0)], [0.1, 0.07], 8);
      },
      { gloss: 0.6 },
    );
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0.02, 1.58, 1.62, 0.4, 20, 0.012);
        drum(t, 0, 0.02, 1.6, 1.82, 0.17, 16, 0.04);
      },
      { gloss: 0.2 },
    );
    m.part(
      'flamingo',
      (t) => {
        ball(t, 0.16, 1.7, -0.14, 0.09, 1, 8, 5);
        ball(t, 0.06, 1.68, -0.19, 0.075, 1, 8, 5);
        pipe(t, [v(0.16, 1.7, -0.05), v(0.34, 2.0, 0.05), v(0.52, 2.02, 0.16)], [0.05, 0.075, 0.02], 7);
      },
      { gloss: 0.2 },
    );
    // The veil: over the back, down, along, and round whatever's there.
    m.part(
      'snow',
      (t) => {
        const way: V3[] = [v(0.3, 1.63, 0.12), v(0.5, 1.1, 0.16), v(0.62, 0.45, 0.16), v(0.85, 0.09, 0.14)];
        const n = 7;
        for (let i = 1; i <= n; i++)
          way.push(v(0.85 + (o.l * i) / n, 0.05 + (i % 2) * 0.03, 0.14 + sin(i * 1.05) * 0.38));
        for (let k = 0; k + 1 < way.length; k++) {
          const [a, b] = [way[k]!, way[k + 1]!];
          const [wa, wb] = [0.26 + k * 0.022, 0.26 + (k + 1) * 0.022];
          const lift = (q: V3, w: number, s: number, f: number): V3 => [q[0], q[1] + f, q[2] + s * w];
          for (const [s0, s1, f0, f1] of [
            [-1, -0.33, 0, 0.035],
            [-0.33, 0.33, 0.035, 0],
            [0.33, 1, 0, 0.03],
          ] as const) {
            const q = [lift(a, wa, s0, f0), lift(b, wb, s0, f0), lift(b, wb, s1, f1), lift(a, wa, s1, f1)];
            t.push(
              ...q[0]!,
              ...q[2]!,
              ...q[1]!,
              ...q[0]!,
              ...q[3]!,
              ...q[2]!,
              ...q[1]!,
              ...q[2]!,
              ...q[0]!,
              ...q[2]!,
              ...q[3]!,
              ...q[0]!,
            );
          }
        }
      },
      { gloss: 0.3, crease: 70 },
    );
    m.part(
      'flamingo',
      (t) => {
        for (let i = 0; i < 9; i++)
          ball(
            t,
            1.0 + (o.l * i) / 9.5,
            0.1,
            0.14 + sin(((i * 7) / 9.5) * 1.05) * 0.38 + ((i % 3) - 1) * 0.18,
            0.035,
            0.6,
            6,
            3,
          );
      },
      { gloss: 0.3 },
    );
    m.solidRound(0, 0, 0.3, 1.8);
    // Somebody has found the end of it.
    m.at({ at: [0.85 + o.l * 0.9, 0.08, 0.1 + sin(6.3) * 0.3] }, () =>
      m.toy(
        {
          name: 'mouse on the veil',
          kind: 'once',
          secs: 2,
          sound: 'squeak',
          says: [
            'She’s been in it since spring. She has the upstairs end.',
            'Are you the bride? No. Nor am I.',
            'It’s eleven metres. It’s for a short wedding.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.4 }, () => {
            m.part(
              'mist',
              (t) => {
                ball(t, 0.04, 0.12, 0, 0.13, 0.85, 10, 6);
                ball(t, -0.13, 0.17, -0.03, 0.085, 1, 9, 6);
                for (const s of [-1, 1]) ball(t, -0.12 + s * 0.02, 0.27, -0.03 + s * 0.075, 0.055, 1, 8, 5);
                pipe(t, [v(0.15, 0.08, 0), v(0.3, 0.05, 0.08), v(0.38, 0.1, 0.02)], [0.02, 0.015, 0.008], 5);
              },
              { gloss: 0.2 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, -0.18, 0.19, -0.03 + s * 0.045, 0.014, 1, 5, 3);
                ball(t, -0.22, 0.16, -0.03, 0.016, 1, 5, 3);
              },
              shiny,
            );
            m.part('snow', (t) => {
              for (let i = 0; i < 5; i++)
                ball(t, -0.09 + cos(i * 1.26) * 0.05, 0.27, -0.03 + sin(i * 1.26) * 0.05, 0.028, 1, 5, 3);
            });
          }),
      ),
    );
  },
});

/** The table by the rail. Two ladies, one scone, one ruler. */
export const scone = piece({
  id: 'in_c113_3_scone',
  name: 'Scone, being shared',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      'navy',
      (t) => {
        pipe(t, [v(0, 0.02, 0), v(0, 0.66, 0)], 0.035, 7);
        for (let i = 0; i < 3; i++)
          pipe(t, [v(0, 0.16, 0), v(cos(i * 2.09) * 0.3, 0.02, sin(i * 2.09) * 0.3)], 0.025, 5);
        for (const s of [-1, 1]) {
          drum(t, s * 0.78, 0, 0.42, 0.47, 0.22, 14, 0.015);
          for (let i = 0; i < 3; i++)
            pipe(
              t,
              [v(s * 0.78, 0.43, 0), v(s * 0.78 + cos(i * 2.09) * 0.2, 0, sin(i * 2.09) * 0.2)],
              0.02,
              5,
            );
          pipe(t, [v(s * 0.97, 0.45, -0.14), v(s * 1.02, 1, 0), v(s * 0.97, 0.45, 0.14)], 0.02, 5);
        }
      },
      { gloss: 0.6 },
    );
    m.part(o.skin, (t) => drum(t, 0, 0, 0.66, 0.71, 0.46, 24, 0.015), { gloss: 0.3 });
    m.toy(
      {
        name: 'scone',
        kind: 'once',
        secs: 3,
        sound: 'tap',
        says: [
          'Four and a half each. Hers has the jam.',
          'There’s a crumb over. We’ll need a smaller ruler.',
          'You cut, I choose. I cut, you choose. Shall we get two?',
        ],
      },
      () => {
        m.part(
          'crust',
          (t) => {
            drum(t, 0, 0, 0.75, 0.83, 0.15, 14, 0.03);
            drum(t, 0, 0, 0.87, 0.96, 0.15, 14, 0.04);
          },
          { gloss: 0.2 },
        );
        m.part('jam', (t) => drum(t, 0, 0, 0.83, 0.85, 0.15, 14, 0));
        m.part(
          'snow',
          (t) => {
            drum(t, 0, 0, 0.85, 0.875, 0.16, 14, 0.01);
            drum(t, 0, 0, 0.71, 0.75, 0.22, 16, 0.015);
          },
          { gloss: 0.4 },
        );
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1 }, () => {
          m.part('sunflower', (t) => soft(t, -0.28, 0.28, 0.98, 1.0, -0.05, 0.03, 0.006), { gloss: 0.5 });
          m.part(
            'ink',
            (t) => {
              for (let i = 0; i < 15; i++)
                box(t, -0.26 + i * 0.037, -0.254 + i * 0.037, 1.0, 1.004, -0.05, i % 5 ? -0.03 : -0.01);
            },
            flat,
          );
        });
        for (const s of [-1, 1] as const)
          m.at({ at: [s * 0.78, 0.06, 0], deg: s * 90 }, () =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.4, 0], by: 0.09, every: 1 + s * 0.12 }, () => {
              someone(
                m,
                {
                  face: {
                    skin: s > 0 ? 0 : 3,
                    hair: s > 0 ? 5 : 0,
                    cut: s > 0 ? 2 : 3,
                    hat: 0,
                    shirt: s > 0 ? 5 : 2,
                    glasses: true,
                  },
                  age: 66,
                  wear: 'none',
                },
                { armL: [-58, 0], armR: [-58, 0] },
              );
              m.part(
                s > 0 ? 'wine' : 'teal',
                (t) => {
                  lathe(t, [p(0.3, 0.32), p(0.27, 0.5), p(0.2, 0.62)], 12);
                  pipe(t, [v(0, 0.38, -0.05), v(0, 0.36, -0.28)], [0.19, 0.17], 9);
                },
                { gloss: 0.2 },
              );
            }),
          );
      },
    );
    m.solidRound(0, 0, 0.95, 1.1);
  },
});

/** Money goes up in a tube, thinks about it, and comes back as change. */
export const tube = piece({
  id: 'in_c113_3_tube',
  name: 'Money tube',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Along', 5, 1, 12, 0.1), up: size('Up', 2.2, 0.6, 4, 0.1) },
  build(o, m) {
    m.part(
      'brass',
      (t) => {
        for (const [x, y] of [
          [0, 0],
          [0, o.up],
          [o.w, o.up],
        ] as const)
          ball(t, x, y, -0.16, 0.12, 1, 10, 6);
        for (let i = 1; i < 4; i++)
          drum(t, 0, -0.16, (i * o.up) / 4 - 0.03, (i * o.up) / 4 + 0.03, 0.095, 12, 0.01);
        for (let i = 1; i < 6; i++)
          m.at({ at: [(i * o.w) / 6, o.up, -0.16], tip: 90 }, () =>
            m.part('brass', (q) => drum(q, 0, 0, -0.03, 0.03, 0.095, 12, 0.01), shiny),
          );
        pipe(
          t,
          [v(o.w, o.up, -0.16), v(o.w, o.up - 0.4, -0.16), v(o.w, o.up - 0.5, -0.3)],
          [0.085, 0.085, 0.14],
          10,
        );
      },
      shiny,
    );
    m.part(
      'ice',
      (t) => {
        pipe(t, [v(0, 0, -0.16), v(0, o.up, -0.16)], 0.08, 10);
        pipe(t, [v(0, o.up, -0.16), v(o.w, o.up, -0.16)], 0.08, 10);
      },
      { clear: true, gloss: 1 },
    );
    m.toy(
      {
        name: 'money tube',
        kind: 'once',
        secs: 3.6,
        sound: 'whee',
        says: [
          'Your change is on its way. So is somebody’s sandwich.',
          'Fffffp. That was a button. We’ll sort it out upstairs.',
          'It all goes up there. We’ve never asked.',
        ],
      },
      () => {
        m.move({ k: 'ride', way: [0, o.up, 0], every: 1.2, phase: 0 }, () =>
          m.part('tomato', (t) => drum(t, 0, -0.16, 0, 0.24, 0.062, 9, 0.02), shiny),
        );
        m.move({ k: 'ride', way: [o.w, 0, 0], every: 1.2, phase: 0 }, () =>
          m.at({ at: [0, o.up, -0.16], tip: -90 }, () =>
            m.part('sunflower', (t) => drum(t, 0, 0, 0, 0.24, 0.062, 9, 0.02), shiny),
          ),
        );
      },
    );
  },
});

/** Every size of hand, in its own small drawer. */
export const drawers = piece({
  id: 'in_c113_3_drawers',
  name: 'Wall of small drawers',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 3, 1, 6, 0.1), h: size('Height', 1.7, 0.8, 2.8, 0.1), skin: skin('teal') },
  build(o, m) {
    m.part(
      `${o.skin}-`,
      (t) => {
        soft(t, -o.w / 2, o.w / 2, 0, o.h, -0.4, 0, 0.02);
        soft(t, -o.w / 2 - 0.05, o.w / 2 + 0.05, o.h - 0.03, o.h + 0.05, -0.46, 0, 0.02);
      },
      { gloss: 0.5 },
    );
    const [nx, ny] = [Math.round(o.w / 0.42), Math.round((o.h - 0.2) / 0.3)];
    const [ax, ay] = [(o.w - 0.1) / nx, (o.h - 0.2) / ny];
    const open = (i: number, k: number) => i === Math.floor(nx * 0.3) && k === Math.floor(ny / 2);
    const front = (i: number, k: number) => {
      const [x, y] = [-o.w / 2 + 0.05 + (i + 0.5) * ax, 0.12 + (k + 0.5) * ay];
      m.part(
        o.skin,
        (t) =>
          box(t, x - ax / 2 + 0.02, x + ax / 2 - 0.02, y - ay / 2 + 0.02, y + ay / 2 - 0.02, -0.425, -0.39, [
            'z+',
          ]),
        { gloss: 0.5, crease: 0 },
      );
      m.part('gold', (t) => ball(t, x, y, -0.445, 0.032, 1, 6, 4), { gloss: 0.9 });
      return [x, y] as const;
    };
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) if (!open(i, k)) front(i, k);
    m.toy(
      {
        name: 'drawer',
        sound: 'slide',
        says: ['Size six and a half. … Oh! It waved.', 'That one’s taken. By the look of it, for good.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0, -0.34], time: 0.3 }, () => {
          const [x, y] = front(Math.floor(nx * 0.3), Math.floor(ny / 2));
          m.part('birch', (t) =>
            soft(t, x - ax / 2 + 0.04, x + ax / 2 - 0.04, y - ay / 2 + 0.03, y + 0.02, -0.4, -0.02, 0.008),
          );
          m.move({ k: 'open', way: [0, 0.18, 0], time: 0.5 }, () =>
            m.at({ at: [x, y - 0.2, -0.24] }, () => glove(m, 0.42, 'flamingo', 1)),
          );
        }),
    );
    m.place([0.2, 0, -0.95], 'work', 'work', 180);
  },
});

/** Boxes of hats, striped and spotted, as high as they'd go before somebody sneezed. */
export const hatboxes = piece({
  id: 'in_c113_3_hatboxes',
  name: 'Tower of hat boxes',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: { n: count('Boxes', 6, 2, 10) },
  build(o, m) {
    const cs = ['blush', 'teal', 'sunflower', 'ivory', 'wine', 'powder'];
    let y = 0;
    for (let i = 0; i < o.n; i++) {
      const r = 0.36 - i * 0.032 + ((i * 3) % 2) * 0.03;
      const h = 0.24 + ((i * 5) % 3) * 0.045;
      m.at({ at: [((i * 7) % 5) * 0.022 - 0.045, y, ((i * 3) % 4) * 0.02 - 0.03] }, () => {
        const [a, b] = [cs[i % 6]!, cs[(i + 2) % 6]!];
        if (i % 2)
          for (const odd of [0, 1])
            m.part(odd ? a : b, (t) => gores(t, [p(r, 0), p(r, h)], 14, odd), { gloss: 0.2 });
        else m.part(a, (t) => drum(t, 0, 0, 0, h, r, 16, 0), { gloss: 0.2 });
        m.part(b, (t) => drum(t, 0, 0, h - 0.05, h + 0.012, r + 0.018, 16, 0.008), { gloss: 0.3 });
        if (i === o.n - 1)
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([0, h + 0.02, 0], [s * 0.2, h + 0.18, 0], [s * 0.04, h + 0.02, 0.02], 5),
                  0.026,
                  5,
                );
            },
            { gloss: 0.5 },
          );
      });
      y += h;
    }
  },
});

/** The names over the doors of a shop too grand to say what it sells. */
export const plaque = piece({
  id: 'in_c113_3_plaque',
  name: 'Gold plaque',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.6, 0.6, 4, 0.1) },
  build(o, m) {
    m.part('navy', (t) => soft(t, -o.w / 2, o.w / 2, -0.17, 0.17, -0.05, 0, 0.03), { gloss: 0.6 });
    m.part('gold', (t) => squiggle(t, -o.w * 0.36, o.w * 0.36, 0, -0.06, 0.06, 4), shiny);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C113-3',
  name: 'Mansard store',
  w: 11,
  d: 7,
  h: 4.7,
  yaw: -0.22,
  floor: 'check',
  paper: 'stripes',
  paint: {
    floor: 'slate',
    floor2: 'ivory',
    wall: 'blush',
    wall2: 'ivory',
    trim: 'gold',
    wood: 'mahogany',
    one: 'teal',
    two: 'wine',
    three: 'navy',
  },
  says: [
    'Madam has very fair hands. One each side.',
    'It’s real lace. The holes are extra.',
    'Would you like that wrapped, boxed, or applauded?',
    'Upstairs for tea. Bring your own ruler.',
    'We don’t have prices. We have silences.',
    'That scent suits you. It’s following you.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.7, h: 2.7, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.7, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.4, w: 2.4, h: 1.9, up: 0.7, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -2.4, w: 1.2, h: 1.7, up: 2.65, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 0, w: 1.2, h: 1.7, up: 2.65, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 2.4, w: 1.2, h: 1.7, up: 2.65, bars: 'cross' },
  ],
  pieces: [
    // The iron balcony, and tea.
    {
      p: 'in_platform',
      wall: ['back', 0.85],
      o: { w: 7.3, d: 1.9, h: 2.1, up: 'stairs left', skin: 'navy', fence: 'navy' },
    },
    { p: 'in_c113_3_scone', at: [0.5, 2.1, 2.55] },
    { p: 'in_tree', at: [-3.9, 2.1, 2.9], o: { kind: 'round', h: 1.5, skin: 'teal' } },
    { p: 'in_c113_3_hatboxes', at: [-2.45, 2.1, 2.85], o: { n: 5 } },
    // Below it.
    { p: 'in_c113_3_drawers', at: [-1.7, 0, 3.45], o: { w: 3.4, h: 1.6, skin: 'teal' } },
    { p: 'in_till', at: [1.4, 0, 2.55], o: { w: 1.7, skin: 'wine', front: 'plain' } },
    { p: 'in_c113_3_tube', wall: ['right', 1.5, 1], o: { w: 4.2, up: 2.2 } },
    // On the floor.
    { p: 'in_c113_3_gloves', at: [0.1, 0, -0.35], o: { r: 1, n: 4 } },
    { p: 'in_c113_3_mist', at: [-2.9, 0, -0.5] },
    { p: 'in_c113_3_veil', at: [2.6, 0, -2.45], deg: 180, o: { l: 4.6 } },
    { p: 'in_c113_3_hatboxes', at: [4.6, 0, -0.6], o: { n: 7 } },
    { p: 'in_armchair', at: [3.7, 0, 0.5], deg: -30, o: { skin: 'teal', pillow: 'blush' } },
    { p: 'in_pendant', at: [2.4, 0, -0.5], o: { kind: 'ball', drop: 1.5, skin: 'butter' } },
    { p: 'in_pendant', at: [-1.9, 0, -0.6], o: { kind: 'ball', drop: 1.5, skin: 'butter' } },
  ],
};
export default room;
