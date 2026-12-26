import type { RoomRecipe } from '../../../../inside/recipe';
import { piece } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import { ball, bend, board, box, lathe, pipe, p, round, soft, v } from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, rope, cloth, bedding } from './_small';

/** The three boxes, by where they are: from x0 to x1, how deep, their foot and their top. */
const BOX = [
  { x0: -2.7, x1: 2.75, d: 2.75, y0: 0, y1: 0.9, c: 'cream', trim: 'teal' },
  { x0: -1.85, x1: 1.5, d: 1.95, y0: 0.9, y1: 1.8, c: 'wall', trim: 'snow' },
  { x0: -0.35, x1: 1.75, d: 1.5, y0: 1.8, y1: 2.65, c: 'larch', trim: 'tomato' },
] as const;

/** A window in a box's front, lit from dusk, with somebody in it if you ask. */
function lit(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  who: 'cat' | 'hand' | 'fish',
  c: string,
): void {
  const says = {
    cat: ['There’s a room in there. And a cat.', 'Occupied.'],
    hand: ['Somebody waves. It would be rude not to.'],
    fish: ['The fish has the middle floor.'],
  }[who];
  m.toy({ name: 'little window', dusk: true, sound: 'click', says }, () => {
    m.part(
      c,
      (t) => {
        for (const s of [-1, 1]) {
          soft(
            t,
            x + s * (w / 2 + 0.03) - 0.035,
            x + s * (w / 2 + 0.03) + 0.035,
            y - 0.03,
            y + h + 0.05,
            z - 0.05,
            z + 0.01,
            0.012,
          );
          soft(
            t,
            x - w / 2 - 0.08,
            x + w / 2 + 0.08,
            s > 0 ? y + h : y - 0.06,
            s > 0 ? y + h + 0.06 : y,
            z - 0.07,
            z + 0.01,
            0.012,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.part('navy', (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - 0.012, z, ['z+']), {
      crease: 0,
      casts: false,
      gloss: 0.8,
    });
    show(m, [x, y, z - 0.013], () =>
      m.part('bulb', (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - 0.018, z - 0.013, ['z+']), {
        crease: 0,
        glow: 0.9,
        casts: false,
      }),
    );
    show(m, [x, y, z - 0.02], () => {
      if (who === 'cat')
        m.part(
          'ink',
          (t) => {
            board(t, round(12, 0.1, x + 0.06, y + 0.1, 1.1), z - 0.03, 0.01);
            board(t, round(12, 0.065, x + 0.06, y + 0.24), z - 0.032, 0.01);
            for (const s of [-1, 1])
              board(
                t,
                [
                  p(x + 0.06 + s * 0.06, y + 0.26),
                  p(x + 0.06 + s * 0.055, y + 0.36),
                  p(x + 0.06 + s * 0.012, y + 0.3),
                ],
                z - 0.032,
                0.01,
              );
          },
          flat,
        );
      else if (who === 'fish')
        m.move({ k: 'bob', way: [-0.18, 0.03, 0], every: 3 }, () =>
          m.part(
            'marigold',
            (t) => {
              board(t, round(12, 0.1, x + 0.1, y + h * 0.5, 0.6), z - 0.03, 0.01);
              board(
                t,
                [p(x + 0.18, y + h * 0.5), p(x + 0.29, y + h * 0.5 + 0.08), p(x + 0.29, y + h * 0.5 - 0.08)],
                z - 0.03,
                0.01,
              );
            },
            flat,
          ),
        );
      else
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, z], by: 0.4, every: 0.8 }, () =>
          m.part(
            'ink',
            (t) => {
              pipe(t, [v(x, y, z - 0.03), v(x + 0.02, y + 0.2, z - 0.03)], 0.035, 6);
              ball(t, x + 0.02, y + 0.26, z - 0.03, 0.065, 1, 8, 5);
            },
            flat,
          ),
        );
    });
    m.lamp([x, y + h / 2, z - 0.3], 'bulb', 0.45, 2.4);
  });
}

/** Three rooms, one on another and none of them straight, and the ways up. */
export const pile = piece({
  id: 'in_r003_2_pile',
  name: 'Pile of rooms',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_o, m) {
    for (const b of BOX) {
      m.part(b.c, (t) => box(t, b.x0, b.x1, b.y0, b.y1 - 0.1, -b.d, 0, ['z+', 'y-']), { gloss: 0.1 });
      m.part(
        b.trim,
        (t) => soft(t, b.x0 - 0.07, b.x1 + 0.07, b.y1 - 0.12, b.y1 - 0.005, -b.d - 0.07, 0, 0.025),
        { gloss: 0.4 },
      );
      m.part(
        b.y1 < 1 ? 'pinewood' : b.y1 < 2 ? 'powder' : 'honey',
        (t) => box(t, b.x0, b.x1, b.y1 - 0.02, b.y1, -b.d, 0, ['z+', 'y-']),
        { crease: 0, gloss: 0.3, casts: false },
      );
      m.step(b.x0, b.x1, -b.d, 0, b.y1);
      m.solid(b.x0, b.x1, -b.d, 0, b.y1 - 0.02, b.y0);
    }
    // The ground floor: a front door for somebody shorter, and a shop awning they liked.
    const z0 = -BOX[0].d;
    m.part(
      'teal',
      (t) =>
        board(t, [p(-0.62, 0.02), p(-0.12, 0.02), p(-0.12, 0.62), p(-0.62, 0.62)], z0 - 0.05, 0.05, 0.015),
      { gloss: 0.5 },
    );
    m.part('brass', (t) => ball(t, -0.2, 0.32, z0 - 0.07, 0.025, 1, 6, 4), shiny);
    for (let i = 0; i < 5; i++)
      m.part(i % 2 ? 'snow' : 'tomato', (t) =>
        cloth(t, [
          [v(-0.8 + i * 0.17, 0.78, z0 - 0.01), v(-0.63 + i * 0.17, 0.78, z0 - 0.01)],
          [v(-0.8 + i * 0.17, 0.66, z0 - 0.26), v(-0.63 + i * 0.17, 0.66, z0 - 0.26)],
        ]),
      );
    lit(m, -1.75, 0.2, z0, 0.85, 0.42, 'hand', 'snow');
    lit(m, 0.55, 0.2, z0, 0.55, 0.42, 'cat', 'snow');
    lit(m, 0.55, 1.12, -BOX[1].d, 0.6, 0.42, 'fish', 'tomato');
    lit(m, -0.95, 1.12, -BOX[1].d, 0.6, 0.42, 'cat', 'tomato');
    // Up to the first: a chest of drawers, pulled out one after another.
    m.at({ at: [2, 0, z0] }, () => {
      for (let i = 0; i < 3; i++) {
        const z = -(3 - i) * 0.32;
        const c = ['sunflower', 'coral', 'lagoon'][i]!;
        m.part(
          c,
          (t) => {
            soft(t, -0.42, 0.42, i * 0.3 + 0.02, i * 0.3 + 0.28, z, z + 0.05, 0.02);
            box(t, -0.38, 0.38, i * 0.3 + 0.04, i * 0.3 + 0.24, z + 0.04, 0, ['z+']);
          },
          { gloss: 0.45 },
        );
        m.part(`${c}+`, (t) => box(t, -0.38, 0.38, i * 0.3 + 0.24, i * 0.3 + 0.27, z + 0.04, 0, ['z+']), {
          gloss: 0.2,
        });
        m.part('brass', (t) => ball(t, 0, i * 0.3 + 0.16, z - 0.025, 0.035, 1, 7, 4), shiny);
      }
      m.step(-0.42, 0.42, -0.98, 0.02, 0, 0.9);
    });
    // Up to the second: everybody's suitcases.
    const case_ = (x0: number, x1: number, y0: number, y1: number, c: string, za: number, zb: number) => {
      m.part(c, (t) => soft(t, x0, x1, y0, y1 - 0.008, za, zb, 0.04), { gloss: 0.6 });
      m.part(
        'larch',
        (t) => {
          for (const k of [0.25, 0.75])
            box(
              t,
              x0 + (x1 - x0) * k - 0.025,
              x0 + (x1 - x0) * k + 0.025,
              y0 + 0.004,
              y1 - 0.004,
              za - 0.006,
              zb + 0.006,
            );
        },
        flat,
      );
    };
    case_(1.52, 2.7, 0.9, 1.13, 'plum', -1.5, -0.75);
    case_(1.52, 2.36, 1.13, 1.36, 'tomato', -1.46, -0.79);
    case_(1.52, 2.06, 1.36, 1.58, 'teal', -1.44, -0.81);
    m.at({ at: [2.1, 0.9, -1.12], deg: -90 }, () => m.step(-0.37, 0.37, -0.65, 0.6, 0, 0.9));
    // Up to the third: books nobody is ever going to finish.
    for (let i = 0; i < 3; i++) {
      const n = i + 1;
      for (let j = 0; j < n * 2; j++) {
        const q = ((i * 3 + j) * 0.37) % 1;
        m.part(
          ['tomato', 'navy', 'sunflower', 'teal', 'plum', 'coral', 'moss'][(i * 2 + j) % 7]!,
          (t) =>
            soft(
              t,
              -1.78 + i * 0.47 + q * 0.03,
              -1.36 + i * 0.47 + q * 0.03,
              1.8 + j * 0.142,
              1.8 + (j + 1) * 0.142,
              -1.32 + q * 0.05,
              -0.68 + q * 0.05,
              0.02,
            ),
          { gloss: 0.3 },
        );
      }
    }
    m.at({ at: [-1.1, 1.8, -1], deg: 90 }, () => m.step(-0.32, 0.32, -0.72, 0.75, 0, 0.85));
    // The top: a bed, a ridge over it, and a flag, for it is the highest place there is.
    const [x0, x1, y, d] = [BOX[2].x0, BOX[2].x1, BOX[2].y1, BOX[2].d];
    m.at({ at: [x1 - 0.12, y + 0.02, -d / 2], deg: 90 }, () =>
      bedding(m, 0.95, 1.75, 0, 'sunflower', { c2: 'tomato', kind: 'dots', two: false }),
    );
    m.part(
      'tomato',
      (t) => {
        for (const x of [x0 + 0.05, x1 - 0.05]) {
          pipe(t, [v(x, y, -d + 0.06), v(x, y + 1.05, -d / 2), v(x, y, -0.06)], 0.045, 6);
        }
        pipe(t, [v(x0 - 0.1, y + 1.05, -d / 2), v(x1 + 0.1, y + 1.05, -d / 2)], 0.045, 6);
      },
      { gloss: 0.4 },
    );
    m.part('sunflower', (t) =>
      cloth(t, [
        [v(x0 - 0.1, y + 1.32, -d / 2), v(x0 - 0.5, y + 1.24, -d / 2)],
        [v(x0 - 0.1, y + 1.05, -d / 2), v(x0 - 0.5, y + 1.14, -d / 2)],
      ]),
    );
    m.part('wood', (t) => pipe(t, [v(x0 - 0.1, y + 1.02, -d / 2), v(x0 - 0.1, y + 1.4, -d / 2)], 0.018, 5));
    // The bucket: tea up, washing-up down.
    const [bx, bz] = [-2.2, z0 - 0.45];
    m.part(
      'wood',
      (t) => {
        soft(t, bx - 0.05, bx + 0.05, 2.98, 3.08, bz - 0.12, -0.02, 0.02);
        pipe(t, [v(bx, 2.5, -0.05), v(bx, 3, -1)], 0.035, 6);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'bucket',
        on: true,
        sound: 'creak',
        says: ['Tea going up.', 'Next stop: attic.', 'It’s quicker than the stairs, and less honest.'],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [bx, 2.9, bz], rate: 0.3 }, () =>
          m.part(
            'sunflower',
            (t) => {
              pipe(t, [v(bx - 0.04, 2.9, bz), v(bx + 0.04, 2.9, bz)], 0.14, 10);
              pipe(t, [v(bx + 0.02, 2.96, bz), v(bx + 0.07, 2.96, bz)], 0.03, 6);
            },
            { gloss: 0.6 },
          ),
        );
        m.move({ k: 'bob', way: [0, 1.75, 0], every: 9 }, () => {
          m.part(
            'pool',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.1),
                  p(0.17, 0.1),
                  p(0.23, 0.42),
                  p(0.25, 0.44),
                  p(0.21, 0.44),
                  p(0.16, 0.16),
                  p(0, 0.16),
                ],
                14,
                bx,
                bz,
              ),
            shiny,
          );
          m.part('iron', (t) =>
            pipe(t, bend([bx - 0.23, 0.42, bz], [bx, 0.95, bz], [bx + 0.23, 0.42, bz], 6), 0.012, 5),
          );
          m.at({ at: [bx, 0.3, bz], scale: 2 }, () => cup(m, 0, 0, 0, 'tomato'));
        });
        rope(m, [v(bx, 2.78, bz), v(bx, 0.68, bz)], 'honey-', 0.012);
      },
    );
    m.solidRound(bx, bz, 0.26, 0.5);
  },
});

