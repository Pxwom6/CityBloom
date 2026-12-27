import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, facing, lathe, p, pipe, rad, round, sin, soft, v, type P2, type Tris, type V3 } from '../../../../inside/shapes'; // prettier-ignore
import { around, bx, disc, eyes, flat, half, lit, mat, parrot, plate, ring, rod, shiny, TAU } from './_town';

/**
 * Below deck on the ship that turned left (docs/plans/the-dig.md): everything the pirates had packed for the beach. She has
 * a wheel, and whoever turns it finds out what isn't screwed down.
 */

const matt = { gloss: 0 };
/** How long she leans over when the wheel is turned (s). */
const LEANS = 8;

/** A sock, hanging by its hem at 0: striped, its toe towards −x. */
function sock(m: RoomMaker, at: V3, k = 1, a = 'poppy', b = 'snow'): void {
  const line: readonly (readonly [number, number])[] = [[0, 0], [0, -0.13], [0, -0.26], [0, -0.39], [-0.08, -0.5], [-0.27, -0.53]]; // prettier-ignore
  const spot = ([x, y]: readonly [number, number]): V3 => [at[0] + x * k, at[1] + y * k, at[2]];
  for (const second of [false, true])
    m.part(second ? b : a, (t) => {
      for (let i = second ? 1 : 0; i + 1 < line.length; i += 2)
        pipe(t, [spot(line[i]!), spot(line[i + 1]!)], 0.075 * k, 7);
      if (!second) ball(t, ...spot([0, -0.45]), 0.08 * k, 1, 7, 4);
    }, matt); // prettier-ignore
}

/** Everything that slides, and the wheel that sees to it. */
export const deck = piece({
  id: 'in_digship_deck',
  name: 'A ship’s wheel, and what isn’t screwed down',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { wood: skin('oak') },
  build(o, m) {
    // The wheel, on its post, before the great window in her stern.
    const [wx, wy, wz] = [0, 1.62, 2.95];
    m.solid(wx - 0.4, wx + 0.4, wz - 0.1, wz + 0.5, 1.7);
    m.part(o.wood, (t) => {
      bx(t, wx, 0, wz + 0.28, 0.6, 0.12, 0.6, 0.03);
      bx(t, wx, 0.12, wz + 0.28, 0.34, 1.72, 0.26, 0.05);
    }, half); // prettier-ignore
    const helm = m.toy(
      {
        name: 'the ship’s wheel',
        kind: 'once',
        secs: 10.5,
        sound: 'creak',
        roll: { by: 0.115, lasts: LEANS },
        then: [
          ['slide', 0.6, -3],
          ['clunk', 1.5, 4],
          ['clunk', 1.9],
          ['giggle', 3, 2],
          ['creak', LEANS, -3],
          ['slide', LEANS + 0.4],
          ['clunk', LEANS + 1.7, 3],
        ],
        says: [
          'She turns left.',
          'She only turns left. That’s how they got here.',
          'Hold on to your soup!',
          'The parrot says: are we there yet?',
        ],
      },
      () => {
        m.cue({ lasts: LEANS, slow: 1.6 }, () =>
          m.move({ k: 'open', axis: [0, 0, 1], at: [wx, wy, wz], by: TAU * 1.25 }, () => {
            const R = 0.92;
            m.part('larch', (t) => {
            const n = 20;
            for (let i = 0; i < n; i++) {
              const [a, b] = [(i / n) * TAU, ((i + 1.02) / n) * TAU];
              const at = (q: number): V3 => [wx + cos(q) * R * 0.76, wy + sin(q) * R * 0.76, wz];
              pipe(t, [at(a), at(b)], 0.075, 7);
            }
          }, half); // prettier-ignore
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * TAU + TAU / 4;
              const at = (q: number): V3 => [wx + cos(a) * R * q, wy + sin(a) * R * q, wz];
              m.part(i ? 'larch' : 'poppy', (t) => pipe(t, [at(0.1), at(0.8), at(0.86), at(1.1), at(1.2)], [0.035, 0.035, 0.035, 0.06, 0.035], 7), half); // prettier-ignore
            }
            m.part('brass', (t) => plate(t, wx, wy, wz - 0.06, 0.2, 0.14, 16), shiny);
          }),
        );
      },
    );
    m.place([wx, 0, wz - 1.15], 'play', 'stand', 180);

    /** What is loose goes to the low side, `far` metres of it, `after` a moment; and back. */
    const loose = (far: number, after: number, make: () => void) =>
      m.of(helm, () => m.cue({ after, lasts: LEANS - after, slow: 0.7 + far * 0.2 }, () => m.move({ k: 'open', way: [-far, 0, 0] }, make))); // prettier-ignore
    /** The same, but it rolls: about its own middle, so high up. */
    const rolls = (far: number, after: number, r: number, at: V3, make: () => void) =>
      loose(far, after, () => m.move({ k: 'open', axis: [0, 0, 1], at, by: far / r }, make));

    // A barrel that gets away, and three cannonballs that are oranges.
    rolls(4.7, 0.45, 0.44, [3.3, 0.44, 4.25], () => {
      const at = (z: number): V3 => [3.3, 0.44, z + 2.5];
      m.part('crust', (t) => pipe(t, [at(1.2), at(1.45), at(1.75), at(2.05), at(2.3)], [0.36, 0.42, 0.44, 0.42, 0.36], 14), half); // prettier-ignore
      m.part('gunmetal', (t) => {
        for (const z of [1.38, 2.08]) pipe(t, [at(z), at(z + 0.09)], 0.435, 14);
      }, shiny); // prettier-ignore
      m.part('snow', (t) => pipe(t, [at(1.185), at(1.2)], [0.13, 0.13], 10), matt);
    });
    m.solid(2.86, 3.74, 3.7, 4.8, 0.85);
    (
      [
        [2.2, -1.9, 3.6, 0.3],
        [2.75, -2.15, 3.1, 0.55],
        [1.75, -2.35, 2.7, 0.7],
      ] as const
    ).forEach(([x, z, far, after]) =>
      // prettier-ignore
      rolls(far, after, 0.16, [x, 0.16, z], () => {
        m.part('tangerine', (t) => ball(t, x, 0.16, z, 0.16, 1, 12, 8), half);
        m.part('leaf', (t) => ball(t, x + 0.05, 0.31, z, 0.035, 0.6, 6, 4), matt);
      }),
    );
    // A bucket on wheels, with somebody's mop in it.
    loose(3.1, 0.25, () => {
      const [x, z] = [5.2, -2.75];
      m.part('teal', (t) => lathe(t, [p(0, 0.12), p(0.22, 0.12), p(0.28, 0.52), p(0.24, 0.52), p(0.2, 0.2), p(0, 0.2)], 14, x, z), half); // prettier-ignore
      m.part('ink', (t) => around(4, 0.19, (a, b) => ball(t, x + a, 0.07, z + b, 0.07, 1, 7, 4)), half);
      m.part('larch', (t) => rod(t, [x, 0.2, z], [x + 0.18, 1.5, z + 0.1], 0.025, 6), half);
      m.part('ivory', (t) => ball(t, x + 0.01, 0.42, z, 0.17, 0.8, 9, 5), matt);
    });
    // Two stools.
    (
      [
        [1.6, 1.55, 1.3, 0.5],
        [-3.7, 1.5, 0.9, 0.8],
      ] as const
    ).forEach(([x, z, far, after]) =>
      loose(far, after, () => {
        m.part('poppy', (t) => drum(t, x, z, 0.44, 0.52, 0.24, 14, 0.02), matt);
        m.part('oak', (t) => around(3, 0.17, (a, b) => rod(t, [x + a * 0.7, 0.46, z + b * 0.7], [x + a * 1.15, 0, z + b * 1.15], 0.03, 6), 0.5), half); // prettier-ignore
      }),
    );

    // The long table is screwed down. The soup isn't.
    const [tx, tz] = [0, -0.55];
    m.solid(tx - 1.75, tx + 1.75, tz - 0.42, tz + 0.42, 0.78);
    m.part(o.wood, (t) => {
      bx(t, tx, 0.7, tz, 3.5, 0.08, 0.86, 0.03);
      for (const x of [-1.35, 1.35]) bx(t, tx + x, 0, tz, 0.14, 0.7, 0.6, 0.03);
      // (A rail round it, for days like this.)
      for (const s of [-1, 1]) bx(t, tx, 0.78, tz + s * 0.41, 3.5, 0.06, 0.04, 0.01);
      for (const s of [-1, 1]) bx(t, tx + s * 1.73, 0.78, tz, 0.04, 0.06, 0.86, 0.01);
      for (const s of [-1, 1]) {
        bx(t, tx, 0.4, tz + s * 0.92, 3.1, 0.07, 0.34, 0.02);
        for (const x of [-1.2, 1.2]) bx(t, tx + x, 0, tz + s * 0.92, 0.1, 0.4, 0.28, 0.02);
      }
    }, half); // prettier-ignore
    for (const s of [-1, 1]) m.solid(tx - 1.55, tx + 1.55, tz + s * 0.92 - 0.17, tz + s * 0.92 + 0.17, 0.46);
    for (const x of [-1, -0.1, 0.8]) {
      m.place([tx + x, 0.47, tz + 0.92], 'eat', 'sit', 0);
      m.place([tx + x + 0.2, 0.47, tz - 0.92], 'eat', 'sit', 180);
    }
    [1.25, 0.45, -0.35, -1.1].forEach((x, i) =>
      loose(x + 1.48 - (3 - i) * 0.36, 0.12 + i * 0.07, () => {
        const c = ['pool', 'sunflower', 'coral', 'leaf'][i]!;
        const z = tz + (i % 2 ? 0.16 : -0.14);
        m.part(c, (t) => lathe(t, [p(0, 0.79), p(0.09, 0.79), p(0.17, 0.9), p(0.15, 0.9), p(0.08, 0.83), p(0, 0.83)], 14, tx + x, z), shiny); // prettier-ignore
        m.part('tomato', (t) => disc(t, tx + x, 0.875, z, 0.135, 14), { ...shiny, crease: 0, casts: false });
        m.part('silver', (t) => rod(t, [tx + x + 0.05, 0.87, z], [tx + x + 0.2, 1, z + 0.05], 0.014, 5), shiny); // prettier-ignore
      }),
    );

    // The lanterns hang straight down, whatever the rest of the ship does.
    for (const [x, z, c] of [
      [3.5, 0.1, 'butter'],
      [0, 1.2, 'butter'],
      [-3.5, 0.1, 'butter'],
    ] as const) {
      // prettier-ignore
      const top: V3 = [x, m.high, z];
      const y = m.high - 1.35;
      m.of(helm, () =>
        m.cue({ after: 0.3, lasts: LEANS - 0.3, slow: 1.3 }, () =>
          m.move({ k: 'open', axis: [0, 0, 1], at: top, by: -0.24 }, () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: top, by: 0.035, every: 5.2, phase: x * 0.13 },
              () => {
                m.part('biscuit', (t) => rod(t, top, [x, y + 0.42, z], 0.018, 5), { casts: false });
                m.part('brass', (t) => {
              drum(t, x, z, y - 0.04, y + 0.02, 0.17, 10, 0.01);
              lathe(t, [p(0.19, y + 0.3), p(0.08, y + 0.42), p(0, y + 0.44)], 10, x, z);
              around(4, 0.15, (a, b) => rod(t, [x + a, y, z + b], [x + a, y + 0.31, z + b], 0.012, 4));
            }, shiny); // prettier-ignore
                m.part(c, (t) => lathe(t, [p(0, y + 0.02), p(0.11, y + 0.02), p(0.12, y + 0.24), p(0, y + 0.29)], 9, x, z), lit); // prettier-ignore
              },
              false,
            ),
          ),
        ),
      );
      m.lamp([x, y + 0.1, z], c, 1.25, 7);
    }
  },
});

