import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';
import { around, bx, disc, half, lit, mouse, ring, rod, shiny, TAU } from './_town';

/**
 * Inside the 8:14 (docs/plans/the-dig.md). It hasn't got anywhere to go, so the street goes past instead: it is painted on
 * a cloth, and two mice wind it. It has never been later than 8:13. It takes two to change that: one rings, one drives.
 */

const matt = { gloss: 0 };

/** A mat to stand on: whoever steps on it does what is over it. */
function mat(m: RoomMaker, x: number, z: number): void {
  m.part('tomato', (t) => disc(t, x, 0.02, z, 0.33, 20), { crease: 0, casts: false, pad: true });
  m.part('snow', (t) => ring(t, x, 0.026, z, 0.25, 0.29, 20), { crease: 0, casts: false });
}

/** A flat patch that looks at whoever comes in. */
const facingYou = (t: Tris, x0: number, x1: number, y0: number, y1: number, z: number): void =>
  facing(t, [v(x0, y0, z), v(x1, y0, z), v(x1, y1, z), v(x0, y1, z)], [0, 0, -1]);

/** Figures of three by five, on a board that looks at −z: `at` is the middle of them, `h` high. */
const FIGURES: Readonly<Record<string, readonly (readonly [number, number, number, number])[]>> = {
  '8': [[0, 0, 1, 5], [2, 0, 3, 5], [1, 0, 2, 1], [1, 2, 2, 3], [1, 4, 2, 5]],
  ':': [[1, 1, 2, 2], [1, 3, 2, 4]],
  '1': [[1, 0, 2, 5], [0, 3, 1, 4]],
  '3': [[2, 0, 3, 5], [0, 0, 2, 1], [0, 2, 2, 3], [0, 4, 2, 5]],
  '4': [[2, 0, 3, 5], [0, 2, 2, 3], [0, 3, 1, 5]],
}; // prettier-ignore
function figures(t: Tris, text: string, y: number, z: number, h: number): void {
  const u = h / 5;
  const wide = (c: string) => (c === ':' ? 2.6 : 4) * u;
  let x = ([...text].reduce((n, c) => n + wide(c), 0) - u) / 2;
  for (const c of text) {
    const from = c === ':' ? x + u * 0.7 : x;
    for (const [a, b, c1, d] of FIGURES[c]!)
      facingYou(t, from - c1 * u, from - a * u, y + (b - 2.5) * u, y + (d - 2.5) * u, z);
    x -= wide(c);
  }
}

/** So long the street goes past for, once somebody has rung (s); and how far apart the things on the cloth are (m). */
const RIDE = 9;
const CARDS = 9;
const APART = 1.42;

/** What the street has on it: each a flat thing, its foot at y 0, cut out and stood on the cloth. */
const SCENES: readonly ((m: RoomMaker) => void)[] = [
  (m) => house(m, 'tomato', 'cocoa', 1.35),
  (m) => tree(m, 1),
  (m) => house(m, 'sunflower', 'navy', 1.6),
  (m) => cow(m),
  (m) => house(m, 'teal', 'umber', 1.2),
  (m) => tree(m, 1.3),
  // (They only had so many: it is that house again, and the same cat in the window.)
  (m) => house(m, 'tomato', 'cocoa', 1.35),
  (m) => stop(m),
  (m) => house(m, 'lilac', 'plum', 1.5),
];
const flat = { gloss: 0, casts: false };

