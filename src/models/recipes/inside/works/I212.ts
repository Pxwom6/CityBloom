import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { boots } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  flat,
  lit,
  TAU,
  SIDES,
  egg,
  plate,
  appears,
  around,
  splat,
  eyes,
  facing2,
} from './_works-three';

/** The bubble-gum works: you are in the globe with the gumballs, and the tester has just been given a new one. */

const GUMS = ['flamingo', 'pool', 'sunflower', 'mintice', 'plum', 'tomato', 'leaf', 'marigold'];
const matted = { gloss: 0.25 };

/** Gumballs piled up along the curve of the wall, as big as armchairs. */
export const heap = piece({
  id: 'in_i212_heap',
  name: 'Heap of gumballs',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('How many', 9, 3, 16),
    w: size('Along', 4, 1.5, 7, 0.1),
    r: size('How big', 0.46, 0.2, 0.8, 0.02),
    seed: count('Which', 0, 0, 9),
  },
  build(o, m) {
    const low = Math.ceil(o.n * 0.62);
    const at: [V3, number][] = [];
    for (let i = 0; i < o.n; i++) {
      const up = i >= low;
      const k = up ? (i - low + 0.5) / (o.n - low) : (i + 0.5) / low;
      const r = o.r * (0.86 + speck(i, o.seed) * 0.3);
      at.push([
        v(
          (0.5 - k) * o.w * (up ? 0.74 : 1),
          up ? o.r * 1.75 : r,
          (up ? 0.1 : speck(i, 3) * 0.3) + (up ? 0 : -0.12),
        ),
        r,
      ]);
    }
    at.forEach(([[x, y, z], r], i) => {
      const c = GUMS[(i * 3 + o.seed) % GUMS.length]!;
      const make = () => m.part(c, (t) => ball(t, x, y, z, r, 1, 14, 8), shiny);
      if (i % 4 === 1)
        m.toy(
          {
            name: 'gumball',
            kind: 'once',
            secs: 0.9,
            sound: 'boing',
            note: i,
            says: [
              'Boing.',
              'Strawberry, or possibly red.',
              'Not that one. That one’s holding the others up.',
            ],
          },
          () => m.move({ k: 'bob', way: [0, 0.24, 0], every: 0.45 }, make),
        );
      else make();
      if (i < low) m.solidRound(x, z, r * 0.85, y * 2);
    });
  },
});

