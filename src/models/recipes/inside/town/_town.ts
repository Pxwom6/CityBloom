import type { PartOptions, RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  cos,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/**
 * What the rooms of the town's own buildings share: a few shapes that save a line each time, and the animals who
 * look after the place. All of them face the street (−z), their feet at 0.
 */

export const TAU = Math.PI * 2;
export const shiny: PartOptions = { gloss: 1 };
export const half: PartOptions = { gloss: 0.5 };
export const flat: PartOptions = { crease: 0, casts: false };
export const lit: PartOptions = { glow: 1, casts: false };

/** A soft box by its middle, its foot and its size. */
export const bx = (
  t: Tris,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0.03,
): void => soft(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, r);

/** What `make` makes, its corners moved one by one. */
export function warp(t: Tris, make: (q: Tris) => void, to: (x: number, y: number, z: number) => V3): void {
  const q: Tris = [];
  make(q);
  for (let i = 0; i < q.length; i += 3) t.push(...to(q[i]!, q[i + 1]!, q[i + 2]!));
}

/** An egg, longer one way than another. */
export const egg = (
  t: Tris,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  n = 10,
  rings = 6,
): void =>
  warp(
    t,
    (q) => ball(q, 0, 0, 0, 1, 1, n, rings),
    (a, b, c) => [x + a * rx, y + b * ry, z + c * rz],
  );

/** `n` places round a circle: x, z, the angle, and which. */
export function around(
  n: number,
  r: number,
  make: (x: number, z: number, a: number, i: number) => void,
  from = 0,
): void {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    make(cos(a) * r, sin(a) * r, a, i);
  }
}

/** A flat round on the floor. */
export const disc = (t: Tris, x: number, y: number, z: number, r: number, n = 22, k = 1): void =>
  facing(
    t,
    round(n, r).map(([a, b]) => v(x + a, y, z + b * k)),
    [0, 1, 0],
  );
/** A flat ring on the floor. */
export function ring(t: Tris, x: number, y: number, z: number, r0: number, r1: number, n = 24): void {
  const [a, b] = [round(n, r0), round(n, r1)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const at = (q: P2) => v(x + q[0], y, z + q[1]);
    facing(t, [at(a[i]!), at(b[i]!), at(b[j]!), at(a[j]!)], [0, 1, 0]);
  }
}
/** A flat four-sided patch on the floor. */
export const mat = (t: Tris, x0: number, x1: number, z0: number, z1: number, y: number): void =>
  facing(t, [v(x0, y, z0), v(x1, y, z0), v(x1, y, z1), v(x0, y, z1)], [0, 1, 0]);

/** A straight rod. */
export const rod = (t: Tris, a: V3, b: V3, r: number, n = 6): void => pipe(t, [a, b], r, n);

/** A round plate standing up and facing you: a dial, a badge, a coin. */
export const plate = (t: Tris, x: number, y: number, z: number, r: number, thick = 0.03, n = 18): void =>
  board(t, round(n, r, x, y), z - thick, thick, Math.min(0.012, thick / 3));

/** Two eyes with a glint in them. */
export function eyes(m: RoomMaker, y: number, z: number, apart: number, r: number, x = 0): void {
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + s * apart, y, z, r, 1.15, 7, 4);
    },
    shiny,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + s * apart + r * 0.3, y + r * 0.45, z - r * 0.8, r * 0.34, 1, 5, 3);
    },
    { casts: false },
  );
}

/** Eyes shut, and content: two little smiles. */
export const asleep = (m: RoomMaker, y: number, z: number, apart: number, r: number): void =>
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend([s * apart - r, y, z], [s * apart, y - r * 1.2, z], [s * apart + r, y, z], 4),
          r * 0.2,
          4,
        );
    },
    { casts: false },
  );