function house(m: RoomMaker, wall: string, roof: string, h: number): void {
  m.part(wall, (t) => bx(t, 0, 0, 0, 1.15, h * 0.7, 0.05, 0.01), flat);
  m.part(roof, (t) => {
    facing(t, [v(-0.68, h * 0.66, -0.035), v(0.68, h * 0.66, -0.035), v(0, h * 1.14, -0.035)], [0, 0, -1]);
    bx(t, 0.35, h * 0.8, 0.02, 0.14, h * 0.34, 0.04, 0.01);
  }, flat); // prettier-ignore
  m.part('butter', (t) => {
    for (const x of [-0.3, 0.3]) facingYou(t, x - 0.15, x + 0.15, h * 0.34, h * 0.56, -0.04);
  }, flat); // prettier-ignore
  m.part('snow', (t) => facingYou(t, -0.11, 0.11, 0, h * 0.32, -0.04), flat);
  if (wall === 'tomato') m.part('ink', (t) => ball(t, 0.3, h * 0.39, -0.05, 0.07, 1.2, 7, 4), flat);
}
function tree(m: RoomMaker, k: number): void {
  m.part('cocoa', (t) => bx(t, 0, 0, 0, 0.12, 0.6 * k, 0.05, 0.01), flat);
  m.part('leaf', (t) => {
    ball(t, 0, 0.95 * k, 0, 0.42 * k, 1.1, 10, 6);
    ball(t, 0.28 * k, 0.75 * k, 0, 0.26 * k, 1, 9, 5);
  }, flat); // prettier-ignore
}
function cow(m: RoomMaker): void {
  m.part('snow', (t) => {
    bx(t, 0, 0.34, 0, 0.8, 0.42, 0.06, 0.03);
    bx(t, 0.5, 0.56, -0.01, 0.28, 0.24, 0.06, 0.03);
    for (const x of [-0.3, -0.16, 0.16, 0.3]) bx(t, x, 0, 0, 0.08, 0.36, 0.05, 0.01);
  }, flat); // prettier-ignore
  m.part('ink', (t) => {
    ball(t, -0.12, 0.58, -0.03, 0.12, 0.8, 8, 4);
    ball(t, 0.2, 0.48, -0.03, 0.08, 1, 8, 4);
    ball(t, 0.52, 0.71, -0.045, 0.022, 1, 6, 4);
  }, flat); // prettier-ignore
  m.part('salmon', (t) => bx(t, 0.62, 0.55, -0.02, 0.1, 0.13, 0.07, 0.02), flat);
}
/** The stop they set out from, once more. */
function stop(m: RoomMaker): void {
  m.part('leaf-', (t) => bx(t, 0, 0, 0, 0.06, 1.5, 0.05, 0.01), flat);
  m.part('snow', (t) => bx(t, 0, 1.1, 0, 0.62, 0.32, 0.05, 0.02), flat);
  m.part('ink', (t) => figures(t, '8:14', 1.26, -0.04, 0.16), flat);
}