/** The tester: a hippopotamus, because it takes a big mouth. One bubble, up to the ceiling. */
export const tester = piece({
  id: 'in_i212_tester',
  name: 'The bubble tester',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    s: size('How big', 1.25, 0.7, 1.8, 0.05),
    skin: skin('periwinkle'),
    gum: skin('flamingo', 'The gum'),
  },
  build(o, m) {
    const c = o.skin;
    m.part('two', (t) => drum(t, 0, 0, 0, 0.16, 1.1 * o.s, 28, 0.04), matted);
    m.part(
      'snow',
      (t) =>
        lathe(t, [p(1.1 * o.s + 0.004, 0.05), p(1.1 * o.s + 0.012, 0.08), p(1.1 * o.s + 0.004, 0.11)], 28),
      flat,
    );
    m.solidRound(0, 0, 1.02 * o.s, 1.6);
    m.at({ at: [0, 0.15, 0.1], scale: o.s }, () => {
      m.toy(
        {
          name: 'bubble tester',
          kind: 'once',
          secs: 3,
          sound: 'pop',
          says: [
            'Pffffffff… bang.',
            'Eleven out of ten. It’s in my eyebrows.',
            'One more, to be fair to it.',
            'She says it needs more pink.',
          ],
        },
        () => {
          m.part(
            c,
            (t) => {
              egg(t, 0, 0.52, 0.12, 0.56, 0.56, 0.5, 14, 9);
              egg(t, 0, 1.24, -0.08, 0.36, 0.33, 0.36, 13, 8);
              egg(t, 0, 1.12, -0.42, 0.37, 0.25, 0.27, 13, 8);
              for (const s of SIDES) {
                pipe(t, [v(s * 0.3, 0.2, -0.2), v(s * 0.44, 0.17, -0.62)], [0.22, 0.2], 9);
                ball(t, s * 0.45, 0.19, -0.66, 0.21, 1.05, 10, 6);
                pipe(
                  t,
                  bend([s * 0.44, 0.78, -0.08], [s * 0.72, 0.5, -0.2], [s * 0.46, 0.52, -0.52], 4),
                  [0.13, 0.12, 0.11, 0.12],
                  8,
                );
                ball(t, s * 0.3, 1.55, 0.02, 0.1, 1, 8, 5);
                ball(t, s * 0.15, 1.33, -0.6, 0.075, 0.8, 8, 5);
              }
            },
            matted,
          );
          m.part(`${c}+`, (t) => egg(t, 0, 0.5, -0.14, 0.4, 0.42, 0.34, 12, 7), matted);
          m.part(
            'icing',
            (t) => {
              for (const s of SIDES) {
                ball(t, s * 0.3, 1.56, -0.045, 0.065, 1, 7, 4);
                board(t, round(9, 0.09, s * 0.45, 0.2), -0.88, 0.02);
              }
            },
            flat,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.15, 1.36, -0.66, 0.026, 0.8, 6, 4);
            },
            shiny,
          );
          eyes(m, 0, 1.5, -0.31, 0.17, 0.115, c);
          m.part('wine', (t) => ball(t, 0, 1.06, -0.66, 0.1, 0.7, 9, 5), flat);
          // The gum: a little always, and then a great deal of it.
          m.part(o.gum, (t) => ball(t, 0, 1.06, -0.72, 0.09, 0.9, 9, 6), shiny);
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.06, -0.7], by: 0.06, every: 0.9 }, () =>
            appears(m, [0, 1.06, -0.72], () => {
              m.part(
                o.gum,
                (t) => {
                  egg(t, 0, 1.95, -1.42, 0.98, 1.0, 0.98, 20, 12);
                  pipe(t, [v(0, 1.06, -0.7), v(0, 1.24, -0.86)], [0.08, 0.22], 9);
                },
                shiny,
              );
              m.part(
                'snow',
                (t) => {
                  egg(t, 0.36, 2.52, -2.08, 0.13, 0.17, 0.05, 8, 5);
                  egg(t, 0.55, 2.24, -2.16, 0.05, 0.07, 0.03, 6, 4);
                },
                lit,
              );
            }),
          );
        },
      );
      // From the time before: there is some on the hat.
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(0.17, 1.58), p(0.2, 1.8), p(0, 1.66)], 10, 0, 0.0);
        },
        shiny,
      );
      m.part(
        o.gum,
        (t) => {
          egg(t, 0.08, 1.82, -0.05, 0.16, 0.05, 0.12, 9, 5);
          pipe(t, [v(0.16, 1.82, -0.12), v(0.18, 1.7, -0.16)], [0.05, 0.03], 6);
        },
        shiny,
      );
    });
    m.place([-1.2 * o.s, 0, -1.0 * o.s], 'watch', 'stand', 140);
    m.place([1.25 * o.s, 0, -0.9 * o.s], 'work', 'work', -140);
  },
});

