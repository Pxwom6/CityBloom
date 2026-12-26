import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  pipe,
  p,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, cloth, disc, hammock, bedding, lantern, hull } from './_small';

/** The boat's ribs over your head, her keel along the top, and what was screwed to her floor when that was a floor. */
export const ribs = piece({
  id: 'in_r002_3_ribs',
  name: 'Ribs and keel',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 7.4, 4, 9, 0.1), skin: skin('wood') },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const [z, k] of [
          [0.15, 1],
          [1.75, 0.88],
        ] as const)
          pipe(
            t,
            bend([-w * k, 1.5, z], [-w * k * 0.82, 4, z], [0, 3.85, z], 6).concat(
              bend([0, 3.85, z], [w * k * 0.82, 4, z], [w * k, 1.5, z], 6).slice(1),
            ),
            0.075,
            6,
          );
        soft(t, -0.12, 0.12, 3.82, 3.98, -0.5, 2.6, 0.04);
      },
      { gloss: 0.15 },
    );
    // A chair, a table and a cup of tea, the way they were when she sailed.
    m.toy(
      {
        name: 'chair on the ceiling',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: ['Nobody can get it down.', 'It was the floor, once. The tea hasn’t heard.'],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.9, 3.4, 0.5], by: 0.5, every: 3 }, () =>
          m.at({ at: [-0.95, 3.72, 0.5], tip: 180, deg: 25 }, () => {
            m.part(
              'two',
              (t) => {
                for (const x of [-0.16, 0.16])
                  for (const z of [-0.16, 0.16]) pipe(t, [v(x, 0, z), v(x, 0.42, z)], 0.025, 5);
                soft(t, -0.21, 0.21, 0.42, 0.48, -0.21, 0.21, 0.02);
                for (const x of [-0.17, 0, 0.17]) pipe(t, [v(x, 0.48, 0.18), v(x, 0.92, 0.22)], 0.022, 5);
                soft(t, -0.21, 0.21, 0.84, 0.95, 0.19, 0.24, 0.02);
              },
              { gloss: 0.5 },
            );
            // (What they have tried.)
            m.part('linen', (t) => {
              pipe(t, [v(0.02, 0.44, 0.02), v(0, 1.95, 0)], 0.018, 5);
              ball(t, 0, 1.97, 0, 0.055, 1, 7, 4);
            });
          }),
        );
        m.part('walnut', (t) => pipe(t, [v(-1.1, 3.74, 0.5), v(0, 3.86, 0.5)], 0.05, 6));
        m.at({ at: [0.78, 3.72, 0.6], tip: 180 }, () => {
          m.part(
            'three',
            (t) => {
              drum(t, 0, 0, 0, 0.04, 0.2, 12, 0.01);
              pipe(t, [v(0, 0, 0), v(0, 0.5, 0)], 0.04, 6);
              drum(t, 0, 0, 0.5, 0.56, 0.32, 14, 0.015);
            },
            { gloss: 0.5 },
          );
          m.at({ at: [0, 0.56, 0], scale: 1.6 }, () => cup(m, 0, 0, 0, 'one'));
        });
        m.part('walnut', (t) => pipe(t, [v(1, 3.74, 0.6), v(0, 3.86, 0.6)], 0.05, 6));
      },
    );
  },
});

