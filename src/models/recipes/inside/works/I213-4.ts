import { piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  dome,
  drum,
  heart,
  lathe,
  p,
  pipe,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  SIDES,
  egg,
  rod,
  plate,
  bow,
  eyes,
  mouse,
  beltOf,
} from './_works-three';

/** The xylophone works: a scale you can walk up, and a gentleman who brought his own. */

const BARS = ['tomato', 'marigold', 'sunflower', 'leaf', 'teal', 'blue', 'plum', 'flamingo'];
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];

/** Eight bars, going up, right across the floor. The last one has somebody under it. */
export const scale = piece({
  id: 'in_i213_4_scale',
  name: 'A scale to walk up',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    apart: size('How far apart', 0.82, 0.5, 1.1, 0.02),
    l: size('The long one', 3.6, 2, 5, 0.1),
    up: size('Every step', 0.09, 0, 0.16, 0.01),
  },
  build(o, m) {
    const n = BARS.length;
    const x = (i: number) => ((n - 1) / 2 - i) * o.apart;
    const len = (i: number) => o.l * (1 - i * 0.075);
    const top = (i: number) => 0.2 + i * o.up;
    // The two rails they lie on.
    m.part(
      'walnut',
      (t) => {
        for (const s of SIDES)
          pipe(
            t,
            [
              v(x(0) + 0.45, 0.06, s * len(0) * 0.31),
              v(x(n - 1) - 0.45, top(n - 1) - 0.14, s * len(n - 1) * 0.31),
            ],
            0.075,
            8,
          );
      },
      satin,
    );
    m.part(
      'oak',
      (t) => {
        for (let i = 1; i < n; i++)
          for (const s of SIDES)
            soft(
              t,
              x(i) - 0.07,
              x(i) + 0.07,
              0,
              top(i) - 0.1,
              s * len(i) * 0.31 - 0.07,
              s * len(i) * 0.31 + 0.07,
              0.015,
              true,
            );
      },
      satin,
    );
    // The frog. She does it in the right order, which is more than anybody else here can.
    const HOP = 0.42;
    const frog = () => {
      m.part(
        'meadow',
        (t) => {
          ball(t, 0, 0.13, 0.04, 0.17, 0.72, 12, 7);
          ball(t, 0, 0.23, -0.09, 0.13, 0.75, 11, 6);
          for (const s of SIDES) {
            ball(t, s * 0.075, 0.33, -0.1, 0.055, 1, 8, 5);
            ball(t, s * 0.15, 0.08, 0.1, 0.09, 0.8, 8, 5);
            ball(t, s * 0.15, 0.03, -0.1, 0.05, 0.5, 7, 3);
          }
        },
        { gloss: 0.7 },
      );
      m.part(
        'snow',
        (t) => {
          for (const s of SIDES) ball(t, s * 0.078, 0.34, -0.138, 0.032, 1, 7, 4);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of SIDES) ball(t, s * 0.078, 0.342, -0.162, 0.016, 1.1, 6, 3);
          pipe(t, bend([-0.08, 0.225, -0.2], [0, 0.19, -0.232], [0.08, 0.225, -0.2], 4), 0.009, 4);
        },
        shiny,
      );
      m.part('tomato', (t) => ball(t, 0, 0.12, -0.13, 0.03, 1, 6, 4), shiny);
    };
    const home = v(x(0) + 0.72, 0, -0.35);
    m.toy(
      {
        name: 'frog',
        kind: 'once',
        secs: 0.3 + (n + 2) * HOP + 0.8,
        sound: 'boing',
        then: [
          ...SCALE.slice(0, n - 1).map((q, i): ['musicbox', number, number] => [
            'musicbox',
            0.3 + (i + 1) * HOP,
            q,
          ]),
          ['quack', 0.3 + n * HOP],
          ['splash', 0.3 + (n + 2) * HOP, 3],
        ],
        says: [
          'Do, re, mi, fa, so, la, ti, quack.',
          'Grade eight. Eight bars, eight hops.',
          'She takes requests. They’re all this one.',
        ],
      },
      () => {
        m.vanish(home, () => m.at({ at: home, deg: -90, scale: 1.35 }, frog), {
          after: 0.28,
          lasts: (n + 2) * HOP + 0.02,
          flat: true,
        });
        m.far(() => {
          const stops = [home, ...Array.from({ length: n }, (_, i) => v(x(i), top(i), -0.35))];
          for (let i = 0; i < n; i++) {
            const [a, b] = [stops[i]!, stops[i + 1]!];
            m.passes([b[0] - a[0], b[1] - a[1], 0], () => m.at({ at: a, deg: -90, scale: 1.35 }, frog), {
              after: 0.3 + i * HOP,
              lasts: HOP,
              up: 0.5,
            });
            // The bar she lands on lights up.
            m.appear(
              [x(i), top(i) + 0.4, 0.5],
              () =>
                m.part(
                  BARS[i]!,
                  (t) => {
                    for (const e of [0, 1, 2])
                      ball(t, x(i) + (e - 1) * 0.2, top(i) + 0.3 + (e % 2) * 0.22, 0.45, 0.07, 1, 8, 5);
                  },
                  lit,
                ),
              { after: 0.3 + (i + 1) * HOP, lasts: 0.5 },
            );
          }
          // And back, all in one go.
          const [a, b] = [stops[n]!, home];
          m.passes([b[0] - a[0], b[1] - a[1], 0], () => m.at({ at: a, deg: 90, scale: 1.35 }, frog), {
            after: 0.3 + n * HOP,
            lasts: 2 * HOP,
            up: 1.7,
          });
        });
      },
    );
    BARS.forEach((c, i) => {
      const quack = i === n - 1;
      const [half, l, y] = [o.apart * 0.43, len(i) / 2, top(i)];
      m.toy(
        {
          name: quack ? 'the top one' : 'bar',
          kind: 'once',
          secs: 0.7,
          sound: quack ? 'quack' : 'musicbox',
          note: quack ? 5 : SCALE[i]!,
          tread: true,
          says: quack
            ? ['Quack.', 'We’ve tuned it twice.', 'Do, re, mi, fa, so, la, ti, quack.']
            : ['Ding.', 'Shoes off, they said. It’s nicer in socks.', 'Walk up it. Go on. All the way up.'],
        },
        () => {
          m.move({ k: 'bob', way: [0, -0.035, 0], every: 0.35 }, () => {
            m.part(c, (t) => soft(t, x(i) - half, x(i) + half, y - 0.09, y, -l, l, 0.035), shiny);
            m.part(
              'chrome',
              (t) => {
                for (const s of SIDES) dome(t, x(i), y - 0.005, s * l * 0.62, 0.06, 0.035, 9, 3);
              },
              shiny,
            );
          });
          if (quack)
            // Who lives under it, and why it does that.
            m.at({ at: [x(i) - 0.12, 0.0, -l - 0.12], deg: -14 }, () =>
              m.move({ k: 'bob', way: [0, 0.07, -0.05], every: 0.35 }, () => {
                m.part(
                  'sunflower',
                  (t) => {
                    egg(t, 0, 0.22, 0.14, 0.2, 0.2, 0.26, 12, 7);
                    ball(t, 0, 0.5, -0.06, 0.17, 1, 12, 7);
                  },
                  { gloss: 0.4 },
                );
                m.part(
                  'marigold',
                  (t) => {
                    egg(t, 0, 0.47, -0.25, 0.1, 0.03, 0.11, 9, 4);
                    for (const s of SIDES) egg(t, s * 0.1, 0.02, -0.02, 0.08, 0.025, 0.12, 7, 3);
                  },
                  satin,
                );
                eyes(m, 0, 0.56, -0.185, 0.07, 0.042);
              }),
            );
        },
      );
      m.step(x(i) - o.apart / 2, x(i) + o.apart / 2, -l, l, y);
    });
  },
});

