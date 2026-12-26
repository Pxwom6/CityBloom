import { teddy } from '../../../kit/shelves/insideCivic';
import { cup } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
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
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { bx, chip, dozing, egg, flat, half, matt, rod, shiny, snores } from './_toys';

/** Where the tower sleeps: a bed as big as the room, a teddy as big as the bed, and a lamp that puts out the street. */

/** The bed. Its headboard is the street outside, and the lamp at the end of it is the only switch. */
export const bed = piece({
  id: 'in_blackouttower_bed',
  name: 'Bed for a tower',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 4.4, 2.4, 6, 0.1),
    l: size('Length', 3.5, 2, 4.5, 0.1),
    quilt: skin('navy'),
    skin: skin('sunflower', 'Frame'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0.16, 0.5, -o.l, -0.1, 0.08);
        for (const s of [-1, 1])
          for (const z of [-o.l + 0.12, -0.2]) ball(t, s * (x - 0.1), 0.12, z, 0.15, 1, 9, 5);
        soft(t, -x - 0.12, x + 0.12, 0.2, 1.28, -0.24, -0.04, 0.05);
        soft(t, -x, x, 0.16, 0.78, -o.l - 0.12, -o.l + 0.04, 0.06);
      },
      half,
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0.46, -o.l / 2 - 0.05, o.w - 0.16, 0.26, o.l - 0.2, 0.1);
      },
      matt,
    );
    // The street, along the top of the headboard, everybody still up.
    const roofs = ['tomato', 'teal', 'plum', 'coral', 'pool', 'leaf', 'marigold'];
    const walls = ['cream', 'powder', 'icing', 'butter', 'mint', 'peach', 'lilac'];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const [a, h] = [-x + 1.0 + i * ((o.w - 0.9) / n), 0.34 + ((i * 5) % 4) * 0.08];
      m.part(walls[i]!, (t) => box(t, a - 0.2, a + 0.2, 1.28, 1.28 + h, -0.3, -0.04), {
        gloss: 0.2,
        crease: 0,
      });
      m.part(
        roofs[i]!,
        (t) => board(t, [p(a - 0.25, 1.28 + h), p(a + 0.25, 1.28 + h), p(a, 1.5 + h)], -0.33, 0.3),
        half,
      );
      m.part(
        'ink',
        (t) => {
          chip(t, a, 1.28, -0.304, 0.1, 0.16);
        },
        flat,
      );
    }
    m.toy(
      {
        name: 'bedside lamp',
        on: true,
        sound: 'click',
        says: [
          'Click. And out goes the street. Sorry, street.',
          'Click. Good morning, everybody! Only joking.',
          'You’d think he’d get two switches.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < n; i++) {
              const [a, h] = [-x + 1.0 + i * ((o.w - 0.9) / n), 0.34 + ((i * 5) % 4) * 0.08];
              chip(t, a - 0.1, 1.28 + h - 0.15, -0.306, 0.09, 0.1);
              chip(t, a + 0.1, 1.28 + h - 0.15, -0.306, 0.09, 0.1);
              if (h > 0.45) chip(t, a + 0.11, 1.28 + h - 0.31, -0.306, 0.08, 0.1);
            }
          },
          { glow: 1.2, casts: false },
        );
        m.at({ at: [-x + 0.42, 1.28, -0.16] }, () => {
          m.part(
            'gold',
            (t) => {
              drum(t, 0, 0, 0, 0.05, 0.15, 14, 0.01);
              rod(t, v(0, 0.04, 0), v(0, 0.42, 0), 0.03, 6);
            },
            shiny,
          );
          m.part('butter', (t) => lathe(t, [p(0.3, 0.32), p(0.17, 0.74), p(0.15, 0.74), p(0.28, 0.32)], 16), {
            glow: 0.85,
            casts: false,
          });
        });
        m.lamp([-x + 0.42, 1.75, -0.65], 'bulb', 2.6, 6.5);
        m.lamp([0.4, 1.9, -0.7], 'bulb', 0.9, 3.4);
      },
    );
    // Pillows, and who is on them.
    m.part(
      'lilac',
      (t) => {
        for (const s of [-1, 1])
          m.at({}, () => egg(t, [s * x * 0.5, 0.86, -0.62], x * 0.4, 0.2, 0.36, 12, 6));
      },
      matt,
    );
    m.toy(
      {
        name: 'teddy',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'He was here before the tower was.',
          'He’s had one ear in the wash since 1954.',
          'He isn’t asleep. He’s pretending, for company.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x - 1.2, 0.7, 0], by: 0.05, every: 2 }, () =>
          m.at({ at: [x - 1.2, 0.62, -0.95], deg: 6, lean: 28, scale: 3.5 }, () => teddy(m)),
        );
        snores(m, -0.2, 2.1, -0.9, 1.4, 'butter');
      },
    );
    // The quilt: the night, with all its stars on, and a hill where somebody's knees are.
    m.part(
      o.quilt,
      (t) => {
        bx(t, 0, 0.58, -o.l * 0.62, o.w + 0.1, 0.3, o.l * 0.74, 0.14);
        egg(t, [-x * 0.45, 0.84, -o.l * 0.62], 0.75, 0.24, 0.62, 12, 6);
        egg(t, [x - 1.2, 0.84, -o.l * 0.66], 0.62, 0.3, 0.9, 12, 6);
      },
      matt,
    );
    m.part('periwinkle', (t) => bx(t, 0, 0.66, -o.l * 0.3, o.w + 0.12, 0.27, 0.42, 0.12), matt);
    m.part(
      'butter',
      (t) => {
        for (const [a, b, s] of [
          [-1.7, -1.5, 0.2],
          [-0.35, -1.55, 0.15],
          [1.55, -1.6, 0.2],
          [-1.25, -3.0, 0.16],
          [0.1, -2.95, 0.22],
          [1.6, -2.85, 0.16],
          [-0.55, -2.35, 0.12],
          [1.75, -2.2, 0.11],
          [-1.9, -2.3, 0.13],
        ] as const)
          if (Math.abs(a) < x - 0.1 && -b < o.l - 0.15)
            m.at({}, () => {
              const q = star(5, s, s * 0.45, 0, 0);
              for (let i = 0; i < q.length; i++) {
                const [c, d] = [q[i]!, q[(i + 1) % q.length]!];
                t.push(a, 0.893, b, a + d[0], 0.893, b + d[1], a + c[0], 0.893, b + c[1]);
              }
            });
      },
      { ...flat, glow: 0.12 },
    );
    m.solid(-x - 0.12, x + 0.12, -o.l - 0.14, 0, 1.4);
  },
});