/** Shoes that stayed, from the day the floor was wet. */
export const stuck = piece({
  id: 'in_i212_stuck',
  name: 'Shoes that stayed here',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { w: size('How big a puddle', 1.3, 0.6, 2.2, 0.05), gum: skin('flamingo', 'The gum') },
  build(o, m) {
    m.part(
      o.gum,
      (t) => {
        splat(t, 0, 0.014, 0, o.w, 2, 40);
        splat(t, o.w * 0.95, 0.03, 0.35, o.w * 0.3, 5, 20);
      },
      { ...flat, gloss: 1 },
    );
    m.part(`${o.gum}+`, (t) => splat(t, 0.12, 0.034, 0.1, o.w * 0.62, 3, 30), { ...flat, gloss: 1 });
    const pairs: [number, number, number, string, string][] = [
      [-0.5, -0.1, 30, 'navy', 'snow'],
      [0.45, 0.35, -40, 'tomato', 'snow'],
      [0.35, -0.55, 170, 'sunflower', 'walnut'],
    ];
    pairs.forEach(([x, z, deg, c, sole], i) =>
      m.at({ at: [x * o.w, 0.03, z * o.w], deg, scale: 1.35 }, () => {
        const strings = (k: number) =>
          m.part(
            o.gum,
            (t) => {
              for (const s of SIDES)
                for (const q of [-0.1, 0.05])
                  pipe(
                    t,
                    [v(s * 0.06, 0.03, q), v(s * 0.06, -k * 0.5, q), v(s * 0.06, -k, q)],
                    [0.035, 0.012, 0.035],
                    5,
                  );
            },
            shiny,
          );
        m.toy(
          {
            name: ['somebody’s shoes', 'somebody else’s shoes', 'wellingtons'][i]!,
            kind: 'once',
            secs: 1.5,
            sound: 'boing',
            note: i * 3,
            says: [
              'Stretch… and no.',
              'He went home in his socks. That was in spring.',
              'Still warm. That’s the gum.',
            ],
          },
          () =>
            m.move({ k: 'bob', way: [0, 0.32, 0], every: 0.75 }, () => {
              if (i === 2) boots(m, 0, 0, c, sole);
              else {
                m.part(
                  c,
                  (t) => {
                    for (const s of SIDES) {
                      soft(t, s * 0.08 - 0.05, s * 0.08 + 0.05, 0.02, 0.09, -0.15, 0.09, 0.03);
                      soft(t, s * 0.08 - 0.05, s * 0.08 + 0.05, 0.06, 0.15, -0.02, 0.09, 0.03);
                    }
                  },
                  satin,
                );
                m.part(sole, (t) => {
                  for (const s of SIDES) {
                    soft(t, s * 0.08 - 0.055, s * 0.08 + 0.055, 0, 0.03, -0.155, 0.095, 0.01);
                    for (const q of [-0.09, -0.05])
                      box(t, s * 0.08 - 0.03, s * 0.08 + 0.03, 0.088, 0.1, q - 0.008, q + 0.008);
                  }
                });
              }
              strings(0.36);
            }),
        );
      }),
    );
  },
});

/** The way down: a rail in a spiral round a post, and gumballs that never get to the end of it. */
export const spiral = piece({
  id: 'in_i212_spiral',
  name: 'Gumball spiral',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 3.1, 1.6, 4, 0.1),
    r: size('How wide', 0.72, 0.4, 1.2, 0.02),
    turns: count('Turns', 3, 1, 5),
    skin: skin('tomato'),
  },
  build(o, m) {
    const { h, r, turns } = o;
    const [top, low] = [h - 0.35, 0.55];
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.4, r * 1.15, 22, 0.05, r * 0.95);
        pipe(t, [v(0, 0.3, 0), v(0, h, 0)], 0.09, 10);
      },
      shiny,
    );
    m.part('snow', (t) => ball(t, 0, h, 0, 0.17, 1, 11, 7), shiny);
    m.part('sunflower', (t) => lathe(t, [p(r * 1.13, 0.1), p(r * 1.16, 0.15), p(r * 1.12, 0.2)], 22), shiny);
    const N = turns * 16;
    const at = (k: number, out: number, up: number): V3 => {
      const a = k * turns * TAU;
      return v(cos(a) * out, top - k * (top - low) + up, -sin(a) * out);
    };
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < N; i++) {
          const [a, b] = [i / N, (i + 1) / N];
          const q = [at(a, r - 0.17, 0.05), at(a, r, 0), at(a, r + 0.17, 0.05)];
          const w = [at(b, r - 0.17, 0.05), at(b, r, 0), at(b, r + 0.17, 0.05)];
          for (const k of [0, 1]) facing2(t, [q[k]!, q[k + 1]!, w[k + 1]!, w[k]!]);
        }
        for (let i = 0; i < turns * 2; i++)
          pipe(t, [at((i + 0.5) / (turns * 2), 0.05, -0.02), at((i + 0.5) / (turns * 2), r, -0.03)], 0.02, 5);
      },
      { ...shiny, crease: 70 },
    );
    m.toy(
      {
        name: 'gumball spiral',
        on: true,
        sound: 'pinball',
        says: ['Round and round and round and yum.', 'The blue one has overtaken twice.'],
      },
      () => {
        const n = 7;
        const every = 9;
        for (let i = 0; i < n; i++)
          m.move({ k: 'ride', way: [0, low - top, 0], every, phase: i / n }, () =>
            // (Turned as far round as it is down, so that it keeps to the rail.)
            m.at({ deg: ((i / n) * turns * 360) % 360 }, () =>
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: turns / every }, () =>
                m.part(GUMS[i % GUMS.length]!, (t) => ball(t, r, top + 0.17, 0, 0.15, 1, 11, 7), shiny),
              ),
            ),
          );
      },
    );
  },
});

