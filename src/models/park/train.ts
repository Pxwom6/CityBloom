import type { Colour } from '../kit/colours';
import { linear } from '../kit/colours';
import { nearer } from '../kit/drawing';
import { box, cap, softRect, type Tris, type V3 } from '../kit/geometry';
import { ball, folk, put, rod, SHIRTS, solid } from '../kit/parkToys';
import { Maker, type KitPart } from '../kit/piece';
import { colourOf, finish } from '../kit/recipe';
import { sin } from '../maths';
import { TRI_FAR, TRI_NEAR } from '../baked';
import type { Role } from '../roles';
import { FAIR } from './colours';

/**
 * A coaster's train (docs/plans/theme-park.md): three kinds of car, two toy people in each, and their arms, which are a
 * piece of their own so that whoever draws them can put them up. A car's nose looks to −z and its wheels stand on the
 * middle of the rails; the arms turn about their shoulders (`ARMS`), 0 on the bar and `ARMS.up` in the air.
 */

export type TrainLook = 'caterpillar' | 'dipper' | 'noodle';
export type CarKind = 'front' | 'middle' | 'back';

/** Where the arms turn, about the axle across the car (m); for hands in the air, how far (radians) and how much longer. */
export const ARMS = { y: 1.17, z: 0.24, up: 1.52, reach: 1.75 } as const;
const SEAT = { y: 0.62, z: 0.3, x: 0.37 } as const;

/** What each train wears over the park's colours. */
export const TRAIN_PAINT: Record<TrainLook, Partial<Record<Role, Colour>>> = {
  caterpillar: { ...FAIR, accent: 'slime', awning: 'poppy' },
  dipper: { ...FAIR, accent: 'poppy' },
  noodle: { ...FAIR, accent: 'blue' },
};

const ring = (w: number, l: number, y: number, z = 0, soft = 0.3): V3[] =>
  softRect(w, l, Math.min(w, l) * soft, 1).map(([x, q]) => [x, y, q + z]);
const tub =
  (rings: V3[][]) =>
  (t: Tris): void => {
    solid(t, rings, [0, -1, 0], [0, 1, 0]);
  };

/** What every car has: wheels, a tub, a seat back, a bar and the two in it. */
function car(m: Maker, skin: Role, trim: Role, seed: number): void {
  m.part('car_wheel', 'metal', (t) => box(t, -0.72, 0.72, -0.12, 0.2, -0.85, 0.85));
  m.part('car', skin, tub([ring(1.3, 2.1, 0.12), ring(1.56, 2.34, 0.42), ring(1.6, 2.36, 0.9)]));
  m.part('car_trim', trim, tub([ring(1.62, 2.38, 0.84), ring(1.72, 2.48, 0.92), ring(1.62, 2.38, 1.0)]));
  // What they sit in: dark, just under the rim.
  m.part('car_in', 'metal', (t) => cap(t, ring(1.36, 1.7, 1.02, 0.1), [0, 1, 0]));
  m.part('car_seat', skin, tub([ring(1.4, 0.3, 0.9, 0.92), ring(1.3, 0.24, 1.62, 1.0)]));
  nearer(m, 'car_bar', trim, (t) => rod(t, [-0.72, 1.12, -0.28], [0.72, 1.12, -0.28], 0.06, 5));
  folk(
    m,
    [-1, 1].map((s, i) => ({
      at: [s * SEAT.x, SEAT.y, SEAT.z] as V3,
      shirt: SHIRTS[(seed * 2 + i * 3) % SHIRTS.length]!,
      hair: (['metal', 'sign', 'awning', 'wood'] as const)[(seed + i * 2) % 4],
      skin: (seed + i) % 3 === 1 ? ('metal' as const) : ('wood' as const),
      arms: null,
    })),
  );
}

/** A face on the front of a car: two big eyes and a grin, looking to −z from `z`. */
function face(m: Maker, y: number, z: number, k: number): void {
  nearer(m, 'face_white', 'trim', (t) => {
    for (const s of [-1, 1]) ball(t, [s * 0.32 * k, y, z], 0.26 * k, 8, 0.32 * k);
  });
  nearer(m, 'face_eye', 'metal', (t) => {
    for (const s of [-1, 1]) ball(t, [s * 0.29 * k, y - 0.03, z - 0.19 * k], 0.12 * k, 6, 0.17 * k);
  });
  nearer(m, 'face_grin', 'metal', (t) => {
    const at = (i: number): V3 => [
      (i - 2) * 0.17 * k,
      y - 0.5 * k - sin(((i + 0.0) / 4) * Math.PI) * 0.16 * k,
      z - 0.12 * k,
    ];
    for (let i = 0; i < 4; i++) rod(t, at(i), at(i + 1), 0.045 * k, 4);
  });
}

