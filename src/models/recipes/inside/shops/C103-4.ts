import { good, GOODS_NAMES } from '../../../kit/shelves/insideGoods';
import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomSound } from '../../../../inside/sounds';
import {
  ball,
  board,
  box,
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
  soft,
  v,
} from '../../../../inside/shapes';
import { awningOn, flat, shiny, squiggle, TAU } from './_highstreet';

/** The round market hall: no corners, so nobody can be told to stand in one. Stalls in a ring, cheese in the middle. */

/** What each of them shouts when it's asked for, and with what noise. */
const SHOUTS: Record<string, readonly string[]> = {
  apples: ['pop', 'Two for one! Or one for one, if you’re not greedy.'],
  fish: ['splash', 'Fresh! So fresh he’s still cross about it.', 'He was THIS big. That’s him, up there.'],
  melons: [
    'drum',
    'Knock on it. If it says “come in”, it’s ripe.',
    'You carry that one. I’ll hold the door.',
  ],
  bread: [
    'squeak',
    'Baked this morning! Which morning? THIS one.',
    'It’s not a loaf, it’s a boat. Eat it by Sunday.',
  ],
  plants: [
    'swish',
    'Water it, talk to it, and don’t mention the last one.',
    'It bites a bit. No, it doesn’t. Yes, it does.',
  ],
};

/** A stall under its own striped roof: three steps of whatever it sells, and somebody behind who grew it. */
export const stall = piece({
  id: 'in_c103_4_stall',
  name: 'Market stall',
  shelf: 'shop',
  zero: 'middle',
  params: {
    w: size('Width', 2.2, 1.4, 3.4, 0.1),
    of: pick('Goods', GOODS_NAMES, 'apples'),
    and: pick('And', GOODS_NAMES, 'none'),
    big: size('How big', 1.7, 1, 3, 0.1),
    skin: skin('pine'),
    a: skin('red', 'Awning'),
    b: skin('snow', 'And'),
    sign: size('The one on the roof', 4.4, 2, 7, 0.2),
  },
  build(o, m) {
    const x = o.w / 2;
    const d = 0.42;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(t, -x, x, 0, 0.5 + i * 0.22, -d * 1.5 + i * d, -d * 1.5 + (i + 1) * d, 0.015, true);
        for (const s of [-1, 1])
          for (const z of [d * 1.5 + 0.06, 1.36])
            pipe(t, [v(s * (x - 0.03), 0, z), v(s * (x - 0.03), z < 1 ? 2.2 : 2.46, z)], 0.04, 5);
      },
      { gloss: 0.3 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 1; i < 5; i++)
          box(
            t,
            -x + (i * o.w) / 5 - 0.012,
            -x + (i * o.w) / 5 + 0.012,
            0.03,
            0.46,
            -d * 1.5 - 0.008,
            -d * 1.5,
          );
      },
      flat,
    );
    // (Over whoever sells, not over what's sold: that is to be looked at.)
    m.at({ at: [0, 2.5, 1.42] }, () => awningOn(m, o.w + 0.24, 0.95, o.a, o.b, 7, 0.36));
    // Out on its roof, the best one, as large as whoever grew it says it was.
    const [sound, ...says] = SHOUTS[o.of] ?? SHOUTS.apples!;
    m.toy({ name: `${o.of} stall`, kind: 'once', secs: 2.4, sound: sound as RoomSound, says }, () => {
      m.move({ k: 'bob', way: [0, 0.4, 0], every: 0.6 }, () =>
        m.at({ at: [0, 2.42, 0.98], scale: o.sign, deg: 14 }, () => good(m, o.of, 1)),
      );
      m.part('ink', (t) => soft(t, -0.42, 0.42, 0.12, 0.42, -d * 1.5 - 0.04, -d * 1.5, 0.015), {
        gloss: 0.1,
      });
      m.part('snow', (t) => squiggle(t, -0.3, 0.3, 0.27, -d * 1.5 - 0.05, 0.035, 3), flat);
    });
    const n = Math.max(2, Math.floor(o.w / 0.5));
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < n; k++) {
        const what = o.and !== 'none' && (i === 1 || k >= n - 1) ? o.and : o.of;
        m.at(
          {
            at: [((k + 0.5) / n - 0.5) * (o.w - 0.12), 0.5 + i * 0.22, -d + i * d],
            scale: o.big,
            deg: ((k * 7 + i * 5) % 5) * 9 - 18,
          },
          () => good(m, what, k + i * 3),
        );
      }
    m.place([0, 0, d * 1.5 + 0.45], 'serve', 'serve');
    m.place([0.1, 0, -d * 1.5 - 0.5], 'shop', 'stand', 180);
  },
});

