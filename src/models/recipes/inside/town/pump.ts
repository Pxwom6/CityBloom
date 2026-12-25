import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, cos, drum, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { TAU, around, bx, disc, egg, eyes, flat, half, plate, ring, rod, shiny } from './_town';

/** The pump house: under the giant garden tap, where the pipes have been taught to sing. */

/** The tap itself, come in through the wall, and the basin it runs into. */
export const tap = piece({
  id: 'in_pump_tap',
  name: 'The giant tap',
  shelf: 'civic',
  zero: 'back',
  solid: 'own',
  params: {
    h: size('Height', 2.5, 1.8, 3.2, 0.1),
    r: size('Basin', 1.05, 0.7, 1.6, 0.05),
    skin: skin('sunflower'),
  },
  build(o, m) {
    const [h, r] = [o.h, o.r];
    const z = -r - 0.35;
    m.part(
      o.skin,
      (t) => {
        pipe(
          t,
          [
            v(0, h - 0.35, 0),
            v(0, h - 0.35, -0.5),
            v(0, h - 0.33, -0.72),
            v(0, h - 0.36, z + 0.42),
            v(0, h - 0.46, z + 0.16),
            v(0, h - 0.68, z),
            v(0, h - 0.95, z),
          ],
          [0.3, 0.3, 0.37, 0.27, 0.27, 0.27, 0.25],
          16,
        );
        drum(t, 0, z, h - 1.02, h - 0.92, 0.31, 18, 0.03);
        drum(t, 0, -0.72, h - 0.05, h + 0.22, 0.17, 14, 0.03, 0.13);
      },
      shiny,
    );
    m.part(
      'gunmetal',
      (t) => {
        warpDisc(t, 0, h - 0.35, -0.03, 0.46, 0.08);
        rod(t, v(0, h + 0.1, -0.72), v(0, h + 0.5, -0.72), 0.06, 9);
      },
      half,
    );
    m.toy(
      {
        name: 'giant tap',
        sound: 'water',
        says: [
          'Mind your hat.',
          'That’s the whole town’s bath you’re running.',
          'Lefty loosey. It’s the only thing we get asked.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.72], rate: 0.22 }, () =>
          m.part(
            'blue',
            (t) => {
              around(5, 0.42, (x, zz) => {
                rod(t, v(0, h + 0.47, -0.72), v(x, h + 0.47, zz - 0.72), 0.075, 8);
                ball(t, x, h + 0.47, zz - 0.72, 0.145, 0.8, 10, 6);
              });
              drum(t, 0, -0.72, h + 0.36, h + 0.6, 0.17, 14, 0.05);
            },
            shiny,
          ),
        );
        m.move({ k: 'flicker', at: [0, h - 0.95, z], by: 0.04, rate: 3 }, () => {
          m.part(
            'pool',
            (t) => pipe(t, [v(0, h - 0.95, z), v(0, 1.0, z), v(0, 0.46, z)], [0.2, 0.17, 0.2], 14),
            { gloss: 1, glow: 0.12 },
          );
          m.part(
            'ice',
            (t) => pipe(t, [v(0.06, h - 0.96, z - 0.12), v(0.04, 0.5, z - 0.13)], [0.075, 0.06], 7),
            { gloss: 1, casts: false },
          );
          m.part(
            'snow',
            (t) =>
              around(9, 0.33, (x, zz, _a, i) =>
                ball(t, x, 0.47 + (i % 2) * 0.05, z + zz, 0.09 + (i % 3) * 0.02, 0.8, 7, 4),
              ),
            { gloss: 0.4, casts: false },
          );
        });
      },
    );
    // Even when it is off, it isn't, quite.
    m.move({ k: 'ride', way: [0, -(h - 1.45), 0], every: 1.7, phase: 0 }, () =>
      m.part('pool', (t) => ball(t, 0, h - 1.05, z, 0.05, 1.5, 7, 5), shiny),
    );
    // The basin: stone, with water in it and somebody floating.
    m.part(
      'stone',
      (t) =>
        lathe(
          t,
          [
            p(r, 0),
            p(r * 1.04, 0.06),
            p(r * 0.98, 0.42),
            p(r * 1.05, 0.46),
            p(r * 1.05, 0.56),
            p(r * 0.86, 0.56),
            p(r * 0.86, 0.3),
          ],
          26,
          0,
          z,
        ),
      { gloss: 0.2, crease: 35 },
    );
    m.part('pool', (t) => disc(t, 0, 0.43, z, r * 0.88, 26), { crease: 0, casts: false, gloss: 1 });
    m.part('ice', (t) => ring(t, 0, 0.436, z, 0.42, 0.46), flat);
    m.toy(
      {
        name: 'duck',
        kind: 'once',
        secs: 2,
        sound: 'quack',
        says: ['She’s the depth gauge. It’s one duck deep.'],
      },
      () =>
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 0, z], rate: 0.05 },
          () =>
            m.move(
              { k: 'bob', way: [0, 0.04, 0], every: 1.4 },
              () => m.at({ at: [r * 0.6, 0.41, z - 0.1], deg: 20, scale: 2 }, () => good(m, 'ducks', 0)),
              false,
            ),
          false,
        ),
    );
    m.solidRound(0, z, r * 1.04, 0.56);
    m.place([-r - 0.4, 0, z - 0.1], 'work', 'work', -100);
  },
});
/** A round plate against the wall, where a pipe comes through it. */
function warpDisc(t: number[], x: number, y: number, z: number, r: number, k: number): void {
  pipe(t, [v(x, y, z), v(x, y, z - k)], r, 18);
}

