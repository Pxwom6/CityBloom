import { type Chunk, LAMP, TURN, type P3 } from './chunky';

/** What several of the garage's vehicles share: wheels, windows, lamps, seats, whoever drives them. */

export const PAINT = '#ffffff';
export const GLASS = '#3c4a58';
export const TYRE = '#1c1d20';
export const HUB = '#d6d9dc';
export const TRIM = '#3a3d42';
export const SEAT = '#6b4f3f';
export const FRONT = '#fff3cf';
export const BACK = '#c8322b';
export const BLUE = '#2a6fdb';
export const CREAM = '#f3ead6';
/** White that isn't paint. */
export const PALE = '#f6f6f2';

/** A wheel at its own middle, its outside at +z: a tyre, and a hub with corners, so that it is seen to turn. */
export function wheel(b: Chunk, r: number, wide: number, hub: string = HUB): void {
  const w = wide / 2;
  if (!b.own) {
    // (Far off it has six corners: half in and half out of the round it stands for.)
    const o = b.fine ? r : r * 1.07;
    b.lathe(
      [
        [0, -w],
        [o, -w],
        [o, w],
        [0, w],
      ],
      b.fine ? 11 : 10,
      TYRE,
    );
    b.lathe(
      [
        [0, w - 0.03],
        [r * 0.56, w - 0.03],
        [r * 0.5, w + 0.03],
        [0, w + 0.03],
      ],
      6,
      hub,
    );
    return;
  }
  b.lathe(
    [
      [0, -w],
      [r, -w],
      [r, w - r * 0.18],
      [r * 0.84, w],
      [0, w],
    ],
    13,
    TYRE,
  );
  b.lathe(
    [
      [0, w - 0.03],
      [r * 0.56, w - 0.03],
      [r * 0.44, w + 0.035],
      [0, w + 0.05],
    ],
    6,
    hub,
  );
}

/** All of a vehicle's wheels put on it, for one drawn in one piece. */
export function wheels(
  b: Chunk,
  at: { axles: readonly number[]; track: number; radius: number },
  one: (b: Chunk) => void,
  steered = 1,
): void {
  at.axles.forEach((x, k) => {
    for (const s of [1, -1]) {
      const hub: P3 = [x, at.radius, s * at.track];
      b.turns(k < steered ? TURN.steered : TURN.wheel, hub, () =>
        b.at(hub, one, [0, s > 0 ? 0 : Math.PI, 0]),
      );
    }
  });
}

/** Lamps in pairs: white in front at x, red behind; `z` out from the middle. */
export function lamps(
  b: Chunk,
  front: number,
  back: number,
  y: number,
  z: number,
  size = 0.12,
  high = y,
): void {
  for (const s of [1, -1]) {
    b.lights(LAMP.front, () =>
      b.block([front - 0.08, y - size, s * z - size], [front + 0.03, y + size, s * z + size], FRONT, 0.04),
    );
    b.lights(LAMP.back, () =>
      b.block(
        [back - 0.03, high - size, s * z - size * 0.8],
        [back + 0.07, high + size, s * z + size * 0.8],
        BACK,
        0.03,
      ),
    );
  }
}

/** A cabin's windows from (x0, y0) to (x1, y1), `w` to each side, drawn in towards its roof. */
export interface House {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  w: number;
  back: number;
  front: number;
  side: number;
}

/** The glass of it goes to `g`, the roof and what holds it up to `b`. */
export function house(b: Chunk, g: Chunk, h: House, paint: string, roof = paint, mid?: number): void {
  const { x0, x1, y0, y1, w, back, front, side } = h;
  g.block([x0, y0 - 0.05, -w], [x1, y1, w], GLASS, 0.05, [back, front, side]);
  const t = w - side;
  b.block(
    [x0 + back - 0.05, y1 - 0.05, -t - 0.05],
    [x1 - front + 0.05, y1 + 0.09, t + 0.05],
    roof,
    0.06,
    [0.05, 0.05, 0.05],
  );
  b.near(() => {
    for (const s of [1, -1]) {
      const post = (xa: number, xb: number, r = 0.05) =>
        b.rod([xa, y0 - 0.05, s * (w - 0.01)], [xb, y1, s * (t + 0.01)], r, paint, 4);
      post(x0 + 0.02, x0 + back);
      post(x1 - 0.02, x1 - front, 0.04);
      if (mid !== undefined) post(mid, mid);
    }
  });
}

/** A steering wheel in front of somebody's hands, leaning back by `lean`, and what it stands on. */
export function helm(b: Chunk, at: P3, r = 0.18, lean = 0.5): void {
  b.inside(() =>
    b.at(at, () => {
      b.lathe(
        [
          [r - 0.022, 0],
          [r, -0.022],
          [r + 0.022, 0],
          [r, 0.022],
        ],
        10,
        '#26282d',
        true,
      );
      b.slab([-r, -0.025, -0.012], [r, 0.025, 0.012], '#4a4e55');
      b.rod([0, 0, 0], [0, 0, -0.34], 0.03, '#4a4e55', 5);
    }, [0, -Math.PI / 2, -lean]),
  );
}

/** Somebody at the wheel, as far down as the window shows them: `at` is where `Figure` has its feet. */
export function driver(b: Chunk, at: P3, shirt: string, hat?: string, skin = '#e2b08a'): void {
  b.at(at, () => {
    b.block([-0.15, 0.8, -0.23], [0.15, 1.3, 0.23], shirt, 0.08, [0.02, 0.02, 0.04]);
    b.ball([0.01, 1.51, 0], 0.22, skin, 7, 5);
    if (hat) {
      b.block([-0.24, 1.58, -0.21], [0.2, 1.78, 0.21], hat, 0.07, [0.04, 0.04, 0.03]);
      b.slab([0.12, 1.58, -0.17], [0.34, 1.62, 0.17], hat);
    } else b.ball([-0.05, 1.56, 0], [0.23, 0.21, 0.235], '#5b3a24', 7, 4);
    for (const s of [1, -1]) b.rod([0.05, 1.17, s * 0.26], [0.42, 0.98, s * 0.15], 0.06, shirt, 4);
  });
}

/** Somebody at a window, on the way to somewhere. */
export function rider(b: Chunk, at: P3, shirt: string, hair = '#5b3a24', skin = '#dfae88'): void {
  b.at(at, () => {
    b.block([-0.14, 0, -0.21], [0.14, 0.42, 0.21], shirt, 0, [0.03, 0.03, 0.06]);
    b.ball([0.01, 0.6, 0], 0.2, skin, 6, 4);
    b.block([-0.21, 0.62, -0.19], [0.1, 0.84, 0.19], hair, 0, [0.04, 0.05, 0.05]);
  });
}

/** A smooth bend of an outline: the points of an arc round (x, y), from one angle to another (degrees). */
export function arc(
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  n: number,
  ry = r,
): [number, number][] {
  return [...Array(n + 1).keys()].map((k) => {
    const a = ((from + ((to - from) * k) / n) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * ry];
  });
}