/** The gentleman himself: he has the ribs for it. */
export const bones = piece({
  id: 'in_i213_4_bones',
  name: 'Mr Ribs, the tuner',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.7, 1.6, 0.05) },
  build(o, m) {
    const bone = { gloss: 0.5 };
    m.at({ scale: o.s }, () => {
      m.part('two', (t) => drum(t, 0, 0, 0, 0.1, 0.62, 24, 0.03), satin);
      m.toy(
        {
          name: 'Mr Ribs',
          kind: 'once',
          secs: 2.4,
          sound: 'musicbox',
          note: 7,
          says: [
            'Ding, dang, dong. He’s ticklish on the third one.',
            'He hasn’t the stomach for it. He has the ribs.',
            'He never forgets his instrument. He did once. He couldn’t stand up.',
            'Lovely chap. You can see right through him.',
          ],
        },
        () => {
          m.part(
            'snow',
            (t) => {
              for (const s of SIDES) {
                pipe(t, [v(s * 0.12, 0.62, 0), v(s * 0.14, 0.14, 0)], 0.04, 7);
                for (const y of [0.4, 0.62, 0.17]) ball(t, s * 0.13, y, 0, 0.062, 0.85, 8, 5);
                egg(t, s * 0.15, 0.13, -0.08, 0.08, 0.045, 0.15, 9, 4);
              }
              egg(t, 0, 0.68, 0, 0.2, 0.09, 0.12, 11, 5);
              for (let i = 0; i < 6; i++) ball(t, 0, 0.76 + i * 0.085, 0.03, 0.052, 0.85, 8, 4);
              // A round, pleased sort of head.
              egg(t, 0, 1.52, 0, 0.27, 0.25, 0.25, 15, 9);
              soft(t, -0.16, 0.16, 1.24, 1.4, -0.2, 0.08, 0.06);
            },
            bone,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) egg(t, s * 0.105, 1.52, -0.225, 0.062, 0.075, 0.03, 10, 6);
              board(
                t,
                heart(0.055, 0, 1.415)
                  .map(([a, b]) => p(a, 2.83 - b))
                  .reverse(),
                -0.245,
                0.02,
              );
              pipe(t, bend([-0.13, 1.35, -0.2], [0, 1.24, -0.225], [0.13, 1.35, -0.2], 7), 0.012, 4);
              for (const k of [-0.07, 0, 0.07])
                rod(t, v(k, 1.335 + k * k * 3, -0.213), v(k, 1.29 + k * k * 3, -0.215), 0.007, 4);
            },
            flat,
          );
          m.part(
            'paper',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.105 + 0.02, 1.55, -0.258, 0.017, 1, 6, 4);
            },
            lit,
          );
          m.at({ at: [0, 1.2, -0.13] }, () => bow(m, 'tomato', 0.26, 0));
          // His ribs, in tune.
          for (let i = 0; i < 5; i++)
            m.move({ k: 'bob', way: [0, 0, -0.045], every: 0.48, phase: i / 5 }, () =>
              m.part(
                BARS[i]!,
                (t) => {
                  const [w, y] = [0.27 - i * 0.026, 1.1 - i * 0.088];
                  soft(t, -w, w, y - 0.032, y + 0.032, -0.17, -0.1, 0.018);
                  pipe(t, bend([-w, y, -0.13], [-w - 0.03, y, 0.12], [0, y - 0.01, 0.07], 4), 0.022, 5);
                  pipe(t, bend([w, y, -0.13], [w + 0.03, y, 0.12], [0, y - 0.01, 0.07], 4), 0.022, 5);
                },
                shiny,
              ),
            );
          for (const s of SIDES)
            m.move(
              {
                k: 'swing',
                axis: [1, 0, 0],
                at: [s * 0.3, 1.14, 0],
                by: 0.2,
                every: 0.48,
                phase: s > 0 ? 0 : 0.5,
              },
              () => {
                m.part(
                  'snow',
                  (t) => {
                    ball(t, s * 0.3, 1.14, 0, 0.065, 1, 8, 5);
                    pipe(t, [v(s * 0.3, 1.14, 0), v(s * 0.44, 0.94, -0.1)], 0.036, 6);
                    ball(t, s * 0.44, 0.94, -0.1, 0.05, 1, 7, 4);
                    pipe(t, [v(s * 0.44, 0.94, -0.1), v(s * 0.34, 0.98, -0.38)], 0.034, 6);
                    ball(t, s * 0.33, 0.985, -0.4, 0.06, 1, 8, 5);
                  },
                  bone,
                );
                m.part(
                  'birch',
                  (t) => rod(t, v(s * 0.36, 1.0, -0.44), v(s * 0.08, 1.05, -0.26), 0.014, 5),
                  satin,
                );
                m.part('sunflower', (t) => ball(t, s * 0.07, 1.05, -0.255, 0.05, 1, 9, 6), shiny);
              },
            );
          m.at({ at: [0, 1.7, 0], tip: -12 }, () => {
            m.part(
              'ink',
              (t) => {
                drum(t, 0, 0, 0, 0.035, 0.27, 20, 0.01);
                drum(t, 0, 0, 0.03, 0.2, 0.17, 18, 0.05);
              },
              satin,
            );
            m.part('tomato', (t) => lathe(t, [p(0.175, 0.035), p(0.177, 0.09)], 18), flat);
          });
        },
      );
    });
    m.place([-0.95 * o.s, 0, -0.75 * o.s], 'watch', 'stand', 140);
  },
});

