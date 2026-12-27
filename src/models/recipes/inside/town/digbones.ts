import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { cos, drum, lathe, p, pipe, sin, soft, v, type Tris, type V3 } from '../../../../inside/shapes';
import { bx, disc, egg, half, lit, ring, rod, shiny } from './_town';

/**
 * The diggers' hall (docs/plans/the-dig.md): the big one brushes the small one, who brushes the smaller one, who brushes
 * whoever stands on the spot. Two of them at it, and one has been dug up. The snail is on its way to the far wall.
 */

const matt = { gloss: 0 };
const BONE = 'ivory';
const SHADE = 'linen';

/** A hard hat, its brim at 0, looking at −z, for a head so wide. */
function hardHat(m: RoomMaker, r: number, on = false): void {
  m.part('sunflower', (t) => {
    lathe(t, [p(r * 1.3, 0), p(r * 1.3, r * 0.07), p(r * 1.02, r * 0.12), p(r, r * 0.42), p(r * 0.72, r * 0.82), p(r * 0.3, r * 0.98), p(0, r)], 18); // prettier-ignore
    lathe(t, [p(0, r * 0.02), p(r * 1.3, 0)], 18);
    soft(t, -r * 0.14, r * 0.14, r * 0.5, r * 1.08, -r * 0.7, r * 0.7, r * 0.06);
  }, shiny); // prettier-ignore
  m.part('gunmetal', (t) => pipe(t, [v(0, r * 0.5, -r * 0.8), v(0, r * 0.5, -r * 1.12)], [r * 0.2, r * 0.24], 12)); // prettier-ignore
  m.part('butter', (t) => pipe(t, [v(0, r * 0.5, -r * 1.12), v(0, r * 0.5, -r * 1.15)], r * 0.19, 12), lit);
  if (on) m.lamp([0, r * 0.4, -r * 1.6], 'butter', 0.9, 4);
}

/** A dinosaur's head, its neck at 0, looking at −z, smiling: a metre from its eyes to its nose. */
function skull(m: RoomMaker, near: boolean): void {
  const [n, k] = near ? [14, 9] : [9, 6];
  m.part(BONE, (t) => {
    egg(t, 0, 0.3, 0, 0.5, 0.46, 0.6, n, k);
    egg(t, 0, 0.16, -0.78, 0.37, 0.27, 0.74, n, k);
    for (const s of [-1, 1]) egg(t, s * 0.3, 0.52, -0.32, 0.16, 0.1, 0.22, 8, 5);
  }, half); // prettier-ignore
  m.part(SHADE, (t) => egg(t, 0, -0.24, -0.62, 0.32, 0.1, 0.7, n, k - 2), half);
  m.part('ink', (t) => {
    for (const s of [-1, 1]) {
      egg(t, s * 0.4, 0.36, -0.36, 0.1, 0.16, 0.15, 9, 6);
      egg(t, s * 0.13, 0.3, -1.42, 0.045, 0.035, 0.05, 6, 4);
    }
  }, matt); // prettier-ignore
  m.part('snow', (t) => {
    for (const s of [-1, 1]) {
      egg(t, s * 0.47, 0.42, -0.42, 0.03, 0.04, 0.04, 6, 4);
      for (let i = 0; i < 6; i++) bx(t, s * (0.33 - i * i * 0.008), -0.17, -0.42 - i * 0.17, 0.06, 0.14 - i * 0.008, 0.1, 0.015); // prettier-ignore
    }
  }, half); // prettier-ignore
  m.at({ at: [0, 0.56, 0.02] }, () => hardHat(m, 0.56, near));
}

/** A bone with two knobs at either end. */
function bone(t: Tris, a: V3, b: V3, r: number): void {
  pipe(t, [a, b], [r, r], 8);
  for (const e of [a, b]) for (const o of [-0.6, 0.6]) egg(t, e[0] + o * r, e[1], e[2], r * 1.25, r * 1.25, r * 1.25, 8, 5); // prettier-ignore
}