/** Sheep, over the fence, one after another. It works every time: they have never finished counting. */
export const sheep = piece({
  id: 'in_blackouttower_sheep',
  name: 'Sheep to count',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How far', 3.6, 2, 6, 0.1), n: count('How many', 3, 1, 4) },
  build(o, m) {
    m.part('leaf', (t) => soft(t, -o.l / 2 - 0.35, o.l / 2 + 0.35, 0, 0.07, -0.42, 0.42, 0.03), matt);
    m.part(
      'snow',
      (t) => {
        for (const z of [-0.36, -0.12, 0.12, 0.36]) board2(t, z);
        for (const y of [0.22, 0.42]) rod(t, v(0, y, -0.45), v(0, y, 0.45), 0.032, 5);
      },
      half,
    );
    m.toy(
      {
        name: 'sheep',
        on: true,
        sound: 'boing',
        says: [
          'One… two… three… one…',
          'Nobody has ever got to four awake.',
          'The third one always asks if it can go round.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const phase = i / o.n;
          const every = 1.9 * o.n;
          // (It rides along, and is up in the air just as it gets to the fence.)
          m.move({ k: 'ride', way: [o.l, 0, 0], every, phase }, () =>
            m.move({ k: 'bob', way: [0, 0.62, 0], every: every / 3, phase: phase * 3 }, () =>
              m.at({ at: [-o.l / 2, 0.07, 0], deg: -90, scale: 0.86 }, () => {
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0, 0.36, 0.05, 0.24, 0.85, 9, 5);
                    for (const [a, b, c] of [
                      [0.13, 0.44, -0.1],
                      [-0.13, 0.44, -0.08],
                      [0.13, 0.44, 0.18],
                      [-0.13, 0.44, 0.17],
                      [0, 0.52, 0.04],
                      [0, 0.38, 0.28],
                    ] as const)
                      ball(t, a, b, c, 0.12, 1, 7, 4);
                    ball(t, 0, 0.62, -0.24, 0.085, 0.8, 7, 4);
                  },
                  { gloss: 0 },
                );
                m.part(
                  'ink',
                  (t) => {
                    egg(t, [0, 0.5, -0.3], 0.085, 0.11, 0.1, 9, 5);
                    for (const s of [-1, 1]) {
                      egg(t, [s * 0.11, 0.54, -0.25], 0.05, 0.025, 0.03, 6, 3);
                      for (const z of [-0.08, 0.17]) rod(t, v(s * 0.1, 0.2, z), v(s * 0.1, 0, z), 0.032, 5);
                    }
                  },
                  { gloss: 0.3 },
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.035, 0.53, -0.385, 0.02, 1, 5, 3);
                  },
                  { casts: false },
                );
              }),
            ),
          );
        }
      },
    );
    m.solid(-o.l / 2 - 0.3, o.l / 2 + 0.3, -0.4, 0.4, 0.7);
    m.place([0.4, 0, -0.95], 'watch', 'stand', 180);
  },
});
function board2(t: number[], z: number): void {
  soft(t, -0.03, 0.03, 0.05, 0.55, z - 0.045, z + 0.045, 0.012);
}

