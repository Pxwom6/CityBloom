import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import { bowTie, disc, flat, glasses, matt, mouse, satin, scribble, shiny, squiggle, TAU } from './_towers';

/** The pile of parcels: offices cut out of cardboard with a bread knife. Leave a box open and see what happens. */

const CARD = '#d9ad78';
const INSIDE = '#c4935c';
const PALE = '#e9c79a';

/** An arrow up, an umbrella, a glass: what is printed on boxes. Facing −z at depth z. */
function printed(t: Tris, kind: number, x: number, y: number, z: number, s: number): void {
  const b = (pts: P2[]) =>
    board(
      t,
      pts.map(([a, c]) => p(x + a * s, y + c * s)),
      z,
      0.006,
    );
  if (kind === 0)
    for (const k of [-0.24, 0.24]) {
      b([p(k - 0.06, -0.4), p(k + 0.06, -0.4), p(k + 0.06, 0.1), p(k - 0.06, 0.1)]);
      b([p(k - 0.2, 0.08), p(k + 0.2, 0.08), p(k, 0.42)]);
    }
  else if (kind === 1) {
    b([p(-0.24, 0.42), p(0.24, 0.42), p(0.18, 0.05), p(0.04, -0.06), p(-0.04, -0.06), p(-0.18, 0.05)]);
    b([p(-0.03, -0.06), p(0.03, -0.06), p(0.03, -0.34), p(-0.03, -0.34)]);
    b([p(-0.18, -0.33), p(0.18, -0.33), p(0.18, -0.42), p(-0.18, -0.42)]);
  } else {
    b([p(-0.4, 0.02), p(-0.28, 0.3), p(0, 0.42), p(0.28, 0.3), p(0.4, 0.02)]);
    b([p(-0.03, 0.02), p(0.03, 0.02), p(0.03, -0.4), p(-0.03, -0.4)]);
  }
}

interface Coat {
  c: string;
  belly: string;
  patch?: string;
}
const COATS: Record<string, Coat> = {
  ginger: { c: 'ginger', belly: 'cream2' },
  black: { c: 'black', belly: 'snow' },
  grey: { c: 'mist', belly: 'snow' },
  tabby: { c: 'tabby', belly: 'cream2', patch: 'cocoa' },
  white: { c: 'snow', belly: 'icing' },
  brown: { c: 'choc', belly: 'biscuit' },
};
/** Head, shoulders and front paws of a cat, its chin at 0, looking along −z. */
function catUp(m: RoomMaker, coat: Coat, extra?: () => void): void {
  m.part(coat.c, (t) => lathe(t, [p(0.17, -0.5), p(0.17, -0.2), p(0.11, 0.02)], 11), { gloss: 0.12 });
  m.part(coat.belly, (t) => ball(t, 0, -0.18, -0.1, 0.11, 1.3, 9, 5), { gloss: 0.1 });
  catHead(m, coat);
  extra?.();
}
function catHead(m: RoomMaker, coat: Coat): void {
  m.part(
    coat.c,
    (t) => {
      ball(t, 0, 0.13, 0, 0.19, 0.88, 13, 8);
      for (const s of [-1, 1]) lathe(t, [p(0.075, 0.22), p(0, 0.42)], 6, s * 0.115, 0);
      lathe(t, [p(0.17, -0.5), p(0.17, -0.2), p(0.11, 0.02)], 11);
    },
    { gloss: 0.12 },
  );
  m.part('icing', (t) => {
    for (const s of [-1, 1])
      facing(
        t,
        [v(s * 0.07, 0.25, -0.055), v(s * 0.16, 0.25, -0.05), v(s * 0.115, 0.37, -0.02)],
        [0, 0.2, -1],
      );
    ball(t, 0, 0.11, -0.185, 0.022, 0.8, 6, 3);
  });
  m.part(
    coat.belly,
    (t) => {
      ball(t, 0, 0.065, -0.13, 0.085, 0.72, 9, 5);
    },
    { gloss: 0.1 },
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) {
        ball(t, s * 0.075, 0.165, -0.165, 0.03, 1.4, 8, 5);
        pipe(t, [v(s * 0.07, 0.08, -0.2), v(s * 0.24, 0.1, -0.16)], 0.004, 3);
      }
      smile(t, 0.03);
      smile(t, -0.03);
    },
    shiny,
  );
  m.part('snow', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.075 + 0.011, 0.185, -0.194, 0.01, 1, 5, 3);
  });
  if (coat.patch)
    m.part(coat.patch, (t) => {
      for (const k of [-0.05, 0, 0.05]) pipe(t, [v(k, 0.29, -0.09), v(k * 0.8, 0.23, -0.16)], 0.012, 4);
    });
}
const smile = (t: Tris, x: number): void =>
  pipe(t, bend([x - 0.03, 0.062, -0.208], [x, 0.035, -0.214], [x + 0.03, 0.062, -0.208], 3), 0.006, 4);
/** Two paws over an edge at y, `z` out. */
const paws = (m: RoomMaker, c: string, y: number, z: number, gap = 0.13): void =>
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1]) ball(t, s * gap, y, z, 0.058, 0.8, 8, 4);
    },
    { gloss: 0.12 },
  );