/** A gull, standing about as if it owned the place. 0.42 m. */
export function gull(m: RoomMaker): void {
  m.part('snow', (t) => {
    egg(t, 0, 0.21, 0.02, 0.1, 0.1, 0.17);
    egg(t, 0, 0.35, -0.09, 0.07, 0.075, 0.075);
    pipe(t, [v(0, 0.24, -0.06), v(0, 0.33, -0.085)], [0.075, 0.06], 8);
  });
  m.part('steel', (t) => {
    for (const s of [-1, 1]) egg(t, s * 0.085, 0.23, 0.06, 0.03, 0.07, 0.17, 8, 5);
  });
  m.part('ink', (t) => bx(t, 0, 0.21, 0.24, 0.07, 0.03, 0.1, 0.01));
  m.part(
    'marigold',
    (t) => {
      lathe(t, [p(0.024, 0), p(0.02, 0.05), p(0, 0.1)], 6);
    },
    { casts: false },
  );
  m.part(
    'marigold',
    (t) => {
      pipe(t, [v(0, 0.345, -0.15), v(0, 0.335, -0.24)], [0.026, 0.008], 6);
      for (const s of [-1, 1]) {
        rod(t, v(s * 0.04, 0.13, 0), v(s * 0.045, 0.01, 0), 0.01, 5);
        bx(t, s * 0.045, 0, -0.025, 0.05, 0.012, 0.07, 0.005);
      }
    },
    half,
  );
  eyes(m, 0.375, -0.145, 0.038, 0.012);
}

/** A goose. `sits`: no legs to be seen. 0.75 m to the top of her opinion of you. */
export function goose(m: RoomMaker, sits = false): void {
  const y = sits ? -0.13 : 0;
  m.part('snow', (t) => {
    egg(t, 0, 0.3 + y, 0.06, 0.16, 0.15, 0.25, 12, 7);
    egg(t, 0, 0.39 + y, 0.29, 0.07, 0.05, 0.1, 8, 5);
    pipe(
      t,
      bend([0, 0.34 + y, -0.12], [0, 0.42 + y, -0.3], [0, 0.66 + y, -0.17], 5),
      [0.11, 0.08, 0.06, 0.05, 0.048, 0.05],
      9,
    );
    egg(t, 0, 0.7 + y, -0.2, 0.065, 0.065, 0.085, 9, 6);
  });
  m.part('linen-', (t) => {
    for (const s of [-1, 1]) egg(t, s * 0.13, 0.33 + y, 0.09, 0.05, 0.1, 0.2, 8, 5);
  });
  m.part(
    'marigold',
    (t) => {
      pipe(t, [v(0, 0.695 + y, -0.26), v(0, 0.675 + y, -0.37)], [0.036, 0.018], 7);
      if (!sits)
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.07, 0.18, 0.04), v(s * 0.07, 0.02, 0.02), 0.016, 5);
          bx(t, s * 0.07, 0, -0.03, 0.09, 0.02, 0.12, 0.008);
        }
    },
    half,
  );
  eyes(m, 0.72 + y, -0.255, 0.04, 0.012);
}

/** A canary, 0.2 m. `hat`: a miner's, with a lamp; `scarf`: a colour. */
export function canary(m: RoomMaker, o: { hat?: string; scarf?: string } = {}): void {
  m.part('lemon', (t) => {
    egg(t, 0, 0.085, 0, 0.062, 0.07, 0.075, 9, 6);
    ball(t, 0, 0.165, -0.025, 0.048, 1, 9, 6);
    egg(t, 0, 0.08, 0.09, 0.022, 0.014, 0.06, 6, 4);
  });
  m.part('sunflower', (t) => {
    for (const s of [-1, 1]) egg(t, s * 0.055, 0.09, 0.015, 0.016, 0.042, 0.055, 7, 4);
  });
  m.part(
    'marigold',
    (t) => {
      pipe(t, [v(0, 0.162, -0.068), v(0, 0.155, -0.1)], [0.016, 0.003], 5);
      for (const s of [-1, 1]) rod(t, v(s * 0.022, 0.03, -0.01), v(s * 0.024, 0, -0.015), 0.006, 4);
    },
    half,
  );
  eyes(m, 0.178, -0.063, 0.022, 0.0075);
  if (o.scarf)
    m.part(o.scarf, (t) => {
      lathe(t, [p(0.045, 0.115), p(0.062, 0.122), p(0.062, 0.138), p(0.045, 0.145)], 10, 0, -0.012);
      pipe(t, [v(0.03, 0.125, -0.06), v(0.045, 0.06, -0.085)], [0.014, 0.018], 5);
    });
  if (o.hat) {
    m.part(
      o.hat,
      (t) => lathe(t, [p(0.062, 0.196), p(0.05, 0.2), p(0.044, 0.225), p(0, 0.243)], 10, 0, -0.025),
      shiny,
    );
    m.part('bulb', (t) => ball(t, 0, 0.214, -0.076, 0.014, 1, 7, 4), lit);
  }
}