/** Nightcaps, by size: the tower's, the tower's brother's, and down to one for a mouse. */
export const nightcaps = piece({
  id: 'in_blackouttower_caps',
  name: 'Nightcaps by size',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('How many', 5, 2, 7), s: size('The biggest', 0.62, 0.2, 0.9, 0.02), skin: skin('wood') },
  build(o, m) {
    const cs = [
      ['plum', 'snow'],
      ['poppy', 'butter'],
      ['teal', 'snow'],
      ['sunflower', 'plum'],
      ['flamingo', 'pool'],
      ['leaf', 'snow'],
      ['blue', 'butter'],
    ];
    let x = 0;
    const at: [number, number][] = [];
    for (let i = 0; i < o.n; i++) {
      const s = o.s * Math.max(0.16, 1 - i * 0.2);
      at.push([x + s * 0.62, s]);
      x += s * 1.35;
    }
    m.part(o.skin, (t) => bx(t, 0, -0.04, -0.03, x + 0.1, 0.1, 0.05, 0.02), half);
    for (const [i, [a, s]] of at.entries())
      m.at({ at: [x / 2 - a, 0, -0.1] }, () => {
        const [c, c2] = cs[i]!;
        m.part('gold', (t) => rod(t, v(0, 0, 0.08), v(0, 0.03, -0.08), 0.02, 5), shiny);
        m.part(
          c!,
          (t) => {
            pipe(
              t,
              [
                v(0, -s * 1.15, -s * 0.36),
                v(0, -s * 0.55, -s * 0.3),
                v(0, -0.02, -s * 0.1),
                v(s * 0.16, 0.0, -s * 0.12),
                v(s * 0.34, -s * 0.34, -s * 0.2),
              ],
              [s * 0.42, s * 0.36, s * 0.16, s * 0.12, s * 0.05],
              12,
            );
          },
          matt,
        );
        m.part(
          c2!,
          (t) => {
            ball(t, s * 0.36, -s * 0.44, -s * 0.2, s * 0.13, 1, 8, 5);
            hoop(t, 0, -s * 1.15, -s * 0.38, s * 0.42, s * 0.1, 14, 5);
          },
          matt,
        );
      });
  },
});