/** A brush in a hand of bones: from where it is held to the tips of its bristles, `l` long. */
function brush(m: RoomMaker, a: V3, b: V3, k: number): void {
  const at = (u: number): V3 =>
    v(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
  m.part('oak', (t) => pipe(t, [at(-0.3), at(0.45)], [0.035 * k, 0.055 * k], 8), half);
  m.part('steel', (t) => pipe(t, [at(0.42), at(0.6)], [0.1 * k, 0.12 * k], 10), shiny);
  m.part('straw', (t) => pipe(t, [at(0.6), at(1)], [0.12 * k, 0.2 * k], 10), matt);
  m.part(BONE, (t) => egg(t, a[0], a[1], a[2], 0.1 * k, 0.09 * k, 0.1 * k, 8, 5), half);
}

/** One of the found ones, on all fours, looking at −z, as high as a person at size 1: all but the arm with the brush. */
function found(m: RoomMaker): void {
  m.part(BONE, (t) => {
    // Its back, and its tail up behind.
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const [y, z] = [0.86 + 0.42 * (1 - u) * (1 - u) + 0.12 * sin(u * 6), -0.55 + u * 2.3];
      egg(t, 0, y, z, 0.1 - u * 0.055, 0.09 - u * 0.045, 0.11, 8, 5);
      if (i < 8) egg(t, 0, y + 0.12, z + 0.03, 0.025, 0.08, 0.045, 6, 4);
    }
    for (let i = 0; i < 3; i++) egg(t, 0, 1.36 + i * 0.09, -0.64 - i * 0.09, 0.08, 0.08, 0.08, 8, 5);
    egg(t, 0, 0.88, 0.42, 0.26, 0.15, 0.18, 10, 6);
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        const z = -0.36 + i * 0.17;
        const y = 1.14 - i * 0.05;
        pipe(t, [v(0, y, z), v(s * 0.24, y - 0.08, z), v(s * 0.29, y - 0.3, z), v(s * 0.14, y - 0.48, z)], [0.035, 0.035, 0.03, 0.02], 5); // prettier-ignore
      }
    for (const s of [-1, 1]) {
      bone(t, v(s * 0.22, 0.86, 0.42), v(s * 0.42, 0.44, -0.02), 0.06);
      bone(t, v(s * 0.42, 0.44, -0.02), v(s * 0.38, 0.08, 0.42), 0.05);
    }
    bone(t, v(0.16, 1.2, -0.44), v(0.34, 0.6, -0.62), 0.045);
    bone(t, v(0.34, 0.6, -0.62), v(0.3, 0.07, -0.86), 0.04);
  }, half); // prettier-ignore
  m.at({ at: [0, 1.6, -0.82], scale: 0.52, lean: 14 }, () => skull(m, false));
}
/** Its shoulder, which that arm turns about. */
const SHOULDER: V3 = [-0.16, 1.2, -0.44];
function arm(m: RoomMaker): void {
  m.part(BONE, (t) => {
    bone(t, SHOULDER, v(-0.34, 0.86, -0.72), 0.045);
    bone(t, v(-0.34, 0.86, -0.72), v(-0.16, 0.8, -1.08), 0.036);
  }, half); // prettier-ignore
  brush(m, v(-0.16, 0.79, -1.08), v(-0.02, 0.38, -1.5), 0.75);
}

/** Where they are, big to small, and where the one who is found stands: x, z, which way (degrees), how big. */
const CHAIN = [
  { x: 1.5, z: 0.9, deg: 78, size: 1.05 },
  { x: -1.35, z: 0.5, deg: 72, size: 0.58 },
] as const;
const SPOT = { x: -3.1, z: -0.35 } as const;