/** The gong at the end, for when a tune will not stop by itself. */
export const gong = piece({
  id: 'in_i213_4_gong',
  name: 'The gong',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.85, 0.4, 1.3, 0.05), skin: skin('tomato') },
  build(o, m) {
    const r = o.r;
    const y = r + 0.45;
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) {
          pipe(t, [v(s * (r + 0.25), 0.05, 0), v(s * (r + 0.25), y + r + 0.25, 0)], 0.08, 9);
          soft(t, s * (r + 0.25) - 0.14, s * (r + 0.25) + 0.14, 0, 0.12, -0.4, 0.4, 0.05);
        }
        pipe(
          t,
          bend([-r - 0.45, y + r + 0.35, 0], [0, y + r + 0.1, 0], [r + 0.45, y + r + 0.35, 0], 8),
          0.085,
          8,
        );
      },
      shiny,
    );
    m.solid(-r - 0.35, r + 0.35, -0.35, 0.35, y + r);
    m.toy(
      {
        name: 'gong',
        kind: 'once',
        secs: 2.6,
        sound: 'gong',
        says: ['BONNNNNNNG.', 'That means tea.', 'His teeth are still going.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, y + r + 0.1, 0], by: 0.13, every: 0.65 }, () => {
          m.part(
            'walnut',
            (t) => {
              for (const s of SIDES)
                rod(t, v(s * r * 0.5, y + r + 0.14, 0), v(s * r * 0.5, y + r * 0.8, 0), 0.02, 4);
            },
            matt,
          );
          m.part(
            'brass',
            (t) => {
              plate(t, 0, y, 0.05, r, 0.1, 28);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              plate(t, 0, y, -0.05, r * 0.74, 0.03, 26);
              dome2(t, y, r * 0.24);
            },
            shiny,
          );
        }),
    );
    m.place([r + 0.2, 0, -0.95], 'work', 'work', 200);
  },
});
const dome2 = (t: Tris, y: number, r: number): void => {
  const q: Tris = [];
  dome(q, 0, 0, 0, r, r * 0.45, 14, 4);
  for (let i = 0; i < q.length; i += 3) t.push(q[i]!, y + q[i + 2]!, -0.078 - q[i + 1]!);
};