/** The pile of rooms: they needed one more room, three times. */
const room: RoomRecipe = {
  v: 1,
  id: 'R003-2',
  name: 'Pile of rooms',
  w: 8.4,
  d: 5.9,
  h: 3.5,
  floor: 'check',
  paper: 'dots',
  paint: { floor: 'oat', floor2: 'crema', wood: 'larch' },
  openings: [
    { kind: 'door', wall: 'front', along: -0.9, w: 1.25, h: 2.25, c: 'teal' },
    { kind: 'window', wall: 'front', along: 1.8, w: 2, h: 1.25, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.25, h: 1.3 },
    { kind: 'window', wall: 'back', along: 3.1, w: 1.25, h: 1.4 },
    { kind: 'window', wall: 'left', along: 1.6, w: 1, h: 1, up: 1.7, top: 'round' },
  ],
  pieces: [
    { p: 'in_r003_2_pile', wall: ['back', -1.4] },
    { p: 'in_plant', at: [-1.02, 0.9, 1.1], o: { h: 0.5, kind: 2 } },
    { p: 'in_counter', wall: ['left', -1.5], o: { w: 2, skin: 'one', has: 'both' } },
    { p: 'in_shelf', wall: ['left', -0.15, 1.35], o: { w: 0.6, of: 'cups', n: 2 } },
    { nook: 'table', at: [1.35, 0, -1.65] },
    { p: 'in_pendant', at: [1.35, 0, -1.65], o: { kind: 'cone', drop: 1.2, skin: 'one' } },
    { p: 'in_bed', wall: ['right', 1.75], o: { w: 1.5, l: 1.9, pattern: 'patch', quilt: 'three' } },
    { nook: 'bed', wall: ['back', 3.2] },
    { nook: 'fond', at: [-3.3, 0, 0.2], deg: -20 },
    { p: 'in_doormat', at: [-0.9, 0, -2.5] },
    { nook: 'pet', at: [-1.1, 0.02, -1.3], deg: 30 },
  ],
};
export default room;