export const chain = piece({
  id: 'in_digbones_chain',
  name: 'The digger, who was at it already',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { sand: skin('sand') },
  build(o, m) {
    // The earth they are at, a hand high, with string over it.
    m.part(o.sand, (t) => {
      soft(t, -2.5, 5.6, 0, 0.12, -0.9, 3.1, 0.06);
      egg(t, 4.6, 0.1, 2.2, 1.6, 0.5, 1.1, 14, 6);
      egg(t, -0.6, 0.1, 2.6, 1.3, 0.34, 0.7, 12, 6);
    }, matt); // prettier-ignore
    m.part('snow', (t) => {
      for (const x of [-1.4, 0.6, 2.6]) bx(t, x, 0.125, 1.1, 0.025, 0.012, 3.8, 0.003);
      for (const z of [-0.2, 1.8]) bx(t, 1.5, 0.125, z, 7.8, 0.012, 0.025, 0.003);
    }, matt); // prettier-ignore
    m.solid(-1.0, 5.6, -0.2, 3.1, 2.6);
    m.solidRound(-1.35, 0.5, 0.55, 1.2);

    // The big one: no more than its head and an arm, over the whole length of its neck, from behind the heap.
    const [hx, hz] = [4.1, 1.15];
    m.part(BONE, (t) => {
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        egg(t, hx + 0.5 + u * 0.9, 2.05 - u * 1.35, hz + 0.5 + u * 0.9, 0.3, 0.27, 0.27, 11, 7);
        egg(t, hx + 0.52 + u * 0.9, 2.42 - u * 1.35, hz + 0.6 + u * 0.9, 0.07, 0.2, 0.12, 7, 5);
      }
    }, half); // prettier-ignore
    m.at({ at: [hx, 2.15, hz], deg: 84, scale: 1.12, lean: 16 }, () => skull(m, true));

    /** An arm that brushes as long as its toy is on, `late` seconds after it. */
    const works = (late: number, by: number, at: V3, make: () => void) =>
      m.cue({ after: late }, () => m.move({ k: 'swing', axis: [0, 1, 0], at, by, every: 0.8 }, make));
    const reach = () => {
      m.part(BONE, (t) => {
        bone(t, v(hx + 0.6, 1.3, hz - 1.2), v(hx - 0.55, 1.16, hz - 0.95), 0.13);
      }, half); // prettier-ignore
      brush(m, v(hx - 0.6, 1.15, hz - 0.95), v(hx - 1.75, 0.85, hz - 0.35), 2.1);
    };
    const dust = (x: number, y: number, z: number, after: number, k: number) => {
      for (let i = 0; i < 3; i++)
        m.cue({ after: after + i * 0.55, lasts: 0.9 }, () =>
          m.move({ k: 'show', at: [x, y, z] }, () =>
            m.move({ k: 'bob', way: [0, 0.3 * k, 0], every: 1.8 }, () =>
              m.part(o.sand, (t) => {
                egg(t, x + (i - 1) * 0.2 * k, y, z, 0.16 * k, 0.12 * k, 0.14 * k, 8, 5);
                egg(t, x + (i - 1) * 0.1 * k, y + 0.12 * k, z - 0.08 * k, 0.1 * k, 0.08 * k, 0.1 * k, 7, 4);
              }, matt),
            ),
          ),
        ); // prettier-ignore
    };

    // The handle: whoever turns it has the big one at work, and then the next.
    const [cx, cz] = [2.1, -1.75];
    m.solidRound(cx, cz, 0.3, 1.1);
    m.part('teal', (t) => {
      drum(t, cx, cz, 0, 0.08, 0.28, 16, 0.02);
      lathe(t, [p(0, 0.05), p(0.15, 0.05), p(0.1, 0.4), p(0.13, 0.9), p(0, 0.96)], 12, cx, cz);
    }, half); // prettier-ignore
    const crank = m.toy(
      {
        name: 'the handle',
        kind: 'once',
        secs: 7,
        sound: 'creak',
        tread: true,
        then: [['scratch', 0.5, -7], ['scratch', 1.3, -7], ['scratch', 1.8, 0], ['scratch', 2.6, 0], ['giggle', 3.6, 7]], // prettier-ignore
        says: [
          'Gently, gently. Another hundred years and it’s done.',
          'It found this one. This one found that one.',
          'Nobody has asked them to stop.',
        ],
      },
      () => {
        m.part('teal', (t) => disc(t, cx, 0.02, cz - 0.75, 0.33, 20), { crease: 0, casts: false, pad: true });
        m.part('snow', (t) => ring(t, cx, 0.026, cz - 0.75, 0.25, 0.29, 20), { crease: 0, casts: false });
        m.move({ k: 'spin', axis: [0, 0, 1], at: [cx, 0.98, cz - 0.16], rate: 0.8 }, () => {
          m.part('gunmetal', (t) => {
            pipe(t, [v(cx, 0.98, cz + 0.05), v(cx, 0.98, cz - 0.2)], 0.045, 9);
            pipe(t, [v(cx, 0.98, cz - 0.18), v(cx + 0.26, 0.98, cz - 0.18)], 0.03, 7);
          }, half); // prettier-ignore
          m.part('tomato', (t) => egg(t, cx + 0.26, 0.98, cz - 0.27, 0.05, 0.05, 0.09, 9, 6), shiny);
        });
        m.far(() => works(0.2, 0.16, [hx + 0.6, 1.3, hz - 1.2], reach));
        const { x, z, deg, size } = CHAIN[0];
        m.far(() =>
          m.at({ at: [x, 0.12, z], deg, scale: size }, () => works(1.2, 0.3, SHOULDER, () => arm(m))),
        );
        m.far(() => dust(x + 1.3, 0.9, z - 0.1, 0.8, 1.3));
      },
    );
    m.place([cx, 0, cz - 0.85], 'play', 'stand', 180);

    CHAIN.forEach(({ x, z, deg, size }) => m.at({ at: [x, 0.12, z], deg, scale: size }, () => found(m)));

    // The spot, for whoever wants to be found.
    const { x: sx, z: sz } = SPOT;
    m.part(o.sand, (t) => drum(t, sx, sz, 0, 0.05, 0.62, 24, 0.02), matt);
    const spot = m.toy(
      {
        name: 'the spot',
        kind: 'once',
        secs: 7,
        sound: 'swish',
        tread: true,
        then: [['scratch', 0.4, 7], ['scratch', 1.2, 9], ['scratch', 2, 7], ['giggle', 2.6, 9]], // prettier-ignore
        says: [
          'Hold still. It’s nearly found all of you.',
          'It’s one of the tall ones! In good condition.',
          'Mind the ears.',
          'You were under a lot of dust.',
        ],
      },
      () => {
        m.part('tomato', (t) => disc(t, sx, 0.056, sz, 0.46, 24), { crease: 0, casts: false, pad: true });
        m.part('snow', (t) => {
          ring(t, sx, 0.06, sz, 0.34, 0.39, 24);
          for (const s of [-1, 1]) egg(t, sx + s * 0.1, 0.055, sz - 0.02, 0.055, 0.008, 0.13, 8, 4);
        }, { crease: 0, casts: false }); // prettier-ignore
        const { x, z, deg, size } = CHAIN[1];
        m.far(() =>
          m.at({ at: [x, 0.12, z], deg, scale: size }, () => works(0.2, 0.42, SHOULDER, () => arm(m))),
        );
        m.far(() => dust(sx + 0.5, 0.55, sz + 0.2, 0.5, 1));
      },
    );
    m.place([sx, 0.05, sz], 'play', 'stand', 180);

    // One at the handle and one on the spot: that is a find, and gets a label like any other.
    m.pair(crank, spot, {
      after: 1.6,
      then: [['ring', 1.6], ['cheer', 2]],
      says: ['A whole one! With shoes on!', '“Visitor, nearly complete. Do not feed.”', 'You’re in the collection now.'],
    }, () => {
      for (const s of [-1, 1]) {
        m.part('sunflower', (t) => {
          drum(t, sx + s * 0.85, sz - 0.5, 0, 0.05, 0.16, 14, 0.015);
          pipe(t, [v(sx + s * 0.85, 0.04, sz - 0.5), v(sx + s * 0.85, 0.92, sz - 0.5)], 0.03, 8);
          egg(t, sx + s * 0.85, 0.96, sz - 0.5, 0.06, 0.06, 0.06, 9, 6);
        }, shiny); // prettier-ignore
      }
      m.part('tomato', (t) => pipe(t, [v(sx - 0.85, 0.86, sz - 0.5), v(sx - 0.4, 0.68, sz - 0.5), v(sx, 0.62, sz - 0.5), v(sx + 0.4, 0.68, sz - 0.5), v(sx + 0.85, 0.86, sz - 0.5)], 0.03, 7), matt); // prettier-ignore
      // (A golden arch over them, with a star on top: the find of the year.)
      m.part('sunflower', (t) => {
        const way = Array.from({ length: 13 }, (_, i): V3 => {
          const a = (i / 12) * Math.PI;
          return v(sx + cos(a) * 0.95, 1.6 + sin(a) * 0.85, sz + 0.55);
        });
        pipe(t, [v(sx + 0.95, 0, sz + 0.55), ...way, v(sx - 0.95, 0, sz + 0.55)], 0.05, 7);
        egg(t, sx, 2.55, sz + 0.55, 0.17, 0.17, 0.08, 10, 6);
      }, shiny); // prettier-ignore
      m.lamp([sx, 2.4, sz - 0.6], 'butter', 1.8, 4);
    }); // prettier-ignore
  },
});