/** A box, its flaps up, with a cat in it: tapped, up she comes. */
export const boxed = piece({
  id: 'in_c203_3_box',
  name: 'Box, and the cat in it',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 0.85, 0.5, 1.6, 0.05),
    h: size('Height', 0.62, 0.3, 1.4, 0.02),
    d: size('Depth', 0.7, 0.5, 1.4, 0.05),
    cat: pick('Who', ['ginger', 'black', 'grey', 'tabby', 'white', 'brown', 'nobody'], 'ginger'),
    note: count('Note', 0, 0, 24),
    print: pick('Printed', ['up', 'glass', 'dry', 'down', 'nothing'], 'up'),
    tape: skin('sunflower'),
  },
  build(o, m) {
    const [x, h, z] = [o.w / 2, o.h, o.d / 2];
    const T = 0.025;
    const who = COATS[o.cat];
    m.part(
      CARD,
      (t) => {
        for (const s of [-1, 1]) {
          box(t, s * (x - T / 2) - T / 2, s * (x - T / 2) + T / 2, 0, h, -z, z);
          box(t, -x, x, 0, h, s * (z - T / 2) - T / 2, s * (z - T / 2) + T / 2);
        }
      },
      matt,
    );
    m.part(INSIDE, (t) => box(t, -x + T, x - T, 0.01, Math.max(0.03, h - 0.42), -z + T, z - T, ['y-']), matt);
    // The flaps, every one at an angle of its own.
    const flap = (at: readonly [number, number, number], deg: number, w: number, lean: number) =>
      m.at({ at: [at[0], at[1], at[2]], deg }, () =>
        m.at({ lean }, () => m.part(PALE, (t) => box(t, -w / 2, w / 2, 0, 0.27, -T / 2, T / 2), matt)),
      );
    flap([0, h, -z + T / 2], 0, o.w * 0.97, -112);
    flap([x - T / 2, h, 0], -90, o.d * 0.95, -58);
    flap([-x + T / 2, h, 0], 90, o.d * 0.95, -66);
    flap([0, h, z - T / 2], 180, o.w * 0.97, -34);
    m.part(
      o.tape,
      (t) => {
        box(t, -0.05, 0.05, 0, h * 0.94, -z - 0.004, -z, ['z+']);
      },
      { ...flat, gloss: 0.8 },
    );
    const k = { up: 0, glass: 1, dry: 2, down: 0, nothing: -1 }[o.print];
    if (k >= 0)
      m.at({ at: [-x * 0.5, h * 0.52, 0], tip: o.print === 'down' ? 180 : 0 }, () =>
        m.part(
          'tomato',
          (t) => printed(t, k, 0, 0, o.print === 'down' ? -z - 0.007 : -z - 0.007, h * 0.5),
          flat,
        ),
      );
    m.part('snow', (t) => box(t, x * 0.2, x * 0.86, h * 0.3, h * 0.72, -z - 0.006, -z, ['z+']), flat);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 3; i++)
          squiggle(
            t,
            x * 0.26,
            x * (i === 2 ? 0.56 : 0.78),
            h * (0.62 - i * 0.12),
            -z - 0.009,
            h * 0.05,
            i + o.note,
          );
      },
      flat,
    );
    if (who)
      m.toy(
        {
          name: 'a cat',
          kind: 'once',
          secs: 2.2,
          sound: 'meow',
          note: o.note,
          says: [
            'She came with the box.',
            'We didn’t order any. They were just… delivered.',
            'If it fits, she sits.',
            'Sign here. And here. And stroke here.',
            'Contents: one cat. Do not bend.',
          ],
        },
        () =>
          m.move({ k: 'open', way: [0, 0.36, 0] }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h - 0.4, 0], by: 0.09, every: 0.7 }, () =>
              m.at({ at: [0, h - 0.24, -0.02], scale: 1.18 }, () => catUp(m, who)),
            ),
          ),
      );
    if (who) paws(m, who.c, h + 0.03, -z + 0.02);
    m.solid(-x, x, -z, z, h);
  },
});

/** The one box with nobody in it, and who is sitting next to it. */
export const beside = piece({
  id: 'in_c203_3_beside',
  name: 'Cat beside a box',
  shelf: 'pets',
  zero: 'middle',
  params: { cat: pick('Who', ['white', 'ginger', 'black', 'grey'], 'white') },
  build(o, m) {
    const who = COATS[o.cat]!;
    m.toy(
      {
        name: 'the other cat',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        note: 9,
        says: [
          'Not that one. That one’s wrong.',
          'He asked for a box. He got a box. He doesn’t want the box.',
          'He preferred the tape.',
        ],
      },
      () => {
        m.at({ scale: 1.15 }, () => {
          m.part(
            who.c,
            (t) => {
              ball(t, 0, 0.19, 0.06, 0.23, 0.9, 13, 7);
              for (const s of [-1, 1]) {
                ball(t, s * 0.09, 0.05, -0.16, 0.065, 0.75, 8, 4);
                pipe(t, [v(s * 0.08, 0.34, -0.06), v(s * 0.09, 0.06, -0.14)], [0.07, 0.055], 7);
              }
            },
            { gloss: 0.12 },
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.4, 0], by: 0.5, every: 1.1 }, () =>
            m.at({ at: [0, 0.42, -0.02] }, () => {
              m.part(who.c, (t) => lathe(t, [p(0.17, -0.2), p(0.11, 0.02)], 10), { gloss: 0.12 });
              catHead(m, who);
            }),
          );
          m.move(
            { k: 'swing', axis: [0, 1, 0], at: [0, 0.1, 0.24], by: 0.35, every: 2.1 },
            () =>
              m.part(
                who.c,
                (t) =>
                  pipe(
                    t,
                    bend([0, 0.09, 0.22], [0.24, 0.05, 0.4], [0.42, 0.12, 0.2], 5),
                    [0.055, 0.052, 0.048, 0.035],
                    7,
                  ),
                { gloss: 0.12 },
              ),
            false,
          );
        });
      },
    );
    m.solidRound(0, 0, 0.28, 0.8);
  },
});