/** Seven pipes, seven notes, seven colours. Each has a lid, and an opinion. */
export const organ = piece({
  id: 'in_pump_organ',
  name: 'The singing pipes',
  shelf: 'civic',
  zero: 'back',
  params: { n: count('Pipes', 7, 5, 8), apart: size('How far apart', 0.36, 0.28, 0.5, 0.02) },
  build(o, m) {
    const c = ['tomato', 'marigold', 'sunflower', 'leaf', 'pool', 'periwinkle', 'plum', 'flamingo'];
    const scale = [0, 2, 4, 5, 7, 9, 11, 12];
    const w = o.n * o.apart;
    m.part(
      'gunmetal',
      (t) => {
        rod(t, v(-w / 2 - 0.1, 0.34, -0.22), v(w / 2 + 0.1, 0.34, -0.22), 0.12, 10);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.1), 0, -0.22, 0.14, 0.26, 0.3, 0.03);
      },
      half,
    );
    for (let i = 0; i < o.n; i++) {
      const x = w / 2 - (i + 0.5) * o.apart;
      const h = 2.35 - i * 0.2;
      m.toy(
        {
          name: 'singing pipe',
          kind: 'once',
          secs: 0.9,
          sound: 'toot',
          note: scale[i]!,
          says: i ? [] : ['Do. As in “do turn the tap off”.'],
        },
        () => {
          m.part(
            c[i]!,
            (t) => {
              rod(t, v(x, 0.4, -0.22), v(x, h, -0.22), 0.115, 12);
              drum(t, x, -0.22, h - 0.06, h + 0.03, 0.15, 14, 0.02);
              drum(t, x, -0.22, 0.5, 0.58, 0.145, 14, 0.02);
            },
            shiny,
          );
          // A mouth, singing.
          m.part('ink', (t) => egg(t, x, h - 0.46, -0.33, 0.045, 0.07, 0.02, 9, 5), {
            gloss: 0.6,
            casts: false,
          });
          eyes(m, h - 0.27, -0.332, 0.045, 0.018, x);
          m.move({ k: 'open', axis: [1, 0, 0], at: [x, h + 0.04, -0.1], by: 0.95 }, () =>
            m.part(
              'brass',
              (t) => {
                drum(t, x, -0.22, h + 0.03, h + 0.075, 0.145, 14, 0.015);
                ball(t, x, h + 0.1, -0.22, 0.035, 1, 7, 4);
              },
              shiny,
            ),
          );
          m.move({ k: 'flicker', at: [x, h + 0.12, -0.25], by: 0.1, rate: 1.1, rise: 0.5 }, () =>
            m.part('snow', (t) => ball(t, x, h + 0.15, -0.25, 0.13, 1, 8, 5), { clear: true, casts: false }),
          );
        },
      );
    }
    m.place([0.4, 0, -1], 'work', 'work', 180);
  },
});

