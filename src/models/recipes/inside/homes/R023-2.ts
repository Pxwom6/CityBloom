import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  pipe,
  p,
  rad,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { laid } from '../../../kit/shelves/insideHome';
import { shiny, flat, cloth, bird } from './_small';

/** Binoculars on a stand, and under them a note of what is on. */
export const watch = piece({
  id: 'in_r023_2_watch',
  name: 'Binoculars and a note',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {
    on: { kind: 'pick', name: 'What’s on', of: ['duck', 'neighbour', 'duck again', 'ship'], def: 'duck' },
    skin: skin('lagoon'),
  },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(t, [v(0, 0.95, 0), v(cos(i * 2.094 + 0.5) * 0.3, 0, sin(i * 2.094 + 0.5) * 0.3)], 0.018, 5);
        pipe(t, [v(0, 0.9, 0), v(0, 1.2, 0)], 0.028, 7);
      },
      shiny,
    );
    const says = {
      duck: ['Duck, 9 a.m. It’s looking this way.', 'Still duck.'],
      neighbour: ['Neighbour. Also with binoculars. We waved.', 'He’s reading. Page 40. Not enjoying it.'],
      'duck again': ['Duck. A different duck. Possibly.', 'Repeat of this morning’s duck.'],
      ship: ['Ship! No, a hat. On a duck.', 'Nothing on. Test card.'],
    }[o.on as 'duck'];
    m.toy({ name: 'binoculars', kind: 'once', secs: 3, sound: 'whirr', says }, () =>
      m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.4, every: 2.6 }, () => {
        m.at({ at: [0, 1.27, 0], lean: -8 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.085, 0, 0.16), v(s * 0.085, 0, 0), v(s * 0.115, 0, -0.08), v(s * 0.115, 0, -0.26)],
                  [0.05, 0.06, 0.095, 0.1],
                  12,
                );
              soft(t, -0.09, 0.09, -0.035, 0.035, -0.05, 0.1, 0.02);
            },
            { gloss: 0.8 },
          );
          m.part(
            'brass',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.115, 0, -0.25), v(s * 0.115, 0, -0.29)], 0.108, 14);
                pipe(t, [v(s * 0.085, 0, 0.15), v(s * 0.085, 0, 0.19)], 0.058, 10);
              }
            },
            shiny,
          );
          m.part(
            'ice',
            (t) => {
              for (const s of [-1, 1]) pipe(t, [v(s * 0.115, 0, -0.285), v(s * 0.115, 0, -0.293)], 0.09, 14);
            },
            { gloss: 1 },
          );
        });
      }),
    );
    // The note, on a string round its neck.
    m.at({ at: [0, 0.98, 0.09], deg: 180 }, () => {
      const y = -0.36;
      m.part('honey-', (t) => pipe(t, [v(-0.12, 0, 0), v(0, 0.12, 0), v(0.12, 0, 0)], 0.006, 3));
      m.part('snow', (t) => soft(t, -0.17, 0.17, y, 0, -0.012, 0.0, 0.004), flat);
      if (o.on.startsWith('duck')) {
        m.part(
          'sunflower',
          (t) => {
            board(t, round(13, 0.095, -0.01, y + 0.13, 0.7), -0.02, 0.007);
            board(t, round(11, 0.055, 0.055, y + 0.225), -0.021, 0.008);
          },
          flat,
        );
        m.part(
          'tomato',
          (t) => board(t, [p(0.1, y + 0.235), p(0.15, y + 0.215), p(0.1, y + 0.2)], -0.021, 0.008),
          flat,
        );
        m.part('ink', (t) => board(t, round(6, 0.01, 0.065, y + 0.24), -0.026, 0.005), flat);
      } else if (o.on === 'neighbour') {
        m.part('shell-', (t) => board(t, round(14, 0.085, 0, y + 0.2), -0.02, 0.007), flat);
        m.part(
          'coral',
          (t) =>
            board(
              t,
              [p(-0.12, y + 0.02), p(0.12, y + 0.02), p(0.08, y + 0.12), p(-0.08, y + 0.12)],
              -0.018,
              0.006,
            ),
          flat,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) board(t, round(9, 0.035, s * 0.036, y + 0.215), -0.028, 0.008);
          },
          flat,
        );
      } else {
        m.part(
          'lagoon',
          (t) =>
            board(
              t,
              [p(-0.13, y + 0.06), p(0.13, y + 0.06), p(0.09, y + 0.12), p(-0.13, y + 0.12)],
              -0.018,
              0.006,
            ),
          flat,
        );
        m.part(
          'tomato',
          (t) => board(t, [p(-0.02, y + 0.13), p(-0.02, y + 0.3), p(0.09, y + 0.14)], -0.018, 0.006),
          flat,
        );
      }
    });
    m.place([0, 0, 0.5], 'watch', 'stand', 0);
  },
});