/** A frog sitting, 0.25 m, its mouth as wide as it is. */
export function frog(m: RoomMaker, c = 'leaf'): void {
  m.part(
    c,
    (t) => {
      egg(t, 0, 0.09, 0.02, 0.13, 0.09, 0.13, 11, 6);
      egg(t, 0, 0.165, -0.05, 0.11, 0.06, 0.09, 11, 6);
      for (const s of [-1, 1]) {
        ball(t, s * 0.062, 0.225, -0.055, 0.036, 1, 8, 5);
        egg(t, s * 0.13, 0.05, 0.05, 0.05, 0.05, 0.095, 8, 5);
        rod(t, v(s * 0.085, 0.09, -0.08), v(s * 0.1, 0.012, -0.13), 0.02, 6);
        bx(t, s * 0.11, 0, -0.15, 0.08, 0.016, 0.07, 0.006);
      }
    },
    { gloss: 0.8 },
  );
  m.part('lettuce+', (t) => egg(t, 0, 0.1, -0.065, 0.085, 0.07, 0.06, 9, 5), { gloss: 0.6 });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) egg(t, s * 0.064, 0.229, -0.085, 0.022, 0.013, 0.01, 7, 4);
      pipe(t, bend([-0.085, 0.165, -0.105], [0, 0.125, -0.165], [0.085, 0.165, -0.105], 6), 0.005, 4);
    },
    { gloss: 1, casts: false },
  );
}

/** A mouse sitting up, 0.24 m; `cap`: a nightcap of that colour. */
export function mouse(m: RoomMaker, cap?: string, sleepy = false): void {
  m.part('mauve', (t) => {
    egg(t, 0, 0.075, 0.01, 0.062, 0.078, 0.065, 9, 6);
    egg(t, 0, 0.17, -0.02, 0.05, 0.048, 0.062, 9, 6);
    pipe(t, bend([0, 0.02, 0.07], [0.12, 0.0, 0.14], [0.17, 0.02, 0.03], 5), [0.009, 0.008, 0.006], 5);
    for (const s of [-1, 1]) rod(t, v(s * 0.045, 0.1, -0.03), v(s * 0.03, 0.09, -0.08), 0.013, 5);
  });
  m.part('shell', (t) => {
    for (const s of [-1, 1]) egg(t, s * 0.05, 0.212, 0.0, 0.038, 0.038, 0.012, 9, 5);
    ball(t, 0, 0.165, -0.084, 0.012, 1, 6, 4);
    for (const s of [-1, 1]) egg(t, s * 0.04, 0.012, -0.05, 0.02, 0.012, 0.035, 6, 4);
  });
  if (sleepy) asleep(m, 0.182, -0.074, 0.022, 0.012);
  else eyes(m, 0.185, -0.068, 0.022, 0.008);
  if (cap) {
    m.part(cap, (t) => {
      lathe(t, [p(0.05, 0.2), p(0.046, 0.218), p(0.03, 0.25), p(0, 0.262)], 9, 0, -0.01);
      pipe(t, bend([0, 0.245, -0.01], [0.05, 0.31, 0], [0.095, 0.2, 0.0], 5), [0.03, 0.022, 0.014, 0.008], 6);
    });
    m.part('snow', (t) => ball(t, 0.097, 0.192, 0, 0.018, 1, 7, 4));
  }
}