/** Slippers. The left one is being used by a cat, the right one by a boat race. */
export const slippers = piece({
  id: 'in_blackouttower_slippers',
  name: 'Slippers',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 1.5, 0.7, 2.4, 0.1), skin: skin('fuchsia') },
  build(o, m) {
    const k = o.l / 1.5;
    for (const s of [-1, 1])
      m.at({ at: [s * 0.46 * k, 0, 0], deg: s * -6, scale: k }, () => {
        m.part(
          'crust',
          (t) => {
            egg(t, [0, 0.05, 0], 0.4, 0.07, 0.76, 16, 4);
          },
          matt,
        );
        m.part(
          o.skin,
          (t) => {
            pipe(t, bend([-0.36, 0.14, 0.12], [-0.3, 0.2, 1.05], [0, 0.2, 0.72], 5), 0.075, 7);
            pipe(t, bend([0.36, 0.14, 0.12], [0.3, 0.2, 1.05], [0, 0.2, 0.72], 5), 0.075, 7);
            lathe(t, [p(0.4, 0), p(0.38, 0.2), p(0.25, 0.36), p(0, 0.42)], 16, 0, -0.36);
          },
          matt,
        );
        m.part(
          'snow',
          (t) => {
            ball(t, 0, 0.44, -0.4, 0.14, 1, 9, 5);
            hoop(t, 0, 0.16, 0.02, 0.3, 0.05, 14, 5);
          },
          { gloss: 0 },
        );
      });
    m.toy(
      {
        name: 'cat in a slipper',
        kind: 'once',
        secs: 3,
        sound: 'meow',
        says: ['Size forty-nine. She says it’s a bit snug.', 'That one’s taken. Try the other foot.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.5 }, () =>
          m.at({ at: [0.46 * k, 0.2 * k, 0.3 * k], deg: 10 }, () => {
            m.part(
              'ginger',
              (t) => {
                egg(t, [0, 0.05, 0.08], 0.2, 0.15, 0.27, 11, 6);
                ball(t, 0, 0.17, -0.18, 0.12, 0.9, 11, 6);
                for (const s of [-1, 1]) lathe(t, [p(0.045, 0.24), p(0, 0.35)], 5, s * 0.07, -0.18);
              },
              matt,
            );
            dozing(m, 0.19, -0.295, 0.045, 0.022);
            m.part('coral', (t) => ball(t, 0, 0.155, -0.3, 0.014, 1, 5, 3));
          }),
        ),
    );
    m.solid(-0.86 * k, 0.86 * k, -0.76 * k, 0.76 * k, 0.5);
  },
});

/** The moon, asleep too, on a bracket. Milk and a biscuit under it. */
export const moon = piece({
  id: 'in_blackouttower_moon',
  name: 'Moon lamp',
  shelf: 'lights',
  zero: 'ceiling',
  params: { r: size('How big', 0.62, 0.3, 1.2, 0.05), drop: size('How far down', 1.1, 0.4, 2.4, 0.05) },
  build(o, m) {
    const { r } = o;
    m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop + r * 0.9, 0), 0.012, 4), { casts: false });
    m.toy(
      {
        name: 'moon',
        on: true,
        dusk: true,
        sound: 'musicbox',
        says: ['Shhh. He’s on a dimmer.', 'It’s the same moon. It comes in for the warm.'],
      },
      () =>
        m.at({ at: [0, -o.drop, 0] }, () => {
          const out: [number, number][] = [];
          for (let i = 0; i <= 14; i++) {
            const a = 0.62 + (i / 14) * 5.04;
            out.push(p(cos(a) * r, sin(a) * r));
          }
          for (let i = 0; i <= 9; i++) {
            const a = 5.35 - (i / 9) * 4.42;
            out.push(p(0.42 * r + cos(a) * r * 0.7, sin(a) * r * 0.7));
          }
          m.part('butter', (t) => board(t, out, -0.09, 0.18, 0.04), { glow: 0.75, casts: false });
          dozing(m, 0.12 * r, -0.1, 0.0001, 0.12 * r, -0.62 * r);
          m.lamp([-0.1, -0.15, -0.4], 'butter', 1.3, 4.4);
        }),
    );
  },
});

