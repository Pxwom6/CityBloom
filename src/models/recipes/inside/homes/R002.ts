import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import { ball, bend, box, cos, drum, facing, lathe, pipe, p, sin, soft, v } from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { wheel } from '../../../kit/shelves/insideCivic';
import { armchair, laid } from '../../../kit/shelves/insideHome';
import { shiny, flat, bale, lantern } from './_small';

/** The half door, and who is always at it. Hangs in a gap in the wall 1.4 wide whose foot is a metre up. */
export const horse = piece({
  id: 'in_r002_horse',
  name: 'Half door',
  shelf: 'pets',
  zero: 'back',
  solid: 'own',
  params: { door: skin('snow', 'Door'), coat: skin('toast', 'Horse') },
  build(o, m) {
    m.solid(-0.75, 0.75, -0.2, 0, 1.1);
    m.part(
      o.door,
      (t) => {
        for (let i = 0; i < 5; i++)
          soft(t, -0.7 + i * 0.28 + 0.006, -0.7 + (i + 1) * 0.28 - 0.006, 0.04, 0.98, -0.07, 0, 0.012);
      },
      { gloss: 0.3 },
    );
    m.part(
      'tomato',
      (t) => {
        for (const y of [0.12, 0.8]) soft(t, -0.7, 0.7, y, y + 0.12, -0.11, -0.05, 0.015);
        pipe(t, [v(-0.6, 0.24, -0.085), v(0.6, 0.8, -0.085)], 0.045, 4);
        soft(t, -0.78, 0.78, 0.96, 1.03, -0.3, 0.05, 0.02);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'horse',
        kind: 'once',
        secs: 3.6,
        sound: 'thump',
        says: ['He’d like the apple, please.', 'Crunch.', 'He isn’t in. He is only leaning.'],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.25, 0], by: 0.07, every: 0.9 }, () => {
          m.part(
            o.coat,
            (t) => {
              pipe(t, [v(0, 1.2, -0.13), v(0, 1.62, -0.14), v(0, 1.93, -0.26)], [0.22, 0.2, 0.17], 10);
              pipe(t, [v(0, 2.0, -0.22), v(0, 1.88, -0.44), v(0, 1.6, -0.74)], [0.15, 0.185, 0.13], 10);
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.09, 2.08, -0.22), v(s * 0.13, 2.28, -0.24)], [0.055, 0.01], 6);
            },
            { gloss: 0.2 },
          );
          m.part('cream', (t) => {
            ball(t, 0, 1.56, -0.78, 0.15, 0.85, 11, 6);
            soft(t, -0.05, 0.05, 1.72, 2.02, -0.67, -0.5, 0.04);
          });
          m.part('walnut', (t) => {
            for (let i = 0; i < 6; i++) ball(t, 0, 2.1 - i * 0.12, -0.12 + i * 0.03, 0.1, 1, 8, 4);
            pipe(t, bend([0, 2.14, -0.2], [0.03, 2.12, -0.5], [0.05, 1.92, -0.6], 4), [0.06, 0.05, 0.02], 6);
          });
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                ball(t, s * 0.165, 1.9, -0.48, 0.035, 1.1, 8, 5);
                ball(t, s * 0.055, 1.58, -0.915, 0.02, 1, 6, 4);
              }
            },
            shiny,
          );
        });
        m.move({ k: 'open', way: [-0.42, 0.5, -0.52] }, () => {
          m.part('tomato2', (t) => ball(t, 0.42, 1.1, -0.17, 0.085, 0.92, 10, 5), shiny);
          m.part('leaf', (t) => pipe(t, [v(0.42, 1.17, -0.17), v(0.46, 1.24, -0.17)], [0.008, 0.02], 4));
        });
      },
    );
  },
});

