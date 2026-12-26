import { BoxGeometry, SphereGeometry, type BufferGeometry } from 'three';
import type { P3 } from './chunky';
import { Toy, type CarModel } from './toys';

/**
 * Big toy mirrors on whatever the player drives: from behind a lorry nobody sees who is at the wheel, but in its
 * mirrors there they are, cap and all. Where each is: how far forward, how high and how far out (m), and half its
 * height. (A scooter, a bubble and a boat have none: there is nothing over their driver.)
 */
export const MIRRORS: Partial<Record<CarModel, readonly [number, number, number, number]>> = {
  sedan: [0.78, 1.32, 1.18, 0.24],
  hatch: [0.64, 1.34, 1.16, 0.24],
  van: [1.72, 1.78, 1.36, 0.32],
  truck: [3.9, 2.8, 1.76, 0.46],
  estate: [0.72, 1.32, 1.22, 0.25],
  taxi: [0.72, 1.34, 1.22, 0.25],
  police: [0.72, 1.32, 1.22, 0.25],
  pickup: [1, 1.55, 1.3, 0.27],
  delivery: [2, 2.02, 1.42, 0.34],
  icecream: [1.9, 2.02, 1.44, 0.34],
  ambulance: [2.5, 2.3, 1.58, 0.38],
  fire: [3.6, 2.5, 1.68, 0.45],
  garbage: [3.2, 2.55, 1.68, 0.44],
  plough: [2.6, 2.45, 1.68, 0.42],
  bus: [5.55, 2.7, 1.8, 0.55],
};

/** (White takes the car's own paint.) */
const FRAME = '#ffffff';
const SKY = '#bfe0ec';

/** The colours of whoever looks out of them. */
export interface Face {
  cap: string;
  skin: string;
  hair: string;
}

/** Both of them in one piece, with whoever drives in them, or whoever sits beside in their own; null: it has none. */
export function mirrorsOf(model: CarModel, driver: Face, beside = driver): BufferGeometry | null {
  const at = MIRRORS[model];
  if (!at) return null;
  const [x, y, out, r] = at;
  const t = new Toy();
  const wide = r * 0.74;
  for (const s of [1, -1]) {
    const z = s * out;
    const { cap, skin, hair } = s > 0 ? beside : driver;
    const slab = (a: P3, b: P3, c: string) => {
      const half = (k: 0 | 1 | 2) => (a[k] + b[k]) / 2;
      t.add(new BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), c, [half(0), half(1), half(2)]);
    };
    // The arm, the frame, and the glass, which looks back.
    slab(
      [x - 0.03, y - 0.03, Math.min(z, z - s * 0.5)],
      [x + 0.04, y + 0.03, Math.max(z, z - s * 0.5)],
      FRAME,
    );
    t.block([x - r * 0.18, y - r, z - wide], [x + r * 0.22, y + r, z + wide], FRAME, r * 0.2);
    slab([x - r * 0.22, y - r * 0.84, z - wide * 0.8], [x, y + r * 0.84, z + wide * 0.8], SKY);
    const ball = (k: number, c: string, dy: number, dz: number, deep: number, sides = 10) =>
      t.add(new SphereGeometry(r * k, sides, sides * 0.6), c, [x - r * 0.22, y + r * dy, z + r * dz], (v) => {
        v.x *= deep;
      });
    // Their head, all but flat in it, looking out: hair, face, eyes and cap.
    ball(0.57, hair, -0.16, 0, 0.16, 8);
    ball(0.52, skin, -0.18, 0, 0.3);
    for (const e of [1, -1]) ball(0.075, '#26282d', -0.12, e * 0.2, 4.2, 6);
    t.add(
      new SphereGeometry(r * 0.6, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2),
      cap,
      [x - r * 0.22, y + r * 0.06, z],
      (v) => {
        v.x *= 0.36;
      },
    );
    slab([x - r * 0.6, y + r * 0.04, z - r * 0.44], [x - r * 0.2, y + r * 0.14, z + r * 0.44], cap);
  }
  return t.build();
}