/** Cheese, round and round, on three floors, with music; the mouse has a season ticket. */
export const carousel = piece({
  id: 'in_c103_4_carousel',
  name: 'Cheese carousel',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.35, 0.8, 2.2, 0.05),
    h: size('Height', 2.7, 1.8, 4, 0.1),
    a: skin('red'),
    b: skin('butter', 'And'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.3, r, 28, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.29, 0, r, 0.035, 28, 5), shiny);
    for (const odd of [0, 1])
      m.part(
        odd ? o.b : o.a,
        (t) => {
          for (let i = odd; i < 14; i += 2) {
            const a = (i / 14) * TAU;
            const [c, s] = [cos(a), sin(a)];
            ball(t, c * (r + 0.005), 0.15, s * (r + 0.005), 0.075, 1, 7, 5);
          }
        },
        shiny,
      );
    const wheels = ['cheese', 'butter', 'lemon', 'tomato', 'cheese', 'snow', 'marigold', 'butter'];
    m.toy(
      {
        name: 'cheese carousel',
        on: true,
        sound: 'musicbox',
        says: [
          'Take one as it comes past. If you miss it, it’ll be back.',
          'The mouse has a season ticket.',
          'The blue one goes the other way. We’ve stopped asking.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 }, () => {
          const R = r * 0.7;
          m.part('gold', (t) => pipe(t, [v(0, 0.3, 0), v(0, h, 0)], 0.09, 10), shiny);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU + 0.26;
            const [x, z] = [cos(a) * R, sin(a) * R];
            m.part('gold', (t) => pipe(t, [v(x, 0.3, z), v(x, h - 0.3, z)], 0.022, 5), shiny);
            // What rides on each pole: a whole cheese, stood on its edge, with a wedge gone.
            m.move({ k: 'bob', way: [0, 0.34, 0], every: 2.6, phase: i % 2 ? 0.5 : 0 }, () =>
              m.at({ at: [x, 0.92, z], deg: -(a / TAU) * 360 - 90 }, () => {
                const rim = Array.from({ length: 13 }, (_, k) =>
                  p(cos(0.5 + (k / 12) * 5.3) * 0.34, sin(0.5 + (k / 12) * 5.3) * 0.34),
                );
                m.part(wheels[i]!, (t) => board(t, [p(0, 0), ...rim], -0.11, 0.22, 0.02), { gloss: 0.6 });
                m.part(
                  i % 2 ? 'butter' : 'marigold',
                  (t) => {
                    for (const [u, w] of [
                      [-0.17, 0.08],
                      [-0.02, -0.2],
                      [0.05, 0.19],
                    ] as const)
                      for (const q of [-0.118, 0.112]) board(t, round(8, 0.05, u, w), q, 0.006);
                  },
                  flat,
                );
              }),
            );
          }
          m.part('waffle', (t) => drum(t, 0, 0, 1.22, 1.28, r * 0.38, 18, 0.02), { gloss: 0.4 });
          // The top one has been bought already, by him.
          m.part('cheese', (t) => drum(t, 0, 0, 1.28, 1.5, r * 0.26, 16, 0.05), { gloss: 0.6 });
          m.at({ at: [0.05, 1.5, -r * 0.13], deg: -20 }, () => {
            m.part(
              'mist',
              (t) => {
                ball(t, 0, 0.13, 0.03, 0.13, 1, 10, 6);
                ball(t, 0, 0.3, -0.05, 0.095, 1, 9, 6);
                for (const s of [-1, 1]) ball(t, s * 0.09, 0.39, -0.02, 0.065, 1, 8, 5);
                pipe(t, [v(0, 0.06, 0.13), v(0.14, 0.03, 0.22), v(0.24, 0.05, 0.12)], [0.02, 0.016, 0.01], 5);
              },
              { gloss: 0.2 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.036, 0.32, -0.132, 0.014, 1, 6, 4);
                ball(t, 0, 0.285, -0.148, 0.018, 1, 6, 4);
              },
              shiny,
            );
            m.part('tomato', (t) => drum(t, 0, -0.04, 0.38, 0.45, 0.05, 9, 0.01), { gloss: 0.4 });
          });
          // Its roof, in cheeses' colours.
          for (const odd of [0, 1])
            m.part(
              odd ? o.b : o.a,
              (t) => {
                for (let i = odd; i < 12; i += 2) {
                  const [a, b] = [(i / 12) * TAU, ((i + 1) / 12) * TAU];
                  const q = [
                    v(cos(a) * R, h - 0.42, sin(a) * R),
                    v(cos(b) * R, h - 0.42, sin(b) * R),
                    v(cos(b) * 0.1, h, sin(b) * 0.1),
                    v(cos(a) * 0.1, h, sin(a) * 0.1),
                  ];
                  face(t, q, a, b);
                  const w = [
                    v(cos(a) * R, h - 0.58, sin(a) * R),
                    v(cos(b) * R, h - 0.58, sin(b) * R),
                    v(cos(b) * R, h - 0.42, sin(b) * R),
                    v(cos(a) * R, h - 0.42, sin(a) * R),
                  ];
                  face(t, w, a, b, 0);
                }
              },
              { gloss: 0.3 },
            );
          m.part('gold', (t) => ball(t, 0, h + 0.05, 0, 0.12, 1, 10, 6), shiny);
        });
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 12; i++)
              ball(
                t,
                cos((i / 12) * TAU) * r * 0.72,
                h - 0.42,
                sin((i / 12) * TAU) * r * 0.72,
                0.045,
                1,
                6,
                4,
              );
          },
          { glow: 1.2 },
        );
        m.lamp([0, h - 0.7, -r], 'bulb', 1.1, 4.5);
      },
    );
    m.solidRound(0, 0, r, 1.4);
    m.place([0.4, 0, -r - 0.55], 'shop', 'stand', 172);
  },
});
function face(t: number[], q: [number, number, number][], a: number, b: number, up = 0.8): void {
  facing(t, q, [cos((a + b) / 2), up, sin((a + b) / 2)]);
}

