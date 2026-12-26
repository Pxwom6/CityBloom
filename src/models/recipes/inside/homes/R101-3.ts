import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin, yes } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { legs, steam } from '../../../kit/shelves/insideHome';
import { shiny, satin, matt, flat, lit, show, rod, disc, lamp, animal, bowl } from './_terraces';

/** One of three: carved, with a bear's own ears on its back, in whatever size you are. */
export const bearChair = piece({
  id: 'in_r101_3_chair',
  name: 'Bear’s chair',
  shelf: 'seats',
  zero: 'middle',
  params: {
    s: size('Whose', 1, 0.5, 1.8, 0.05),
    skin: skin('oak'),
    seat: skin('one', 'Seat'),
    taped: yes('Mended', false),
  },
  build(o, m) {
    const make = () =>
      m.at({ scale: o.s }, () => {
        m.part(
          o.skin,
          (t) => {
            for (const [x, z] of [
              [-0.3, -0.28],
              [0.3, -0.28],
              [-0.3, 0.28],
              [0.3, 0.28],
            ] as const) {
              if (o.taped && x > 0 && z < 0) rod(t, v(0.3, 0.3, -0.28), v(0.36, 0, -0.36), 0.045, 7);
              else rod(t, v(x, 0.4, z), v(x * 1.08, 0, z * 1.08), 0.05, 7);
            }
            soft(t, -0.38, 0.38, 0.36, 0.46, -0.36, 0.36, 0.035);
            for (const s of [-1, 1]) {
              soft(t, s * 0.4 - 0.05, s * 0.4 + 0.05, 0.66, 0.74, -0.36, 0.34, 0.03);
              rod(t, v(s * 0.4, 0.44, -0.28), v(s * 0.4, 0.68, -0.3), 0.034, 6);
            }
            const back: P2[] = [p(-0.38, 0.42), p(0.38, 0.42), p(0.4, 0.95)];
            for (let i = 0; i <= 8; i++)
              back.push(p(cos((i / 8) * Math.PI) * 0.4, 0.98 + sin((i / 8) * Math.PI) * 0.22));
            back.push(p(-0.4, 0.95));
            board(t, back, 0.26, 0.1, 0.03);
            for (const s of [-1, 1]) board(t, round(10, 0.13, s * 0.29, 1.22), 0.27, 0.08, 0.025);
          },
          satin,
        );
        m.part(
          `${o.skin}+`,
          (t) => {
            for (const s of [-1, 1]) board(t, round(9, 0.07, s * 0.29, 1.22), 0.262, 0.02);
          },
          flat,
        );
        m.part(
          o.seat,
          (t) => {
            soft(t, -0.33, 0.33, 0.45, 0.56, -0.33, 0.24, 0.05);
            soft(t, -0.28, 0.28, 0.58, 0.98, 0.19, 0.28, 0.04);
          },
          matt,
        );
        if (o.taped)
          m.part(
            'snow',
            (t) => {
              for (const [x, y, a] of [
                [0.33, 0.24, 20],
                [0.1, 0.74, -30],
                [-0.18, 0.86, 40],
              ] as const)
                m0(t, x, y, a);
              soft(t, 0.26, 0.42, 0.18, 0.26, -0.4, -0.24, 0.02);
              soft(t, -0.08, 0.06, 0.555, 0.57, -0.34, 0.24, 0.005);
            },
            flat,
          );
      });
    const m0 = (t: number[], x: number, y: number, a: number) => {
      const [c, s] = [cos((a * Math.PI) / 180), sin((a * Math.PI) / 180)];
      board(
        t,
        [p(-0.13, -0.035), p(0.13, -0.035), p(0.13, 0.035), p(-0.13, 0.035)].map(([q, r]) =>
          p(x + q * c - r * s, y + q * s + r * c),
        ),
        0.175,
        0.012,
      );
    };
    if (o.taped)
      m.toy(
        {
          name: 'smallest chair',
          kind: 'once',
          secs: 1.5,
          sound: 'creak',
          says: ['Someone’s been sitting in it.', 'It’s mostly tape now.', 'It holds. Don’t breathe.'],
        },
        () => m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.3 * o.s, 0, 0], by: 0.12, every: 0.35 }, make),
      );
    else {
      make();
      m.place([0, 0.52 * o.s, -0.04], 'rest', 'sit');
    }
  },
});