/** Its ribs, off the shelf: eight of them on a stand, in tune but for one. */
export const ribs = piece({
  id: 'in_digbones_ribs',
  name: 'Eight ribs',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('oak') },
  build(o, m) {
    const NOTES = [0, 2, 4, 7, 9, 11, 14, 16] as const;
    m.solid(-1.5, 1.5, -0.34, 0.4, 0.95);
    m.part(o.skin, (t) => {
      for (const s of [-1, 1]) {
        soft(t, -1.5, 1.5, 0.72, 0.8, s * 0.24 - 0.04, s * 0.24 + 0.04, 0.02);
        for (const e of [-1.36, 1.36]) rod(t, v(e, 0, s * 0.3), v(e, 0.74, s * 0.24), 0.04, 7);
      }
    }, half); // prettier-ignore
    NOTES.forEach((note, i) => {
      const x = 1.26 - i * 0.36;
      const l = 0.44 - i * 0.026;
      m.toy(
        {
          name: `rib number ${i + 1}`,
          kind: 'once',
          secs: 0.7,
          sound: 'musicbox',
          ...(note ? { note } : {}),
          says: i === 5 ? ['That one has always been a bit flat.'] : [],
        },
        () =>
          m.move({ k: 'open', way: [0, 0.13, 0], time: 0.09 }, () =>
            m.part(i % 2 ? SHADE : BONE, (t) => {
              pipe(t, [v(x, 0.8, -l), v(x, 0.95, -l * 0.5), v(x, 0.99, 0), v(x, 0.95, l * 0.5), v(x, 0.8, l)], [0.045, 0.07, 0.075, 0.07, 0.05], 8); // prettier-ignore
              for (const e of [-l, l]) egg(t, x, 0.8, e, 0.075, 0.065, 0.065, 8, 5);
            }, half),
          ), // prettier-ignore
      );
    });
    m.place([0, 0, -0.95], 'play', 'stand', 180);
  },
});