/** Strings of bulbs, from the top of the carousel to every arch: the hall is a big top after dark. */
export const strings = piece({
  id: 'in_c103_4_strings',
  name: 'Strings of bulbs',
  shelf: 'lights',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far', 4, 2, 6, 0.1), h: size('How high', 3.1, 2, 4, 0.1) },
  build(o, m) {
    const ways = [-112, -80, -48, -16, 16, 48, 80, 112].map((deg) => {
      const [x, z] = [sin((deg / 360) * TAU) * o.r, cos((deg / 360) * TAU) * o.r * 0.9];
      return Array.from({ length: 9 }, (_, k) => {
        const q = k / 8;
        return v(x * q, o.h + 0.12 - sin(q * 3.14159) * 0.42 + q * 0.12, z * q);
      });
    });
    m.part('ink', (t) => ways.forEach((w) => pipe(t, w, 0.012, 3)), { casts: false });
    m.toy(
      {
        name: 'strings of bulbs',
        dusk: true,
        sound: 'click',
        says: ['If one goes out, they all go out. Then we have cake by candle.', 'Ooh. Everybody says ooh.'],
      },
      () => {
        ['bulb', 'neonpink', 'neonyellow', 'neonblue'].forEach((c, n) =>
          m.part(
            c,
            (t) =>
              ways.forEach((w, i) => {
                for (let k = 1; k < 9; k++) {
                  const [x, y, z] = w[k]!;
                  if ((i + k) % 4 === n) ball(t, x, y - 0.07, z, 0.078, 1.2, 5, 3);
                }
              }),
            { glow: 1.1, casts: false },
          ),
        );
        for (const [x, z] of [
          [2.6, 1.7],
          [-2.6, 1.7],
          [0, 2.6],
          [0.4, -2.4],
        ] as const)
          m.lamp([x, o.h - 0.5, z], 'bulb', 1, 5);
      },
    );
  },
});