/** One sock at a time: across the room, and on to the nose of somebody who doesn't mind. */
export const cannon = piece({
  id: 'in_digship_cannon',
  name: 'Sock cannon, and a flamingo',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    const [cx, cz] = [5.1, -1];
    m.solid(cx - 0.75, cx + 0.75, cz - 0.42, cz + 0.42, 1);
    m.place([cx + 1.35, 0, cz], 'play', 'stand', 90);
    const mouth: V3 = [cx - 0.85, 1.02, cz];
    // Where it lands: on the flamingo's beak.
    const [fx, fz] = [-4.25, -0.75];
    const nose: V3 = [fx + 0.93, 2.02, fz];
    m.toy(
      {
        name: 'the sock cannon',
        kind: 'once',
        secs: 5,
        sound: 'drum',
        then: [
          ['whee', 0.12, 5],
          ['pop', 1.2, 3],
          ['squeak', 1.35],
          ['giggle', 1.9, 4],
        ],
        says: [
          'One sock at a time!',
          'It’s clean. We’re nearly sure.',
          'Direct hit. It suits him.',
          'It never fires a pair. Nobody knows why.',
        ],
      },
      () => {
        m.cue({ lasts: 0.4 }, () =>
          m.move({ k: 'open', way: [0.32, 0, 0], time: 0.07 }, () => {
            m.part('navy', (t) => {
              const at = (x: number): V3 => [cx + x, 0.78 - x * 0.28, cz];
              pipe(t, [at(0.86), at(0.74), at(0.62), at(-0.5), at(-0.56), at(-0.82)], [0.05, 0.1, 0.27, 0.19, 0.25, 0.25], 14); // prettier-ignore
            }, shiny); // prettier-ignore
            m.part('ink', (t) => {
              const at = (x: number): V3 => [cx + x, 0.78 - x * 0.28, cz];
              pipe(t, [at(-0.822), at(-0.83)], 0.17, 12);
            }, matt); // prettier-ignore
            m.part('poppy', (t) => {
              bx(t, cx + 0.12, 0.3, cz - 0.24, 1.05, 0.3, 0.1, 0.03);
              bx(t, cx + 0.12, 0.3, cz + 0.24, 1.05, 0.3, 0.1, 0.03);
            }, half); // prettier-ignore
            m.part('sunflower', (t) => {
              for (const x of [-0.25, 0.5])
                for (const z of [-0.36, 0.36]) rod(t, [cx + x, 0.2, cz + z - 0.05], [cx + x, 0.2, cz + z + 0.05], 0.2, 12); // prettier-ignore
            }, half); // prettier-ignore
          }),
        );
        // A puff of fluff.
        m.cue({ after: 0.02, lasts: 0.9 }, () =>
          m.move({ k: 'show', at: mouth }, () =>
            m.part('snow', (t) => {
              for (const [x, y, z, r] of [[-0.1, 0, 0, 0.2], [-0.32, 0.1, 0.12, 0.17], [-0.3, 0.02, -0.16, 0.15], [-0.5, 0.12, 0, 0.13]] as const) // prettier-ignore
                ball(t, mouth[0] + x, mouth[1] + y, mouth[2] + z, r, 0.9, 8, 5);
            }, { ...matt, casts: false, far: true }),
          ),
        ); // prettier-ignore
        m.far(() => {
          m.passes([nose[0] - mouth[0], nose[1] - mouth[1], nose[2] - mouth[2]], () => m.move({ k: 'spin', axis: [0, 0, 1], at: mouth, rate: 1.4 }, () => sock(m, [mouth[0], mouth[1] + 0.25, mouth[2]])), { after: 0.08, lasts: 1.12, up: 1.5 }); // prettier-ignore
          m.appear(nose, () => sock(m, [nose[0], nose[1] + 0.09, nose[2]]), { after: 1.2, flat: true });
        });
      },
    );
    // More where that came from.
    m.part('biscuit', (t) => lathe(t, [p(0, 0), p(0.34, 0), p(0.4, 0.42), p(0.35, 0.42), p(0.3, 0.12), p(0, 0.12)], 14, cx + 0.5, cz + 1.05), matt); // prettier-ignore
    m.solidRound(cx + 0.5, cz + 1.05, 0.4, 0.5);
    ['poppy', 'navy', 'leaf', 'sunflower', 'plum'].forEach(
      (c, i) =>
      m.at({ at: [cx + 0.5 + cos(i * 1.3) * 0.16, 0.42 + (i % 2) * 0.05, cz + 1.05 + sin(i * 1.3) * 0.16], deg: i * 70, tip: 62 }, () => sock(m, [0, 0.08, 0], 0.8, c)), // prettier-ignore
    );

    // Who gets it: the figurehead. He was blown up in 1720, and has been since.
    m.solidRound(fx, fz, 0.95, 1.4);
    m.toy(
      {
        name: 'the flamingo',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        then: [['squeak', 0.5, 4], ['parp', 1.1, 5]], // prettier-ignore
        says: [
          'He was the figurehead. He’s very proud of it.',
          'It has a valve. Please don’t.',
          'He floats. They never got to find out.',
        ],
      },
      () => {
        m.part('flamingo', (t) => {
          const n = 16;
          for (let i = 0; i < n; i++) {
            const at = (q: number): V3 => [fx + cos((q / n) * TAU) * 0.68, 0.29, fz + sin((q / n) * TAU) * 0.68];
            pipe(t, [at(i), at(i + 1.04)], 0.28, 9);
          }
        }, shiny); // prettier-ignore
        m.move({ k: 'open', axis: [0, 0, 1], at: [fx + 0.5, 0.4, fz], by: -0.34, time: 0.25 }, () => {
          m.part('flamingo', (t) => {
            const way: V3[] = [[0.66, 0.3], [0.98, 0.75], [0.86, 1.2], [0.52, 1.62], [0.46, 2.05], [0.62, 2.3]].map(([x, y]) => [fx + x!, y!, fz]); // prettier-ignore
            pipe(t, smooth(way, 3), 0.17, 10);
            ball(t, fx + 0.66, 2.32, fz, 0.25, 0.9, 12, 8);
          }, shiny); // prettier-ignore
          m.part('snow', (t) => pipe(t, [[fx + 0.84, 2.29, fz], [fx + 1.02, 2.2, fz]], [0.12, 0.1], 9), shiny); // prettier-ignore
          m.part('ink', (t) => pipe(t, [[fx + 1.01, 2.21, fz], [fx + 1.1, 2.12, fz], [fx + 1.1, 1.96, fz]], [0.1, 0.085, 0.02], 9), shiny); // prettier-ignore
          m.at({ at: [fx + 0.7, 0, fz], deg: -90 }, () => eyes(m, 2.42, -0.14, 0.17, 0.045));
        });
        m.part('coral', (t) => {
          for (const s of [-1, 1]) ball(t, fx - 0.15, 0.62, fz + s * 0.62, 0.26, 0.6, 9, 5);
        }, shiny); // prettier-ignore
      },
    );
    m.place([fx + 1.75, 0, fz - 0.9], 'watch', 'stand', 65);
  },
});