/** Bars that are done, long to short, like the pipes of an organ. */
export const rack = piece({
  id: 'in_i213_4_rack',
  name: 'Rack of bars',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3.4, 1.5, 6, 0.1),
    h: size('The longest', 1.7, 0.8, 2.6, 0.1),
    beaters: yes('With beaters', false),
  },
  build(o, m) {
    const n = BARS.length;
    const each = o.w / n;
    m.part(
      'oak',
      (t) => {
        soft(t, -o.w / 2 - 0.1, o.w / 2 + 0.1, 0, 0.12, -0.18, 0, 0.02);
        soft(t, -o.w / 2 - 0.1, o.w / 2 + 0.1, o.h * 0.42, o.h * 0.42 + 0.1, -0.05, 0, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'rack of bars',
        kind: 'once',
        secs: 1.6,
        sound: 'chime',
        says: ['Like running a stick along railings. Better.', 'Eight colours. We tried nine. It was brown.'],
      },
      () => {
        BARS.forEach((c, i) => {
          const x = ((n - 1) / 2 - i) * each;
          const h = o.h * (1 - i * 0.075);
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, 0.12, 0], by: 0.035, every: 0.4, phase: (i / n) * 0.9 },
            () => {
              m.part(
                c,
                (t) => soft(t, x - each * 0.4, x + each * 0.4, 0.12, 0.12 + h, -0.14, -0.05, 0.03),
                shiny,
              );
              m.part(
                'chrome',
                (t) => {
                  for (const k of [0.2, 0.8]) plate(t, x, 0.12 + h * k, -0.14, 0.045, 0.02, 9);
                },
                shiny,
              );
            },
          );
        });
      },
    );
  },
});