/** The parrot keeps the log. He keeps it loudly. */
export const parrot = piece({
  id: 'in_r023_2_parrot',
  name: 'Parrot with the log',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato', 'Feathers') },
  build(o, m) {
    m.part(
      'brass',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.26, 0), p(0.24, 0.03), p(0.04, 0.07), p(0.022, 0.2), p(0.022, 1.35), p(0, 1.36)],
          14,
        );
        hoop(t, 0, 0.7, 0, 0.15, 0.012, 16, 5);
      },
      shiny,
    );
    m.part('walnut', (t) => pipe(t, [v(-0.32, 1.36, 0), v(0.32, 1.36, 0)], 0.026, 7), { gloss: 0.3 });
    m.toy(
      {
        name: 'parrot',
        kind: 'once',
        secs: 3,
        sound: 'tweet',
        says: [
          '“0900. DUCK. SQUAWK.”',
          '“1015. NEIGHBOUR. IN HIS PANTS.”',
          '“Pieces of toast! Pieces of toast!”',
          '“1100. DUCK AGAIN. WHO’S A PRETTY DUCK?”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.38, 0], by: 0.16, every: 0.5 }, () => {
          m.at({ at: [0, 1.36, 0], scale: 1.25 }, () =>
            bird(m, o.skin, { belly: 'sunflower', wing: 'lagoon', beak: 'ink', tail: 'teal' }),
          );
          m.part('sunflower', (t) => {
            for (let i = 0; i < 3; i++)
              pipe(
                t,
                bend([0, 1.86, -0.05 + i * 0.03], [0, 1.99, -0.03 + i * 0.04], [0, 1.98, 0.07 + i * 0.05], 3),
                [0.02, 0.022, 0.014, 0.005],
                5,
              );
          });
          m.part('teal', (t) =>
            pipe(t, [v(0, 1.42, 0.12), v(0, 1.15, 0.24), v(0, 0.92, 0.27)], [0.05, 0.045, 0.012], 6),
          );
        }),
    );
    // The log: a book on a shelf of its own, with ticks.
    m.at({ at: [0, 1.0, -0.16], lean: 52 }, () => {
      m.part('teal', (t) => soft(t, -0.22, 0.22, -0.02, 0, -0.16, 0.16, 0.006));
      m.part('cream2', (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.105 - 0.095, s * 0.105 + 0.095, 0, 0.02, -0.14, 0.14, 0.006);
      });
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1])
            for (let i = 0; i < 5; i++)
              box(
                t,
                s * 0.1 - 0.06,
                s * 0.1 + 0.03 + (i % 3) * 0.012,
                0.02,
                0.022,
                0.1 - i * 0.045,
                0.108 - i * 0.045,
              );
        },
        flat,
      );
    });
  },
});

/** A chair with a back like a peacock's, woven by somebody who couldn't stop. */
export const peacock = piece({
  id: 'in_r023_2_peacock',
  name: 'Wicker peacock chair',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('crust', 'Wicker'), pillow: skin('two', 'Cushion') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(0.36, 0), p(0.24, 0.18), p(0.36, 0.4), p(0.37, 0.44), p(0, 0.44)], 18);
        const fan = (k: number, r: number) =>
          v(cos(rad(k)) * r * 0.95, 0.5 + sin(rad(k)) * r * 1.15, 0.24 + r * 0.1);
        for (let i = 0; i < 15; i++)
          pipe(t, [fan(-6 + i * 13.7, 0.2), fan(-6 + i * 13.7, 0.82)], [0.012, 0.02], 4);
        for (const r of [0.4, 0.62, 0.82])
          pipe(
            t,
            Array.from({ length: 21 }, (_, i) => fan(-6 + i * 9.6, r)),
            r > 0.8 ? 0.035 : 0.016,
            5,
          );
        for (let i = 0; i < 9; i++)
          hoop(t, fan(4 + i * 21.5, 0.9)[0], fan(4 + i * 21.5, 0.9)[1], 0.32, 0.055, 0.014, 8, 4);
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.72, 0.66, 0.28], [s * 0.56, 0.72, -0.18], [s * 0.34, 0.45, -0.24], 6),
            0.032,
            6,
          );
      },
      { gloss: 0.3 },
    );
    m.part(`${o.skin}-`, (t) => {
      for (const [y, r] of [
        [0.06, 0.32],
        [0.3, 0.3],
      ] as const)
        hoop(t, 0, y, 0, r, 0.018, 18, 4);
    });
    m.part(
      o.pillow,
      (t) => {
        drum(t, 0, 0, 0.44, 0.54, 0.31, 16, 0.045);
        soft(t, -0.24, 0.24, 0.56, 0.98, 0.14, 0.26, 0.055);
      },
      { gloss: 0 },
    );
    m.place([0, 0.54, -0.06], 'rest', 'sit');
  },
});