/** A stand with the music on it, and a wooden spoon for a baton. */
export const stand = piece({
  id: 'in_pump_stand',
  name: 'Conductor’s stand',
  shelf: 'civic',
  zero: 'middle',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(o.skin, (t) => drum(t, 0, -0.65, 0, 0.14, 0.42, 20, 0.03), half);
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, 1, 0), 0.022, 6);
        around(3, 0.22, (x, z) => rod(t, v(0, 0.14, 0), v(x, 0, z), 0.018, 5), 0.5);
      },
      shiny,
    );
    m.at({ at: [0, 1, 0], deg: 180, lean: -28 }, () => {
      m.part('walnut', (t) => bx(t, 0, 0, 0, 0.56, 0.38, 0.03, 0.01), half);
      m.part(
        'paper',
        (t) => {
          for (const s of [-1, 1]) bx(t, s * 0.125, 0.02, -0.022, 0.24, 0.31, 0.012, 0.004);
        },
        flat,
      );
      m.toy(
        {
          name: 'music',
          kind: 'once',
          secs: 2,
          sound: 'swish',
          says: ['“Drip, drip, drop, for seven pipes and a duck.”'],
        },
        () => {
          m.part(
            'navy',
            (t) => {
              for (const s of [-1, 1]) {
                for (let i = 0; i < 4; i++)
                  soft(
                    t,
                    s * 0.125 - 0.1,
                    s * 0.125 + 0.1,
                    0.07 + i * 0.065,
                    0.076 + i * 0.065,
                    -0.031,
                    -0.029,
                    0.001,
                  );
                for (let i = 0; i < 3; i++)
                  plate(
                    t,
                    s * 0.125 - 0.06 + i * 0.06,
                    0.09 + ((i * 2 + (s > 0 ? 1 : 0)) % 4) * 0.055,
                    -0.03,
                    0.018,
                    0.006,
                    8,
                  );
              }
            },
            flat,
          );
        },
      );
      m.part(
        'birch',
        (t) => {
          rod(t, v(-0.2, -0.01, -0.06), v(0.12, 0.0, -0.07), 0.013, 5);
          egg(t, 0.17, 0.0, -0.07, 0.06, 0.035, 0.025, 8, 4);
        },
        half,
      );
    });
    m.step(-0.36, 0.36, -1.0, -0.3, 0.14);
    m.place([0, 0.14, -0.65], 'work', 'work', 180);
  },
});