/** The ship's wheel: it steers the lights. */
export const helm = piece({
  id: 'in_r002_3_helm',
  name: 'Ship’s wheel',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('wood') },
  build(o, m) {
    m.solid(-0.25, 0.25, -0.2, 0.2, 1.2);
    m.part(
      `${o.skin}-`,
      (t) => {
        soft(t, -0.16, 0.16, 0, 0.95, -0.1, 0.16, 0.03);
        soft(t, -0.3, 0.3, 0, 0.1, -0.24, 0.26, 0.03);
      },
      { gloss: 0.3 },
    );
    // Her compass.
    m.part('brass', (t) => drum(t, 0, 0.05, 0.95, 1.03, 0.15, 14, 0.02), shiny);
    m.part('snow', (t) => disc(t, 0, 1.034, 0.05, 0.12, 14), flat);
    m.toy(
      {
        name: 'ship’s wheel',
        dusk: true,
        sound: 'bell',
        says: [
          'Steady as she goes. She goes nowhere.',
          'Hard to starboard: the hall light.',
          'Lights up, Captain.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 1.08, -0.2], rate: 0.13 }, () => {
          m.at({ at: [0, 1.08, -0.2], lean: -90 }, () =>
            m.part(o.skin, (t) => hoop(t, 0, 0, 0, 0.42, 0.042, 22, 6), { gloss: 0.6 }),
          );
          m.part(
            o.skin,
            (t) => {
              for (let i = 0; i < 8; i++) {
                const [c, s] = [cos(i * 0.7854), sin(i * 0.7854)];
                pipe(
                  t,
                  [
                    v(c * 0.06, 1.08 + s * 0.06, -0.2),
                    v(c * 0.5, 1.08 + s * 0.5, -0.2),
                    v(c * 0.61, 1.08 + s * 0.61, -0.2),
                  ],
                  [0.022, 0.024, 0.036],
                  6,
                );
              }
            },
            { gloss: 0.6 },
          );
          m.part(
            'brass',
            (t) =>
              board(
                t,
                Array.from({ length: 14 }, (_, i) => p(cos(i * 0.4488) * 0.1, 1.08 + sin(i * 0.4488) * 0.1)),
                -0.26,
                0.12,
                0.02,
              ),
            shiny,
          );
          m.part('tomato', (t) => ball(t, 0, 1.69, -0.2, 0.045, 1, 7, 4), shiny);
        });
        // Port, red; starboard, green; and one at the mast-head.
        for (const [x, y, z, c, glow] of [
          [1.5, 2.4, -0.15, 'tomato', 'neonpink'],
          [-3.9, 2.4, -0.15, 'leaf', 'neongreen'],
          [-1.05, 3.3, -0.65, 'brass', 'bulb'],
        ] as const) {
          m.part(
            c,
            (t) => {
              drum(t, x, z, y - 0.2, y - 0.15, 0.14, 12, 0.015);
              lathe(t, [p(0.14, y + 0.12), p(0.06, y + 0.22), p(0, y + 0.23)], 12, x, z);
            },
            { gloss: 0.7 },
          );
          m.part(
            glow,
            (t) =>
              lathe(
                t,
                [p(0, y - 0.15), p(0.1, y - 0.14), p(0.12, y), p(0.1, y + 0.12), p(0, y + 0.13)],
                12,
                x,
                z,
              ),
            { glow: 0.95, casts: false },
          );
          m.lamp(
            [x, y - 0.05, z - 0.25],
            glow === 'bulb' ? 'bulb' : glow,
            glow === 'bulb' ? 1.6 : 0.5,
            glow === 'bulb' ? 7 : 3,
          );
        }
      },
    );
  },
});

/** The ship's boat, the right way up: it is the parents' bed. */
export const boatBed = piece({
  id: 'in_r002_3_boat_bed',
  name: 'Rowing-boat bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('teal'), rim: skin('wood', 'Rim') },
  build(o, m) {
    const [L, W] = [2.55, 1.55];
    m.solid(-W / 2, W / 2, -L + 0.2, 0, 0.7);
    m.at({ at: [0, 0.05, -L / 2 - 0.05] }, () => {
      hull(m, L, W, 0.52, o.skin, o.rim);
      m.at({ at: [0, 0.22, L / 2 - 0.08] }, () =>
        bedding(m, 1.16, 1.75, 0, 'sunflower', { c2: 'snow', kind: 'stripes' }),
      );
      m.part(
        o.rim,
        (t) => {
          soft(t, -0.45, 0.45, 0.42, 0.47, -0.95, -0.76, 0.02);
          for (const s of [-1, 1])
            for (const z of [-0.6, 0.6])
              soft(t, s * 0.62 - 0.05, s * 0.62 + 0.05, -0.05, 0.14, z - 0.12, z + 0.12, 0.02);
        },
        { gloss: 0.4 },
      );
      // An oar, for getting up.
      m.at({ at: [-0.74, 0.62, 0.1], tip: 4 }, () =>
        m.part(
          'larch',
          (t) => {
            pipe(t, [v(0, 0, -0.95), v(0, 0.02, 0.6)], 0.025, 6);
            soft(t, -0.02, 0.02, -0.09, 0.11, 0.55, 0.98, 0.018);
          },
          { gloss: 0.4 },
        ),
      );
    });
  },
});

