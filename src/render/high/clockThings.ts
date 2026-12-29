import { Color } from 'three';
import { ModelBuilder } from '../assets/builder';
import type { Made } from '../festivalModels';

/**
 * What comes out of the High Street's clock at noon, and shouldn't have been let in there. Which one a town has, its
 * street's name says (`streetSeed`): a friend's has another. Each rides a little trolley and looks along +x.
 */
export type ClockThing = 'goose' | 'cow' | 'bath' | 'washer' | 'snowman';
export const CLOCK_THINGS: readonly ClockThing[] = ['goose', 'cow', 'bath', 'washer', 'snowman'];

const C = (hex: string) => new Color(hex);
const WHITE = C('#fbfaf5');
const ORANGE = C('#ef8b2c');
const DARK = C('#2b2d31');
const PINK = C('#f1a6b4');
const SKIN = C('#e0b48f');
const SHINE = C('#dfe6ea');
const RED = C('#d9483b');
const BLUE = C('#5ec4e6');

function trolley(m: ModelBuilder): void {
  m.box(-0.5, 0.5, 0.1, 0.2, -0.36, 0.36, C('#7f5838'), C('#b98456'));
  for (const x of [-0.34, 0.34])
    for (const z of [-0.36, 0.36]) m.box(x - 0.1, x + 0.1, 0, 0.2, z - 0.03, z + 0.03, DARK);
}

