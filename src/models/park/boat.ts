import { cos, sin } from '../maths';
import { nearer } from '../kit/drawing';
import { box, lathe, prismY, quad, type Tris, type V3 } from '../kit/geometry';
import { ball, folk, gem, rod, SHIRTS, solid, TURN, type Folk } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * The swing ship as somebody sits in it (docs/plans/theme-park.md, "The other rides, sat in"): HMS Quack. The city's own
 * (`park_ship`) is shut at the rail, with toys standing on its lid; this one is a boat one sits down in: a deck, two rows
 * of benches at either end that look at each other, and Quack at the prow. Its outline is the same, so that nothing leaps
 * as somebody gets on. In metres from the axle it hangs from, the prow at +x.
 */

const LONG = 11;
const WIDE = 1.55;
/** How high the axle of the city's is over the paving its measures were taken from (m). */
const AXLE = 9.5;

// (Its lines, by how far from the middle: −1 the stern, 1 the prow.)
const keel = (u: number) => 1.0 + 2.6 * u * u * u * u + 0.9 * u * u - AXLE;
const rail = (u: number) => 2.3 + 1.0 * u * u + 1.7 * u * u * u * u - AXLE;
const half = (u: number) => WIDE * Math.sqrt(Math.max(0.02, 1 - 0.86 * u * u * u * u));
const deck = (u: number) => Math.max(keel(u) + 0.18, rail(u) - 1.15 * (1 - u * u * u * u * u * u));

export interface Berth {
  /** Which end it is at: 1 the prow, −1 the stern. */
  end: 1 | -1;
  /** Where their hips are (m from the axle). */
  x: number;
  y: number;
  z: number;
}

const ROWS = [
  { u: 0.62, down: 0.25, at: [0, 0.85, -0.85] },
  { u: 0.38, down: 0.5, at: [0.85, -0.85] },
] as const;
/** The five places at an end, the best one first: right at the back, in the middle. */
const PLACES = ROWS.flatMap(({ u, down, at }) =>
  at.map((z) => ({ x: (u * LONG) / 2, y: rail(u) - down, z })),
);

/** Where somebody sits: whoever comes next sits at the other end. `turned`: the first of them at the prow. */
export function berthOf(seat: number, turned: boolean): Berth {
  const end = (seat % 2 === 0) === turned ? 1 : -1;
  const p = PLACES[(seat >> 1) % PLACES.length]!;
  return { end, x: p.x * end, y: p.y, z: p.z * end };
}

const PADS: readonly Role[] = ['frame', 'accent', 'sign', 'trim', 'door'];