/** The anchor holds the door open. It would hold anything. */
export const anchor = piece({
  id: 'in_r002_3_anchor',
  name: 'Anchor',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.34, 0.34, -0.14, 0.14, 0.7);
    m.toy(
      {
        name: 'anchor',
        kind: 'once',
        secs: 1.6,
        sound: 'clunk',
        says: ['It’s a door stop now. The door has not moved since.', 'Heavy. Yes.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.06, every: 0.5 }, () => {
          m.part(
            'navy',
            (t) => {
              pipe(
                t,
                bend([-0.36, 0.34, 0], [0, -0.18, 0], [0.36, 0.34, 0], 8),
                [0.03, 0.05, 0.06, 0.07, 0.07, 0.07, 0.06, 0.05, 0.03],
                7,
              );
              pipe(t, [v(0, 0.08, 0), v(0, 0.86, 0)], 0.045, 7);
              pipe(t, [v(-0.2, 0.7, 0), v(0.2, 0.7, 0)], 0.035, 6);
              for (const s of [-1, 1])
                board(t, [p(s * 0.27, 0.27), p(s * 0.44, 0.3), p(s * 0.36, 0.48)], -0.03, 0.06, 0.01);
            },
            { gloss: 0.7 },
          );
          m.at({ at: [0, 0.95, 0], lean: -90 }, () =>
            m.part('navy', (t) => hoop(t, 0, 0, 0, 0.09, 0.022, 12, 5), { gloss: 0.7 }),
          );
        }),
    );
    // Its rope, coiled the way sailors do when somebody is looking.
    m.part(
      'honey-',
      (t) => {
        for (const [y, r] of [
          [0.04, 0.22],
          [0.1, 0.2],
          [0.16, 0.17],
        ] as const)
          hoop(t, 0.62, y, -0.1, r, 0.036, 16, 5);
        pipe(t, bend([0.02, 0.94, 0.03], [0.4, 0.9, 0.1], [0.58, 0.18, 0.06], 5), 0.03, 5);
      },
      { gloss: 0 },
    );
  },
});

/** Two hammocks, one over the other. The lower one can feel the upper one thinking. */
export const berths = piece({
  id: 'in_r002_3_berths',
  name: 'Hammocks',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const L = 2.3;
    m.solid(-L / 2, L / 2, -0.3, 0.3, 0.9);
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v((s * L) / 2, 0, 0), v((s * L) / 2, 1.5, 0)], 0.055, 7);
          soft(t, (s * L) / 2 - 0.2, (s * L) / 2 + 0.2, 0, 0.08, -0.26, 0.26, 0.02);
        }
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'hammock',
        sound: 'creak',
        says: ['Rock-a-bye, bosun.', 'Getting in is the hard bit. So is getting out.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.4, 0], by: 0.14, every: 2.8 }, () => {
          hammock(m, L - 0.1, 1.38, 'tomato', 'snow', 0.8);
          m.part('snow', (t) => soft(t, 0.3, 0.66, 0.92, 1.05, -0.2, 0.2, 0.05));
        }),
    );
  },
});

/** A sea chest to sit on, and what is in it. */
export const chest = piece({
  id: 'in_r002_3_chest',
  name: 'Sea chest',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -0.62, 0.62, 0.03, 0.36, -0.3, 0.3, 0.03), { gloss: 0.4 });
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.45, 0.45]) soft(t, x - 0.04, x + 0.04, 0.025, 0.365, -0.31, 0.31, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'sea chest',
        kind: 'once',
        secs: 3.6,
        sound: 'creak',
        says: ['Eight arms and it can’t shut a lid.', 'It’s looking for the other sock. And six more.'],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.37, 0.3], by: 0.75 }, () => {
          m.part(`${o.skin}+`, (t) => soft(t, -0.64, 0.64, 0.36, 0.46, -0.32, 0.31, 0.04), { gloss: 0.4 });
        });
        show(m, [0, 0.2, 0], () => {
          m.part(
            'plum',
            (t) => {
              ball(t, 0, 0.62, -0.02, 0.17, 1.15, 12, 6);
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.1, 0.42, -0.05], [s * 0.36, 0.46, -0.2], [s * 0.42, 0.78, -0.24], 5),
                  [0.06, 0.055, 0.045, 0.035, 0.028, 0.02],
                  7,
                );
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.06, 0.4, -0.12], [s * 0.16, 0.42, -0.4], [s * 0.26, 0.3, -0.42], 4),
                  [0.055, 0.05, 0.04, 0.03, 0.02],
                  7,
                );
            },
            { gloss: 0.5 },
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.07, 0.68, -0.16, 0.042, 1, 8, 5);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.07, 0.68, -0.195, 0.02, 1, 6, 4);
            },
            shiny,
          );
        });
      },
    );
    for (const x of [-0.32, 0.32]) m.place([x, 0.48, -0.04], 'rest', 'sit');
  },
});