/** Breakfast, laid at three heights: one too hot, one too cold, and one gone. */
export const porridge = piece({
  id: 'in_r101_3_porridge',
  name: 'Porridge for three',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('larch') },
  build(o, m) {
    m.solid(-1.25, 1.25, -0.42, 0.42, 1);
    const tops: [number, number, number, string][] = [
      [0.72, 0.98, 0.42, 'one'],
      [-0.14, 0.74, 0.34, 'two'],
      [-0.85, 0.5, 0.26, 'three'],
    ];
    for (const [x, h, r] of tops)
      m.part(
        o.skin,
        (t) => {
          drum(t, x, 0, h - 0.09, h, r + 0.07, 16, 0.03);
          lathe(
            t,
            [p(r * 0.62, 0), p(r * 0.6, 0.06), p(0.07, 0.14), p(0.065, h - 0.16), p(r * 0.5, h - 0.09)],
            10,
            x,
            0,
          );
        },
        satin,
      );
    const cloth = (i: number) =>
      m.part(
        i === 1 ? 'snow' : 'milk',
        (t) => drum(t, tops[i]![0], 0, tops[i]![1], tops[i]![1] + 0.012, tops[i]![2] * 0.86, 16, 0.004),
        flat,
      );
    [0, 1, 2].forEach(cloth);
    const [A, B, C] = [tops[0]!, tops[1]!, tops[2]!];
    const spoon = (x: number, y: number, k: number) =>
      m.part(
        'chrome',
        (t) => {
          rod(t, v(x + 0.05 * k, y + 0.1 * k, 0.02), v(x + 0.34 * k, y + 0.3 * k, 0.1), 0.016 * k, 5);
        },
        shiny,
      );
    m.toy(
      {
        name: 'biggest bowl',
        kind: 'once',
        secs: 3,
        sound: 'sizzle',
        says: ['Too hot!', 'Still too hot. It’s been an hour.', 'Blow on it. No, further back.'],
      },
      () => {
        bowl(m, A[0], A[1] + 0.012, 0, 0.3, 'tomato', 'cream2');
        spoon(A[0], A[1], 1.25);
        steam(m, A[0], A[1] + 0.3, -0.04, 4, 'snow', 1.7);
        show(m, [A[0], A[1] + 0.2, 0], () => m.lamp([A[0], A[1] + 0.4, -0.2], 'flame', 0.9, 2.2));
      },
    );
    m.toy(
      {
        name: 'middle bowl',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'Too cold!',
          'Brrr. There’s a penguin booked in for Friday.',
          'It’s porridge. It was porridge.',
        ],
      },
      () => {
        bowl(m, B[0], B[1] + 0.012, 0, 0.23, 'lagoon', 'ice');
        spoon(B[0], B[1], 1);
        // A snowman comes up out of it.
        m.move({ k: 'open', way: [0, 0.2, 0], time: 0.4 }, () =>
          show(m, [B[0], B[1] + 0.1, 0], () => {
            m.part(
              'snow',
              (t) => {
                ball(t, B[0], B[1] + 0.02, 0, 0.13, 0.95, 10, 6);
                ball(t, B[0], B[1] + 0.18, 0, 0.09, 1, 9, 6);
              },
              matt,
            );
            m.part('marigold', (t) =>
              pipe(t, [v(B[0], B[1] + 0.18, -0.08), v(B[0], B[1] + 0.17, -0.17)], [0.02, 0.003], 5),
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, B[0] + s * 0.033, B[1] + 0.21, -0.077, 0.012, 1, 5, 3);
                drum(t, B[0], 0, B[1] + 0.25, B[1] + 0.262, 0.085, 10, 0.003);
                drum(t, B[0], 0, B[1] + 0.26, B[1] + 0.34, 0.055, 10, 0.006);
              },
              shiny,
            );
          }),
        );
      },
    );
    m.toy(
      {
        name: 'smallest bowl',
        kind: 'once',
        secs: 1.6,
        sound: 'ring',
        says: ['Gone. All gone. Licked, even.', 'Just right, apparently.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [C[0], 0, 0], rate: 0.8 }, () => {
          m.at({ at: [C[0], C[1] + 0.012, 0], tip: 14 }, () => {
            bowl(m, 0, 0, 0, 0.17, 'sunflower', 'snow');
            m.part(
              'cream2',
              (t) => {
                disc(t, 0.05, 0.108, 0.03, 0.03, 7);
                disc(t, -0.04, 0.108, -0.05, 0.02, 7);
              },
              flat,
            );
          });
        }),
    );
  },
});