/** The handle of the machine we are in: a turn, a clonk, and one rolls out of the flap. */
export const handle = piece({
  id: 'in_i212_handle',
  name: 'The big handle',
  shelf: 'show',
  zero: 'back',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05), skin: skin('tomato') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(o.skin, (t) => soft(t, -0.95, 0.95, 0, 2.5, -0.34, 0, 0.12, true), shiny);
      m.part(
        'chrome',
        (t) => {
          plate(t, 0, 1.72, -0.34, 0.6, 0.05, 26);
          soft(t, -0.42, 0.42, 0.18, 0.84, -0.38, -0.3, 0.05);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          soft(t, -0.33, 0.33, 0.24, 0.76, -0.395, -0.33, 0.04);
          soft(t, 0.32, 0.4, 1.68, 1.9, -0.41, -0.38, 0.01);
        },
        shiny,
      );
      m.toy(
        {
          name: 'big handle',
          kind: 'once',
          secs: 2.4,
          sound: 'clunk',
          says: [
            'Clonk. Mind your toes.',
            'It takes a penny. It has only ever been given buttons.',
            'Purple! You wanted purple, didn’t you?',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 1.72, -0.4], rate: 1 / 2.4 }, () => {
            m.part(
              'sunflower',
              (t) => {
                soft(t, -0.52, 0.52, 1.6, 1.84, -0.56, -0.42, 0.06);
                plate(t, 0, 1.72, -0.44, 0.24, 0.16, 16);
              },
              shiny,
            );
          });
          appears(m, [0, 0.3, -0.5], () =>
            m.move({ k: 'ride', way: [0.1, -0.02, -1.5], every: 2.5, phase: 0.02 }, () =>
              m.at({ at: [0, 0.27, -0.42] }, () =>
                m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0, 0], rate: -0.9 }, () => {
                  m.part('plum', (t) => ball(t, 0, 0, 0, 0.27, 1, 14, 9), shiny);
                  m.part(
                    'snow',
                    (t) => {
                      ball(t, 0.12, 0.19, 0.08, 0.075, 1, 6, 4);
                      ball(t, -0.1, -0.2, 0.08, 0.075, 1, 6, 4);
                    },
                    shiny,
                  );
                }),
              ),
            ),
          );
        },
      );
    });
    m.solid(-0.95 * o.s, 0.95 * o.s, -0.4 * o.s, 0, 2.4);
    m.place([-0.75 * o.s, 0, -1.0], 'work', 'work', 170);
  },
});