/** The meeting is in here. It had the photocopier in it. */
export const meeting = piece({
  id: 'in_c203_3_meeting',
  name: 'Meeting box',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 3.7, 2.6, 5, 0.1), d: size('Depth', 2.5, 2, 3.4, 0.1) },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const T = 0.06;
    const [low, high] = [0.62, 1.75];
    m.part(
      CARD,
      (t) => {
        box(t, -x, x, 0, high, z - T, z);
        // Its sides come down to the front, where somebody has been at them with the bread knife.
        for (const s of [-1, 1]) {
          const ring: [number, number][] = [
            [-z, 0],
            [z, 0],
            [z, high],
            [z * 0.3, high],
            [z * 0.1, high - 0.2],
            [-z * 0.2, high - 0.16],
            [-z * 0.45, low + 0.35],
            [-z, low],
          ];
          for (const e of [-1, 1])
            facing(
              t,
              ring.map(([c, y]) => v(s * (x - T / 2) + (e * T) / 2, y, c)),
              [e, 0, 0],
            );
          for (let i = 1; i < ring.length; i++) {
            const [a, b] = [ring[i]!, ring[(i + 1) % ring.length]!];
            facing(
              t,
              [
                v(s * x - s * T, a[1], a[0]),
                v(s * x, a[1], a[0]),
                v(s * x, b[1], b[0]),
                v(s * x - s * T, b[1], b[0]),
              ],
              [0, 1, 0],
            );
          }
        }
        box(t, 0.75, x, 0, low, -z, -z + T);
        box(t, -x, -0.75, 0, low, -z, -z + T);
      },
      matt,
    );
    m.part(INSIDE, (t) => box(t, -x + T, x - T, 0.004, 0.02, -z + T, z - T, ['y-']), matt);
    // The cut-out door, laid down for a doormat.
    m.at({ at: [0, 0.012, -z - 0.32], deg: 4 }, () =>
      m.part(PALE, (t) => box(t, -0.72, 0.72, 0, 0.03, -0.3, 0.3), matt),
    );
    // Flaps along the top, leaning back.
    m.at({ at: [0, high, z - 0.03] }, () =>
      m.at({ lean: 24 }, () => m.part(PALE, (t) => box(t, -x * 0.97, x * 0.97, 0, 0.42, -0.02, 0.02), matt)),
    );
    m.part(
      'tomato',
      (t) => {
        printed(t, 0, -x * 0.62, 1.12, z - T - 0.012, 0.85);
        printed(t, 1, x * 0.62, 1.12, z - T - 0.012, 0.85);
      },
      flat,
    );
    // What was in it, drawn on the side.
    m.part(
      'ink',
      (t) => {
        const q = z - T - 0.012;
        board(t, [p(-0.42, 0.86), p(0.42, 0.86), p(0.42, 1.18), p(-0.42, 1.18)], q, 0.006);
        board(t, [p(-0.5, 1.2), p(0.32, 1.2), p(0.42, 1.3), p(-0.4, 1.3)], q, 0.006);
        board(t, [p(0.44, 1.02), p(0.62, 1.02), p(0.62, 1.06), p(0.44, 1.06)], q, 0.006);
      },
      flat,
    );
    m.part(
      PALE,
      (t) => {
        const q = z - T - 0.014;
        board(t, [p(-0.3, 0.98), p(0.1, 0.98), p(0.1, 1.04), p(-0.3, 1.04)], q, 0.004);
      },
      flat,
    );
    // The table is a box as well. So are the chairs. The biscuits are real.
    m.part(
      PALE,
      (t) => {
        box(t, -0.95, 0.95, 0.02, 0.62, 0.02 - 0.35, 0.02 + 0.42);
      },
      matt,
    );
    m.part(
      'sunflower',
      (t) => {
        box(t, -0.96, 0.96, 0.621, 0.626, -0.02, 0.09, ['y-']);
        box(t, -0.05, 0.05, 0.02, 0.62, -0.336, -0.33, ['z+']);
      },
      { ...flat, gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        drum(t, 0.5, 0.2, 0.625, 0.65, 0.16, 14, 0.01);
        for (const [a, b] of [
          [-0.55, -0.15],
          [0.05, 0.28],
          [0.6, -0.2],
        ] as const)
          drum(t, a, b, 0.625, 0.74, 0.05, 9, 0.005, 0.06);
        for (const [a, b] of [
          [-0.6, 0.18],
          [0.1, -0.16],
        ] as const)
          box(t, a - 0.14, a + 0.14, 0.626, 0.632, b - 0.1, b + 0.1, ['y-']);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const [a, b] of [
          [-0.6, 0.18],
          [0.1, -0.16],
        ] as const)
          for (let i = 0; i < 3; i++) scribble(t, a - 0.1, a + 0.1, b - 0.06 + i * 0.05, 0.635, 0.02, i);
      },
      flat,
    );
    m.part(
      'bread',
      (t) => {
        for (let i = 0; i < 5; i++)
          drum(t, 0.5 + cos(i * 1.3) * 0.08, 0.2 + sin(i * 1.3) * 0.08, 0.65, 0.68, 0.055, 8, 0.01);
      },
      matt,
    );
    m.part(
      CARD,
      (t) => {
        for (const [a, b] of [
          [-0.55, 0.82],
          [0.55, 0.82],
        ] as const)
          box(t, a - 0.24, a + 0.24, 0.02, 0.44, b - 0.22, b + 0.22);
      },
      matt,
    );
    // The chair of the board, on a box on a box. She has called them all to order. Twice.
    m.at({ at: [1.38, 0, 0.35], deg: 62 }, () => {
      m.part(
        CARD,
        (t) => {
          box(t, -0.3, 0.3, 0.02, 0.36, -0.28, 0.28);
        },
        matt,
      );
      m.part(
        PALE,
        (t) => {
          box(t, -0.24, 0.24, 0.36, 0.62, -0.22, 0.22);
        },
        matt,
      );
      m.toy(
        {
          name: 'the chair',
          kind: 'once',
          secs: 2.6,
          sound: 'meow',
          note: -5,
          says: [
            'Any other business? No? Then I’ll sit on the minutes.',
            'Item one: the door. In, or out? Out, or in?',
            'All those in favour, stay where you are.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.7, 0], by: 0.08, every: 0.5 }, () =>
            m.at({ at: [0, 1.12, -0.02], scale: 1.25 }, () => {
              catUp(m, COATS.white!, () => {
                glasses(m, 'tomato');
                m.at({ at: [0, 0.0, 0] }, () => bowTie(m, 'navy', -0.02, -0.17));
              });
              m.part(
                'snow',
                (t) => {
                  lathe(t, [p(0.24, -0.4), p(0.22, -0.2), p(0.15, 0)], 12);
                  for (const s of [-1, 1]) ball(t, s * 0.09, -0.36, -0.22, 0.06, 0.7, 7, 4);
                },
                { gloss: 0.12 },
              );
            }),
          );
        },
      );
    });
    m.solid(-x, x, z - T, z, high);
    for (const s of [-1, 1]) {
      m.solid(s * x - (s > 0 ? T : 0), s * x + (s > 0 ? 0 : T), -z, z - T - 0.02, low);
      m.solid(s > 0 ? 0.78 : -x + T, s > 0 ? x - T : -0.78, -z, -z + T, low);
    }
    m.solid(-0.95, 0.95, -0.33, 0.44, 0.62);
    m.solid(1.02, 1.72, 0.02, 0.68, 1.4);
    m.place([-0.55, 0.45, 0.82], 'work', 'sit', 0);
    m.place([0.55, 0.45, 0.82], 'desk', 'sit', 0);
    m.place([-1.35, 0, -0.1], 'work', 'stand', -90);
  },
});