/** A goldfish on his way home, by glass pipe, with his case packed. */
export const home = piece({
  id: 'in_pump_home',
  name: 'Goldfish, going home',
  shelf: 'civic',
  zero: 'back',
  solid: 'own',
  params: { w: size('How far', 7.6, 3, 11, 0.1), y: size('How high', 3, 2, 3.6, 0.1) },
  build(o, m) {
    const [w, y, z] = [o.w, o.y, -0.24];
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * (w / 2 - 0.05), y, z), v(s * (w / 2 + 0.06), y, z), 0.27, 14);
        }
        for (let i = 1; i < 4; i++) {
          const x = -w / 2 + (i * w) / 4;
          pipe(
            t,
            Array.from({ length: 13 }, (_, k) =>
              v(x, y + cos((k / 12) * TAU) * 0.225, z + sin((k / 12) * TAU) * 0.225),
            ),
            0.03,
            5,
          );
          rod(t, v(x, y, 0), v(x, y, -0.03), 0.09, 8);
        }
      },
      half,
    );
    m.toy(
      {
        name: 'goldfish',
        kind: 'once',
        secs: 4,
        sound: 'splash',
        then: [['bubbles', 0.6]],
        says: [
          'Rush hour. No pushing. NO PUSHING.',
          'He gets the 5:15 every night.',
          'Two rooms and a castle. He walks the last bit.',
          'He’s forgotten his umbrella. He’ll be fine.',
        ],
      },
      () => {
        // Everybody goes home at once: seven in a pipe made for one.
        for (let i = 0; i < 7; i++)
          m.passes(
            [-(w - 0.6), 0, 0],
            () =>
              m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.3, phase: i * 0.27 }, () =>
                m.at({ at: [w / 2 - 0.3, y - 0.05, z], deg: 90, scale: 1.75 }, () => {
                  m.part(
                    ['tomato', 'sunflower', 'flamingo', 'marigold', 'teal', 'plum', 'snow'][i]!,
                    (t) => {
                      egg(t, 0, 0, 0, 0.07, 0.09, 0.14, 8, 5);
                      soft(t, -0.012, 0.012, -0.08, 0.09, 0.12, 0.24, 0.012);
                    },
                    { gloss: 0.6, glow: 0.2 },
                  );
                  eyes(m, 0.03, -0.09, 0.05, 0.022);
                }),
              ),
            { after: 0.1 + i * 0.27, lasts: 1.9 },
          );
        for (const [ph, who] of [
          [0, 0],
          [0.42, 1],
          [0.7, 2],
        ] as const)
          m.move(
            { k: 'ride', way: [-(w - 0.5), 0, 0], every: 16, phase: ph },
            () =>
              m.move(
                { k: 'bob', way: [0, 0.05, 0], every: 0.9, phase: ph },
                () =>
                  m.at({ at: [w / 2 - 0.3, y - 0.04, z], deg: 90, scale: 1.35 }, () => {
                    const c = ['marigold', 'tomato', 'marigold'][who]!;
                    const k = who === 2 ? 0.6 : 1;
                    m.part(
                      c,
                      (t) => {
                        egg(t, 0, 0, 0, 0.07 * k, 0.09 * k, 0.14 * k, 10, 6);
                        soft(t, -0.012, 0.012, -0.08 * k, 0.09 * k, 0.12 * k, 0.24 * k, 0.012);
                        soft(t, -0.01, 0.01, 0.06 * k, 0.13 * k, -0.04, 0.07, 0.01);
                      },
                      shiny,
                    );
                    eyes(m, 0.025, -0.095 * k, 0.05 * k, 0.016);
                    if (who === 0) {
                      // A bowler, and a small brown case.
                      m.part(
                        'ink',
                        (t) =>
                          lathe(
                            t,
                            [p(0.075, 0.075), p(0.05, 0.08), p(0.045, 0.125), p(0, 0.14)],
                            11,
                            0,
                            -0.03,
                          ),
                        half,
                      );
                      m.part('walnut', (t) => bx(t, 0.095, -0.1, 0, 0.035, 0.085, 0.12, 0.012), half);
                    }
                  }),
                false,
              ),
            false,
          );
      },
    );
    m.part('pool', (t) => rod(t, v(-w / 2 + 0.06, y, z), v(w / 2 - 0.06, y, z), 0.2, 14), {
      clear: true,
      gloss: 1,
      casts: false,
    });
    m.solid(-w / 2, w / 2, -0.4, 0, y + 0.2, y - 0.2);
    // Under it: his front door.
  },
});