/** The side of a tram with its windows, the street on its cloth behind them, a mouse in a wheel at either end, and the cord. */
export const saloon = piece({
  id: 'in_digtram_saloon',
  name: 'The 8:14, from the inside',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { green: skin('pine'), cream: skin('ivory') },
  build(o, m) {
    const [half_, z] = [5.4, 0];
    m.solid(-7, 7, z - 0.1, z + 1.4, 3.2);
    m.part(o.green, (t) => {
      soft(t, -half_, half_, 0, 0.92, z - 0.06, z + 0.1, 0.03);
      for (const s of [-1, 1]) soft(t, s * 6.2 - 0.8, s * 6.2 + 0.8, 0, 3.05, z - 0.02, z + 0.1, 0.03);
    }, half); // prettier-ignore
    m.part(o.cream, (t) => {
      for (const x of [-5.4, -2.7, 0, 2.7, 5.4]) soft(t, x - 0.13, x + 0.13, 0.9, 2.6, z - 0.08, z + 0.1, 0.03);
      soft(t, -half_ - 0.13, half_ + 0.13, 2.5, 3.05, z - 0.06, z + 0.1, 0.03);
    }, half); // prettier-ignore
    m.part('oak', (t) => soft(t, -half_, half_, 0.9, 1.0, z - 0.14, z + 0.1, 0.03), half);
    m.part('sunflower', (t) => {
      for (const y of [0.18, 0.76, 2.94]) bx(t, 0, y, z - 0.065, half_ * 2, 0.035, 0.02, 0.005);
    }, shiny); // prettier-ignore

    // The cloth: sky, a hill or two, and the road.
    m.part('sky', (t) => bx(t, 0, 0.8, z + 1.25, 13.8, 2.3, 0.04, 0.01), flat);
    m.part('meadow', (t) => {
      for (const [x, r] of [[-3.6, 1.9], [0.6, 2.4], [4.4, 1.7]] as const) facing(t, round(20, r).map(([a, b]) => v(x + a, 0.75 + b * 0.42, z + 1.2)), [0, 0, -1]);
      bx(t, 0, 0.55, z + 0.95, 13.8, 0.52, 0.5, 0.02);
    }, flat); // prettier-ignore

    const cord = m.toy(
      {
        name: 'the bell cord',
        kind: 'once',
        secs: RIDE,
        sound: 'bell',
        note: 5,
        tread: true,
        then: [
          ['bell', 0.3, 5],
          ['squeak', 1.1, 5],
          ['belt', 1.4, 7],
          ['moo', 4.4],
          ['squeak', 6.4, 7],
          ['bell', 8.4, 5],
        ],
        says: [
          'Off we go! Well, off it goes.',
          'That house comes round a lot.',
          'Same stop. It’s a very short line.',
          'The mice get off at eight fourteen.',
        ],
      },
      () => {
        mat(m, 3.6, z - 1.15);
        m.move({ k: 'open', way: [0, -0.16, 0], time: 0.12 }, () => {
          m.part('biscuit', (t) => pipe(t, [v(3.6, 2.75, z - 0.75), v(3.6, 1.78, z - 0.75)], 0.018, 5), { casts: false }); // prettier-ignore
          m.part('tomato', (t) => {
            lathe(t, [p(0, 1.5), p(0.05, 1.52), p(0.075, 1.6), p(0.05, 1.74), p(0.02, 1.8), p(0, 1.8)], 10, 3.6, z - 0.75); // prettier-ignore
          }, shiny); // prettier-ignore
        });
        // The street sets off, round and round: from the driver's end to the other.
        for (let k = 0; k < CARDS; k++)
          m.far(() =>
            m.at({ at: [0, 0.98, z + 0.62 + (k % 2) * 0.12] }, () =>
              m.move({ k: 'ride', way: [CARDS * APART, 0, 0], every: RIDE, phase: k / CARDS }, () =>
                m.at({ at: [(-CARDS * APART) / 2, 0, 0] }, () => SCENES[k]!(m)),
              ),
            ),
          );
        // Two mice wind it, a wheel each.
        for (const s of [-1, 1]) wheel(m, s * 6.2, 0.62, z - 0.34);
      },
    );
    m.part('biscuit', (t) => pipe(t, [v(5.2, 2.76, z - 0.75), v(-5.2, 2.76, z - 0.75)], 0.018, 5), { casts: false }); // prettier-ignore
    m.part('sunflower', (t) => {
      for (const x of [-5.2, 0, 5.2]) pipe(t, [v(x, 2.76, z - 0.77), v(x, 2.86, z - 0.05)], 0.022, 5);
    }, shiny); // prettier-ignore

    // A lamp on every other post, in a frosted glass.
    for (const x of [-2.7, 2.7]) {
      m.part('sunflower', (t) => pipe(t, [v(x, 2.32, z - 0.08), v(x, 2.36, z - 0.24)], 0.025, 6), shiny);
      m.part('butter', (t) => lathe(t, [p(0, 2.1), p(0.09, 2.14), p(0.11, 2.26), p(0.05, 2.36), p(0, 2.36)], 12, x, z - 0.26), { glow: 0.8, casts: false }); // prettier-ignore
      m.lamp([x, 2.2, z - 0.6], 'butter', 0.9, 5);
    }

    // Who drives: a brass post with a crank on it, at the end that goes first.
    const [dx, dz] = [-4.9, z - 1.55];
    m.solidRound(dx, dz, 0.3, 1.2);
    m.part('gunmetal', (t) => {
      drum(t, dx, dz, 0, 0.08, 0.27, 16, 0.02);
      lathe(t, [p(0, 0.05), p(0.16, 0.05), p(0.11, 0.3), p(0.11, 0.82), p(0.2, 0.98), p(0, 0.98)], 14, dx, dz);
    }, half); // prettier-ignore
    m.part('sunflower', (t) => drum(t, dx, dz, 0.97, 1.06, 0.23, 18, 0.02), shiny);
    const drive = m.toy(
      {
        name: 'the driver’s handle',
        kind: 'once',
        secs: RIDE,
        sound: 'clunk',
        tread: true,
        then: [['tick', 0.2, -4], ['tick', 0.45, -2], ['hum', 0.8, 4]], // prettier-ignore
        says: [
          'It won’t go before somebody rings. Rules are rules.',
          'Forwards. It says so on the handle.',
          'Hold tight, please.',
        ],
      },
      () => {
        mat(m, dx, dz - 0.72);
        m.move({ k: 'open', axis: [0, 1, 0], at: [dx, 1.1, dz], by: 2.3, time: 0.5 }, () => {
          m.part('sunflower', (t) => {
            pipe(t, [v(dx, 1.04, dz), v(dx, 1.16, dz)], [0.05, 0.05], 9);
            pipe(t, [v(dx, 1.14, dz), v(dx + 0.3, 1.14, dz - 0.04)], [0.035, 0.03], 7);
          }, shiny); // prettier-ignore
          m.part('oak', (t) => pipe(t, [v(dx + 0.3, 1.12, dz - 0.04), v(dx + 0.3, 1.34, dz - 0.04)], [0.045, 0.05], 9), shiny); // prettier-ignore
        });
        m.cue({ after: 0.3 }, () => {
          m.part('butter', (t) => ball(t, dx - 0.12, 1.08, dz - 0.12, 0.035, 0.7, 8, 4), lit);
        });
      },
    );
    m.place([dx, 0, dz - 0.75], 'play', 'stand', 180);
    m.place([3.6, 0, z - 1.4], 'play', 'stand', 180);

    // When it goes. It has said so since 1911; for two of them it goes.
    m.part('ink', (t) => soft(t, -0.95, 0.95, 3.12, 3.72, z - 0.12, z + 0.06, 0.03), half);
    m.part('sunflower', (t) => {
      for (const y of [3.09, 3.7]) bx(t, 0, y, z - 0.03, 2, 0.05, 0.22, 0.015);
    }, shiny); // prettier-ignore
    m.part('snow', (t) => figures(t, '8:13', 3.42, z - 0.13, 0.4), flat);
    m.pair(cord, drive, {
      after: 0.8,
      then: [['ring', 0.8], ['cheer', 1.4], ['pop', 1.7, 2], ['pop', 1.95, 4], ['pop', 2.2, 7], ['pop', 2.45, 9]], // prettier-ignore
      says: ['It’s 8:14! It’s 8:14!', 'Right on time. For once.', 'A hundred and some years, and never a minute late again.'],
    }, () => {
      m.part('ink', (t) => bx(t, 0, 3.17, z - 0.16, 1.8, 0.5, 0.02, 0.005), flat);
      m.part('butter', (t) => figures(t, '8:14', 3.42, z - 0.18, 0.4), lit);
      // And every umbrella there is goes up.
      [-4.2, -2.6, 2.4, 4].forEach((x, k) => umbrella(m, x, 2.45 + (k % 2) * 0.12, z - 0.5, BROLLIES[k]!, 0.55));
      m.lamp([0, 2.9, z - 1.2], 'butter', 1.6, 7);
    }); // prettier-ignore
  },
});
const BROLLIES = ['tomato', 'sunflower', 'teal', 'plum'] as const;