/** The smallest bed, and who is in it. She was tired. */
export const goldie = piece({
  id: 'in_r101_3_goldie',
  name: 'Smallest bed, taken',
  shelf: 'beds',
  zero: 'back',
  params: { skin: skin('oak') },
  build(o, m) {
    const [w, l] = [0.72, 1.15];
    m.part(
      o.skin,
      (t) => {
        legs(t, w, l, 0.16, -l / 2, 0.045, 0);
        soft(t, -w / 2, w / 2, 0.12, 0.24, -l, 0, 0.03);
        const back: P2[] = [p(-w / 2, 0.14), p(w / 2, 0.14), p(w / 2, 0.52)];
        for (let i = 1; i < 6; i++)
          back.push(p(cos((i / 6) * Math.PI) * (w / 2), 0.52 + sin((i / 6) * Math.PI) * 0.16));
        back.push(p(-w / 2, 0.52));
        board(t, back, -0.07, 0.07, 0.02);
        for (const s of [-1, 1]) board(t, round(9, 0.09, s * 0.25, 0.7), -0.065, 0.06, 0.02);
        soft(t, -w / 2, w / 2, 0.14, 0.38, -l - 0.02, -l + 0.05, 0.025);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -w / 2 + 0.03, w / 2 - 0.03, 0.22, 0.34, -l + 0.06, -0.08, 0.04);
        soft(t, -0.25, 0.25, 0.33, 0.45, -0.38, -0.1, 0.05);
      },
      matt,
    );
    m.toy(
      {
        name: 'who’s been sleeping here',
        kind: 'once',
        secs: 3,
        sound: 'woof',
        says: [
          'Woof. (Just right. Five more minutes.)',
          'Her name’s Goldie. She let herself in.',
          'She had the porridge as well.',
        ],
      },
      () => {
        m.move(
          { k: 'bob', way: [0, 0.02, 0], every: 3 },
          () => {
            m.part(
              'two',
              (t) => {
                soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.22, 0.44, -l + 0.03, -0.46, 0.06);
                ball(t, 0, 0.42, -0.74, 0.21, 0.55, 11, 5);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => soft(t, -w / 2 - 0.022, w / 2 + 0.022, 0.4, 0.46, -0.58, -0.42, 0.025),
              matt,
            );
          },
          false,
        );
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.4, -0.5], by: 1.15, time: 0.3 }, () =>
          m.at({ at: [0, 0.14, -0.6], lean: -78, scale: 0.72 }, () =>
            animal(m, {
              c: 'honey',
              ear: 'floppy',
              muzzle: 'butter',
              arms: 'front',
              fat: 0.9,
              nods: { k: 'swing', axis: [0, 0, 1], at: [0, 0.55, 0], by: 0.08, every: 2.2 },
            }),
          ),
        );
      },
    );
  },
});