/** A mouse out shopping: seen from as far as a phone is, so not a whisker too many. */
function shopper(m: RoomMaker, c: string): void {
  m.part(
    c,
    (t) => {
      lathe(t, [p(0, 0), p(0.085, 0.01), p(0.08, 0.1), p(0.03, 0.17), p(0, 0.17)], 7);
      ball(t, 0, 0.2, -0.03, 0.068, 0.95, 7, 4);
      for (const k of [-1, 1]) ball(t, k * 0.06, 0.262, -0.015, 0.045, 1, 6, 3);
    },
    { gloss: 0.15 },
  );
  m.part('icing', (t) => pipe(t, [v(0, 0.02, 0.08), v(0.14, 0.02, 0.16), v(0.2, 0.12, 0.1)], 0.011, 3));
  m.part(
    'ink',
    (t) => {
      for (const k of [-1, 1]) ball(t, k * 0.028, 0.215, -0.09, 0.012, 1.1, 4, 3);
      ball(t, 0, 0.19, -0.1, 0.014, 1, 4, 3);
    },
    shiny,
  );
}

/** The other market, on its barrel: the same hall for mice, with one crumb going round. Same prices. */
export const little = piece({
  id: 'in_c103_4_little',
  name: 'The mice’s market',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.78, 0.5, 1.4, 0.02) },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, 0.9);
    m.part(
      'crust',
      (t) => lathe(t, [p(0, 0), p(r * 0.72, 0), p(r * 0.86, 0.26), p(r * 0.72, 0.52), p(0, 0.52)], 18),
      { gloss: 0.3 },
    );
    m.part('iron', (t) => {
      for (const y of [0.1, 0.42]) hoop(t, 0, y, 0, r * (y < 0.2 ? 0.785 : 0.79), 0.022, 18, 4);
    });
    m.part('oat', (t) => drum(t, 0, 0, 0.52, 0.58, r, 24, 0.02), { gloss: 0.4 });
    const Y = 0.58;
    m.toy(
      {
        name: 'mice’s market',
        kind: 'once',
        secs: 6,
        sound: 'squeak',
        then: [
          ['musicbox', 0.4],
          ['giggle', 4],
        ],
        says: [
          'Same prices. Smaller change.',
          '“One crumb, please.” “Large or small?” “Large.” “That is the large.”',
          'They have a carousel as well. It’s got a crumb on.',
          'Half of what they sell fell off ours.',
        ],
      },
      () => {
        [
          ['tomato', 'cheese', -62],
          ['pool', 'salmon', 0],
          ['leaf', 'lettuce', 62],
        ].forEach(([c, sells, deg]) =>
          m.at({ at: [0, Y, 0], deg: deg as number }, () => {
            const z = r * 0.62;
            m.part('pine', (t) => soft(t, -0.17, 0.17, 0, 0.13, z - 0.06, z + 0.08, 0.01));
            m.at({ at: [0, 0.4, z + 0.18] }, () => awningOn(m, 0.44, 0.26, c as string, 'snow', 5, 0.09));
            m.part(
              sells as string,
              (t) => {
                for (let i = 0; i < 5; i++)
                  ball(t, -0.13 + i * 0.065, 0.15, z + (i % 2) * 0.04 - 0.01, 0.03, 0.9, 6, 4);
              },
              { gloss: 0.6 },
            );
            m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5, phase: deg ? 0.3 : 0 }, () =>
              m.at({ at: [0, 0.02, z + 0.12], scale: 0.86 }, () => shopper(m, 'mist')),
            );
          }),
        );
        // Their carousel.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () => {
          m.part(
            'gold',
            (t) => {
              drum(t, 0, 0, Y, Y + 0.05, 0.15, 14, 0.01);
              pipe(t, [v(0, Y, 0), v(0, Y + 0.3, 0)], 0.014, 5);
            },
            shiny,
          );
          m.part('cheese', (t) => soft(t, -0.12, -0.03, Y + 0.05, Y + 0.13, -0.05, 0.05, 0.015), {
            gloss: 0.5,
          });
          m.part('red', (t) => lathe(t, [p(0.17, Y + 0.26), p(0.0, Y + 0.38)], 10), { gloss: 0.4 });
        });
        // Three shoppers, and the one who always stands on somebody's tail.
        for (const [x, z, deg, c] of [
          [-0.38, -0.3, 200, 'steel'],
          [0.3, -0.38, 160, 'crust'],
          [0.02, -0.52, 185, 'snow'],
        ] as const)
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.45, phase: x > 0 ? 0.5 : 0 }, () =>
            m.at({ at: [x * (r / 0.78), Y, z * (r / 0.78)], deg, scale: 0.86 }, () => {
              shopper(m, c);
              m.part('waffle', (t) => lathe(t, [p(0, 0.03), p(0.035, 0.03), p(0.05, 0.09)], 7, 0.12, -0.02));
            }),
          );
      },
    );
    m.place([0, 0, -r - 0.45], 'shop', 'stand', 180);
  },
});