/** One big parcel, and in it another, and in that another. It is all for one mouse. */
export const nest = piece({
  id: 'in_c203_3_nest',
  name: 'Box in a box in a box',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05), n: count('Boxes', 5, 2, 6), tape: skin('tomato') },
  build(o, m) {
    const T = 0.022;
    const gap = 1.15;
    const last = 0.5 + o.n * gap;
    const wide = Array.from({ length: o.n }, (_, i) => {
      let s = o.s;
      for (let k = 0; k < i; k++) s *= 0.74;
      return s;
    });
    m.toy(
      {
        name: 'the big parcel',
        kind: 'once',
        secs: last + 5,
        sound: 'creak',
        then: [
          ...wide.slice(1).map((_, i): ['clunk', number, number] => ['clunk', 0.5 + (i + 1) * gap, i * 3]),
          ['brass', last, 5],
          ['squeak', last + 0.9, 7],
        ],
        says: [
          'It’s a box! In a box! In a…',
          'Somebody ordered one paper clip.',
          'We don’t waste cardboard. We’ve got plenty.',
          'Is there a present in it? There’s a box in it.',
        ],
      },
      () => {
        wide.forEach((w, i) => {
          const y0 = 0.004 + i * 0.026;
          const h = w * 0.9;
          const last = i === o.n - 1;
          for (const deg of [0, 90, 180, 270])
            m.at({ at: [0, y0, 0], deg }, () => {
              const z = -w / 2;
              // Each side falls flat, and the half of the lid it carries goes on over.
              m.cue({ after: 0.3 + i * gap }, () =>
                m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, z], by: -1.5708 }, () => {
                  m.part(
                    i % 2 ? PALE : CARD,
                    (t) => box(t, -w / 2 + 0.002, w / 2 - 0.002, 0, h, z, z + T),
                    matt,
                  );
                  if (deg % 180 === 0) {
                    m.part(
                      ['tomato', 'lagoon', 'sunflower', 'meadow', 'plum', 'coral'][i] ?? o.tape,
                      (t) => box(t, -w * 0.07, w * 0.07, 0, h, z - 0.006, z, ['z+']),
                      { ...flat, gloss: 0.8 },
                    );
                    if (!last)
                      m.part(
                        'tomato',
                        (t) => printed(t, i % 3, -w * 0.29, h * 0.45, z - 0.007, h * 0.42),
                        flat,
                      );
                  }
                  if (deg % 180 === 0)
                    m.move({ k: 'open', axis: [1, 0, 0], at: [0, h, z], by: -1.45 }, () => {
                      m.part(i % 2 ? CARD : PALE, (t) => box(t, -w / 2, w / 2, h, h + T, z, -0.004), matt);
                      m.part(
                        ['tomato', 'lagoon', 'sunflower', 'meadow', 'plum', 'coral'][i] ?? o.tape,
                        (t) => box(t, -w * 0.07, w * 0.07, h + T, h + T + 0.006, z, -0.004, ['y-']),
                        { ...flat, gloss: 0.8 },
                      );
                    });
                }),
              );
            });
        });
        // What it was all for: he has ordered a hat.
        const y = 0.02 + o.n * 0.026;
        m.appear(
          [0, y, 0],
          () => {
            m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.42 }, () =>
              m.at({ at: [0, y, 0], scale: 2.9 }, () => {
                mouse(m, 'mist');
                // A party hat with a feather.
                m.part(
                  'plum',
                  (t) => lathe(t, [p(0, 0.265), p(0.07, 0.262), p(0, 0.43)], 9, 0, -0.01),
                  satin,
                );
                m.part('sunflower', (t) => {
                  ball(t, 0, 0.43, -0.01, 0.022, 1, 7, 4);
                  for (let k = 0; k < 6; k++)
                    ball(t, cos(k * 1.047) * 0.058, 0.285, -0.01 + sin(k * 1.047) * 0.058, 0.012, 1, 5, 3);
                });
              }),
            );
          },
          { after: last - 0.5 },
        );
        for (let k = 0; k < 14; k++) {
          const a = k * 0.449;
          const far = 0.5 + 0.28 * ((k * 5) % 3);
          m.passes(
            [cos(a) * far, -0.55, sin(a) * far],
            () =>
              m.part(
                ['tomato', 'sunflower', 'lagoon', 'leaf'][k % 4]!,
                (t) => box(t, -0.03, 0.03, 0.62, 0.68, -0.012, 0.012),
                { casts: false },
              ),
            { after: last + (k % 3) * 0.06, lasts: 1.3, up: 0.75 },
          );
        }
      },
    );
    m.solid(-o.s / 2, o.s / 2, -o.s / 2, o.s / 2, o.s * 0.9);
  },
});

/** Who leaned on the counter at the wrong moment: a parcel with legs. */
export const posted = piece({
  id: 'in_c203_3_posted',
  name: 'Somebody, posted',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'the parcel',
        kind: 'once',
        secs: 3.2,
        sound: 'boing',
        says: [
          'I only leaned on the counter.',
          'I’m going to my auntie’s. It wasn’t my idea.',
          'Mmf mmf mmf. Mmf.',
          'Is it second class? It feels like second class.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.1, every: 0.5 }, () => {
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.25 }, () => {
            m.part('denim', (t) => {
              for (const s of [-1, 1]) pipe(t, [v(s * 0.14, 0.42, 0), v(s * 0.14, 0.08, 0)], 0.085, 8);
            });
            m.part(
              'sunflower',
              (t) => {
                for (const s of [-1, 1])
                  soft(t, s * 0.14 - 0.09, s * 0.14 + 0.09, 0, 0.13, -0.2, 0.09, 0.045);
              },
              shiny,
            );
            m.at({ at: [0, 0.36, 0], tip: 3 }, () => {
              m.part(CARD, (t) => soft(t, -0.42, 0.42, 0, 1.0, -0.33, 0.33, 0.02), matt);
              m.part(
                o.skin,
                (t) => {
                  box(t, -0.425, 0.425, 0.46, 0.53, -0.335, 0.335, ['y-', 'y+']);
                  box(t, -0.035, 0.035, -0.003, 1.003, -0.335, 0.335);
                },
                { gloss: 0.5 },
              );
              m.part('ink', (t) => box(t, 0.1, 0.34, 0.62, 0.76, -0.337, -0.33, ['z+']), flat);
              m.part(
                'snow',
                (t) => {
                  for (const s of [0.165, 0.275]) ball(t, s, 0.69, -0.335, 0.036, 1.1, 8, 4);
                  box(t, -0.36, -0.08, 0.12, 0.34, -0.338, -0.33, ['z+']);
                },
                flat,
              );
              m.part('ink', (t) => {
                for (const s of [0.165, 0.275]) ball(t, s, 0.69, -0.362, 0.017, 1.1, 6, 3);
                for (let i = 0; i < 3; i++) squiggle(t, -0.33, -0.12, 0.29 - i * 0.06, -0.342, 0.03, i);
              });
              m.part('lagoon', (t) => box(t, -0.36, -0.2, 0.7, 0.9, -0.338, -0.33, ['z+']), flat);
            });
          });
        });
      },
    );
    m.solidRound(0, 0, 0.42, 1.3);
  },
});