/** Three lamps, of course. */
export const bearLamp = piece({
  id: 'in_r101_3_lamp',
  name: 'Bear’s lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { s: size('Whose', 1, 0.4, 1.8, 0.05), skin: skin('three') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'oak',
        (t) => {
          drum(t, 0, 0, 0, 0.06, 0.19, 12, 0.02);
          rod(t, v(0, 0.04, 0), v(0, 1.2, 0), 0.032, 7);
          for (const y of [0.3, 0.7]) ball(t, 0, y, 0, 0.06, 0.8, 8, 4);
        },
        satin,
      );
    });
    lamp(
      m,
      {
        at: [0, 1.22 * o.s, 0],
        power: 0.6 + o.s * 0.5,
        reach: 2.6 + o.s * 1.8,
        says: ['Too bright.', 'Too dim.', 'Just right.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part(o.skin, (t) => lathe(t, [p(0.3, 1.14), p(0.17, 1.48), p(0.16, 1.48), p(0.28, 1.14)], 14), {
            glow: 0.7,
            casts: false,
          });
          m.part('bulb', (t) => ball(t, 0, 1.26, 0, 0.08, 1, 8, 5), lit);
        }),
    );
  },
});

/** The family, in three frames, each in a size that suits. */
export const portraits = piece({
  id: 'in_r101_3_portraits',
  name: 'Family portraits',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const of: [number, number, number, string, string][] = [
      [0.8, 0.12, 0.44, 'sky', 'umber'],
      [0.02, 0, 0.33, 'shell', 'chestnut'],
      [-0.56, -0.08, 0.23, 'butter', 'larch'],
    ];
    of.forEach(([x, y, r, back, fur], i) => {
      m.part('gold', (t) => board(t, round(18, r, x, y, 1.15), -0.06, 0.05, 0.02), shiny);
      m.part(back, (t) => board(t, round(18, r * 0.84, x, y, 1.15), -0.066, 0.01), flat);
      m.part(
        fur,
        (t) => {
          board(t, round(12, r * 0.44, x, y), -0.078, 0.012, 0.004);
          for (const s of [-1, 1]) board(t, round(8, r * 0.17, x + s * r * 0.36, y + r * 0.36), -0.074, 0.01);
          board(
            t,
            [
              p(x - r * 0.5, y - r * 0.82),
              p(x + r * 0.5, y - r * 0.82),
              p(x + r * 0.34, y - r * 0.38),
              p(x - r * 0.34, y - r * 0.38),
            ],
            -0.072,
            0.006,
          );
        },
        flat,
      );
      m.part('cream2', (t) => board(t, round(9, r * 0.2, x, y - r * 0.12, 0.8), -0.086, 0.008), flat);
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) board(t, round(6, r * 0.05, x + s * r * 0.16, y + r * 0.1), -0.086, 0.008);
          board(t, round(6, r * 0.065, x, y - r * 0.04), -0.092, 0.008);
        },
        { ...flat, gloss: 0.6 },
      );
      if (i === 0)
        m.part(
          'tomato',
          (t) =>
            board(
              t,
              [
                p(x - 0.09, y - r * 0.44),
                p(x + 0.09, y - r * 0.36),
                p(x + 0.09, y - r * 0.52),
                p(x - 0.09, y - r * 0.36),
                p(x - 0.09, y - r * 0.52),
              ].slice(1),
              -0.084,
              0.01,
            ),
          flat,
        );
      if (i === 1)
        m.part('sunflower', (t) => board(t, round(10, r * 0.46, x, y + r * 0.36, 0.34), -0.082, 0.012), flat);
      if (i === 2)
        m.part(
          'lagoon',
          (t) =>
            board(t, [p(x - 0.07, y + r * 0.4), p(x + 0.07, y + r * 0.4), p(x, y + r * 0.86)], -0.086, 0.012),
          flat,
        );
    });
  },
});

/** A rug that is not a bear. They were very firm about that. */
export const honeyRug = piece({
  id: 'in_r101_3_honey',
  name: 'Three pots of honey',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    [
      [0.36, 1.25],
      [0, 0.95],
      [-0.28, 0.68],
    ].forEach(([x, s], i) =>
      m.at({ at: [x!, 0, 0], scale: s! }, () => {
        m.part(
          ['one', 'two', 'three'][i]!,
          (t) => lathe(t, [p(0, 0), p(0.1, 0), p(0.15, 0.1), p(0.13, 0.24), p(0.1, 0.27)], 12),
          shiny,
        );
        m.part(
          'honey',
          (t) => {
            lathe(t, [p(0.112, 0.25), p(0.115, 0.29), p(0, 0.31)], 12);
            for (const [a, l] of [
              [-0.05, 0.1],
              [0.04, 0.16],
            ] as const)
              pipe(t, [v(a, 0.27, -0.105), v(a * 1.1, 0.27 - l, -0.142)], [0.022, 0.026], 5);
          },
          shiny,
        );
      }),
    );
    m.part('larch', (t) => {
      rod(t, v(0.36, 0.34, 0), v(0.5, 0.66, 0.04), 0.014, 5);
      pipe(t, bend([0.49, 0.62, 0.04], [0.5, 0.66, 0.04], [0.53, 0.72, 0.05], 2), 0.035, 7);
    });
  },
});