/** An open umbrella, its handle down. */
function umbrella(m: RoomMaker, x: number, y: number, z: number, c: string, r: number): void {
  m.part(c, (t) => {
    lathe(t, [p(r, y), p(r * 0.82, y + r * 0.26), p(r * 0.42, y + r * 0.44), p(0, y + r * 0.5)], 8, x, z);
    lathe(t, [p(0, y + r * 0.46), p(r * 0.42, y + r * 0.4), p(r * 0.82, y + r * 0.22), p(r, y)], 8, x, z);
  }, matt); // prettier-ignore
  m.part('cocoa', (t) => pipe(t, [v(x, y + r * 0.6, z), v(x, y - r * 0.95, z)], 0.014, 5), { casts: false });
}

/** A mouse who takes this seriously, in a wheel. */
function wheel(m: RoomMaker, x: number, y: number, z: number): void {
  const r = 0.46;
  m.part('oak', (t) => {
    for (const s of [-1, 1]) pipe(t, [v(x, y, z + s * 0.2), v(x + 0.2 * s, 0.02, z + s * 0.24)], 0.025, 6);
  }, half); // prettier-ignore
  m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, z], rate: 0.9 }, () =>
    m.part('steel', (t) => {
      for (const s of [-1, 1])
        for (let k = 0; k < 14; k++) {
          const [a, b] = [(k / 14) * TAU, ((k + 1) / 14) * TAU];
          rod(t, v(x + cos(a) * r, y + sin(a) * r, z + s * 0.14), v(x + cos(b) * r, y + sin(b) * r, z + s * 0.14), 0.016, 5); // prettier-ignore
        }
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU;
        rod(t, v(x + cos(a) * r, y + sin(a) * r, z - 0.14), v(x + cos(a) * r, y + sin(a) * r, z + 0.14), 0.011, 4);
      }
    }, shiny),
  ); // prettier-ignore
  // (Their caps say they are on duty. They hop as they run.)
  m.at({ at: [x, y - r + 0.02, z], deg: 80, scale: 1.75 }, () =>
    m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.24 }, () => mouse(m, 'navy')),
  );
}