/** Bales as high as a loft, with a ladder up to whoever sleeps on them. */
export const stack = piece({
  id: 'in_r002_stack',
  name: 'Haystack',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_o, m) {
    const [W, D, H] = [3.3, 2.05, 1.26];
    for (let j = 0; j < 3; j++) {
      const n = j % 2 ? 3 : 4;
      const w = W / (j % 2 ? 3 : 4);
      for (let i = 0; i < n; i++)
        bale(m, -W / 2 + w * (i + 0.5), j * 0.42, -D + 0.42 + (j % 2) * 0.03, w - 0.02, 0.41, 0.8);
    }
    m.part('honey', (t) => soft(t, -W / 2, W / 2, 0, H - 0.01, -D + 0.75, 0, 0.05), { gloss: 0 });
    m.part('honey+', (t) => soft(t, -W / 2 + 0.05, W / 2 - 0.05, H - 0.03, H, -D + 0.1, -0.02, 0.02), {
      gloss: 0,
    });
    m.step(-W / 2, W / 2, -D, 0, H);
    const x = W / 2 - 0.4;
    // (The ladder.)
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(x + s * 0.24, 0, -D - 0.62), v(x + s * 0.24, H + 0.55, -D + 0.04)], 0.032, 6);
        for (let i = 1; i < 6; i++)
          pipe(
            t,
            [v(x - 0.24, i * 0.24, -D - 0.62 + i * 0.09), v(x + 0.24, i * 0.24, -D - 0.62 + i * 0.09)],
            0.024,
            6,
          );
      },
      { gloss: 0.3 },
    );
    m.step(x - 0.3, x + 0.3, -D - 0.7, -D, 0, H);
    m.solid(-W / 2, x - 0.36, -D, 0, H - 0.02);
    // A hen house in the bottom row, and who looks out of it.
    m.toy(
      {
        name: 'hen house',
        kind: 'once',
        secs: 2.6,
        sound: 'cluck',
        says: ['Engaged.', 'Eggs are laid at the back, please.'],
      },
      () => {
        m.part('walnut', (t) => soft(t, -0.78, -0.18, 0.06, 0.62, -D - 0.06, -D + 0.05, 0.02));
        m.part('ink', (t) => soft(t, -0.7, -0.26, 0.1, 0.55, -D - 0.07, -D, 0.01), { gloss: 0.6 });
        m.move({ k: 'open', way: [0, 0, -0.16] }, () =>
          m.at({ at: [-0.48, 0.1, -D + 0.03], scale: 1.7 }, () => good(m, 'hens', 1)),
        );
      },
    );
  },
});

/** Three bales and a blanket: the best seat in the house, bar one. */
export const sofa = piece({
  id: 'in_r002_sofa',
  name: 'Hay-bale sofa',
  shelf: 'seats',
  zero: 'middle',
  params: { throw: skin('one', 'Blanket') },
  build(o, m) {
    bale(m, -0.5, 0, 0, 0.98, 0.42, 0.62);
    bale(m, 0.5, 0, 0, 0.98, 0.42, 0.62);
    bale(m, 0, 0.0, 0.46, 1.96, 0.84, 0.34);
    const x = 0.45;
    m.part(
      o.throw,
      (t) => {
        soft(t, x - 0.36, x + 0.36, 0.415, 0.45, -0.33, 0.3, 0.015);
        soft(t, x - 0.36, x + 0.36, 0.12, 0.44, -0.345, -0.31, 0.012);
        soft(t, x - 0.36, x + 0.36, 0.42, 0.875, 0.26, 0.31, 0.012);
      },
      { gloss: 0 },
    );
    m.part(
      'snow',
      (t) => {
        for (const k of [-0.22, 0, 0.22])
          box(t, x + k - 0.03, x + k + 0.03, 0.44, 0.454, -0.33, 0.26, ['y-']);
        for (const z of [-0.2, 0.04]) box(t, x - 0.36, x + 0.36, 0.44, 0.453, z - 0.03, z + 0.03, ['y-']);
      },
      flat,
    );
    for (const k of [-0.5, 0.5]) m.place([k, 0.45, -0.05], 'rest', 'sit');
  },
});