/** A crab facing you, 0.5 m across, without its claws: whoever holds something in them makes those. */
export function crab(m: RoomMaker, c = 'tomato'): void {
  m.part(
    c,
    (t) => {
      egg(t, 0, 0.14, 0, 0.19, 0.1, 0.13, 13, 7);
      for (const s of [-1, 1]) {
        rod(t, v(s * 0.06, 0.2, -0.06), v(s * 0.075, 0.3, -0.08), 0.013, 5);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(s * 0.15, 0.12, -0.04 + i * 0.06),
              v(s * 0.26, 0.15, -0.06 + i * 0.08),
              v(s * 0.3, 0, -0.07 + i * 0.1),
            ],
            [0.022, 0.018, 0.008],
            5,
          );
      }
    },
    { gloss: 0.8 },
  );
  m.part('snow', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.075, 0.32, -0.085, 0.032, 1, 8, 5);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.07, 0.322, -0.108, 0.016, 1, 6, 4);
      pipe(t, bend([-0.06, 0.13, -0.122], [0, 0.09, -0.15], [0.06, 0.13, -0.122], 4), 0.007, 4);
    },
    { gloss: 1, casts: false },
  );
}

/** A lion sitting, 1.05 m, his mane well brushed. */
export function lion(m: RoomMaker): void {
  m.part('honey', (t) => {
    egg(t, 0, 0.32, 0.08, 0.2, 0.32, 0.22, 11, 7);
    ball(t, 0, 0.76, -0.06, 0.17, 0.98, 12, 7);
    for (const s of [-1, 1]) {
      pipe(t, [v(s * 0.11, 0.42, -0.08), v(s * 0.1, 0.06, -0.17)], [0.07, 0.055], 8);
      egg(t, s * 0.1, 0.045, -0.2, 0.06, 0.045, 0.08, 8, 5);
      egg(t, s * 0.18, 0.09, 0.02, 0.08, 0.09, 0.17, 8, 5);
    }
    pipe(t, bend([0.05, 0.05, 0.26], [0.42, 0.02, 0.42], [0.42, 0.34, 0.24], 5), [0.03, 0.025, 0.022], 6);
  });
  m.part('marigold-', (t) => {
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU;
      egg(t, cos(a) * 0.19, 0.76 + sin(a) * 0.19, 0.0, 0.088, 0.088, 0.08, 7, 5);
    }
    ball(t, 0.42, 0.36, 0.23, 0.055, 1.2, 7, 5);
  });
  m.part('cream2', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.045, 0.705, -0.205, 0.05, 0.85, 8, 5);
  });
  m.part('cocoa', (t) => egg(t, 0, 0.75, -0.238, 0.032, 0.022, 0.02, 7, 4), shiny);
  eyes(m, 0.8, -0.205, 0.07, 0.019);
}

/** A parrot in a captain's cap, 0.42 m. */
export function parrot(m: RoomMaker, c = 'green'): void {
  m.part(c, (t) => {
    egg(t, 0, 0.14, 0, 0.08, 0.13, 0.085, 10, 6);
    ball(t, 0, 0.29, -0.02, 0.072, 1, 10, 6);
  });
  m.part('tomato', (t) => {
    for (const s of [-1, 1]) egg(t, s * 0.075, 0.15, 0.02, 0.022, 0.095, 0.06, 7, 5);
    pipe(t, [v(0, 0.06, 0.06), v(0, -0.12, 0.13)], [0.04, 0.02], 6);
  });
  m.part('pool', (t) => pipe(t, [v(0.02, 0.05, 0.06), v(0.035, -0.17, 0.12)], [0.03, 0.014], 5));
  m.part('snow', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.036, 0.3, -0.06, 0.03, 1, 7, 5);
  });
  m.part(
    'ink',
    (t) =>
      pipe(t, bend([0, 0.29, -0.08], [0, 0.3, -0.14], [0, 0.235, -0.13], 4), [0.03, 0.028, 0.02, 0.006], 6),
    half,
  );
  eyes(m, 0.305, -0.085, 0.034, 0.01);
  m.part(
    'navy',
    (t) =>
      lathe(t, [p(0.074, 0.335), p(0.07, 0.36), p(0.1, 0.385), p(0.09, 0.405), p(0, 0.41)], 12, 0, -0.01),
    half,
  );
  m.part('snow', (t) => lathe(t, [p(0.076, 0.337), p(0.076, 0.355)], 12, 0, -0.01), flat);
  m.part('gold', (t) => ball(t, 0, 0.372, -0.09, 0.016, 1, 6, 4), shiny);
}