/** Two seats, one behind the other: slats, and a brass rail to hold on to. All of them face the same way, as the paper said. */
export const seats = piece({
  id: 'in_digtram_seats',
  name: 'Tram seats',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('oak') },
  build(o, m) {
    for (const x of [-1, 0.35]) {
      m.solid(x - 0.02, x + 0.52, -0.6, 0.6, 1);
      m.part(o.skin, (t) => {
        for (let k = 0; k < 4; k++) bx(t, x + 0.06 + k * 0.11, 0.44, 0, 0.09, 0.045, 1.2, 0.012);
        for (let k = 0; k < 3; k++) bx(t, x + 0.48, 0.58 + k * 0.15, 0, 0.045, 0.11, 1.2, 0.012);
      }, half); // prettier-ignore
      m.part('gunmetal', (t) => {
        for (const z of [-0.5, 0.5]) {
          bx(t, x + 0.22, 0, z, 0.36, 0.44, 0.05, 0.015);
          pipe(t, bend([x + 0.48, 0.44, z], [x + 0.5, 0.9, z], [x + 0.48, 1.04, z], 4), 0.022, 6);
        }
      }); // prettier-ignore
      m.part('sunflower', (t) => pipe(t, [v(x + 0.48, 1.04, -0.56), v(x + 0.48, 1.04, 0.56)], 0.022, 7), shiny); // prettier-ignore
      for (const z of [-0.3, 0.3]) m.place([x + 0.16, 0.48, z], 'rest', 'sit', 90);
    }
  },
});

/** His lunch, where he left it. There is a rota for it. */
export const lunch = piece({
  id: 'in_digtram_lunch',
  name: 'The driver’s lunch',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_, m) {
    m.solidRound(0, 0, 0.34, 1.1);
    m.part('ivory', (t) => {
      drum(t, 0, 0, 0, 0.1, 0.36, 20, 0.03);
      drum(t, 0, 0, 0.1, 0.86, 0.26, 20, 0.02);
      drum(t, 0, 0, 0.86, 0.94, 0.34, 20, 0.03);
    }, half); // prettier-ignore
    m.toy(
      {
        name: 'the driver’s lunch',
        kind: 'once',
        secs: 4.5,
        sound: 'pop',
        then: [['scratch', 0.6, 6], ['scratch', 1.1, 7], ['squeak', 1.8, 6]], // prettier-ignore
        says: [
          'Cheese. It’s a lot more cheese than it was.',
          'Please don’t eat the exhibit. It’s been eaten.',
          'He said he’d be back at quarter past.',
        ],
      },
      () => {
        // Bread, cheese, lettuce, bread; and out of the hole in the middle, whoever is on the rota.
        const slice = (t: Tris, y: number, h: number, w = 0.52) => {
          for (const s of [-1, 1]) soft(t, Math.min(s * 0.07, s * (w / 2)), Math.max(s * 0.07, s * (w / 2)), y, y + h, -0.18, 0.18, 0.02); // prettier-ignore
          soft(t, -0.08, 0.08, y, y + h, 0.07, 0.18, 0.02);
        };
        m.part('crust', (t) => (slice(t, 0.95, 0.075), slice(t, 1.105, 0.085)), matt);
        m.part('sunflower', (t) => slice(t, 1.025, 0.04, 0.55), half);
        m.part('leaf', (t) => slice(t, 1.065, 0.035, 0.6), matt);
        m.appear([0, 0.95, 0], () => {
          m.at({ at: [0, 0.98, -0.02], scale: 1.15 }, () => mouse(m));
          m.part('sunflower', (t) => bx(t, 0, 1.09, -0.14, 0.08, 0.05, 0.05, 0.012), half);
        }, { after: 0.2, lasts: 3.4 }); // prettier-ignore
      },
    );
    m.place([0, 0, -0.95], 'watch', 'stand', 180);
  },
});