/** A pipe's bends, made round. */
function smooth(way: readonly V3[], n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b, c, d] = [way[Math.max(0, i - 1)]!, way[i]!, way[i + 1]!, way[Math.min(way.length - 1, i + 2)]!]; // prettier-ignore
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t * t * t)) as V3); // prettier-ignore
    }
  }
  out.push(way[way.length - 1]!);
  return out;
}

/** The captain's chest. It has two keys, and he had two hands, but not that far apart. */
export const chest = piece({
  id: 'in_digship_chest',
  name: 'The chest with two keys',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    const [w, d, h] = [1.7, 1, 0.72];
    m.solid(-w / 2, w / 2, -d / 2, d / 2, 1.2);
    m.part('crust', (t) => {
      bx(t, 0, 0.05, -d / 2 + 0.05, w, h, 0.1, 0.02);
      bx(t, 0, 0.05, d / 2 - 0.05, w, h, 0.1, 0.02);
      for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.05), 0.05, 0, 0.1, h, d, 0.02);
      bx(t, 0, 0.05, 0, w, 0.08, d, 0.02);
    }, half); // prettier-ignore
    m.part('brass', (t) => {
      for (const x of [-0.55, 0.55]) bx(t, x, 0.04, 0, 0.12, h + 0.02, d + 0.03, 0.02);
      for (const x of [-1, 1]) for (const z of [-1, 1]) ball(t, x * (w / 2 - 0.08), 0.05, z * (d / 2 - 0.08), 0.08, 0.8, 8, 5); // prettier-ignore
    }, shiny); // prettier-ignore
    const keys = [1, -1].map((s) =>
      m.toy(
        {
          name: s > 0 ? 'the left key' : 'the right key',
          kind: 'once',
          secs: 7,
          sound: 'click',
          tread: true,
          then: [['creak', 0.4]],
          says: ['It wants the other key as well.', 'Two keys. The captain didn’t trust himself.'],
        },
        () => {
          const x = s * (w / 2 + 0.62);
          m.part('sunflower', (t) => disc(t, x, 0.02, 0, 0.34, 20), { crease: 0, casts: false, pad: true });
          m.part('poppy', (t) => ring(t, x, 0.026, 0, 0.25, 0.3, 20), { crease: 0, casts: false });
          const at: V3 = [s * (w / 2 + 0.2), 0.48, 0];
          m.move({ k: 'open', axis: [1, 0, 0], at, by: Math.PI, time: 0.3 }, () => {
            m.part('gold', (t) => {
              rod(t, [s * (w / 2 - 0.02), 0.48, 0], [s * (w / 2 + 0.22), 0.48, 0], 0.035, 7);
              const n = 12;
              for (let i = 0; i < n; i++) {
                const q = (k: number): V3 => [s * (w / 2 + 0.34) + cos((k / n) * TAU) * 0.13, 0.48 + sin((k / n) * TAU) * 0.13, 0]; // prettier-ignore
                pipe(t, [q(i), q(i + 1.05)], 0.032, 6);
              }
            }, shiny); // prettier-ignore
          });
        },
      ),
    ) as [number, number];
    // Its lid: a crack for one of them; for both of them, right up.
    const hinge: V3 = [0, h + 0.05, d / 2];
    const up = (by: number, make: () => void) => m.move({ k: 'open', axis: [1, 0, 0], at: hinge, by, time: 0.4 }, make); // prettier-ignore
    const lid = () => {
      m.part('crust', (t) => {
        const n = 6;
        const at = (i: number, r: number): P2 => [-cos((i / n) * Math.PI) * (d / 2) * r, h + 0.05 + sin((i / n) * Math.PI) * 0.34 * r]; // prettier-ignore
        for (let i = 0; i < n; i++) {
          const [a, b, c, e] = [at(i, 1), at(i + 1, 1), at(i + 1, 0.8), at(i, 0.8)];
          const q = (x: number, [z, y]: P2): V3 => [x, y, z];
          const out: V3 = [0, (a[1] + b[1]) / 2 - h, (a[0] + b[0]) / 2];
          facing(t, [q(-w / 2, a), q(w / 2, a), q(w / 2, b), q(-w / 2, b)], out);
          facing(t, [q(-w / 2, e), q(w / 2, e), q(w / 2, c), q(-w / 2, c)], [-out[0], -out[1], -out[2]]);
          for (const s of [-1, 1]) facing(t, [q((s * w) / 2, a), q((s * w) / 2, b), q((s * w) / 2, c), q((s * w) / 2, e)], [s, 0, 0]); // prettier-ignore
        }
        for (const s of [-1, 1]) facing(t, Array.from({ length: n + 1 }, (_, i): V3 => [s * (w / 2 - 0.02), at(i, 0.98)[1], at(i, 0.98)[0]]), [s, 0, 0]); // prettier-ignore
      }, { ...half, crease: 30 }); // prettier-ignore
      m.part('brass', (t) => bx(t, 0, h - 0.06, -d / 2 - 0.02, 0.26, 0.26, 0.06, 0.03), shiny);
    };
    m.of(keys[0], () => up(0.22, () => m.of(keys[1], () => up(0.22, () => m.of(keys[0], () => m.cue({ after: 0.35 }, () => up(0.5, () => m.of(keys[1], () => m.cue({ after: 0.35 }, () => up(0.75, lid))))))))), true); // prettier-ignore
    m.pair(
      keys[0],
      keys[1],
      {
        at: [0, 0.4, 0],
        after: 0.9,
        then: [['chime', 1], ['cheer', 1.7]], // prettier-ignore
        says: [
          'A bucket! A spade! A map to… here.',
          'It’s the treasure. It was all packed for the beach.',
          'X marks the spot. You’re standing on it.',
        ],
      },
      () => {
        // The bucket and the spade, and the map: a cross, and an arrow that says you.
        m.part('poppy', (t) => lathe(t, [p(0, 0.72), p(0.17, 0.72), p(0.25, 1.1), p(0.22, 1.1), p(0.15, 0.78), p(0, 0.78)], 14, 0.45, 0), shiny); // prettier-ignore
        m.part('sand', (t) => ball(t, 0.45, 1.05, 0, 0.2, 0.6, 10, 5), matt);
        m.part('pool', (t) => {
          rod(t, [0.62, 1.1, 0.05], [0.8, 1.62, 0.1], 0.03, 7);
          bx(t, 0.82, 1.6, 0.1, 0.2, 0.06, 0.06, 0.02);
        }, shiny); // prettier-ignore
        m.at({ at: [-0.3, 1.18, 0], lean: 14 }, () => {
          m.part('cream', (t) => soft(t, -0.5, 0.5, -0.34, 0.34, -0.012, 0.012, 0.01), matt);
          m.part('leaf', (t) => board(t, round(12, 0.21, 0.05, -0.02, 0.8), -0.024, 0.01), matt);
          m.part('poppy', (t) => {
            for (const a of [45, 135]) {
              const [c, s] = [cos(rad(a)) * 0.13, sin(rad(a)) * 0.13];
              rod(t, [0.05 - c, -0.02 - s, -0.035], [0.05 + c, -0.02 + s, -0.035], 0.025, 5);
            }
            for (let i = 0; i < 4; i++) ball(t, 0.42 - i * 0.075, 0.24 - i * 0.045, -0.025, 0.018, 1, 6, 4);
          }, matt); // prettier-ignore
        });
        m.part('butter', (t) => around(10, 0.62, (x, z, _a, i) => ball(t, x, 1.05 + (i % 3) * 0.28, z * 0.6, 0.035, 1, 6, 4)), lit); // prettier-ignore
        m.lamp([0, 1.2, -0.5], 'butter', 1.3, 4);
      },
    );
    for (const s of [1, -1]) m.place([s * (w / 2 + 0.62), 0, 0], 'play', 'stand', s * 90);
  },
});