/** `taken`: the seats players have; in the others sit the park's own guests, all with their hands up. */
export function boatShape(taken: ReadonlySet<number>, turned: boolean): Coloured {
  const m = new Maker(true);
  const us = Array.from({ length: 17 }, (_, i) => i / 8 - 1);
  m.part('boat', 'awning', (t) => {
    const ribs = us.map((u): V3[] => {
      const [x, b, c, w, f] = [(u * LONG) / 2, keel(u), rail(u), half(u), deck(u)];
      const side = (s: number): V3[] => [
        [x, b, s * w * 0.5],
        [x, b + (c - b) * 0.45, s * w * 0.94],
        [x, c, s * w],
        [x, c + 0.05, s * (w - 0.05)],
        [x, c, s * (w - 0.1)],
        [x, f, s * (w - 0.1) * 0.86],
      ];
      return [...side(1), ...side(-1).reverse()];
    });
    solid(t, ribs, [-1, 0, 0], [1, 0, 0]);
  });
  m.part('boat_deck', 'wood', (t) => {
    const at = (u: number, s: number): V3 => [(u * LONG) / 2, deck(u) + 0.012, s * (half(u) - 0.1) * 0.85];
    for (let i = 1; i + 2 < us.length; i++)
      quad(t, at(us[i]!, 1), at(us[i + 1]!, 1), at(us[i + 1]!, -1), at(us[i]!, -1));
  });
  nearer(m, 'boat_stripe', 'sign', (t) => {
    for (const s of [1, -1])
      solid(
        t,
        us.map((u): V3[] => {
          const [x, c, w] = [(u * LONG) / 2, rail(u), half(u)];
          return [
            [x, c - 0.14, s * (w - 0.02)],
            [x, c - 0.14, s * (w + 0.07)],
            [x, c + 0.09, s * (w + 0.07)],
            [x, c + 0.09, s * (w - 0.1)],
          ];
        }),
        [-1, 0, 0],
        [1, 0, 0],
      );
  });
  m.part('boat_arm', 'trim', (t) => {
    for (const z of [-1, 1])
      for (const x of [-1, 1])
        rod(t, [x * LONG * 0.3, rail(0.6) - 0.1, z * half(0.6)], [0, 0, z * 1.7], 0.11, 6);
  });
  nearer(m, 'boat_lamp', 'light', (t) => {
    for (const s of [-1, 1])
      for (let u = -0.95; u < 1; u += 0.158)
        gem(t, [(u * LONG) / 2, rail(u) + 0.17, s * (half(u) + 0.02)], 0.065);
  });

  // The benches, both rows at either end, looking at the middle; a pad for everybody, and a rail across their laps.
  for (const end of [-1, 1] as const)
    ROWS.forEach(({ u, down, at }, row) => {
      const [x, y, w] = [((u * LONG) / 2) * end, rail(u) - down, half(u) - 0.24];
      const between = (a: number, b: number) =>
        [x + Math.min(a * end, b * end), x + Math.max(a * end, b * end)] as const;
      m.part('bench', 'door', (t) => {
        box(t, ...between(-0.3, 0.44), y - 0.26, y - 0.16, -w, w);
        box(t, ...between(0.32, 0.44), y - 0.2, y + 0.84, -w, w);
      });
      at.forEach((z, i) =>
        nearer(m, 'bench_pad', PADS[(row * 3 + i + (end > 0 ? 2 : 0)) % PADS.length]!, (t) => {
          box(t, ...between(-0.28, 0.26), y - 0.17, y - 0.1, z - 0.27, z + 0.27);
          box(t, ...between(0.24, 0.33), y - 0.05, y + 0.78, z - 0.27, z + 0.27);
        }),
      );
      nearer(m, 'bench_rail', 'accent', (t) => rod(t, [x - 0.6 * end, y + 0.13, -w - 0.06], [x - 0.6 * end, y + 0.13, w + 0.06], 0.045, 8)); // prettier-ignore
      nearer(m, 'bench_post', 'trim', (t) => {
        for (const s of [-1, 1])
          rod(t, [x - 0.6 * end, deck(u * 0.9), s * w], [x - 0.6 * end, y + 0.13, s * w], 0.03, 5);
      });
    });

  quack(m);

  const guests: Folk[] = [];
  for (let seat = 0; seat < PLACES.length * 2; seat++) {
    if (taken.has(seat)) continue;
    const { end, x, y, z } = berthOf(seat, turned);
    guests.push({
      at: [x, y - 0.1, z],
      yaw: (end * Math.PI) / 2,
      shirt: SHIRTS[(seat * 3 + 1) % SHIRTS.length]!,
      hair: (['wood', 'metal', 'sign', 'awning'] as const)[seat % 4],
      arms: seat % 3 === 2 ? 'bar' : 'up',
      k: 0.95,
    });
  }
  folk(m, guests);
  return coloured(aloft(m), FAIR);
}