/** Two beaters as long as a boat, crossed over the way in, as other works would have a pair of spanners. */
export const beaters = piece({
  id: 'in_i213_4_beaters',
  name: 'The big beaters',
  shelf: 'walls',
  zero: 'wall',
  params: { l: size('How long', 2.8, 1.4, 4, 0.1), a: skin('tomato'), b: skin('pool') },
  build(o, m) {
    m.toy(
      {
        name: 'big beaters',
        kind: 'once',
        secs: 1.8,
        sound: 'drum',
        says: ['Bom, bom.', 'They’re for the roof. We only do the roof at New Year.'],
      },
      () => {
        for (const [s, c] of [
          [1, o.a],
          [-1, o.b],
        ] as const)
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: s * 0.09, every: 0.6 }, () =>
            m.at({ at: [0, 0, s > 0 ? -0.29 : -0.4], tip: s * 58 }, () => {
              m.part(
                'birch',
                (t) => pipe(t, [v(0, -o.l / 2, 0), v(0, o.l / 2 - 0.2, 0)], [0.055, 0.04], 8),
                satin,
              );
              m.part(c, (t) => ball(t, 0, o.l / 2, 0, 0.27, 0.95, 14, 9), matt);
              m.part(
                'snow',
                (t) => {
                  for (const q of [-0.5, -0.42])
                    pipe(t, [v(0, o.l * q + 0.05, 0), v(0, o.l * q + 0.13, 0)], 0.064, 8);
                },
                matt,
              );
            }),
          );
      },
    );
  },
});

/** A mouse on the scale, practising. She is only ever as good as the last note. */
export const practice = piece({
  id: 'in_i213_4_practice',
  name: 'A small one, and who it is for',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.7, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'oak',
        (t) => {
          for (const x of SIDES)
            for (const z of SIDES) pipe(t, [v(x * 0.62, 0, z * 0.28), v(x * 0.55, 0.6, z * 0.2)], 0.04, 6);
          soft(t, -0.72, 0.72, 0.58, 0.68, -0.3, 0.3, 0.02);
        },
        satin,
      );
      m.solid(-0.75, 0.75, -0.35, 0.35, 1);
      m.toy(
        {
          name: 'mouse, practising',
          kind: 'once',
          secs: 3.2,
          sound: 'jukebox',
          says: [
            'Bing bing bing BONG bing.',
            'Grade one. Very stern examiner. Cat.',
            'She’s doing it with her feet. Nobody’s told her.',
          ],
        },
        () => {
          BARS.forEach((c, i) =>
            m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.4, phase: i / 8 }, () =>
              m.part(
                c,
                (t) =>
                  soft(
                    t,
                    0.62 - i * 0.165 - 0.07,
                    0.62 - i * 0.165 + 0.07,
                    0.69,
                    0.74,
                    -0.27 + i * 0.012,
                    0.27 - i * 0.012,
                    0.015,
                  ),
                shiny,
              ),
            ),
          );
          m.move({ k: 'bob', way: [-1.1, 0, 0], every: 3.2 }, () =>
            m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.4 }, () =>
              m.at({ at: [0.55, 0.74, 0], deg: 40, scale: 1.25 }, () => {
                mouse(m, 'mist');
                m.at({ at: [0, 0.33, -0.05], scale: 0.32 }, () => bow(m, 'flamingo', 0.4, 0));
              }),
            ),
          );
        },
      );
    });
    m.place([0, 0, 0.85], 'watch', 'stand', 0);
  },
});