/** A roll of tape as high as the door. */
export const roll = piece({
  id: 'in_c203_3_tape',
  name: 'Roll of tape',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.85, 0.4, 1.4, 0.05), skin: skin('sunflower') },
  build(o, m) {
    const { r } = o;
    const w = 0.24;
    m.toy(
      {
        name: 'the tape',
        kind: 'once',
        secs: 2.8,
        sound: 'zap',
        says: [
          'Skrrrrrrrrrrrrtch.',
          'It’s what’s holding the third floor on.',
          'Nobody can find the end. We’ve been looking since June.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, r, 0], rate: -0.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              hoopBand(t, r, r, r * 0.6, w);
            },
            { gloss: 1, crease: 40 },
          );
          m.part(CARD, (t) => hoopBand(t, r, r * 0.6, r * 0.52, w * 1.02), { crease: 40 });
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 6; i++) {
                const a = (i / 6) * TAU;
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(cos(a) * r * 0.68, r + sin(a) * r * 0.68, s * (w + 0.003)),
                      v(cos(a + 0.22) * r * 0.9, r + sin(a + 0.22) * r * 0.9, s * (w + 0.003)),
                      v(cos(a + 0.34) * r * 0.9, r + sin(a + 0.34) * r * 0.9, s * (w + 0.003)),
                      v(cos(a + 0.14) * r * 0.68, r + sin(a + 0.14) * r * 0.68, s * (w + 0.003)),
                    ],
                    [0, 0, s],
                  );
              }
            },
            flat,
          );
        });
        m.part(
          o.skin,
          (t) => {
            facing(
              t,
              [v(0, 0.012, -w), v(-r * 1.9, 0.012, -w), v(-r * 1.9, 0.012, w), v(0, 0.012, w)],
              [0, 1, 0],
            );
            for (let i = 0; i < 4; i++)
              facing(
                t,
                [
                  v(-r * 1.9, 0.012, -w + i * 0.5 * w),
                  v(-r * 1.9 - 0.08, 0.012, -w + (i + 0.5) * 0.5 * w),
                  v(-r * 1.9, 0.012, -w + (i + 1) * 0.5 * w),
                ],
                [0, 1, 0],
              );
          },
          { gloss: 1, casts: false },
        );
      },
    );
    m.solid(-r, r, -w, w, r * 2);
  },
});
/** A thick ring standing on its edge, its middle at `y`, `w` half its width. */
function hoopBand(t: Tris, y: number, R: number, r: number, w: number): void {
  const n = 26;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    const q = (k: number, e: number, z: number) => v(cos(e) * k, y + sin(e) * k, z);
    const o: [number, number, number] = [cos((a + b) / 2), sin((a + b) / 2), 0];
    facing(t, [q(R, a, -w), q(R, b, -w), q(R, b, w), q(R, a, w)], o);
    facing(t, [q(r, a, -w), q(r, b, -w), q(r, b, w), q(r, a, w)], [-o[0], -o[1], 0]);
    for (const s of [-1, 1])
      facing(t, [q(R, a, s * w), q(R, b, s * w), q(r, b, s * w), q(r, a, s * w)], [0, 0, s]);
  }
}

/** Tape over the corner of a wall, and a bread knife left in it. */
export const seams = piece({
  id: 'in_c203_3_seams',
  name: 'Cardboard wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 2, 14, 0.1),
    h: size('Height', 3.6, 2.4, 5, 0.05),
    knife: count('Knife', 0, 0, 1),
    seed: count('Another', 1, 1, 9),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    // The wavy middle of the cardboard, all along its cut top.
    m.part(
      PALE,
      (t) => {
        box(t, -x, x, h - 0.05, h, -0.13, 0);
        box(t, -x, x, h - 0.26, h - 0.21, -0.13, 0);
      },
      matt,
    );
    m.part(
      INSIDE,
      (t) => {
        const n = Math.round(o.w * 9);
        const at = (i: number, z: number) =>
          v(-x + (o.w * i) / n, h - 0.13 + cos((i / 2) * 3.1416) * 0.075, z);
        for (let i = 0; i < n; i++) {
          const w = [at(i, -0.12), at(i + 1, -0.12), at(i + 1, -0.02), at(i, -0.02)];
          facing(t, w, [0, 1, -0.2]);
          facing(t, w, [0, -1, -0.2]);
        }
        box(t, -x, x, h - 0.21, h - 0.05, -0.02, 0, ['z+']);
      },
      { crease: 60 },
    );
    m.part(
      'sunflower',
      (t) => {
        const at = [-0.36, 0.08, 0.4][o.seed % 3]! * o.w;
        box(t, at - 0.13, at + 0.13, 0.12, h - 0.3, -0.012, 0, ['z+']);
        for (let i = 0; i < 4; i++)
          facing(
            t,
            [
              v(at - 0.13 + i * 0.065, 0.12, -0.012),
              v(at - 0.13 + (i + 1) * 0.065, 0.12, -0.012),
              v(at - 0.13 + (i + 0.5) * 0.065, 0.06, -0.012),
            ],
            [0, 0, -1],
          );
      },
      { ...flat, gloss: 0.8 },
    );
    if (o.knife)
      m.at({ at: [0, h * 0.4, 0] }, () => {
        m.part(
          'ink',
          (t) =>
            board(t, [p(-0.012, -0.55), p(0.012, -0.55), p(0.012, 0.25), p(-0.012, 0.25)], -0.012, 0.006),
          flat,
        );
        m.at({ at: [0, 0.2, -0.04], tip: 14 }, () => {
          m.part(
            'chrome',
            (t) => {
              const q: P2[] = [p(-0.03, 0.42), p(0.07, 0.42)];
              for (let i = 0; i < 9; i++) q.push(p(0.07 - (i % 2) * 0.024, 0.38 - i * 0.055));
              q.push(p(0, -0.12));
              board(t, q, -0.03, 0.02);
            },
            shiny,
          );
          m.part('walnut', (t) => soft(t, -0.035, 0.075, 0.42, 0.72, -0.05, 0.01, 0.02), satin);
        });
      });
  },
});