/** A cloud, `r` half as wide, asleep. */
export function cloud(m: RoomMaker, r: number): void {
  m.part(
    'snow',
    (t) => {
      for (const [x, y, z, k] of [
        [0, 0.02, 0, 0.62],
        [-0.55, -0.08, 0.02, 0.42],
        [0.55, -0.06, 0.02, 0.45],
        [-0.26, 0.32, 0.05, 0.42],
        [0.26, 0.36, 0.06, 0.4],
        [0.9, -0.16, 0, 0.26],
        [-0.88, -0.18, 0, 0.25],
      ] as const)
        egg(t, x * r, y * r, z * r, k * r, k * r * 0.92, k * r * 0.85, 12, 7);
    },
    { gloss: 0 },
  );
}

/** A clipboard that means business. */
export function clipboard(m: RoomMaker, k = 1): void {
  m.part('crust', (t) => bx(t, 0, 0, 0, 0.2 * k, 0.28 * k, 0.018, 0.006));
  m.part('paper', (t) => bx(t, 0, 0.02 * k, -0.013, 0.17 * k, 0.22 * k, 0.006, 0.002), flat);
  m.part('chrome', (t) => bx(t, 0, 0.245 * k, -0.018, 0.08 * k, 0.035 * k, 0.02, 0.006), shiny);
  m.part(
    'navy',
    (t) => {
      for (let i = 0; i < 4; i++)
        bx(t, i % 2 ? 0.02 * k : 0, (0.19 - i * 0.045) * k, -0.018, 0.12 * k, 0.012 * k, 0.004, 0.001);
    },
    flat,
  );
}

/** A clock's hands, telling the city's time, on a face at (x, y, z) of radius r. */
export function hands(m: RoomMaker, x: number, y: number, z: number, r: number, c = 'ink'): void {
  for (const [of, long, wide] of [
    ['hour', 0.52, 0.09],
    ['minute', 0.82, 0.06],
  ] as const)
    m.move(
      { k: 'hand', axis: [0, 0, 1], at: [x, y, z], of },
      () =>
        m.part(
          c,
          (t) =>
            soft(t, x - (r * wide) / 2, x + (r * wide) / 2, y - r * 0.12, y + r * long, z - 0.02, z, 0.006),
          { gloss: 0.6, casts: false },
        ),
      false,
    );
  m.part('brass', (t) => plate(t, x, y, z - 0.015, r * 0.09, 0.02, 10), { gloss: 1, casts: false });
}
/** A clock's face: a rim, a white round and twelve marks. */
export function face(m: RoomMaker, x: number, y: number, z: number, r: number, rim: string): void {
  m.part(rim, (t) => plate(t, x, y, z, r * 1.12, 0.05, 26), half);
  m.part('snow', (t) => plate(t, x, y, z - 0.05, r, 0.02, 26), half);
  m.part(
    'ink',
    (t) => {
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        const k = i % 3 ? 0.05 : 0.09;
        board(t, round(6, r * k, x + cos(a) * r * 0.84, y + sin(a) * r * 0.84), z - 0.076, 0.004);
      }
    },
    flat,
  );
}

/** A flat chip on something's front: two triangles, for stitches, lines and lights seen from across the room. */
export const chip = (t: Tris, x: number, y: number, z: number, w: number, h: number): void =>
  facing(
    t,
    [v(x - w / 2, y, z), v(x + w / 2, y, z), v(x + w / 2, y + h, z), v(x - w / 2, y + h, z)],
    [0, 0, -1],
  );