/** Once for dinner. Twice for ice cream. */
export const galley = piece({
  id: 'in_digship_galley',
  name: 'The ship’s bell, and a hatch',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    m.solid(-1, 1, -0.32, 0.32, 1.1);
    m.part('teal', (t) => bx(t, 0, 0, 0, 1.9, 0.92, 0.56, 0.03), half);
    m.part('larch', (t) => bx(t, 0, 0.92, 0, 2.05, 0.08, 0.7, 0.03), half);
    m.part('snow', (t) => {
      for (const x of [-0.6, 0, 0.6]) plate(t, x, 0.48, -0.285, 0.2, 0.02, 16);
    }, half); // prettier-ignore
    // A cone on each of them.
    m.part('waffle', (t) => {
      for (const x of [-0.6, 0, 0.6]) board(t, [[x - 0.07, 0.5], [x, 0.33], [x + 0.07, 0.5]], -0.325, 0.02); // prettier-ignore
    }, matt); // prettier-ignore
    ['flamingo', 'snow', 'mint'].forEach((c, i) => m.part(c === 'snow' ? 'cream' : c, (t) => plate(t, -0.6 + i * 0.6, 0.55, -0.31, 0.085, 0.02, 12), matt)); // prettier-ignore
    const bell: V3 = [0.62, 1.86, 0];
    m.part('oak', (t) => {
      for (const s of [-1, 1]) bx(t, bell[0] + s * 0.3, 1, 0, 0.08, 1, 0.1, 0.02);
      bx(t, bell[0], 1.96, 0, 0.78, 0.09, 0.14, 0.03);
    }, half); // prettier-ignore
    m.toy(
      {
        name: 'the ship’s bell',
        kind: 'once',
        secs: 5.5,
        sound: 'bell',
        then: [['bell', 0.5], ['pop', 1.35, 4], ['cheer', 1.6]], // prettier-ignore
        says: ['Twice! That’s ice cream.', 'Once is for dinner. Nobody ever rings it once.', 'The cook says it’s that or soup.'], // prettier-ignore
      },
      () => {
        m.cue({ lasts: 1.6 }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: bell, by: 0.55, every: 0.5 }, () => {
            m.part('brass', (t) => lathe(t, [p(0, 1.4), p(0.2, 1.4), p(0.21, 1.45), p(0.14, 1.58), p(0.11, 1.76), p(0, 1.84)], 14, bell[0], 0), shiny); // prettier-ignore
            m.part('poppy', (t) => {
              rod(t, [bell[0], 1.42, 0], [bell[0], 1.16, 0], 0.016, 5);
              ball(t, bell[0], 1.14, 0, 0.05, 1.2, 8, 5);
            }, matt); // prettier-ignore
          }),
        );
        // The biggest one they do: three balls and a wafer.
        m.appear(
          [-0.42, 1, 0],
          () => {
            m.part('silver', (t) => lathe(t, [p(0, 1), p(0.14, 1), p(0.05, 1.06), p(0.05, 1.12), p(0.09, 1.16), p(0, 1.16)], 12, -0.42, 0), shiny); // prettier-ignore
            m.part('waffle', (t) => lathe(t, [p(0, 1.12), p(0.03, 1.12), p(0.17, 1.5), p(0, 1.5)], 12, -0.42, 0), matt); // prettier-ignore
            (['flamingo', 'cream', 'mint'] as const).forEach((c, i) => m.part(c, (t) => ball(t, -0.42 + (i - 1) * 0.03, 1.57 + i * 0.2, 0, 0.17 - i * 0.02, 0.95, 12, 7), half)); // prettier-ignore
            m.part('poppy', (t) => ball(t, -0.38, 2.16, 0, 0.055, 1, 8, 5), shiny);
          },
          { after: 1.35 },
        );
      },
    );
    m.place([0.2, 0, 0.75], 'serve', 'serve', 0);
    m.place([-0.45, 0, -0.95], 'eat', 'stand', 180);
    m.place([0.6, 0, -1.1], 'watch', 'stand', 180);
  },
});