/** Supper in a barrow. If you are late it has moved. */
export const barrow = piece({
  id: 'in_r002_barrow',
  name: 'Wheelbarrow table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two') },
  build(o, m) {
    m.solid(-0.72, 0.72, -0.42, 0.42, 0.7);
    m.toy(
      {
        name: 'barrow',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        says: ['Dinner is over there now.', 'Pass the salt. And the handles.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.75, 0.1, 0], by: 0.03, every: 0.7 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) {
                soft(t, -0.66, 0.66, 0.46, 0.7, s * 0.42 - 0.03, s * 0.42 + 0.03, 0.02);
                soft(t, s * 0.68 - 0.03, s * 0.68 + 0.03, 0.46, 0.7, -0.42, 0.42, 0.02);
              }
              soft(t, -0.5, 0.5, 0.3, 0.5, -0.32, 0.32, 0.05);
            },
            { gloss: 0.7 },
          );
          m.part(
            'wood',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(-0.9, 0.26, s * 0.12), v(0.3, 0.36, s * 0.34), v(1.12, 0.62, s * 0.38)], 0.032, 6);
                pipe(t, [v(0.45, 0.42, s * 0.34), v(0.5, 0, s * 0.36)], 0.032, 6);
              }
              soft(t, -0.69, 0.69, 0.68, 0.72, -0.42, 0.42, 0.015);
            },
            { gloss: 0.35 },
          );
          m.at({ at: [-0.86, 0, 0], deg: 90 }, () => wheel(m, 0, 0, 0.24, 0.1, 'snow'));
          laid(m, 'dinner', 1.3, 0.82, 0.72, 4, false);
          m.part('snow', (t) => drum(t, 0, 0, 0.72, 0.74, 0.16, 14, 0.008), shiny);
          m.part(
            'toast',
            (t) => {
              ball(t, 0, 0.8, 0, 0.12, 0.62, 10, 5);
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.08, 0.79, -0.05), v(s * 0.15, 0.84, -0.12)], [0.045, 0.02], 6);
            },
            { gloss: 0.6 },
          );
        }),
    );
    // Milk churns, to sit on.
    for (const [x, z, face] of [
      [-0.35, 0.78, 0],
      [0.4, 0.78, 0],
      [-0.35, -0.8, 180],
      [0.4, -0.8, 180],
    ] as const) {
      m.part(
        'steel+',
        (t) =>
          lathe(t, [p(0, 0), p(0.17, 0), p(0.19, 0.04), p(0.19, 0.3), p(0.15, 0.4), p(0, 0.4)], 12, x, z),
        { gloss: 0.9 },
      );
      m.part(z > 0 ? 'one' : 'three', (t) => drum(t, x, z, 0.4, 0.46, 0.19, 12, 0.025), { gloss: 0 });
      m.solidRound(x, z, 0.18, 0.45);
      m.place([x, 0.46, z], 'eat', 'sit', face);
    }
  },
});

/** Somebody's armchair. Hers. */
export const hen = piece({
  id: 'in_r002_hen',
  name: 'Hen who isn’t moving',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    // (The armchair, but nobody else is to sit in it.)
    armchair.build({ skin: 'three', pillow: 'one', wings: true }, m);
    m.places.pop();
    m.at({ at: [0, 0.46, -0.05], deg: 25 }, () => hers(m));
  },
});

function hers(m: RoomMaker): void {
  m.toy(
    {
      name: 'hen',
      kind: 'once',
      secs: 2.4,
      sound: 'cluck',
      says: ['No.', 'She was here first. She was here before the chair.', 'All right, one egg.'],
    },
    () => {
      m.part('snow', (t) => ball(t, 0.02, 0.09, 0, 0.09, 1.25, 9, 5), shiny);
      m.move({ k: 'open', way: [0, 0.16, 0] }, () => m.at({ scale: 2.3 }, () => good(m, 'hens', 0)));
    },
  );
}