/**
 * The rocket. It had a fridge in it, and a washing machine, and nine lamps. Tapped, it counts down, and goes up; as far
 * as the ceiling, which is higher than anybody in accounts has been before.
 */
export const rocket = piece({
  id: 'in_c203_3_rocket',
  name: 'Cardboard rocket',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    s: size('How big', 1, 0.6, 1.4, 0.05),
    cat: pick('Who', ['grey', 'ginger', 'black', 'white'], 'grey'),
  },
  build(o, m) {
    const who = COATS[o.cat]!;
    // Where it is to come down again, with luck.
    for (const [c, r, y] of [
      ['snow', 1.5, 0.01],
      ['tomato', 1.22, 0.014],
      ['snow', 0.9, 0.018],
    ] as const)
      m.part(c, (t) => disc(t, 0, y, 0, r * o.s, 30), flat);
    m.solidRound(0, 0, 0.82 * o.s, 2);
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'the rocket',
          kind: 'once',
          secs: 8,
          sound: 'beep',
          then: [
            ['beep', 0.6],
            ['beep', 1.2],
            ['roar', 1.8, 5],
            ['whee', 2],
            ['meow', 3.4, 7],
            ['thump', 6.6],
            ['crash', 6.75, 9],
          ],
          says: [
            'Three. Two. One. Mind the lamp!',
            'We’ve reached the ceiling. It’s made of cardboard.',
            'This way up, it says. So it went.',
            'It had a fridge in it. Now it’s got Susan.',
          ],
        },
        () => {
          // Off it goes: paper flames, and cotton wool for smoke.
          m.appear(
            [0, 0.05, 0],
            () => {
              for (let i = 0; i < 9; i++) {
                const [c, n] = [cos(i * 0.698), sin(i * 0.698)];
                m.move(
                  { k: 'ride', way: [c * 0.75, 0.12, n * 0.75], every: 1.1, phase: ((i * 4) % 9) / 9 },
                  () =>
                    m.part(
                      i % 3 ? 'snow' : 'mist',
                      (t) => ball(t, c * 0.55, 0.16, n * 0.55, 0.2 + (i % 3) * 0.05, 0.85, 8, 5),
                      {
                        gloss: 0,
                        casts: false,
                      },
                    ),
                );
              }
            },
            { after: 1.7, lasts: 4.6 },
          );
          m.cue({ after: 1.8, lasts: 4.7 }, () =>
            m.move({ k: 'open', way: [0, 1.0, 0], time: 0.9 }, () =>
              m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.2, 0], by: 0.05, every: 0.7 }, () => {
                m.appear(
                  [0, 0.42, 0],
                  () =>
                    m.move({ k: 'flicker', at: [0, 0.42, 0], by: 0.12, rate: 5 }, () => {
                      for (const [c, k] of [
                        ['tomato', 1],
                        ['sunflower', 0.62],
                      ] as const)
                        m.part(
                          c,
                          (t) => {
                            for (const turn of [0, 1])
                              for (const e of [-1, 1])
                                for (let i = 0; i < 5; i++) {
                                  const [l, r] = [(-0.4 + i * 0.16) * k, (-0.24 + i * 0.16) * k];
                                  const low = 0.42 - (i % 2 ? 0.92 : 0.66) * k;
                                  const q = [
                                    [l, 0.42],
                                    [r, 0.42],
                                    [(l + r) / 2, low],
                                  ] as const;
                                  facing(
                                    t,
                                    q.map(([w, y]) => (turn ? v(e * 0.02 * k, y, w) : v(w, y, e * 0.02 * k))),
                                    turn ? [e, 0, 0] : [0, 0, e],
                                  );
                                }
                          },
                          { glow: 0.8, casts: false },
                        );
                    }),
                  { after: 1.8, lasts: 4.7 },
                );
                m.lamp([0, 0.3, -0.7], 'flame', 2.4, 5);
                ship(m, who);
              }),
            ),
          );
        },
      ),
    );
    m.place([0, 0, -1.75 * o.s], 'watch', 'stand', 180);
    m.place([-1.7 * o.s, 0, -0.5 * o.s], 'watch', 'stand', 106);
  },
});
/** Boxes, one on another, and a cone they found outside. Its foot is at y 0. */
function ship(m: RoomMaker, who: Coat): void {
  const T = 0.03;
  m.part(
    CARD,
    (t) => {
      box(t, -0.6, 0.6, 0.42, 1.62, -0.6, 0.6);
      box(t, -0.46, 0.46, 1.64, 2.4, -0.46, 0.46);
      // Fins: one flap at each corner.
      for (const a of [0.785, 2.356, 3.927, 5.498]) {
        const [c, n] = [cos(a), sin(a)];
        const q: P2[] = [p(0.78, 1.15), p(1.28, 0.42), p(1.28, 0), p(1.12, 0), p(0.78, 0.42)];
        for (const e of [-1, 1])
          facing(
            t,
            q.map(([r, y]) => v(c * r - n * e * T, y, n * r + c * e * T)),
            [-n * e, 0, c * e],
          );
        for (let i = 0; i < q.length; i++) {
          const [[r0, y0], [r1, y1]] = [q[i]!, q[(i + 1) % q.length]!];
          facing(
            t,
            [
              v(c * r0 + n * T, y0, n * r0 - c * T),
              v(c * r1 + n * T, y1, n * r1 - c * T),
              v(c * r1 - n * T, y1, n * r1 + c * T),
              v(c * r0 - n * T, y0, n * r0 + c * T),
            ],
            [c, i === 0 ? 1 : 0, n],
          );
        }
      }
    },
    matt,
  );
  m.part(INSIDE, (t) => drum(t, 0, 0, 0.2, 0.43, 0.42, 14, 0.01, 0.3), matt);
  // (Every flap that was in the way is still on it.)
  for (const q of [-1, 1])
    m.at({ at: [q * 0.46, 1.64, 0], deg: q > 0 ? -90 : 90 }, () =>
      m.at({ lean: -62 }, () => m.part(PALE, (t) => box(t, -0.44, 0.44, 0, 0.24, -0.012, 0.012), matt)),
    );
  m.part(
    'sunflower',
    (t) => {
      box(t, -0.605, 0.605, 1.42, 1.54, -0.605, 0.605, ['y-', 'y+']);
      box(t, -0.465, 0.465, 2.2, 2.28, -0.465, 0.465, ['y-', 'y+']);
    },
    { ...flat, gloss: 0.8 },
  );
  m.part(
    'tomato',
    (t) => {
      printed(t, 0, -0.32, 0.92, -0.612, 0.46);
      printed(t, 2, 0.34, 0.92, -0.612, 0.42);
    },
    flat,
  );
  m.part(
    'tangerine',
    (t) => {
      box(t, -0.44, 0.44, 2.4, 2.47, -0.44, 0.44);
      lathe(t, [p(0.36, 2.47), p(0.07, 3.12), p(0, 3.12)], 16);
    },
    satin,
  );
  m.part(
    'snow',
    (t) => {
      lathe(t, [p(0.281, 2.66), p(0.197, 2.85)], 16);
      // The porthole: a dinner plate with the middle gone.
      for (let i = 0; i < 18; i++) {
        const [a, b] = [(i / 18) * TAU, ((i + 1) / 18) * TAU];
        const at = (k: number, r: number, z: number) => v(cos(k) * r, 1.93 + sin(k) * r, z);
        facing(t, [at(a, 0.24, -0.5), at(b, 0.24, -0.5), at(b, 0.32, -0.49), at(a, 0.32, -0.49)], [0, 0, -1]);
        facing(
          t,
          [at(a, 0.32, -0.49), at(b, 0.32, -0.49), at(b, 0.32, -0.46), at(a, 0.32, -0.46)],
          [cos(a), sin(a), 0],
        );
      }
    },
    shiny,
  );
  m.part('navy', (t) =>
    facing(
      t,
      Array.from({ length: 18 }, (_, i) =>
        v(cos((i / 18) * TAU) * 0.25, 1.93 + sin((i / 18) * TAU) * 0.25, -0.466),
      ),
      [0, 0, -1],
    ),
  );
  // Susan. That is a fishbowl. The fish said it was all right.
  m.at({ at: [0, 1.83, -0.46], scale: 0.82 }, () => {
    m.part(
      who.c,
      (t) => {
        ball(t, 0, 0.13, 0, 0.19, 0.88, 13, 8);
        for (const q of [-1, 1]) lathe(t, [p(0.075, 0.22), p(0, 0.4)], 6, q * 0.115, 0);
      },
      { gloss: 0.12 },
    );
    m.part(who.belly, (t) => ball(t, 0, 0.065, -0.13, 0.085, 0.72, 9, 5), { gloss: 0.1 });
    m.part(
      'ink',
      (t) => {
        for (const q of [-1, 1]) ball(t, q * 0.075, 0.165, -0.165, 0.03, 1.4, 8, 5);
        smile(t, 0.03);
        smile(t, -0.03);
      },
      shiny,
    );
    m.part('icing', (t) => ball(t, 0, 0.11, -0.185, 0.022, 0.8, 6, 3));
    m.part('ice', (t) => ball(t, 0, 0.16, 0, 0.32, 1, 14, 8), { clear: true, gloss: 1, casts: false });
  });
}