/** The three bears' terrace: one of everything too big, one too small, and somebody asleep in the one that is right. */
const room: RoomRecipe = {
  v: 1,
  id: 'R101-3',
  name: 'Three bears’ terrace',
  w: 9.2,
  d: 6,
  h: 3.1,
  floor: 'boards',
  paper: 'dado',
  dim: 0.38,
  paint: { floor: 'pinewood', floor2: 'larch', wood: 'oak', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 1, w: 1.2, h: 2.25, top: 'arch', c: 'teal' },
    { kind: 'window', wall: 'front', along: -1.1, w: 1.5, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'back', along: -3.1, w: 1.4, h: 1.35, up: 1.2 },
    { kind: 'window', wall: 'left', along: 0.95, w: 1.2, h: 1.35, up: 1.15, top: 'arch' },
    { kind: 'window', wall: 'left', along: -0.35, w: 0.85, h: 1, up: 1.15, top: 'arch' },
    { kind: 'window', wall: 'left', along: -1.3, w: 0.55, h: 0.7, up: 1.15, top: 'arch' },
  ],
  pieces: [
    {
      p: 'in_bed',
      wall: ['back', 3.45],
      o: { w: 1.9, l: 2.1, quilt: 'one', pattern: 'patch', head: 'round', skin: 'oak' },
    },
    {
      p: 'in_bed',
      wall: ['back', 1.8],
      o: { w: 1.1, l: 1.6, quilt: 'three', pattern: 'dots', head: 'round', skin: 'oak' },
    },
    { p: 'in_r101_3_goldie', wall: ['back', 0.62] },
    { p: 'in_r101_3_portraits', wall: ['back', 0.95, 2.05] },
    { p: 'in_counter', wall: ['back', -2.85], o: { w: 2.2, skin: 'one', has: 'both' } },
    { p: 'in_r101_3_honey', at: [2.05, 0.88, 2.72] },
    { p: 'in_r101_3_lamp', at: [1.36, 0, 2.55], o: { s: 1.3, skin: 'tomato' } },
    { p: 'in_r101_3_lamp', at: [0.72, 0, 2.6], o: { s: 0.95, skin: 'lagoon' } },
    { p: 'in_r101_3_lamp', at: [0.26, 0, 2.62], o: { s: 0.6, skin: 'sunflower' } },
    { p: 'in_r101_3_chair', at: [3.9, 0, 1.05], deg: 74, o: { s: 1.35, seat: 'tomato' } },
    { p: 'in_r101_3_chair', at: [3.98, 0, -0.35], deg: 80, o: { s: 1, seat: 'lagoon' } },
    { p: 'in_r101_3_chair', at: [4.05, 0, -1.4], deg: 76, o: { s: 0.65, seat: 'sunflower', taped: true } },
    {
      p: 'in_rug',
      at: [0.8, 0, 0.35],
      o: { w: 3.2, d: 1.7, round: true, kind: 'rings', a: 'three', b: 'cream2' },
    },
    { p: 'in_r101_3_porridge', at: [0.8, 0, 0.4], deg: -6 },
    { nook: 'table', at: [2.35, 0, -1.6] },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'fond', at: [-3.7, 0, 0.2] },
    { nook: 'pet', at: [-0.35, 0, 1.2], deg: 20 },
    { p: 'in_doormat', at: [1, 0, -2.6], o: { skin: 'terracotta' } },
    { nook: 'two', at: [-1.5, 0, -0.55] },
  ],
};
export default room;