/** The tea trolley, on its rounds. */
export const trolley = piece({
  id: 'in_r023_2_trolley',
  name: 'Tea trolley',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.5, 0.5, -0.3, 0.3, 0.8);
    m.toy(
      {
        name: 'tea trolley',
        kind: 'once',
        secs: 3.4,
        sound: 'slide',
        says: [
          'Tea! Mind your ankles.',
          'It goes round by itself at four. Nobody asks.',
          'Two sugars, one duck.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.28, 0, 0], every: 2.4 }, () => {
          m.part(
            'brass',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [
                    v(s * 0.46, 0.09, -0.25),
                    v(s * 0.46, 0.8, -0.25),
                    v(s * 0.46, 0.8, 0.25),
                    v(s * 0.46, 0.09, 0.25),
                  ],
                  0.017,
                  6,
                );
              }
              pipe(
                t,
                [v(0.46, 0.8, -0.2), v(0.62, 0.92, -0.2), v(0.62, 0.92, 0.2), v(0.46, 0.8, 0.2)],
                0.017,
                6,
              );
            },
            shiny,
          );
          m.part(
            'larch',
            (t) => {
              for (const y of [0.28, 0.72]) soft(t, -0.47, 0.47, y, y + 0.035, -0.26, 0.26, 0.012);
            },
            { gloss: 0.5 },
          );
          m.part(
            'ink',
            (t) => {
              for (const sx of [-1, 1])
                for (const sz of [-1, 1])
                  pipe(
                    t,
                    [v(sx * 0.46, 0.07, sz * 0.25 - 0.015), v(sx * 0.46, 0.07, sz * 0.25 + 0.015)],
                    0.07,
                    10,
                  );
            },
            { gloss: 0.5 },
          );
          m.at({ at: [0.02, 0.755, 0] }, () => laid(m, 'cake', 0.85, 0.5, 0, 4, false));
          for (const [x, of] of [
            [-0.28, 'biscuits'],
            [0.02, 'cake'],
            [0.3, 'buns'],
          ] as const)
            m.at({ at: [x, 0.315, -0.02], scale: 1.1 }, () => good(m, of, 1));
        }),
    );
  },
});

/** A crow's nest indoors, for the days when the windows aren't high enough. */
export const nest = piece({
  id: 'in_r023_2_nest',
  name: 'Lookout basket',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { up: size('How high', 1.45, 0.8, 2, 0.05), skin: skin('honey', 'Basket') },
  build(o, m) {
    const y = o.up;
    m.solidRound(0, 0, 0.16, y);
    m.part('snow', (t) => pipe(t, [v(0, 0, 0), v(0, m.high + 0.25, 0)], [0.1, 0.075], 12), { gloss: 0.5 });
    m.part(
      'tomato',
      (t) => {
        for (const k of [0.3, 0.75, 1.2]) if (k < y - 0.1) pipe(t, [v(0, k, 0), v(0, k + 0.2, 0)], 0.1, 12);
      },
      { gloss: 0.5 },
    );
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [p(0, y - 0.04), p(0.44, y - 0.04), p(0.55, y + 0.52), p(0.51, y + 0.52), p(0.41, y), p(0, y)],
          18,
        );
        for (const [k, r] of [
          [0.1, 0.475],
          [0.24, 0.505],
          [0.38, 0.53],
          [0.53, 0.55],
        ] as const)
          hoop(t, 0, y + k, 0, r, 0.028, 18, 5);
      },
      { gloss: 0.2 },
    );
    m.part(
      'walnut',
      (t) => {
        for (let i = 0; i < 4; i++)
          pipe(
            t,
            [
              v(cos(i * 1.571 + 0.78) * 0.08, y - 0.42, sin(i * 1.571 + 0.78) * 0.08),
              v(cos(i * 1.571 + 0.78) * 0.4, y - 0.04, sin(i * 1.571 + 0.78) * 0.4),
            ],
            0.025,
            5,
          );
        // The ladder, at the side of it.
        for (const s of [-1, 1]) pipe(t, [v(0.95, 0, s * 0.2), v(0.55, y + 0.62, s * 0.2)], 0.028, 6);
        for (let i = 1; i < 7; i++) {
          const k = i / 7;
          pipe(t, [v(0.95 - 0.4 * k, (y + 0.62) * k, -0.2), v(0.95 - 0.4 * k, (y + 0.62) * k, 0.2)], 0.02, 5);
        }
      },
      { gloss: 0.4 },
    );
    m.at({ at: [0.67, 0, 0], deg: -90 }, () => m.step(-0.24, 0.24, -0.33, 0.32, 0.05, y));
    m.step(-0.36, 0.36, -0.36, 0.36, y);
    m.toy(
      {
        name: 'flag',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: ['Land ho! It’s the ironing.', 'Up here you can see the whole sofa.', 'Ahoy, kitchen!'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.6, every: 0.8 }, () => {
          const Y = m.high + 0.2;
          m.part('sunflower', (t) =>
            cloth(t, [
              [v(0.03, Y, 0), v(-0.3, Y - 0.03, 0.04), v(-0.62, Y - 0.17, 0)],
              [v(0.03, Y - 0.34, 0), v(-0.3, Y - 0.3, 0.04), v(-0.62, Y - 0.17, 0)],
            ]),
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                board(t, round(9, 0.05, -0.17 + s * 0.055, Y - 0.17), s * 0.008 - 0.04, 0.09);
            },
            flat,
          );
        }),
    );
    // A cushion and a flask, for a long watch.
    m.part('lagoon', (t) => drum(t, 0.1, -0.1, y, y + 0.1, 0.24, 14, 0.04), { gloss: 0 });
  },
});