function build(look: TrainLook, kind: CarKind, seed: number): KitPart[] {
  const m = new Maker(true);
  const front = kind === 'front';
  if (look === 'caterpillar') {
    car(m, 'accent', 'sign', seed);
    // Boots, in step.
    nearer(m, 'boot', 'awning', (t) => {
      for (const s of [-1, 1])
        for (const z of [-0.6, 0.6]) box(t, s * 0.92 - 0.17, s * 0.92 + 0.17, -0.1, 0.22, z - 0.3, z + 0.2);
    });
    nearer(m, 'spot', 'sign', (t) => {
      for (const s of [-1, 1]) for (const z of [-0.62, 0, 0.62]) ball(t, [s * 0.76, 0.56, z], 0.17, 6);
    });
    if (front) {
      m.part('head', 'accent', (t) => ball(t, [0, 1.12, -1.36], 0.92, 10, 0.86));
      face(m, 1.36, -2.1, 1.05);
      nearer(m, 'feeler', 'metal', (t) => {
        for (const s of [-1, 1]) rod(t, [s * 0.3, 1.8, -1.36], [s * 0.62, 2.5, -1.6], 0.05, 4);
      });
      nearer(m, 'feeler_ball', 'awning', (t) => {
        for (const s of [-1, 1]) ball(t, [s * 0.64, 2.56, -1.62], 0.17, 6);
      });
    }
    if (kind === 'back')
      m.part('tail', 'accent', (t) => rod(t, [0, 0.7, 1.0], [0, 1.25, 1.9], 0.34, 7, 0.06));
  } else if (look === 'dipper') {
    car(m, 'accent', 'sign', seed);
    // Gold scrolls down the sides, and a lamp in front.
    nearer(m, 'scroll', 'sign', (t) => {
      for (const s of [-1, 1]) {
        rod(t, [s * 0.8, 0.44, -0.95], [s * 0.8, 0.72, 0], 0.05, 4);
        rod(t, [s * 0.8, 0.72, 0], [s * 0.8, 0.44, 0.95], 0.05, 4);
      }
    });
    if (front) {
      m.part(
        'nose',
        'accent',
        tub([ring(1.2, 0.7, 0.14, -1.3), ring(1.46, 1.1, 0.5, -1.36), ring(1.3, 0.7, 0.98, -1.2)]),
      );
      nearer(m, 'nose_ring', 'sign', (t) =>
        put(t, [0, 0.62, -1.92], 0, (q) => ball(q, [0, 0, 0], 0.34, 10, 0.34)),
      );
      nearer(m, 'lamp', 'light', (t) => ball(t, [0, 0.62, -2.06], 0.25, 8, 0.25));
    }
    if (kind === 'back')
      nearer(m, 'lamp', 'light', (t) => {
        for (const s of [-1, 1]) ball(t, [s * 0.5, 0.62, 1.22], 0.12, 6);
      });
  } else {
    // A bowl of noodles on wheels, that got away.
    car(m, 'accent', 'trim', seed);
    nearer(m, 'noodle', 'sign', (t) => {
      const n = 14;
      const at = (i: number, k: number): V3 => {
        const a = ((i + k * 0.5) / n) * Math.PI * 2;
        const [x, z] = [sin(a + Math.PI / 2) * 0.78, sin(a) * 1.14];
        return [x, 1.02 + 0.13 * k + (i % 2 ? 0.08 : 0), z];
      };
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < n; i++) rod(t, at(i, k), at(i + 1 === n ? 0 : i + 1, k), 0.085, 4);
      // One hanging over each side.
      for (const s of [-1, 1]) {
        rod(t, [s * 0.8, 1.06, 0.4 * s], [s * 0.94, 0.5, 0.45 * s], 0.075, 4);
        rod(t, [s * 0.94, 0.5, 0.45 * s], [s * 0.86, 0.2, 0.62 * s], 0.075, 4);
      }
    });
    if (front) {
      m.part(
        'nose',
        'accent',
        // (Its top just under the trim's: level with it, the two flickered under the rider's own eyes.)
        tub([ring(0.9, 0.5, 0.2, -1.3), ring(1.5, 1.2, 0.62, -1.3), ring(1.58, 1.4, 0.97, -1.2)]),
      );
      face(m, 0.86, -1.86, 0.95);
      nearer(m, 'chopstick', 'awning', (t) => {
        rod(t, [0.28, 1.0, -1.1], [0.16, 2.0, -3.0], 0.06, 5, 0.04);
        rod(t, [-0.2, 1.0, -1.1], [-0.02, 2.1, -3.0], 0.06, 5, 0.04);
      });
      // … with a prawn between them.
      nearer(m, 'prawn', 'frame', (t) => {
        const at = (i: number): V3 => [0.07, 2.02 + sin(i * 0.8) * 0.3, -3.35 + i * 0.16];
        for (let i = 0; i < 4; i++) rod(t, at(i), at(i + 1), 0.17 - i * 0.02, 6, 0.15 - i * 0.02);
      });
    }
    if (kind === 'back')
      nearer(m, 'spoon', 'trim', (t) => rod(t, [0.3, 0.9, 0.9], [0.55, 2.1, 1.7], 0.07, 5, 0.12));
  }
  return aloft(m);
}