/** On duty, on his perch. */
export const duty = piece({
  id: 'in_digship_parrot',
  name: 'The mast, and the parrot on duty',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_, m) {
    m.part('oak', (t) => {
      drum(t, 0, 0.26, 0, 0.12, 0.3, 14, 0.03);
      rod(t, [0, 0.05, 0.26], [0, m.high, 0.26], 0.15, 12);
      rod(t, [-0.5, 1.3, 0], [0.5, 1.3, 0], 0.035, 7);
      rod(t, [0, 1.3, 0], [0, 1.18, 0.2], 0.04, 7);
    }, half); // prettier-ignore
    m.part('biscuit', (t) => {
      for (const y of [0.9, 0.98, 1.06]) pipe(t, Array.from({ length: 13 }, (_, i): V3 => [cos((i / 12) * TAU) * 0.17, y, 0.26 + sin((i / 12) * TAU) * 0.17]), 0.04, 5); // prettier-ignore
    }, matt); // prettier-ignore
    // How it is going: days at sea.
    m.toy(
      {
        name: 'the tally',
        kind: 'once',
        secs: 1.4,
        sound: 'scratch',
        says: ['Days at sea: 0.', 'Days until the beach: soon.', 'They count it every morning. It’s quick.'],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, 2.72, 0.06], by: 0.16 }, () => {
          m.part('larch', (t) => bx(t, 0, 1.98, 0.08, 0.78, 0.62, 0.05, 0.02), half);
          m.part('slateboard', (t) => bx(t, 0, 2.03, 0.05, 0.68, 0.52, 0.02, 0.01), matt);
          m.part('snow', (t) => {
            const n = 16;
            const oval = (i: number): V3 => [-0.17 + cos((i / n) * TAU) * 0.085, 2.29 + sin((i / n) * TAU) * 0.15, 0.03]; // prettier-ignore
            for (let i = 0; i < n; i++) pipe(t, [oval(i), oval(i + 1.05)], 0.022, 5);
          }, flat); // prettier-ignore
          m.part('pool', (t) => {
            for (const y of [2.2, 2.32])
              pipe(t, Array.from({ length: 9 }, (_, i): V3 => [0.03 + i * 0.03, y + sin(i * 1.57) * 0.03, 0.03]), 0.016, 5); // prettier-ignore
          }, flat); // prettier-ignore
        }),
    );
    m.toy(
      {
        name: 'the parrot',
        kind: 'once',
        secs: 1.6,
        sound: 'tweet',
        then: [['tweet', 0.35, -5]],
        says: [
          'Are we there yet?',
          'Left at the island. I SAID right at the island.',
          'Are we there now?',
          'I spy with my little eye… a bus.',
          'He started it.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, 1.33, 0], by: 0.3, time: 0.12 }, () =>
          m.at({ at: [0, 1.3, 0], scale: 2.1 }, () => parrot(m, 'poppy')),
        ),
    );
  },
});