const DRAW: Record<ClockThing, (m: ModelBuilder) => void> = {
  // It has a bow tie on, and thinks it runs the place.
  goose(m) {
    for (const z of [-0.1, 0.1]) m.box(-0.06, 0.1, 0.2, 0.45, z - 0.03, z + 0.03, ORANGE);
    m.box(-0.42, 0.28, 0.45, 0.86, -0.22, 0.22, WHITE);
    m.box(-0.58, -0.4, 0.66, 0.84, -0.1, 0.1, WHITE);
    m.box(0.16, 0.32, 0.8, 1.42, -0.08, 0.08, WHITE);
    m.box(0.14, 0.42, 1.34, 1.58, -0.11, 0.11, WHITE);
    m.box(0.42, 0.62, 1.38, 1.47, -0.06, 0.06, ORANGE);
    for (const z of [-0.115, 0.115]) m.box(0.3, 0.36, 1.47, 1.53, z - 0.01, z + 0.01, DARK);
    for (const z of [-0.12, 0.12]) m.box(0.3, 0.36, 1.0, 1.16, z - 0.07, z + 0.07, RED);
    for (const z of [-0.25, 0.25]) m.box(-0.36, 0.12, 0.55, 0.8, z - 0.03, z + 0.03, SHINE);
  },
  // Nobody can say how it got up there.
  cow(m) {
    for (const x of [-0.36, 0.26])
      for (const z of [-0.16, 0.16]) m.box(x - 0.07, x + 0.07, 0.2, 0.6, z - 0.07, z + 0.07, WHITE);
    m.box(-0.48, 0.38, 0.6, 1.12, -0.26, 0.26, WHITE);
    for (const [x, y, z] of [
      [-0.3, 0.72, -0.265],
      [0.12, 0.86, -0.265],
      [-0.16, 0.8, 0.265],
      [0.2, 0.7, 0.265],
    ] as const)
      m.box(x - 0.12, x + 0.12, y - 0.09, y + 0.12, z - 0.01, z + 0.01, DARK);
    m.box(0.36, 0.72, 0.92, 1.32, -0.17, 0.17, WHITE);
    m.box(0.7, 0.82, 0.92, 1.12, -0.15, 0.15, PINK);
    for (const z of [-0.1, 0.1]) m.box(0.72, 0.735, 1.18, 1.25, z - 0.03, z + 0.03, DARK);
    for (const z of [-0.23, 0.23]) m.box(0.44, 0.54, 1.18, 1.28, z - 0.07, z + 0.07, PINK);
    for (const z of [-0.12, 0.12]) m.box(0.46, 0.52, 1.32, 1.45, z - 0.03, z + 0.03, C('#e9d6b0'));
    // Its bell, that is the clock's as well.
    m.box(0.36, 0.5, 0.74, 0.9, -0.08, 0.08, C('#f5c542'));
    m.box(-0.1, 0.12, 0.5, 0.62, -0.12, 0.12, PINK);
  },
  // Somebody was in there, and sings on.
  bath(m) {
    for (const x of [-0.42, 0.42])
      for (const z of [-0.2, 0.2]) m.box(x - 0.05, x + 0.05, 0.2, 0.32, z - 0.05, z + 0.05, C('#f5c542'));
    m.box(-0.62, 0.62, 0.32, 0.8, -0.32, 0.32, WHITE, BLUE);
    m.box(-0.66, 0.66, 0.78, 0.86, -0.36, -0.29, WHITE);
    m.box(-0.66, 0.66, 0.78, 0.86, 0.29, 0.36, WHITE);
    m.box(-0.68, -0.6, 0.78, 0.9, -0.36, 0.36, WHITE);
    m.box(0.6, 0.68, 0.78, 0.86, -0.36, 0.36, WHITE);
    // Foam, a head with a shower cap on, a brush for a microphone, and two feet at the far end.
    for (let i = 0; i < 8; i++)
      m.dome(-0.42 + (i % 4) * 0.27, i < 4 ? -0.14 : 0.13, 0.13 + (i % 3) * 0.02, 0.79, WHITE, 2, 6);
    m.box(-0.44, -0.2, 0.84, 1.18, -0.12, 0.12, SKIN);
    m.dome(-0.32, 0, 0.18, 1.12, PINK, 3, 8);
    for (const z of [-0.05, 0.05]) m.box(-0.2, -0.185, 1.03, 1.08, z - 0.02, z + 0.02, DARK);
    m.box(-0.2, -0.185, 0.93, 0.98, -0.05, 0.05, RED);
    m.box(-0.1, -0.04, 0.8, 1.02, 0.12, 0.18, SKIN);
    m.box(-0.12, 0.02, 1.0, 1.06, 0.11, 0.19, C('#b98456'));
    for (const z of [-0.09, 0.09]) m.box(0.46, 0.54, 0.84, 1.06, z - 0.05, z + 0.05, SKIN);
  },
  // On its fastest programme.
  washer(m) {
    m.box(-0.36, 0.36, 0.2, 1.24, -0.36, 0.36, WHITE);
    m.box(0.36, 0.38, 1.04, 1.18, -0.32, 0.32, SHINE);
    m.box(0.38, 0.4, 1.07, 1.15, -0.28, -0.12, RED);
    m.box(0.38, 0.41, 1.07, 1.15, 0.18, 0.26, BLUE);
    const n = 12;
    const ring = (r: number, x: number, c: Color) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
        const p = (t: number) => [x, 0.64 + Math.cos(t) * r, Math.sin(t) * r];
        m.tri([x, 0.64, 0], p(a), p(b), 1, 0, 0, c);
      }
    };
    ring(0.3, 0.37, C('#9aa6ad'));
    ring(0.23, 0.38, BLUE);
    ring(0.1, 0.39, WHITE);
    // Two socks that got away: one on top, one over the side.
    m.box(-0.2, 0.1, 1.24, 1.32, -0.1, 0.02, RED);
    m.box(-0.12, 0.02, 0.96, 1.3, 0.36, 0.4, C('#f5c542'));
  },
  // All the year round. It isn't doing well.
  snowman(m) {
    m.cylinder(0, 0, 0.5, 0.2, 0.23, BLUE, 12);
    m.dome(0, 0, 0.4, 0.23, WHITE, 3, 9);
    m.dome(0.03, 0, 0.3, 0.55, WHITE, 3, 9);
    m.frustum(0.05, 0, 0.21, 0.24, 0.8, 0.98, WHITE, 8);
    m.dome(0.05, 0, 0.24, 0.98, WHITE, 3, 8);
    m.box(0.26, 0.52, 0.98, 1.04, -0.03, 0.03, ORANGE);
    for (const z of [-0.09, 0.09]) m.box(0.27, 0.3, 1.08, 1.13, z - 0.03, z + 0.03, DARK);
    m.box(-0.18, 0.28, 0.78, 0.86, -0.24, 0.24, RED);
    m.cylinder(0.03, 0, 0.28, 1.18, 1.21, C('#f0d48a'), 9);
    m.cylinder(0.03, 0, 0.17, 1.21, 1.38, C('#f0d48a'), 9);
    // A fan in its hand.
    m.box(0.1, 0.13, 0.62, 0.95, 0.34, 0.37, C('#7f5838'));
    m.box(0.09, 0.14, 0.88, 1.12, 0.24, 0.47, RED);
  },
};

export function clockThing(which: ClockThing): Made {
  const m = new ModelBuilder();
  trolley(m);
  DRAW[which](m);
  return { model: m.build(), lamps: [] };
}