/** Wisps of it, wherever anybody has been. */
export const straw = piece({
  id: 'in_r002_straw',
  name: 'Straw on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'honey+',
      (t) => {
        for (let i = 0; i < 34; i++) {
          const a = i * 2.4;
          const r = 0.12 + ((i * 0.618) % 1) * 1.15;
          const [x, z] = [cos(a) * r, sin(a) * r * 0.7];
          const [dx, dz] = [0.1 * ((i % 5) - 2) * 0.5, 0.08 * ((i % 3) - 1) + 0.03];
          box(
            t,
            Math.min(x, x + dx) - 0.012,
            Math.max(x, x + dx) + 0.012,
            0.004,
            0.012,
            Math.min(z, z + dz) - 0.01,
            Math.max(z, z + dz) + 0.01,
            ['y-'],
          );
        }
      },
      flat,
    );
    m.part(
      'honey',
      (t) => {
        for (let i = 0; i < 4; i++)
          facing(
            t,
            Array.from({ length: 11 }, (_, k) => {
              const r = (0.24 + (i % 3) * 0.05) * (0.7 + 0.45 * Math.abs(sin(k * 2.3 + i)));
              return v(
                i * 0.36 - 0.55 + cos(k * 0.5712) * r * 1.5,
                0.003 + i * 0.0005,
                (i % 2) * 0.22 - 0.1 + sin(k * 0.5712) * r,
              );
            }),
            [0, 1, 0],
          );
      },
      { ...flat, gloss: 0 },
    );
  },
});

/** The roof beam, and two lanterns on it. */
export const beam = piece({
  id: 'in_r002_beam',
  name: 'Barn beam',
  shelf: 'lights',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) => {
        soft(t, -4.05, 4.05, 3.05, 3.23, -0.09, 0.09, 0.03);
        for (const s of [-1, 1]) pipe(t, [v(s * 4.02, 2.3, 0), v(s * 3.2, 3.1, 0)], 0.06, 6);
      },
      { gloss: 0.1 },
    );
    for (const x of [-1.3, 1.4]) {
      m.part('ink', (t) => pipe(t, [v(x, 3.08, 0), v(x, 2.72, 0)], 0.01, 4), flat);
      lantern(m, x, 2.1, 0, 'teal', 1.5, 1.7);
    }
    // A horseshoe, the lucky way up.
    m.part(
      'steel',
      (t) => pipe(t, bend([-0.14, 3.02, -0.12], [0, 2.4, -0.12], [0.14, 3.02, -0.12], 8), 0.028, 6),
      shiny,
    );
  },
});

/** The little red barn: whoever lived in it before hasn't quite left. */
const room: RoomRecipe = {
  v: 1,
  id: 'R002',
  name: 'Little red barn',
  w: 8,
  d: 5.6,
  h: 3.3,
  floor: 'boards',
  paper: 'planks',
  paint: { floor: 'oak', floor2: 'crust', wood: 'larch', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 2.2, h: 2.5, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2.9, w: 1.25, h: 1.4 },
    { kind: 'window', wall: 'front', along: -2.9, w: 1.25, h: 1.4 },
    { kind: 'gap', wall: 'left', along: -0.55, w: 1.4, h: 1.3, up: 1 },
    { kind: 'window', wall: 'back', along: -2.5, w: 1.5, h: 1.2, up: 1.15 },
    { kind: 'window', wall: 'back', along: 0.15, w: 1, h: 1, up: 1.4 },
  ],
  pieces: [
    { p: 'in_r002_beam', at: [0, 0, 0.6] },
    { p: 'in_r002_horse', wall: ['left', -0.55] },
    { p: 'in_r002_stack', wall: ['back', 2.4] },
    { nook: 'bed', wall: ['back', 2.75, 1.26] },
    { p: 'in_counter', wall: ['back', -2.5], o: { w: 2.4, skin: 'snow', has: 'both' } },
    { p: 'in_pegs', wall: ['left', 1.7], o: { n: 3, of: 'hats' } },
    { p: 'in_r002_barrow', at: [1.75, 0, 0.35], deg: -8 },
    { p: 'in_r002_straw', at: [0.5, 0, -1.4] },
    { p: 'in_r002_straw', at: [-1.2, 0, 0.3], deg: 70 },
    { p: 'in_r002_hen', at: [2.95, 0, -2.05], deg: 28 },
    { p: 'in_r002_sofa', at: [-1.35, 0, -0.65], deg: 25 },
    { p: 'in_bed', wall: ['right', 1.75], o: { w: 1.5, l: 1.9, pattern: 'patch', head: 'square' } },
    { nook: 'fond', at: [0.25, 0, 2.05] },
    { nook: 'pet', at: [0.2, 0.02, -1], deg: 20 },
  ],
};
export default room;