/** It was all right. It was only the other way up. */
export const chart = piece({
  id: 'in_digship_map',
  name: 'The map they went by',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_, m) {
    const [w, h] = [2.3, 1.5];
    m.toy(
      {
        name: 'the map',
        sound: 'swish',
        says: [
          'There. That’s the right way up.',
          'Ah. So THAT’S the sea.',
          'It says “This way up” on the back.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0, 0], by: Math.PI, time: 0.5 }, () => {
          m.part('oak', (t) => {
            for (const s of [-1, 1]) rod(t, [-w / 2 - 0.1, (s * h) / 2, -0.05], [w / 2 + 0.1, (s * h) / 2, -0.05], 0.045, 8); // prettier-ignore
          }, half); // prettier-ignore
          m.part('cream', (t) => soft(t, -w / 2, w / 2, -h / 2, h / 2, -0.045, -0.02, 0.01), matt);
          const on = (c: string, line: readonly P2[], z: number) => m.part(c, (t) => board(t, line, -0.05 - z, 0.004), { ...matt, casts: false }); // prettier-ignore
          // (As it hangs, the sea is at the top, and that is not how one holds a sea.)
          on('pool', [[-1.05, 0.2], [-0.6, 0.12], [-0.2, 0.24], [0.3, 0.14], [0.7, 0.22], [1.05, 0.12], [1.05, 0.66], [-1.05, 0.66]], 0.002); // prettier-ignore
          on('leaf', round(12, 0.24, 0.25, 0.4, 0.7), 0.008);
          on('meadow', round(10, 0.3, -0.62, -0.32, 0.6), 0.002);
          on('sunflower', round(14, 0.13, -0.8, 0.5), 0.008);
          m.part('snow', (t) => {
            for (const [x, y] of [[-0.35, 0.5], [0.75, 0.36], [-0.25, 0.34]] as const)
              pipe(t, [[x - 0.12, y, -0.06], [x - 0.04, y + 0.05, -0.06], [x + 0.04, y, -0.06], [x + 0.12, y + 0.05, -0.06]], 0.013, 4); // prettier-ignore
          }, flat); // prettier-ignore
          m.part('poppy', (t) => {
            // Out, round the island on the wrong side, and a long way inland.
            const way: P2[] = [[0.92, 0.55], [0.75, 0.55], [0.6, 0.56], [0.45, 0.6], [0.28, 0.63], [0.1, 0.6], [-0.02, 0.5], [-0.06, 0.36], [-0.08, 0.2], [-0.12, 0.05], [-0.2, -0.08], [-0.32, -0.19]]; // prettier-ignore
            for (const [x, y] of way) ball(t, x, y, -0.062, 0.022, 1, 6, 4);
            for (const s of [-1, 1]) rod(t, [-0.62 - 0.1, -0.32 - s * 0.1, -0.065], [-0.62 + 0.1, -0.32 + s * 0.1, -0.065], 0.024, 5); // prettier-ignore
          }, flat); // prettier-ignore
        }),
    );
  },
});

/** A window below the water line. There isn't one. */
export const below = piece({
  id: 'in_digship_below',
  name: 'Porthole, downstairs',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_, m) {
    const r = 0.62;
    m.toy(
      {
        name: 'the porthole',
        kind: 'once',
        secs: 3.6,
        sound: 'bubbles',
        then: [['pop', 0.35], ['giggle', 1.2, 6]], // prettier-ignore
        says: [
          'A fish! No. A mole.',
          'He has goggles on. He’s got further than they did.',
          'That’s not the sea. That’s the car park.',
        ],
      },
      () => {
        // (All of it is his: a finger on the glass will do.)
        m.part('umber', (t) => plate(t, 0, 0, -0.03, r, 0.02, 24), { ...matt, casts: false });
        m.part('walnut', (t) => {
      for (const [x, y, q] of [[-0.3, 0.3, 0.1], [0.34, 0.2, 0.07], [0.28, -0.34, 0.12], [-0.36, -0.2, 0.08]] as const) // prettier-ignore
        plate(t, x, y, -0.045, q, 0.012, 9);
    }, { ...matt, casts: false }); // prettier-ignore
        m.part('brass', (t) => {
      const n = 24;
      for (let i = 0; i < n; i++) {
        const at = (k: number): V3 => [cos((k / n) * TAU) * r, sin((k / n) * TAU) * r, -0.06];
        pipe(t, [at(i), at(i + 1.05)], 0.075, 7);
      }
      around(6, r, (x, y) => ball(t, x, y, -0.13, 0.04, 1, 7, 4));
    }, shiny); // prettier-ignore
        // (A crumb or two always moves: somebody is digging past.)
        m.part('crust', (t) => ball(t, -0.12, -0.1, -0.06, 0.05, 1, 7, 4), matt);
        m.appear(
          [0, -0.1, -0.05],
          () => {
            m.part('gunmetal', (t) => ball(t, 0, -0.06, -0.33, 0.3, 1.05, 14, 9), matt);
            m.part('salmon', (t) => {
              ball(t, 0, -0.1, -0.65, 0.075, 0.9, 9, 6);
              for (const s of [-1, 1]) ball(t, s * 0.4, -0.38, -0.14, 0.1, 0.9, 8, 5);
            }, half); // prettier-ignore
            m.part('snow', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.06, -0.58, 0.095, 1, 10, 6);
            }, shiny); // prettier-ignore
            m.part('poppy', (t) => {
              const n = 14;
              for (const s of [-1, 1])
                for (let i = 0; i < n; i++) {
                  const at = (k: number): V3 => [s * 0.12 + cos((k / n) * TAU) * 0.105, 0.06 + sin((k / n) * TAU) * 0.105, -0.605]; // prettier-ignore
                  pipe(t, [at(i), at(i + 1.05)], 0.022, 5);
                }
            }, half); // prettier-ignore
            m.part('ink', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.05, -0.665, 0.03, 1, 7, 4);
            }, shiny); // prettier-ignore
          },
          { after: 0.35 },
        );
      },
    );
  },
});