/** A bedside table with a glass of milk and what was a plate of biscuits. */
export const supper = piece({
  id: 'in_blackouttower_supper',
  name: 'Milk and a biscuit',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('wood') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.5, 0.58, 0.5, 22, 0.02);
        drum(t, 0, 0, 0, 0.5, 0.09, 9, 0);
        drum(t, 0, 0, 0, 0.05, 0.28, 16, 0.02);
      },
      half,
    );
    m.part(
      'ice',
      (t) => lathe(t, [p(0.11, 0.58), p(0.14, 0.95), p(0.125, 0.95), p(0.1, 0.62)], 14, -0.18, 0.06),
      { clear: true, gloss: 1 },
    );
    m.part('milk', (t) => drum(t, -0.18, 0.06, 0.6, 0.84, 0.115, 12, 0.01), half);
    m.part('pool', (t) => drum(t, 0.17, -0.08, 0.58, 0.61, 0.2, 18, 0.01), shiny);
    m.part(
      'toast',
      (t) =>
        board(
          t,
          [
            p(0, 0),
            ...Array.from({ length: 11 }, (_, i) => p(cos(0.4 + i * 0.5) * 0.14, sin(0.4 + i * 0.5) * 0.14)),
          ],
          0,
          0.03,
        ),
      matt,
    );
    m.at({ at: [0.17, 0.62, -0.08], lean: 90 }, () =>
      m.part(
        'toast',
        (t) =>
          board(
            t,
            [
              p(0.02, 0),
              ...Array.from({ length: 11 }, (_, i) =>
                p(cos(0.5 + i * 0.5) * 0.15, sin(0.5 + i * 0.5) * 0.15),
              ),
            ],
            -0.03,
            0.05,
            0.01,
          ),
        matt,
      ),
    );
    cup(m, 0.05, 0.58, 0.28, 'plum', 'choc');
    m.place([-0.95, 0, -0.1], 'work', 'work', -85);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'blackouttower',
  name: 'Tower in a nightcap',
  w: 10,
  d: 8.8,
  h: 3.6,
  shape: 'round',
  floor: 'carpet',
  paper: 'stripes',
  paint: { wall: 'lavender', floor: 'dusk', trim: 'lilac', wood: 'walnut' },
  dim: 0.4,
  says: [
    'Shhh.',
    'He only does it so that he can sleep. He’s very sorry.',
    'Eight hours. Then he does the crossword.',
    'Could you turn your shoes down a bit?',
    'I read to him. We’re on the one with the three bears.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.4, top: 'arch', c: 'plum' },
    { kind: 'window', wall: 5, along: 0, w: 1.1, h: 1.4, up: 1.4, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 9, along: 0, w: 1.1, h: 1.4, up: 1.4, top: 'arch', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_blackouttower_bed', at: [0.2, 0, 3.75], o: { w: 3.9, l: 3.4 } },
    { p: 'in_blackouttower_sheep', at: [-1.7, 0, -1.75], deg: 8, o: { l: 3.4 } },
    { p: 'in_blackouttower_caps', wall: [10, 0, 2.6], o: { n: 4, s: 0.62 } },
    { p: 'in_blackouttower_slippers', at: [2.2, 0, -1.55], deg: 24, o: { l: 1.35 } },
    { p: 'in_blackouttower_moon', at: [-3.2, 0, 1.4], o: { drop: 0.9 } },
    { p: 'in_blackouttower_supper', at: [-3.35, 0, 1.1] },
    { p: 'in_clock', wall: [6, 0.1, 2.75], o: { r: 0.36, kind: 'cuckoo', skin: 'walnut' } },
    {
      p: 'in_rug',
      at: [2.2, 0, -1.5],
      o: { w: 2.5, d: 2.5, kind: 'star', round: true, a: 'plum', b: 'butter' },
    },
    { p: 'in_rocker', at: [3.75, 0, 0.35], deg: -55, o: { skin: 'walnut', pillow: 'butter' } },
    { p: 'in_doormat', at: [0, 0, -3.8], o: { w: 1.2, skin: 'plum' } },
  ],
};
export default room;