/**
 * Fish catch, as they play it on every market: two spots, one fish. Step on one and it flies to the other. Alone you
 * have to run; with a mate you can keep it up all afternoon.
 */
export const fishCatch = piece({
  id: 'in_c103_4_catch',
  name: 'Fish catch',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { w: size('How far apart', 5.2, 2, 8, 0.1), a: skin('sunflower'), b: skin('pool', 'And') },
  build(o, m) {
    const hands = m.toys.length;
    for (const s of [1, -1] as const) {
      const c = s > 0 ? o.a : o.b;
      const x = (s * o.w) / 2;
      m.part('snow', (t) => drum(t, x, 0, 0.002, 0.012, 0.52, 24, 0.002), flat);
      m.toy(
        {
          name: 'fish catch',
          kind: 'once',
          secs: 2.2,
          sound: 'whee',
          tread: true,
          then: [['splash', 1.25]],
          says: ['Catch!', 'Two hands! He’s slippery.', 'He loves it. Look at his face.', 'Again! Again!'],
        },
        () => {
          m.part(c, (t) => drum(t, x, 0, 0.012, 0.022, 0.44, 24, 0.003), {
            ...flat,
            glow: 0.7,
          });
          m.part(
            'snow',
            (t) => {
              const q = Array.from({ length: 14 }, (_, i) => {
                const k = (i / 14) * TAU;
                return p(cos(k) * 0.2 - s * 0.04, sin(k) * 0.11);
              });
              for (const line of [q, [p(s * 0.1, 0), p(s * 0.28, 0.13), p(s * 0.28, -0.13)]])
                facing(
                  t,
                  line.map(([u, w]) => v(x + u, 0.026, w)),
                  [0, 1, 0],
                );
            },
            flat,
          );
          m.far(() =>
            m.passes(
              [-s * o.w, 0, 0],
              () =>
                m.move({ k: 'spin', axis: [0, 0, 1], at: [x, 0.9, 0], rate: s * 1.6 }, () =>
                  m.at({ at: [x, 0.9, 0], deg: s * 8 }, () => trout(m)),
                ),
              { after: 0.05, lasts: 1.2, up: 1.5 },
            ),
          );
        },
      );
      m.place([x, 0, 0], 'play', 'stand', s * 90);
    }
    m.pair(hands, hands + 1, {
      then: [['splash', 1.5, 4]],
      says: [
        'Two fish! They said good morning on the way past.',
        'Both at once! That’s how the market does it.',
        'Yours is mine, and mine’s yours. Swap!',
      ],
    });
  },
});
/** The one they throw. He is a little smaller than whoever catches him. */
function trout(m: RoomMaker): void {
  m.part(
    'salmon',
    (t) => {
      ball(t, 0, 0, 0, 0.2, 0.8, 12, 7);
      ball(t, 0.2, 0, 0, 0.15, 0.8, 10, 6);
      ball(t, -0.18, 0, 0, 0.14, 0.75, 10, 6);
      board(t, [p(-0.26, 0), p(-0.5, 0.2), p(-0.44, 0), p(-0.5, -0.2)], -0.03, 0.06, 0.01);
      board(t, [p(-0.08, 0.12), p(0.14, 0.13), p(-0.06, 0.28)], -0.02, 0.04, 0.01);
    },
    { gloss: 0.8 },
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, 0.24, 0.05, s * 0.1, 0.05, 1, 8, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, 0.26, 0.05, s * 0.135, 0.024, 1, 6, 4);
      pipe(t, [v(0.33, -0.05, -0.05), v(0.35, -0.03, 0), v(0.33, -0.05, 0.05)], 0.012, 4);
    },
    shiny,
  );
}