/** Fishing net along a wall, with what it caught. */
export const net = piece({
  id: 'in_r002_3_net',
  name: 'Fishing net',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2, 1, 4, 0.1) },
  build(o, m) {
    const n = 7;
    const at = (i: number, j: number) => {
      const s = i / n - 0.5;
      return v(s * o.w, -j * 0.17 - (0.25 - s * s) * 0.6 * (1 + j * 0.12), -0.05 - 0.03 * ((i + j) % 2));
    };
    m.part(
      'linen-',
      (t) => {
        for (let j = 0; j < 4; j++)
          pipe(
            t,
            Array.from({ length: n + 1 }, (_, i) => at(i, j)),
            0.01,
            3,
          );
        for (let i = 0; i <= n; i++)
          pipe(
            t,
            Array.from({ length: 4 }, (_, j) => at(i, j)),
            0.01,
            3,
          );
      },
      { ...flat, gloss: 0 },
    );
    m.part(
      'marigold',
      (t) => {
        for (const i of [0, 2, 4, 6]) ball(t, at(i, 0)[0], at(i, 0)[1], -0.09, 0.055, 1, 8, 5);
      },
      shiny,
    );
    m.part('coral', (t) => board(t, star(5, 0.17, 0.075, o.w * 0.18, -0.52), -0.13, 0.06, 0.025));
    m.part(
      'pool',
      (t) => {
        ball(t, -o.w * 0.2, -0.55, -0.1, 0.09, 0.62, 10, 5);
        cloth(t, [
          [v(-o.w * 0.2 - 0.07, -0.55, -0.1), v(-o.w * 0.2 - 0.18, -0.47, -0.1)],
          [v(-o.w * 0.2 - 0.07, -0.56, -0.1), v(-o.w * 0.2 - 0.18, -0.64, -0.1)],
        ]);
      },
      shiny,
    );
    m.part('ink', (t) => ball(t, -o.w * 0.2 + 0.05, -0.53, -0.18, 0.014, 1, 5, 3), shiny);
  },
});

/** A lantern on a barrel. */
export const barrel = piece({
  id: 'in_r002_3_barrel',
  name: 'Barrel and lantern',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('crust') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => lathe(t, [p(0, 0), p(0.22, 0), p(0.29, 0.3), p(0.22, 0.62), p(0.18, 0.6), p(0, 0.6)], 14),
      { gloss: 0.25 },
    );
    m.part(
      'iron',
      (t) => {
        for (const [r, y] of [
          [0.25, 0.12],
          [0.255, 0.48],
        ] as const)
          lathe(t, [p(r, y - 0.025), p(r + 0.02, y), p(r, y + 0.025)], 14);
      },
      { gloss: 0.6 },
    );
    lantern(m, 0, 0.6, 0, 'tomato', 1.1);
  },
});

/** The upturned boat: her deck is the floor, her floor is the ceiling, and dinner is at eight bells. */
const room: RoomRecipe = {
  v: 1,
  id: 'R002-3',
  name: 'Upturned boat',
  w: 7.6,
  d: 5.8,
  h: 3,
  shape: 'cut',
  floor: 'boards',
  paper: 'planks',
  paint: { floor: 'larch', floor2: 'waffle', wood: 'walnut', wall: 'ivory' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.35, h: 2.3, top: 'arch', c: 'sunflower' },
    { kind: 'window', wall: 'front', along: 2.3, w: 1.1, h: 1.1, top: 'round', up: 1.1, bars: 'none' },
    { kind: 'window', wall: 'front', along: -2.3, w: 1.1, h: 1.1, top: 'round', up: 1.1, bars: 'none' },
    {
      kind: 'window',
      wall: 5,
      along: -1.3,
      w: 0.95,
      h: 0.95,
      top: 'round',
      up: 1.35,
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 5,
      along: 0.35,
      w: 0.95,
      h: 0.95,
      top: 'round',
      up: 1.35,
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: -1.35,
      w: 0.95,
      h: 0.95,
      top: 'round',
      up: 1.35,
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 0.15,
      w: 0.95,
      h: 0.95,
      top: 'round',
      up: 1.35,
      bars: 'none',
      c: 'brass',
    },
    { kind: 'window', wall: 2, along: 0, w: 0.95, h: 0.95, top: 'round', up: 1.35, bars: 'none', c: 'brass' },
  ],
  pieces: [
    { p: 'in_r002_3_ribs', at: [0, 0, 0], o: { w: 7.5 } },
    { p: 'in_r002_3_helm', at: [1.05, 0, 1.75] },
    { p: 'in_r002_3_boat_bed', wall: ['back', 1.45], o: { skin: 'teal' } },
    { p: 'in_r002_3_net', wall: [4, 0, 2.45], o: { w: 1.6 } },
    { p: 'in_r002_3_barrel', at: [0.1, 0, 2.5] },
    { p: 'in_counter', wall: [5, -1.15], o: { w: 2, skin: 'one', has: 'both' } },
    { p: 'in_fridge', wall: [5, 0.35], o: { skin: 'snow', who: 'penguin' } },
    { nook: 'table', at: [1.2, 0, -0.75] },
    { p: 'in_r002_3_chest', at: [0.1, 0, 0.62], deg: 6 },
    { p: 'in_r002_3_anchor', at: [-0.75, 0, -1.0], deg: 15 },
    { p: 'in_r002_3_berths', at: [-2.45, 0, -0.95] },
    { nook: 'bed', wall: ['right', -0.95] },
    { nook: 'fond', wall: [4, 0] },
    { nook: 'pet', at: [2.3, 0.02, 0.9], deg: 30 },
    { nook: 'two', at: [-2.25, 0, -1.85] },
  ],
};
export default room;