/**
 * A box to hide in. Step in and it shuts, and then it is only a box, with a face on it, and feet, and somebody
 * giggling. There are two of them, so somebody has to look in the other one.
 */
export const hide = piece({
  id: 'in_c203_3_hide',
  name: 'Box to hide in',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 1.15, 1.05, 1.5, 0.05),
    h: size('Height', 1.42, 1.3, 1.8, 0.02),
    note: count('Note', 0, 0, 12),
    face: skin('ink', 'Face'),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const T = 0.035;
    m.part(
      CARD,
      (t) => {
        for (const q of [-1, 1]) box(t, q * (x - T / 2) - T / 2, q * (x - T / 2) + T / 2, 0, h, -x, x);
        box(t, -x, x, 0, h, x - T, x);
        // Ears. Somebody had time.
        for (const q of [-1, 1])
          for (const e of [-1, 1])
            facing(
              t,
              [
                v(q * 0.1, h, x - T / 2 + (e * T) / 2),
                v(q * (x - 0.02), h, x - T / 2 + (e * T) / 2),
                v(q * (x - 0.1), h + 0.34, x - T / 2 + (e * T) / 2),
              ],
              [0, 0, e],
            );
      },
      matt,
    );
    m.part(
      'icing',
      (t) => {
        for (const q of [-1, 1])
          facing(
            t,
            [
              v(q * 0.22, h + 0.03, x - T - 0.004),
              v(q * (x - 0.09), h + 0.03, x - T - 0.004),
              v(q * (x - 0.13), h + 0.23, x - T - 0.004),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'box to hide in',
        kind: 'once',
        secs: 7,
        sound: 'creak',
        tread: true,
        note: o.note,
        then: [
          ['thump', 0.45],
          ['giggle', 1.6, o.note],
          ['meow', 4.2, o.note],
          ['pop', 6.7],
        ],
        says: [
          'There’s nobody in here.',
          'Meow. (That was the box.)',
          'Count to seven! No looking!',
          'Is it a present? It’s got feet.',
        ],
      },
      () => {
        m.part(PALE, (t) => box(t, -x + T, x - T, 0.004, 0.02, -x + 0.02, x - T, ['y-']), {
          ...matt,
          pad: true,
        });
        m.part(
          'tomato',
          (t) => {
            // (A paw: here.)
            disc(t, 0, 0.026, 0.06, 0.15, 14);
            for (const [a, b] of [
              [-0.19, -0.1],
              [-0.07, -0.18],
              [0.07, -0.18],
              [0.19, -0.1],
            ] as const)
              disc(t, a, 0.026, b, 0.06, 9);
          },
          flat,
        );
        m.cue({ lasts: 6.6 }, () => {
          // The front, with its face; and the lid.
          m.move({ k: 'open', axis: [0, 1, 0], at: [-x, 0, -x], by: -1.5708, time: 0.35 }, () => {
            m.part(PALE, (t) => box(t, -x - T, -x, 0.06, h, -x - o.w, -x), matt);
            m.part(
              o.face,
              (t) => {
                // (It is made as it lies when open, along the side: its outside looks to −x.)
                const on = (z: number, y: number) => v(-x - T - 0.004, y, -x - o.w / 2 + z);
                const line = (a: P2, b: P2, r: number) => pipe(t, [on(a[0], a[1]), on(b[0], b[1])], r, 4);
                for (const q of [-1, 1]) {
                  facing(
                    t,
                    [
                      on(q * 0.12, h * 0.68),
                      on(q * 0.36, h * 0.68),
                      on(q * 0.36, h * 0.8),
                      on(q * 0.12, h * 0.8),
                    ],
                    [-1, 0, 0],
                  );
                  for (const k of [-1, 0, 1])
                    line(p(q * 0.2, h * 0.5 + k * 0.02), p(q * 0.5, h * 0.5 + k * 0.09), 0.008);
                  line(p(0, h * 0.44), p(q * 0.13, h * 0.39), 0.014);
                }
              },
              flat,
            );
            m.part(
              'flamingo',
              (t) => {
                const on = (z: number, y: number) => v(-x - T - 0.012, y, -x - o.w / 2 + z);
                facing(t, [on(-0.08, h * 0.55), on(0.08, h * 0.55), on(0, h * 0.47)], [-1, 0, 0]);
              },
              flat,
            );
          });
          for (const q of [-1, 1])
            m.move({ k: 'open', axis: [0, 0, 1], at: [q * (x - T), h, 0], by: q * 1.5, time: 0.3 }, () =>
              m.part(
                PALE,
                (t) => box(t, q * (x - T) - 0.012, q * (x - T) + 0.012, h, h + x * 0.97, -x, x - T),
                matt,
              ),
            );
        });
        // Whoever it is has eyes.
        m.appear(
          [0, h * 0.74, -x - T],
          () => {
            m.move({ k: 'bob', way: [0.05, 0, 0], every: 1.4 }, () => {
              m.part(
                'snow',
                (t) => {
                  for (const q of [-1, 1]) ball(t, q * 0.24, h * 0.74, -x - T - 0.01, 0.06, 0.9, 8, 5);
                },
                { glow: 0.5 },
              );
              m.part(
                'ink',
                (t) => {
                  for (const q of [-1, 1]) ball(t, q * 0.24, h * 0.74, -x - T - 0.06, 0.028, 1, 6, 4);
                },
                shiny,
              );
            });
          },
          { after: 0.7, lasts: 5.7 },
        );
      },
    );
    for (const q of [-1, 1]) m.solid(q * (x - 0.03) - 0.03, q * (x - 0.03) + 0.03, -x, x, h);
    m.solid(-x, x, x - 0.06, x, h);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C203-3',
  name: 'Pile of parcels',
  w: 10.8,
  d: 8,
  h: 3.7,
  dim: 0.2,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'honey',
    wall2: 'honey',
    floor: 'navy',
    floor2: 'denim',
    trim: 'larch',
    wood: 'larch',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'Handle with care. That’s for you, not the box.',
    'It’s in the post. It’s always been in the post.',
    'Don’t lean on the wall. That’s how we lost accounts.',
    'We moved in on Monday. We were delivered.',
    'If it rains, we’re all going home.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 0.5, w: 1.5, h: 1.2, up: 1.5, bars: 'none', c: CARD },
    { kind: 'window', wall: 'back', along: -4.3, w: 1.2, h: 1.1, up: 1.95, bars: 'cross', c: CARD },
  ],
  pieces: [
    { p: 'in_c203_3_seams', wall: ['back', 0], o: { w: 10.7, h: 3.68, seed: 1 } },
    { p: 'in_c203_3_seams', wall: ['left', 0], o: { w: 7.8, h: 3.68, seed: 2 } },
    { p: 'in_c203_3_rocket', at: [2.6, 0, 1.75], deg: -4 },
    { p: 'in_c203_3_meeting', at: [-1.6, 0, 1.95], deg: -5, o: { w: 3.7, d: 2.5 } },
    {
      p: 'in_c203_3_box',
      at: [4.55, 0, 3.2],
      deg: -8,
      o: { w: 1.3, h: 1.0, d: 1.1, cat: 'nobody', print: 'down' },
    },
    {
      p: 'in_c203_3_box',
      at: [4.5, 1.0, 3.2],
      deg: 12,
      o: { w: 0.95, h: 0.62, d: 0.8, cat: 'ginger', note: 0, print: 'glass' },
    },
    {
      p: 'in_c203_3_box',
      at: [4.65, 0, 0.75],
      deg: 24,
      o: { w: 0.9, h: 0.55, d: 0.75, cat: 'black', note: 7, print: 'up', tape: 'tomato' },
    },
    {
      p: 'in_c203_3_box',
      at: [-4.6, 0, 3.2],
      deg: 16,
      o: { w: 1.0, h: 0.75, d: 0.85, cat: 'brown', note: 2, print: 'up' },
    },
    { p: 'in_c203_3_hide', at: [4.1, 0, -1.55], deg: -14, o: { note: 0 } },
    { p: 'in_c203_3_hide', at: [2.7, 0, -2.0], deg: -8, o: { note: 5 } },
    { p: 'in_c203_3_beside', at: [-1.95, 0, -2.35], deg: 24, o: { cat: 'white' } },
    { p: 'in_c203_3_tape', at: [-4.0, 0, -1.9], deg: -28, o: { r: 0.75, skin: 'lagoon' } },
    { p: 'in_c203_3_posted', at: [-4.3, 0, 0.6], deg: 26 },
    { p: 'in_tower_lamp', at: [0.55, 0, 3.1], o: { drop: 0.4, skin: 'tomato', power: 2.4 } },
    { p: 'in_tower_lamp', at: [-4.4, 0, 2.0], o: { drop: 0.4, skin: 'tomato', power: 2.4 } },
    { p: 'in_rug', at: [0.1, 0, -1.45], o: { w: 2.6, d: 2.2, kind: 'border', a: 'tomato', b: 'snow' } },
    { p: 'in_c203_3_nest', at: [0.1, 0, -1.35], deg: -9, o: { s: 0.95 } },
    { p: 'in_doormat', at: [0, 0, -3.6], o: { w: 1.4, skin: 'tomato' } },
  ],
};
export default room;