/** A pigeon who does his own shopping. */
export const pigeon = piece({
  id: 'in_c103_4_pigeon',
  name: 'Pigeon with a basket',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.7, 0.8, 3, 0.1), skin: skin('slate') },
  build(o, m) {
    m.toy(
      {
        name: 'pigeon',
        kind: 'once',
        secs: 2.2,
        sound: 'cluck',
        says: [
          'Half a pound of crumbs, please.',
          'He has his own bag. More than you can say for some.',
          'He gives the right money. In crumbs.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part('tomato', (t) => {
            for (const s of [-1, 1]) {
              pipe(t, [v(s * 0.06, 0.16, 0), v(s * 0.06, 0.02, 0)], 0.014, 5);
              for (const k of [-1, 0, 1])
                pipe(t, [v(s * 0.06, 0.015, 0), v(s * 0.06 + k * 0.04, 0.01, -0.07)], 0.011, 4);
            }
          });
          m.part(
            o.skin,
            (t) => {
              ball(t, 0, 0.28, 0.02, 0.16, 0.95, 12, 7);
              pipe(t, [v(0, 0.28, 0.12), v(0, 0.22, 0.34)], [0.09, 0.045], 7);
            },
            { gloss: 0.4 },
          );
          m.part('verdigris', (t) => pipe(t, [v(0, 0.36, -0.07), v(0, 0.5, -0.09)], [0.1, 0.065], 9), {
            gloss: 0.9,
          });
          m.move({ k: 'bob', way: [0, 0, -0.06], every: 0.45 }, () => {
            m.part(o.skin, (t) => ball(t, 0, 0.55, -0.09, 0.08, 1, 10, 6), { gloss: 0.4 });
            m.part('marigold', (t) => pipe(t, [v(0, 0.54, -0.15), v(0, 0.52, -0.23)], [0.026, 0.005], 6));
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.57, -0.145, 0.015, 1, 6, 4);
              },
              shiny,
            );
            // His market hat.
            m.part(
              'leaf',
              (t) => {
                drum(t, 0, -0.09, 0.61, 0.63, 0.1, 12, 0.008);
                dome(t, 0, 0.63, -0.09, 0.06, 0.05, 9, 3);
              },
              { gloss: 0.2 },
            );
          });
          m.part(
            `${o.skin}-`,
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.13, 0.28, 0.05, 0.1, 1.05, 8, 5);
            },
            { gloss: 0.4 },
          );
          // On his wing: bread, a leek, and what he came in for.
          m.at({ at: [0.24, 0.12, -0.04] }, () => {
            m.part('waffle', (t) => {
              lathe(t, [p(0, 0), p(0.085, 0), p(0.12, 0.12), p(0.105, 0.12), p(0.07, 0.02), p(0, 0.02)], 10);
              const q = Array.from({ length: 7 }, (_, i) =>
                v(cos((i / 6) * 3.14159) * 0.11, 0.12 + sin((i / 6) * 3.14159) * 0.16, 0),
              );
              pipe(t, q, 0.012, 4);
            });
            m.part('crust', (t) => pipe(t, [v(0.02, 0.06, 0.02), v(0.08, 0.3, 0.05)], [0.03, 0.025], 6), {
              gloss: 0.2,
            });
            m.part('leaf', (t) =>
              pipe(
                t,
                [v(-0.04, 0.06, 0), v(-0.07, 0.24, 0.02), v(-0.13, 0.3, 0.02)],
                [0.02, 0.022, 0.006],
                5,
              ),
            );
          });
        }),
    );
  },
});