/** The captain's own: a hammock he is not in, and a deck chair he was. */
export const berths = piece({
  id: 'in_digship_hammock',
  name: 'The captain’s hammock',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    const half0 = 1.35;
    m.part('oak', (t) => {
      for (const s of [-1, 1]) {
        drum(t, s * half0, 0, 0, 0.08, 0.2, 12, 0.02);
        rod(t, [s * half0, 0.05, 0], [s * half0, 1.95, 0], 0.07, 9);
      }
    }, half); // prettier-ignore
    for (const s of [-1, 1]) m.solidRound(s * half0, 0, 0.2, 2);
    m.solid(-1, 1, -0.38, 0.38, 0.9, 0.3);
    m.toy(
      {
        name: 'the captain’s hammock',
        kind: 'once',
        secs: 6,
        sound: 'creak',
        then: [['snore', 0.6], ['creak', 2.2], ['snore', 2.9, 2]], // prettier-ignore
        says: [
          'There’s nobody in it. It still snores.',
          'The captain is out. He left a note: “Gone to look for the sea.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.65, 0], by: 0.3, every: 2.4 }, () => {
          const n = 10;
          const y = (u: number) => 1.62 - 0.82 * (1 - u * u);
          for (const second of [false, true])
            m.part(second ? 'snow' : 'pool', (t) => {
              for (let i = second ? 1 : 0; i < n; i += 2) {
                const [a, b] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n];
                const at = (u: number, w: number): V3 => {
                  const wide = 0.42 * (1 - u * u * 0.8);
                  return [u * 1.12, y(u) + Math.abs(w) * 0.16 * (1 - u * u), w * wide];
                };
                for (const [w0, w1] of [[-1, -0.4], [-0.4, 0.4], [0.4, 1]] as const) {
                  const q = [at(a, w0), at(b, w0), at(b, w1), at(a, w1)];
                  facing(t, q, [0, 1, 0]);
                  facing(t, q.map(([x, h, z]): V3 => [x, h - 0.03, z]), [0, -1, 0]); // prettier-ignore
                }
              }
            }, { ...matt, crease: 70 }); // prettier-ignore
          m.part('biscuit', (t) => {
            for (const s of [-1, 1]) rod(t, [s * 1.1, y(0.98), 0], [s * half0, 1.72, 0], 0.028, 6);
          }, matt); // prettier-ignore
          m.part('poppy', (t) => soft(t, -0.92, -0.5, 1.14, 1.34, -0.22, 0.22, 0.09), matt);
        }),
    );
  },
});

/** Where he sat until it was time to turn left. */
export const deckChair = piece({
  id: 'in_digship_chair',
  name: 'Deck chair',
  shelf: 'seats',
  zero: 'middle',
  params: { a: skin('leaf'), b: skin('snow') },
  build(o, m) {
    m.part('larch', (t) => {
      for (const s of [-0.34, 0.34]) {
        rod(t, [s, 0.03, -0.55], [s, 1.12, 0.52], 0.03, 6);
        rod(t, [s * 0.9, 0.03, 0.5], [s * 0.9, 0.62, -0.42], 0.03, 6);
      }
      for (const [y, z] of [[1.1, 0.5], [0.6, -0.4], [0.05, 0.48]] as const) rod(t, [-0.36, y, z], [0.36, y, z], 0.03, 6); // prettier-ignore
    }, half); // prettier-ignore
    const line: P2[] = [[-0.4, 0.58], [-0.2, 0.42], [0.05, 0.4], [0.28, 0.66], [0.5, 1.08]]; // prettier-ignore
    for (let i = 0; i < 5; i++)
      m.part(i % 2 ? o.b : o.a, (t) => {
        const [x0, x1] = [-0.3 + i * 0.12, -0.3 + (i + 1) * 0.12];
        for (let k = 0; k + 1 < line.length; k++) {
          const [[z0, y0], [z1, y1]] = [line[k]!, line[k + 1]!];
          const q = [v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z1), v(x0, y1, z1)];
          facing(t, q, [0, 1, -0.4]);
          facing(t, q.map(([x, y, z]): V3 => [x, y - 0.02, z]), [0, -1, 0.4]); // prettier-ignore
        }
      }, { ...matt, crease: 0 }); // prettier-ignore
    m.place([0, 0.42, -0.05], 'rest', 'sit', 0);
  },
});

/** The beach they had with them, in case. */
export const beach = piece({
  id: 'in_digship_beach',
  name: 'A bit of beach',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_, m) {
    m.part('butter', (t: Tris) => {
      for (const [x, z, r] of [[0, 0, 1.15], [0.8, 0.25, 0.7], [-0.85, 0.1, 0.65]] as const) disc(t, x, 0.012 + r * 0.004, z, r, 22, 0.75); // prettier-ignore
    }, { crease: 0, casts: false }); // prettier-ignore
    m.part('pool', (t) => mat(t, -0.15, 0.75, -0.45, 0.5, 0.03), { crease: 0, casts: false });
    m.part('snow', (t) => {
      for (const x of [0.03, 0.27, 0.51]) mat(t, x, x + 0.1, -0.45, 0.5, 0.034);
    }, { crease: 0, casts: false }); // prettier-ignore
    m.toy(
      {
        name: 'the sandcastle',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: ['It has a flag, and a garage.', 'Built by the first mate. He’s forty-one.'],
      },
      () => {
        const [x, z] = [-0.85, 0.1];
        m.part('waffle', (t) => {
          lathe(t, [p(0, 0), p(0.3, 0), p(0.24, 0.32), p(0.27, 0.34), p(0.27, 0.4), p(0, 0.4)], 12, x, z);
          around(3, 0.3, (a, b) => lathe(t, [p(0, 0), p(0.12, 0), p(0.09, 0.24), p(0, 0.24)], 8, x + a, z + b), 0.4); // prettier-ignore
        }, matt); // prettier-ignore
        m.move({ k: 'open', way: [0, 0.22, 0], time: 0.15 }, () => {
          m.part('larch', (t) => rod(t, [x, 0.36, z], [x, 0.78, z], 0.014, 5), half);
          m.part('poppy', (t) => {
            const q = [v(x, 0.77, z), v(x, 0.6, z), v(x - 0.24, 0.685, z)];
            facing(t, q, [0, 0, -1]);
            facing(t, q, [0, 0, 1]);
          }, flat); // prettier-ignore
        });
      },
    );
  },
});

/** One of her ribs: she is built like a whale, only the other way up. */
export const rib = piece({
  id: 'in_digship_rib',
  name: 'A ship’s rib',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { wood: skin('oak') },
  build(o, m) {
    const h = m.high - 0.02;
    const line: P2[] = [[0.3, 0], [0.17, 0.45], [0.13, 1.4], [0.2, h * 0.66], [0.34, h * 0.86], [0.52, h]]; // prettier-ignore
    m.part(o.wood, (t) => {
      const w = 0.1;
      for (let i = 0; i + 1 < line.length; i++) {
        const [[z0, y0], [z1, y1]] = [line[i]!, line[i + 1]!];
        facing(t, [v(-w, y0, -z0), v(w, y0, -z0), v(w, y1, -z1), v(-w, y1, -z1)], [0, 0, -1]);
        for (const s of [-1, 1]) facing(t, [v(s * w, y0, 0), v(s * w, y0, -z0), v(s * w, y1, -z1), v(s * w, y1, 0)], [s, 0, 0]); // prettier-ignore
      }
      facing(t, [v(-w, h, -0.52), v(w, h, -0.52), v(w, h, 0), v(-w, h, 0)], [0, 1, 0]);
    }, { ...half, crease: 40 }); // prettier-ignore
  },
});
const ribs = (wall: number, ...along: number[]) =>
  along.map((a) => ({ p: 'in_digship_rib', wall: [wall, a, 0] as [number, number, number] }));