/** Small ones, going off to be somebody's birthday. */
export const small = piece({
  id: 'in_i213_4_small',
  name: 'Belt of small ones',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 3, 2, 5, 0.1) },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 4,
        skin: 'plum',
        slow: 14,
        sound: 'chime',
        says: [
          'Mums love them. For the first hour.',
          'That one’s for a boy called Max. We’ve sent earplugs too.',
        ],
      },
      () => {
        BARS.slice(0, 6).forEach((c, i) =>
          m.part(
            c,
            (t) =>
              soft(t, -0.27 + i * 0.1, -0.19 + i * 0.1, 0.05, 0.09, -0.2 + i * 0.016, 0.2 - i * 0.016, 0.012),
            shiny,
          ),
        );
        m.part(
          'walnut',
          (t) => {
            for (const s of SIDES) rod(t, v(-0.3, 0.03, s * 0.12), v(0.34, 0.03, s * 0.07), 0.025, 5);
          },
          satin,
        );
      },
    );
    m.solid(-o.w / 2, o.w / 2, -0.35, 0.35, 1);
    m.place([-0.5, 0, -0.75], 'work', 'work', 180);
    m.place([0.6, 0, -0.75], 'work', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I213-4',
  name: 'Xylophone works',
  w: 12.4,
  d: 7.8,
  h: 3.8,
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'powder',
    wall2: 'dusk',
    trim: 'snow',
    floor: 'biscuit',
    floor2: 'larch',
    wood: 'walnut',
    two: 'plum',
  },
  says: [
    'Mind the top step. It quacks.',
    'I hear them in my sleep. Mostly the green one.',
    'He’s been here longest. He’s a bit thin.',
    'You can’t play it badly. You can only play it.',
    'Somebody whistled last week and the whole rack answered.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 4.4, w: 1.5, h: 2.3, c: 'sunflower' },
    { kind: 'window', wall: 'back', along: -3.2, w: 1.7, h: 1.2, up: 2.1, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 3.4, w: 1.7, h: 1.2, up: 2.1, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 2.2, w: 1.5, h: 1.5, up: 1.5, bars: 'middle' },
    { kind: 'window', wall: 'front', along: 0.6, w: 1.9, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.9, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i213_4_scale', at: [0.3, 0, -0.75], o: { apart: 0.86, l: 3.5 } },
    { p: 'in_i213_4_bones', at: [0.9, 0, 2.5], deg: -6, o: { s: 1.2 } },
    { p: 'in_i213_4_gong', at: [-4.2, 0, 2.5], deg: -20, o: { r: 0.85 } },
    { p: 'in_i213_4_practice', at: [4.1, 0, 2.4], deg: 14, o: { s: 1.15 } },
    { p: 'in_i213_4_rack', wall: ['left', -0.7, 0.75], o: { w: 3.4, h: 1.6 } },
    { p: 'in_i213_4_beaters', wall: ['back', 0.2, 2.55], o: { l: 2.9 } },
    { p: 'in_i213_4_small', at: [-5.35, 0, -1.1], deg: -90, o: { w: 3 } },
    { p: 'in_w3_lamp', at: [3.6, 0, 1.2], o: { drop: 0.4, skin: 'tomato', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-0.9, 0, 1.2], o: { drop: 0.4, skin: 'sunflower', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-4.7, 0, 0.6], o: { drop: 0.5, skin: 'teal', power: 1.6, reach: 5 } },
    { p: 'in_doormat', at: [4.4, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