/** The snail, on its way: a white line where it set out in the spring, a flag where it is expected in the next. */
export const race = piece({
  id: 'in_digbones_snail',
  name: 'The snail',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_, m) {
    m.part('snow', (t) => {
      for (const x of [2.1, -2.1]) bx(t, x, 0.004, 0, 0.06, 0.006, 0.6, 0.002);
    }, { crease: 0, casts: false }); // prettier-ignore
    m.part('steel', (t) => rod(t, v(-2.1, 0, 0.34), v(-2.1, 0.62, 0.34), 0.012, 6), half);
    m.part('ink', (t) => bx(t, -1.97, 0.42, 0.34, 0.25, 0.2, 0.012, 0.003), matt);
    m.part('snow', (t) => {
      for (const [x, y] of [[-2.03, 0.42], [-1.91, 0.52]] as const) bx(t, x, y, 0.34, 0.12, 0.1, 0.018, 0.002);
    }, matt); // prettier-ignore
    m.toy(
      {
        name: 'the snail',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        note: -6,
        says: [
          'It’s in the lead.',
          'Expected at the flag in the spring.',
          'Please don’t help it. It’s about the taking part.',
        ],
      },
      () =>
        m.move({ k: 'ride', way: [-4.2, 0, 0], every: 900, phase: 0.31 }, () =>
          m.at({ at: [2.1, 0, 0], scale: 1.7 }, () =>
            m.move({ k: 'open', way: [0, 0.12, 0], time: 0.15 }, () => {
              m.part('apricot', (t) => {
                egg(t, 0, 0.035, 0, 0.17, 0.035, 0.055, 12, 5);
                egg(t, -0.14, 0.085, 0, 0.045, 0.065, 0.04, 9, 5);
                for (const s of [-1, 1]) rod(t, v(-0.15, 0.13, s * 0.02), v(-0.19, 0.21, s * 0.035), 0.008, 5);
              }, half); // prettier-ignore
              m.part('ink', (t) => {
                for (const s of [-1, 1]) egg(t, -0.19, 0.212, s * 0.036, 0.013, 0.013, 0.013, 6, 4);
              }, shiny); // prettier-ignore
              m.part('coral', (t) => egg(t, 0.03, 0.135, 0, 0.11, 0.105, 0.075, 14, 8), shiny);
              m.part('snow', (t) => {
                for (const s of [-1, 1]) for (const r of [0.028, 0.055]) egg(t, 0.03, 0.135, s * 0.07, r, r, 0.01 + (0.055 - r) * 0.3, 10, 4); // prettier-ignore
              }, { casts: false }); // prettier-ignore
            }),
          ),
          false,
        ),
    ); // prettier-ignore
    m.place([0.6, 0, -0.9], 'watch', 'stand', 180);
  },
});