/** Stools that are gumballs, lamps that are gumballs. */
export const seat = piece({
  id: 'in_i212_seat',
  name: 'A gumball to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('pool'), r: size('How big', 0.32, 0.2, 0.6, 0.02) },
  build(o, m) {
    m.part(o.skin, (t) => ball(t, 0, o.r * 0.82, 0, o.r, 0.86, 14, 8), shiny);
    m.part(
      'snow',
      (t) => egg(t, o.r * 0.35, o.r * 1.4, -o.r * 0.55, o.r * 0.13, o.r * 0.1, o.r * 0.05, 7, 4),
      flat,
    );
    m.place([0, 0.52, 0], 'rest', 'sit', 0);
  },
});
export const lights = piece({
  id: 'in_i212_lights',
  name: 'Gumball lamps',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    n: count('How many', 7, 3, 12),
    r: size('Round', 2.6, 1, 4, 0.1),
    drop: size('How far down', 0.5, 0.2, 2, 0.05),
    power: size('How bright', 1.1, 0.3, 2.5, 0.1),
  },
  build(o, m) {
    m.toy({ name: 'gumball lamps', sound: 'click', dusk: true, says: ['Lights on. Do not chew.'] }, () => {
      // (Along the back only: in front they would hang before whatever is being looked at.)
      m.part(
        'chrome',
        (t) => {
          const way: V3[] = [];
          for (let i = 0; i <= 18; i++) {
            const a = -0.25 + (i / 18) * 3.64;
            way.push(v(cos(a) * o.r, -o.drop + 0.24, sin(a) * o.r));
          }
          pipe(t, way, 0.025, 5);
        },
        shiny,
      );
      around(
        o.n,
        (a, b, i) => {
          const c = ['neonpink', 'neonblue', 'neonyellow', 'neongreen'][i % 4]!;
          m.part(c, (t) => ball(t, a * o.r, -o.drop, b * o.r, 0.2, 1, 12, 8), lit);
          if (i % 2 === 0) m.lamp([a * o.r * 0.8, -o.drop - 0.5, b * o.r * 0.7], 'bulb', o.power, 5);
        },
        -0.25,
        3.39,
      );
      m.lamp([0.6, -o.drop - 0.5, -2.2], 'bulb', o.power * 1.2, 5);
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I212',
  name: 'Bubble-gum works',
  w: 10.8,
  d: 8.8,
  h: 4,
  shape: 'round',
  floor: 'check',
  paper: 'half',
  paint: {
    wall: 'powder',
    wall2: 'tomato',
    trim: 'snow',
    floor: 'blush',
    floor2: 'ivory',
    two: 'teal',
    one: 'teal',
  },
  says: [
    'I had a beard when I started. Never stand near her on a Monday.',
    'It’s not spilt. It’s setting.',
    'Pink is not a flavour. It’s a promise.',
    'We lost a whole shift of shoes here.',
    'I can’t talk now, I’m chewing. It’s for work.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, c: 'leaf' },
    { kind: 'window', wall: 5, along: 0, w: 1.3, h: 1.3, up: 1.8, top: 'round', bars: 'none' },
    { kind: 'window', wall: 9, along: 0, w: 1.3, h: 1.3, up: 1.8, top: 'round', bars: 'none' },
    { kind: 'window', wall: 11, along: 0, w: 1.3, h: 1.3, up: 1.6, top: 'round', bars: 'none' },
    { kind: 'window', wall: 1, along: 0, w: 1.3, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 13, along: 0, w: 1.3, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i212_handle', wall: ['back', 0], o: { s: 1.1 } },
    { p: 'in_i212_heap', at: [2.95, 0, 2.75], deg: 38, o: { n: 9, w: 3.8, r: 0.5 } },
    { p: 'in_i212_heap', at: [-3.0, 0, 2.7], deg: -40, o: { n: 8, w: 3.4, r: 0.46, seed: 3 } },
    { p: 'in_i212_tester', at: [0.5, 0, 0.35], deg: -8, o: { s: 1.15 } },
    { p: 'in_i212_spiral', at: [3.95, 0, 0.1], o: { h: 3.3 } },
    { p: 'in_i212_stuck', at: [-2.6, 0, -1.35], o: { w: 1.25 } },
    { p: 'in_i212_seat', at: [2.7, 0, -2.1], o: { skin: 'sunflower' } },
    { p: 'in_i212_seat', at: [3.5, 0, -1.6], o: { skin: 'leaf' } },
    { p: 'in_i212_seat', at: [-4.35, 0, 0.35], deg: -60, o: { skin: 'plum' } },
    { p: 'in_i212_lights', at: [0, 0, 0.1], o: { n: 7, r: 3.4, drop: 0.45, power: 1.3 } },
    { p: 'in_doormat', at: [0, 0, -4.0], o: { w: 1.4 } },
  ],
};
export default room;