/** The arch behind each stall, with its keystone. A whole wall of them is what holds the ring up. */
export const arch = piece({
  id: 'in_c103_4_arch',
  name: 'Arch and what grows in it',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 2.4, 1.2, 4, 0.1),
    h: size('Height', 2.9, 1.8, 4, 0.1),
    skin: skin('cream'),
    back: skin('terracotta', 'Behind'),
  },
  build(o, m) {
    const r = o.w / 2;
    const up = o.h - r;
    const q = Array.from({ length: 13 }, (_, i) =>
      p(cos((i / 12) * 3.14159) * r, up + sin((i / 12) * 3.14159) * r),
    );
    m.part(o.back, (t) => board(t, [p(-r, 0), p(r, 0), ...q], -0.03, 0.03), { gloss: 0.05 });
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(r, 0, -0.06), ...q.map(([x, y]) => v(x, y, -0.06)), v(-r, 0, -0.06)], 0.1, 6);
        soft(t, -0.12, 0.12, o.h - 0.12, o.h + 0.2, -0.2, 0, 0.03);
      },
      { gloss: 0.3 },
    );
    m.part('tomato', (t) => board(t, heart(0.13, 0, o.h + 0.03), -0.215, 0.02), { gloss: 0.6 });
  },
});

const at = (deg: number, r: number): [number, number, number] => [
  Math.round(sin((deg / 360) * TAU) * r * 100) / 100,
  0,
  Math.round(cos((deg / 360) * TAU) * r * 100) / 100,
];

/** The round market hall: a night market all day long, with a smaller one on a barrel by the door. */
const room: RoomRecipe = {
  v: 1,
  id: 'C103-4',
  name: 'Round market hall',
  w: 10.4,
  d: 9,
  h: 3.5,
  shape: 'round',
  floor: 'stone',
  paper: 'plain',
  dim: 0.35,
  paint: {
    floor: 'terracotta',
    floor2: 'brickred',
    wall: 'navy',
    trim: 'cream',
    wood: 'pine',
    one: 'red',
    two: 'leaf',
    three: 'sunflower',
  },
  says: [
    'Lovely ripe ones! Ripe-ish ones! Ones!',
    'Go round once to look and once to buy. Then once for the walk.',
    'I’d give you a corner table, but.',
    'Sniff it. Go on. No, that’s my hand.',
    'Mind out! Fish coming over!',
    'If you get lost, stand still. You’ll come round again.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.6, top: 'arch', glass: true, c: 'pine' }],
  pieces: [
    { p: 'in_c103_4_carousel', at: [0, 0, -0.2], o: { r: 1.45, h: 3 } },
    { p: 'in_c103_4_strings', at: [0, 0, -0.2], o: { r: 4.4, h: 3 } },
    { p: 'in_c103_4_arch', at: at(0, 4.2), deg: 0, o: { w: 2.4, h: 2.8, back: 'wine' } },
    { p: 'in_c103_4_arch', at: at(45, 4.42), deg: 45, o: { w: 2.4, h: 2.8, back: 'wine' } },
    { p: 'in_c103_4_arch', at: at(90, 4.9), deg: 90, o: { w: 2.4, h: 2.8, back: 'wine' } },
    { p: 'in_c103_4_arch', at: at(-45, 4.42), deg: -45, o: { w: 2.4, h: 2.8, back: 'wine' } },
    {
      p: 'in_c103_4_stall',
      at: at(0, 2.85),
      deg: 0,
      o: { of: 'fish', a: 'pool', b: 'snow', big: 1.9 },
    },
    {
      p: 'in_c103_4_stall',
      at: at(48, 3.1),
      deg: 48,
      o: { of: 'melons', and: 'carrots', a: 'leaf', b: 'snow', big: 1.9 },
    },
    {
      p: 'in_c103_4_stall',
      at: at(94, 3.45),
      deg: 94,
      o: { of: 'bread', and: 'honey', a: 'sunflower', b: 'snow', big: 1.9 },
    },
    {
      p: 'in_c103_4_stall',
      at: at(-48, 3.1),
      deg: -48,
      o: { of: 'plants', and: 'apples', a: 'flamingo', b: 'snow', big: 1.5, w: 1.9, sign: 3.4 },
    },
    { p: 'in_c103_4_catch', at: [0, 0, -2.75], o: { w: 4.6 } },
    { p: 'in_c103_4_little', at: [-3.75, 0, -0.55], deg: 28 },
    { p: 'in_c103_4_pigeon', at: [-1.35, 0, -2.0], deg: 35 },
    {
      p: 'in_doormat',
      at: [0, 0, -4.05],
      o: { skin: 'marigold', w: 1.5 },
    },
  ],
};
export default room;