/** The lookout-tower villa: something may happen at any moment, and they won't miss it. */
const room: RoomRecipe = {
  v: 1,
  id: 'R023-2',
  name: 'Lookout-tower villa',
  w: 8.6,
  d: 5.8,
  h: 3.2,
  floor: 'tiles',
  paper: 'half',
  paint: { floor: 'apricot', floor2: 'salmon', wood: 'larch', wall: 'ivory', wall2: 'sage', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, top: 'round', c: 'walnut' },
    { kind: 'window', wall: 'front', along: 2.5, w: 1.25, h: 1.5 },
    { kind: 'window', wall: 'front', along: -2.5, w: 1.25, h: 1.5 },
    ...[-3.2, -1.6, 0, 1.6, 3.2].map((along) => ({
      kind: 'window' as const,
      wall: 'back' as const,
      along,
      w: 1.2,
      h: 2.1,
      up: 0.75,
      top: 'arch' as const,
      bars: 'middle' as const,
    })),
    { kind: 'window', wall: 'left', along: -1.2, w: 1.2, h: 1.4, up: 1.1, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.5, w: 1.2, h: 1.9, up: 0.75, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r023_2_watch', at: [1.6, 0, 2.3], deg: 180, o: { on: 'duck' } },
    { p: 'in_r023_2_watch', at: [0, 0, 2.3], deg: 180, o: { on: 'neighbour', skin: 'tomato' } },
    { p: 'in_r023_2_watch', at: [-1.6, 0, 2.3], deg: 180, o: { on: 'duck again', skin: 'sunflower' } },
    { p: 'in_r023_2_parrot', at: [0.82, 0, 1.55], deg: -10 },
    { p: 'in_r023_2_nest', at: [-2.55, 0, 1.35], deg: 180, o: { up: 1.35 } },
    { p: 'in_r023_2_peacock', at: [2.95, 0, 1.55], deg: 35, o: { pillow: 'two' } },
    { p: 'in_plant', at: [3.8, 0, 2.4], o: { h: 1.5, kind: 9 } },
    { p: 'in_plant', at: [2.3, 0, 2.5], o: { h: 0.8, kind: 2 } },
    { p: 'in_plant', at: [-3.85, 0, 2.45], o: { h: 1.3, kind: 9 } },
    { p: 'in_counter', wall: ['left', -1.2], o: { w: 1.9, skin: 'one', has: 'both' } },
    { p: 'in_r023_2_trolley', at: [-0.65, 0, 0.35], deg: 8 },
    { nook: 'table', at: [1.75, 0, -1.25] },
    { p: 'in_pendant', at: [1.75, 0, -1.25], o: { kind: 'paper', drop: 1.6 } },
    {
      p: 'in_bed',
      wall: ['right', 1.75],
      o: { w: 1.5, l: 1.9, quilt: 'coral', pattern: 'stripes', head: 'round' },
    },
    { p: 'in_fairy_lights', wall: ['back', 0, 3.0], o: { w: 7.6, skin: 'warm' } },
    { nook: 'bed', wall: ['right', -0.05] },
    { nook: 'fond', at: [-1.25, 0, -1.25] },
    { p: 'in_doormat', at: [0, 0, -2.55] },
  ],
};
export default room;