/** How much water there is, in ducks. */
export const level = piece({
  id: 'in_pump_level',
  name: 'Water level, in ducks',
  shelf: 'civic',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.3, 1.4, 3, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'brass',
      (t) => {
        drum(t, 0, 0, 0, 0.2, 0.36, 20, 0.03);
        drum(t, 0, 0, h, h + 0.12, 0.34, 20, 0.04);
        ball(t, 0, h + 0.18, 0, 0.09, 1, 9, 5);
        around(3, 0.31, (x, z) => rod(t, v(x, 0.15, z), v(x, h, z), 0.025, 6), 0.5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'water level',
        kind: 'once',
        secs: 3.4,
        sound: 'glug',
        says: [
          'Three ducks. Four’s a flood. Five’s a party. It’s a party.',
          'We used to do it in metres. The ducks are happier.',
        ],
      },
      () => {
        // Five: out of the top, one after another.
        m.far(() => {
          for (let i = 0; i < 5; i++)
            m.passes(
              [[-0.9, 0.7, -0.5, 1, 0.1][i]!, -h + 0.1, [-0.7, -0.8, -1.2, -0.3, -1.4][i]!],
              () => m.at({ at: [0, h + 0.15, 0], deg: i * 70, scale: 2.4 }, () => good(m, 'ducks', i)),
              { after: 0.7 + i * 0.3, lasts: 1.1, up: 1.1 },
            );
        });
        m.move({ k: 'open', way: [0, h * 0.42, 0], time: 0.6 }, () => {
          m.part('pool', (t) => drum(t, 0, 0, -0.35, h * 0.38, 0.255, 18, 0), { gloss: 1, glow: 0.1 });
          for (let i = 0; i < 3; i++)
            m.move(
              { k: 'bob', way: [0, 0.04, 0], every: 1.3, phase: i * 0.3 },
              () =>
                m.at(
                  { at: [0, h * 0.38 - 0.02 + i * 0.3, 0], deg: [20, -35, 5][i]!, scale: 2 - i * 0.2 },
                  () => good(m, 'ducks', i),
                ),
              false,
            );
        });
      },
    );
    m.part('ice', (t) => lathe(t, [p(0.29, 0.18), p(0.29, h)], 18), { clear: true, gloss: 1 });
    m.part(
      'ink',
      (t) => {
        for (let i = 1; i < 7; i++)
          soft(
            t,
            -0.1,
            i % 2 ? 0.0 : 0.08,
            0.2 + (i * (h - 0.3)) / 7,
            0.225 + (i * (h - 0.3)) / 7,
            -0.31,
            -0.295,
            0.004,
          );
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'pump',
  name: 'Giant garden tap',
  w: 9,
  d: 6.4,
  h: 3.7,
  floor: 'tiles',
  paper: 'tiles',
  paint: {
    floor: 'ivory',
    floor2: 'mist',
    wall: 'sky',
    wall2: 'verdigris',
    one: 'blue',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Tenors, you’re leaking again.',
    'Everything you’ve ever washed your face in came through here.',
    'If the duck’s at your knees, that’s normal. If it’s at your hat, ring me.',
    'Drip. Drip. Lovely. And again from the top.',
    'It’s not a puddle. It’s a rehearsal.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.3, h: 2.3, c: 'blue' },
    { kind: 'window', wall: 'front', along: 2.6, w: 1.5, h: 1.5, up: 1 },
    { kind: 'window', wall: 'left', along: 0.9, w: 1.4, h: 1.6, up: 1.1, top: 'arch' },
    { kind: 'window', wall: 'left', along: -1.3, w: 1.4, h: 1.6, up: 1.1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_pump_tap', wall: ['back', -1.75], o: { h: 2.35, r: 1.05 } },
    { p: 'in_pump_organ', wall: ['back', 1.95], o: { n: 7, apart: 0.4 } },
    { p: 'in_pump_home', wall: ['back', 0], o: { w: 8.6, y: 3.2 } },
    { p: 'in_pump_stand', at: [-1.7, 0, 0.6], deg: 6 },
    { p: 'in_pump_level', at: [-3.95, 0, 0.9], o: { h: 1.9 } },
    // Off duty.
    { p: 'in_parasol', at: [3.5, 0, -0.35], o: { h: 2, r: 1, skin: 'two' } },
    { p: 'in_armchair', at: [2.7, 0, -1.2], deg: 28, o: { skin: 'three', pillow: 'snow' } },
    { p: 'in_pond', at: [0.75, 0, -1.55], o: { w: 1.7, d: 1.1, who: 'boat', edge: 'verdigris' } },
    { p: 'in_pegs', wall: ['left', -0.2, 1.5], o: { n: 2, of: 'coats', boots: true, skin: 'larch' } },
    { p: 'in_giant', at: [-3.9, 0, -1.7], deg: -30, o: { of: 'ducks', s: 6 } },
    { p: 'in_pendant', at: [0.3, 0, 0.6], o: { skin: 'one', drop: 0.6, power: 1.4 } },
    { p: 'in_pendant', at: [-3.7, 0, -0.6], o: { skin: 'one', drop: 0.5, power: 1.4 } },
    { p: 'in_doormat', at: [-0.6, 0, -2.75], o: { w: 1.2 } },
  ],
};
export default room;