/** The duck at the prow, in the hat an admiral of a pond would wear, and its tail at the stern. */
function quack(m: Maker): void {
  const [x, y] = [LONG / 2 + 0.05, rail(1) + 0.55];
  m.part('duck', 'sign', (t) => {
    rod(t, [x - 0.45, y - 0.9, 0], [x, y + 0.3, 0], 0.42, 12, 0.36);
    lathe(t, [[0, y - 0.04], [0.44, y + 0.12], [0.7, y + 0.42], [0.74, y + 0.68], [0.6, y + 1.0], [0.34, y + 1.2], [0, y + 1.28]], 14, x + 0.08); // prettier-ignore
    rod(t, [-LONG / 2 + 0.3, rail(1) - 0.2, 0], [-LONG / 2 - 0.5, rail(1) + 0.75, 0], 0.4, 10, 0.08);
  });
  nearer(m, 'duck_beak', 'awning', (t) => {
    const at = x + 0.6;
    for (const [y0, y1, k] of [
      [y + 0.46, y + 0.6, 1],
      [y + 0.34, y + 0.43, 0.8],
    ] as const)
      prismY(t, [[at, -0.34 * k], [at + 0.62 * k, -0.22 * k], [at + 0.62 * k, 0.22 * k], [at, 0.34 * k]], y0, y1); // prettier-ignore
  });
  nearer(m, 'duck_white', 'trim', (t) => {
    for (const s of [-1, 1]) ball(t, [x + 0.42, y + 0.88, s * 0.42], 0.19, 10, 0.22);
  });
  nearer(m, 'duck_eye', 'metal', (t) => {
    for (const s of [-1, 1]) ball(t, [x + 0.54, y + 0.89, s * 0.49], 0.1, 8, 0.12);
  });
  // A bow tie, and the top hat with its band.
  nearer(m, 'duck_tie', 'accent', (t) => {
    ball(t, [x + 0.5, y - 0.02, 0], 0.11, 8);
    for (const s of [-1, 1]) solid(t, [[[x + 0.5, y - 0.02, s * 0.04]], [[x + 0.42, y - 0.2, s * 0.42], [x + 0.42, y + 0.16, s * 0.42], [x + 0.54, y + 0.16, s * 0.42], [x + 0.54, y - 0.2, s * 0.42]]], null, [0, 0, s]); // prettier-ignore
  });
  const hat = y + 1.14;
  m.part(
    'duck_hat',
    'door',
    (t) =>
    lathe(t, [[0, hat], [0.64, hat], [0.66, hat + 0.1], [0.38, hat + 0.14], [0.42, hat + 0.66], [0, hat + 0.72]], 14, x), // prettier-ignore
  );
  nearer(
    m,
    'duck_band',
    'frame',
    (t) =>
    lathe(t, [[0.37, hat + 0.13], [0.42, hat + 0.13], [0.43, hat + 0.29], [0.38, hat + 0.29]], 14, x), // prettier-ignore
  );
}

/**
 * Everybody's own little ship's wheel, and the stand it is on: what the player holds, about its hub (x right, y up, the
 * hub looks to +z). It goes round as the ship swings, and spins as they let go of it.
 */
export function helmShape(): Coloured {
  const m = new Maker(true);
  const r = 0.21;
  const n = 16;
  const at = (i: number, far: number): V3 => [cos((i * TURN) / n) * far, sin((i * TURN) / n) * far, 0];
  m.part('helm', 'wood', (t) => {
    const k = 0.026;
    const rings = Array.from({ length: n + 1 }, (_, i): V3[] =>
      [
        [r - k, -k],
        [r + k, -k],
        [r + k, k],
        [r - k, k],
      ].map(([far, z]): V3 => [at(i, far!)[0], at(i, far!)[1], z!]),
    );
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const q = (j + 1) % 4;
        quad(t, rings[i]![j]!, rings[i]![q]!, rings[i + 1]![q]!, rings[i + 1]![j]!);
      }
  });
  m.part('helm_spoke', 'accent', (t) => {
    for (let i = 0; i < 8; i++) {
      rod(t, at(i * 2, 0.03), at(i * 2, r + 0.03), 0.013, 6);
      rod(t, at(i * 2, r + 0.02), at(i * 2, r + 0.095), 0.014, 6, 0.021);
    }
  });
  m.part('helm_hub', 'sign', (t: Tris) => rod(t, [0, 0, -0.035], [0, 0, 0.04], 0.055, 10, 0.045));
  return coloured(aloft(m), FAIR);
}
export function standShape(): Coloured {
  const m = new Maker(true);
  m.part('helm_stand', 'trim', (t) => rod(t, [0, -0.85, -0.12], [0, -0.03, -0.055], 0.05, 8, 0.035));
  return coloured(aloft(m), FAIR);
}