/** Hard hats must be worn: five on pegs, and an empty one for whoever has theirs on. */
export const pegs = piece({
  id: 'in_digbones_pegs',
  name: 'Hats on pegs',
  shelf: 'walls',
  zero: 'back',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -1.5, 1.5, 1.62, 1.8, -0.06, 0, 0.02), half);
    m.part('sunflower', (t) => {
      for (let i = 0; i < 6; i++) rod(t, v(-1.25 + i * 0.5, 1.7, -0.04), v(-1.25 + i * 0.5, 1.74, -0.2), 0.022, 7);
    }, shiny); // prettier-ignore
    m.toy(
      {
        name: 'the hard hats',
        kind: 'once',
        secs: 2.6,
        sound: 'clunk',
        then: [['clunk', 0.15, 2], ['clunk', 0.3, 4], ['clunk', 0.45, 7], ['clunk', 0.6, 9]], // prettier-ignore
        says: ['Hard hats must be worn.', 'One size. It’s the wrong one.', 'The spare one is the snail’s.'],
      },
      () => {
        for (let i = 0; i < 5; i++)
          m.cue({ after: i * 0.15, lasts: 0.4 }, () =>
            m.move({ k: 'open', way: [0, 0.18, -0.05], time: 0.12 }, () =>
              m.at({ at: [-1.25 + i * 0.5, 1.6, -0.16], lean: -62 }, () => hardHat(m, i === 4 ? 0.08 : 0.17)),
            ),
          );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'digbones',
  name: 'Hall of the digger',
  w: 13.4,
  d: 9.6,
  h: 4.3,
  shape: 'square',
  floor: 'concrete',
  paper: 'half',
  paint: {
    floor: 'biscuit',
    floor2: 'biscuit',
    wall: 'ivory',
    wall2: 'teal',
    trim: 'snow',
    wood: 'oak',
    one: 'teal',
    two: 'poppy',
    three: 'sunflower',
  },
  says: [
    'We thought it was a bath.',
    'So who dug up the snail?',
    'I’ve been here since it was a boat.',
    'It’s very good about being looked at.',
    'He says there’s a smaller one still. He’s looking into it.',
    'Hats on, please. It might wake up tidy.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.5, top: 'round', glass: true, c: 'poppy' },
    { kind: 'window', wall: 'left', along: 0, w: 1.6, h: 1.2, up: 2.3 },
    { kind: 'window', wall: 'right', along: 0, w: 1.6, h: 1.2, up: 2.3 },
  ],
  pieces: [
    { p: 'in_digbones_chain', at: [0, 0, 1.1] },
    { p: 'in_digbones_ribs', at: [4.3, 0, -2.5], deg: 20 },
    { p: 'in_digbones_snail', at: [-3.4, 0, -2.9] },
    { p: 'in_digbones_pegs', wall: ['back', 2.2, 0] },
    { p: 'in_doormat', at: [0, 0, -4.1], o: { w: 1.4, skin: 'poppy' } },
  ],
};
export default room;