/**
 * Finished as a building's parts are, but in the air: what lies on the ground is left out of those, and a train is seen
 * from below.
 */
export function aloft(m: Maker): KitPart[] {
  const lift = (parts: readonly KitPart[], by: number) => {
    for (const { tris } of parts) for (let i = 1; i < tris.length; i += 3) tris[i] = tris[i]! + by;
  };
  lift(m.parts, 10);
  const parts = finish(m);
  lift(parts, -10);
  return parts;
}

/** Both riders' arms, made about their shoulders with their hands on the bar. */
function arms(seed: number): KitPart[] {
  const m = new Maker(true);
  for (const [i, s] of [-1, 1].entries())
    m.part('rider_arm', (seed + i) % 3 === 1 ? 'metal' : 'wood', (t) => {
      for (const k of [-1, 1]) {
        // (Each other's elbows don't cross: the outer hand reaches wider.)
        const hand: V3 = [s * SEAT.x + k * (k === s ? 0.32 : 0.24), -0.06, -0.52];
        rod(t, [s * SEAT.x + k * 0.27, 0, 0], hand, 0.062, 4, 0.05);
        ball(t, hand, 0.13, 6);
      }
    });
  return aloft(m);
}

/** Triangles with a colour at every corner: what is drawn close up and from afar. */
export interface Coloured {
  /** x, y, z of each corner; its colour (linear); and whether it is a lamp. */
  at: Float32Array;
  colour: Float32Array;
  /** The first corner that belongs to a lamp: those are lit by themselves, and last. */
  lamps: number;
}
export function coloured(
  parts: readonly KitPart[],
  paint: Partial<Record<Role, Colour>>,
  on?: (p: KitPart) => boolean,
): Coloured {
  const wears = { v: 1 as const, id: 'train', name: 'train', w: 1, d: 1, paint, pieces: [] };
  const list = parts
    .filter((p) => !on || on(p))
    .sort((a, b) => Number(a.role === 'light') - Number(b.role === 'light'));
  const at: number[] = [];
  const colour: number[] = [];
  let lamps = -1;
  for (const p of list) {
    if (p.role === 'light' && lamps < 0) lamps = at.length / 3;
    const c = linear(colourOf(wears, p.role));
    for (let i = 0; i < p.tris.length; i += 3) {
      at.push(p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!);
      colour.push(c[0], c[1], c[2]);
    }
  }
  return {
    at: Float32Array.from(at),
    colour: Float32Array.from(colour),
    lamps: lamps < 0 ? at.length / 3 : lamps,
  };
}

/** A train's shapes: each kind of car in full and plain (no people and no fittings), and the arms. */
export interface TrainShapes {
  look: TrainLook;
  cars: Record<CarKind, { near: Coloured; far: Coloured }>;
  arms: Coloured;
}
/** What is left of a car from afar: its tub and trim, and its riders as two dabs of colour. */
const PLAIN = new Set(['car', 'car_trim', 'head', 'nose', 'rider_shirt', 'rider_hair', 'tail']);

export function trainShapes(look: TrainLook): TrainShapes {
  const paint = TRAIN_PAINT[look];
  const one = (kind: CarKind, seed: number) => {
    const parts = build(look, kind, seed);
    const on = (level: number) => (p: KitPart) => ((p.on ?? level) & level) !== 0;
    const far = on(TRI_FAR);
    return {
      near: coloured(parts, paint, on(TRI_NEAR)),
      far: coloured(parts, paint, (p) => far(p) && PLAIN.has(p.name)),
    };
  };
  return {
    look,
    cars: { front: one('front', 0), middle: one('middle', 1), back: one('back', 2) },
    arms: coloured(arms(0), paint),
  };
}

/** A car with nobody in it, close up: a player is about to sit there, or a friend of theirs. */
export function emptyCar(look: TrainLook, kind: CarKind): Coloured {
  const near = (p: KitPart) => ((p.on ?? TRI_NEAR) & TRI_NEAR) !== 0 && !p.name.startsWith('rider_');
  return coloured(build(look, kind, 0), TRAIN_PAINT[look], near);
}