/** Packed in 1720, and not opened since: they were saving it for the beach. */
export const luggage = piece({
  id: 'in_digship_luggage',
  name: 'The luggage',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    m.solid(-0.6, 0.6, -0.36, 0.36, 1.3);
    const bag = (c: string, y: number, w: number, h: number, d: number, x = 0) => {
      m.part(c, (t) => bx(t, x, y, 0, w, h, d, 0.05), half);
      m.part('larch', (t) => {
        for (const s of [-1, 1]) bx(t, x + s * w * 0.3, y - 0.004, 0, 0.07, h + 0.008, d + 0.02, 0.01);
      }, half); // prettier-ignore
      m.part('brass', (t) => pipe(t, bend([x - 0.12, y + h / 2, -d / 2], [x, y + h / 2 + 0.02, -d / 2 - 0.12], [x + 0.12, y + h / 2, -d / 2], 5), 0.018, 5), shiny); // prettier-ignore
    };
    bag('plum', 0, 1.2, 0.36, 0.68);
    bag('sunflower', 0.36, 1.02, 0.3, 0.6, 0.05);
    // Stickers: everywhere they would have gone.
    (
      [
        ['pool', -0.46, 0.16, 0.09],
        ['poppy', 0.43, 0.2, 0.08],
        ['leaf', -0.02, 0.09, 0.07],
      ] as const
    ).forEach(([c, x, y, r]) =>
      // prettier-ignore
      m.part(c, (t) => plate(t, x, y, -0.342, r, 0.01, 12), matt),
    );
    m.toy(
      {
        name: 'the luggage',
        kind: 'once',
        secs: 4,
        sound: 'click',
        then: [['boing', 0.25], ['squeak', 0.9, 6]], // prettier-ignore
        says: [
          'Swimming trunks. Packed in 1720.',
          'Eleven pairs of trunks. No toothbrush.',
          'They’re very keen, those trunks.',
        ],
      },
      () => {
        const [y, h, w, d] = [0.66, 0.24, 0.86, 0.54];
        m.part('teal', (t) => {
          bx(t, 0, y, -d / 2 + 0.03, w, h, 0.06, 0.02);
          bx(t, 0, y, d / 2 - 0.03, w, h, 0.06, 0.02);
          for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.03), y, 0, 0.06, h, d, 0.02);
          bx(t, 0, y, 0, w, 0.05, d, 0.02);
        }, half); // prettier-ignore
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, y + h, d / 2], by: 1.9 }, () => {
          m.part('teal', (t) => bx(t, 0, y + h, 0, w, 0.09, d, 0.04), half);
        });
        m.appear([0, y + 0.06, 0], () =>
          m.cue({ after: 0.2 }, () => m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 0.16, every: 0.55 }, () => {
            m.part('silver', (t) => {
              const n = 40;
              pipe(t, Array.from({ length: n + 1 }, (_, i): V3 => [cos((i / 10) * TAU) * 0.11, y + 0.06 + (i / n) * 0.6, sin((i / 10) * TAU) * 0.11]), 0.017, 4); // prettier-ignore
            }, shiny); // prettier-ignore
            const q = y + 0.68;
            const cut: P2[] = [[-0.3, 0.42], [0.3, 0.42], [0.38, 0], [0.06, -0.02], [0, 0.17], [-0.06, -0.02], [-0.38, 0]]; // prettier-ignore
            m.part('poppy', (t) => board(t, cut.map(([a, b]): P2 => [a, b + q]), -0.05, 0.1, 0.02), matt);
            m.part('snow', (t) => {
              for (const [a, b] of [[-0.2, 0.3], [0.03, 0.29], [0.22, 0.2], [-0.23, 0.1], [0.25, 0.05]] as const) // prettier-ignore
                plate(t, a, q + b, -0.052, 0.04, 0.006, 9);
            }, flat); // prettier-ignore
          })), { after: 0.2 }); // prettier-ignore
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'digship',
  name: 'Hall of the ship',
  w: 14.6,
  d: 9.8,
  h: 4.6,
  shape: 'cut',
  floor: 'boards',
  paper: 'planks',
  paint: {
    floor: 'crust',
    floor2: 'larch',
    wall: 'lagoon',
    wall2: 'teal',
    trim: 'snow',
    wood: 'oak',
    one: 'teal',
    two: 'poppy',
    three: 'sunflower',
  },
  says: [
    'Mind the soup.',
    'We were only going for a week.',
    'Everything slides to the left. No. The other left.',
    'I packed the sun cream. Nobody asks about the sun cream.',
    'Is it me, or is the floor going up?',
    'He asks that every five minutes.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.6, top: 'round', glass: true, c: 'poppy' },
    ...[-2.6, 0, 2.6].map((along) => ({
      kind: 'window' as const,
      wall: 3,
      along,
      w: 1.9,
      h: 2.1,
      up: 1.35,
      top: 'arch' as const,
      bars: 'grid' as const,
      c: 'sunflower',
    })),
    ...[1, 5].flatMap((wall) =>
      [-2.5, 2.35].map((along) => ({
        kind: 'window' as const,
        wall,
        along,
        w: 0.95,
        h: 0.95,
        up: 2.3,
        top: 'round' as const,
        c: 'sunflower',
      })),
    ),
  ],
  pieces: [
    { p: 'in_digship_deck', at: [0, 0, 0] },
    { p: 'in_digship_cannon', at: [0, 0, 0] },
    { p: 'in_digship_parrot', at: [1.85, 0, 2.95] },
    { p: 'in_digship_galley', at: [-3.05, 0, 3.6], deg: 8 },
    { p: 'in_digship_luggage', at: [-5.3, 0, 3], deg: 42 },
    { p: 'in_digship_hammock', at: [4.95, 0, 3.05], deg: -4 },
    ...ribs(1, -3.4, -1.55, 1.3, 3.35),
    ...ribs(2, 0),
    ...ribs(3, -4.4, -1.3, 1.3, 4.4),
    ...ribs(5, -3.35, -1.65, 1.35, 3.4),
    { p: 'in_digship_chest', at: [-3.6, 0, -3.1], deg: 8 },
    { p: 'in_digship_beach', at: [3.9, 0, -3.7] },
    { p: 'in_digship_chair', at: [4.75, 0, -3.6], deg: 150 },
    { p: 'in_digship_map', wall: [5, -0.15, 1.85] },
    // (Where a phone held upright sees it from the door.)
    { p: 'in_digship_below', wall: [4, 0, 2.75] },
    { p: 'in_doormat', at: [0, 0, -4.2], o: { w: 1.4, skin: 'poppy' } },
  ],
};
export default room;