/** Everything anybody ever left on it, in a tub. */
export const lost = piece({
  id: 'in_digtram_lost',
  name: 'Lost umbrellas',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('navy') },
  build(o, m) {
    m.solidRound(0, 0, 0.42, 1.2);
    m.part(o.skin, (t) => lathe(t, [p(0, 0), p(0.32, 0), p(0.4, 0.62), p(0.36, 0.62), p(0.3, 0.1), p(0, 0.1)], 18), half); // prettier-ignore
    m.part('sunflower', (t) => ring(t, 0, 0.625, 0, 0.35, 0.41, 24), shiny);
    // (Shut, handles up: ten are in it, and one of them is a walking stick that wants to go home.)
    const colours = ['tomato', 'teal', 'sunflower', 'plum', 'leaf', 'flamingo', 'blue', 'coral', 'mint'];
    around(9, 0.2, (x, z, a, i) => {
      if (i === 0) return;
      const [tx, tz] = [x * 1.75, z * 1.75];
      m.part(colours[i]!, (t) => pipe(t, [v(x, 0.14, z), v((x + tx) / 2, 0.62, (z + tz) / 2), v(tx, 0.98, tz)], [0.02, 0.06, 0.025], 7), matt); // prettier-ignore
      m.part('cocoa', (t) => pipe(t, bend([tx, 0.98, tz], [tx * 1.15, 1.32, tz * 1.15], [tx * 1.15 + cos(a + 1.6) * 0.13, 1.16, tz * 1.15 + sin(a + 1.6) * 0.13], 6), 0.018, 5)); // prettier-ignore
    });
    m.toy(
      {
        name: 'a lost umbrella',
        kind: 'once',
        secs: 4,
        sound: 'pop',
        then: [['swish', 0.2, 4]],
        says: ['That one’s mine!', 'Left on Tuesday the fourth, 1911. Still wet.', 'Two hundred and six. We’ve had rain.'], // prettier-ignore
      },
      () => {
        m.vanish([0.2, 0.6, 0], () => {
          m.part('tomato', (t) => pipe(t, [v(0.2, 0.14, 0), v(0.27, 0.62, 0), v(0.35, 1, 0)], [0.02, 0.065, 0.025], 8), matt); // prettier-ignore
          m.part('cocoa', (t) => pipe(t, bend([0.35, 0.98, 0], [0.4, 1.34, 0], [0.4, 1.18, 0.14], 6), 0.02, 6));
        }); // prettier-ignore
        m.appear([0.2, 0.7, -0.1], () => umbrella(m, 0.1, 1.75, -0.15, 'tomato', 0.72));
      },
    );
    m.place([0, 0, -1.05], 'watch', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'digtram',
  name: 'The 8:14',
  w: 14,
  d: 7.2,
  h: 4,
  shape: 'square',
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'biscuit',
    floor2: 'biscuit',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'snow',
    wood: 'oak',
    one: 'teal',
    two: 'poppy',
    three: 'sunflower',
  },
  says: [
    'Is this the 8:14?',
    'It’s been about to go all day.',
    'I’ve got a ticket from 1911. It’s still good.',
    'My mum said to be back by quarter past.',
    'That house looks like ours. So does that one.',
    'One rings, one drives. I don’t make the rules.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.5, glass: true, c: 'leaf' },
    { kind: 'window', wall: 'left', along: 0, w: 1.6, h: 1.3, up: 1.2 },
    { kind: 'window', wall: 'right', along: 0, w: 1.6, h: 1.3, up: 1.2 },
  ],
  pieces: [
    { p: 'in_digtram_saloon', at: [0, 0, 2.1] },
    { p: 'in_digtram_seats', at: [1.45, 0, 0.8] },
    { p: 'in_digtram_seats', at: [-1.75, 0, 0.8] },
    { p: 'in_digtram_lunch', at: [-3.1, 0, -1.9] },
    { p: 'in_digtram_lost', at: [3.8, 0, -1.5] },
    { p: 'in_doormat', at: [0, 0, -2.9], o: { w: 1.4, skin: 'leaf' } },
  ],
};
export default room;
