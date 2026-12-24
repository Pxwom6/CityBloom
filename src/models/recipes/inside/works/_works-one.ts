import { figureParts, JOINTS, PIVOT, type Build, type Wear } from '../../../../inside/figure';
import { count, pick, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomSound } from '../../../../inside/sounds';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  hoop,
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
 * What the big works (I101 to I113) share: belts that carry anything, factory lamps that make a pool of light,
 * somebody's lunch, mice, eyes, and the few who are always there because it is them who are stuck in the pot.
 */

export const shiny = { gloss: 1 };
export const flat = { crease: 0, casts: false };
export const lit = { glow: 1, casts: false };
export const TAU = 6.28318;

/** What is made inside grows out of `at` when its toy goes on, and is gone when it goes off. */
export const appears = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

/** A flat patch of any outline ([x, z]), lying at `y`. */
export function patch(t: Tris, q: readonly P2[], y: number): void {
  let [cx, cz] = [0, 0];
  for (const [x, z] of q) [cx, cz] = [cx + x / q.length, cz + z / q.length];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length]!;
    facing(t, [v(cx, y, cz), v(a[0], y, a[1]), v(b[0], y, b[1])], [0, 1, 0]);
  });
}
/** A blot: round, but not very. */
export const blot = (r: number, x = 0, z = 0, seed = 0, n = 16, sz = 1): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const k = r * (0.84 + 0.2 * sin(a * 3 + seed) + 0.08 * sin(a * 5 + seed * 2));
    return p(x + cos(a) * k, z + sin(a) * k * sz);
  });

/** A line of handwriting nobody can read, on a wall: from x0 to x1, `s` tall. */
export function squiggle(t: Tris, x0: number, x1: number, y: number, z: number, s = 0.03, seed = 0): void {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (s * 1.5)));
  const w = s * 0.24;
  const at = (i: number): P2 =>
    p(x0 + ((x1 - x0) * i) / n, y + (i % 2 ? s * 0.5 : -s * 0.5) * (0.5 + (((i + seed) * 5) % 7) / 9));
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    facing(
      t,
      [v(a[0], a[1] - w, z), v(b[0], b[1] - w, z), v(b[0], b[1] + w, z), v(a[0], a[1] + w, z)],
      [0, 0, -1],
    );
  }
}

/** A band lying along a line of points on the floor, `w` wide: a river, a trail, a painted line. */
export function ribbon(t: Tris, way: readonly P2[], w: number | readonly number[], y: number): void {
  const wide = (i: number) => (typeof w === 'number' ? w : w[Math.min(i, w.length - 1)]!) / 2;
  const side = way.map((q, i) => {
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    const k = wide(i) / l;
    return [p(q[0] - dz * k, q[1] + dx * k), p(q[0] + dz * k, q[1] - dx * k)] as const;
  });
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [side[i]!, side[i + 1]!];
    facing(
      t,
      [v(a[0][0], y, a[0][1]), v(b[0][0], y, b[0][1]), v(b[1][0], y, b[1][1]), v(a[1][0], y, a[1][1])],
      [0, 1, 0],
    );
  }
}
/** Points along a smooth line through all of `q`. */
export function through(q: readonly P2[], n = 5): P2[] {
  const out: P2[] = [];
  for (let i = 0; i + 1 < q.length; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)]!, q[i]!, q[i + 1]!, q[Math.min(q.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const s = k / n;
      const f = (u: 0 | 1) =>
        0.5 *
        (2 * b[u] +
          (c[u] - a[u]) * s +
          (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * s * s +
          (3 * b[u] - a[u] - 3 * c[u] + d[u]) * s * s * s);
      out.push(p(f(0), f(1)));
    }
  }
  out.push(q[q.length - 1]!);
  return out;
}

// ---- who is always here

/** One of the town's own faces, by number: skin, hair, cut, hat, shirt, glasses. */
const FOLK: [number, number, number, number, number, boolean][] = [
  [1, 5, 0, 5, 0, false],
  [3, 0, 3, 0, 2, true],
  [0, 3, 4, 0, 3, false],
  [4, 0, 2, 6, 5, false],
  [2, 6, 6, 0, 1, true],
  [0, 4, 1, 7, 6, false],
];
export const folk = (i: number, wear: Wear = 'overalls', age = 40): Build => {
  const [s, hair, cut, hat, shirt, glasses] = FOLK[i % FOLK.length]!;
  return { face: { skin: s, hair, cut, hat, shirt, glasses }, age, wear };
};

type Held = Partial<Record<(typeof JOINTS)[number], readonly [number, number]>>;
/**
 * Somebody who is always here. `held` turns what hangs on each joint, in degrees: an arm or a leg at −90 is straight
 * out in front, at −180 straight up; a head's first number tips it back. `without` leaves joints out.
 */
export function someone(
  m: RoomMaker,
  build: Build,
  held: Held = {},
  without: readonly (typeof JOINTS)[number][] = [],
): void {
  for (const f of figureParts(build)) {
    const name = JOINTS[f.joint]!;
    if (without.includes(name)) continue;
    const [lean, tip] = held[name] ?? [0, 0];
    const [x, y, z] = PIVOT[name];
    m.at({ at: [x, y, z], lean: name === 'head' || name === 'body' ? lean : -lean, tip }, () =>
      m.at({ at: [-x, -y, -z] }, () =>
        m.part(f.part.c, (t) => t.push(...f.part.t), {
          gloss: f.part.gloss,
          glow: f.part.glow,
          casts: f.part.casts,
        }),
      ),
    );
  }
}

/** Ear muffs, for a head `r` across at (0, y, 0). */
export function muffs(m: RoomMaker, y: number, r = 0.27, c = 'tomato'): void {
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1]) ball(t, s * r, y, 0, r * 0.42, 1, 9, 6);
    },
    { gloss: 0.4 },
  );
  m.part('iron', (t) => {
    const q = Array.from({ length: 9 }, (_, i) =>
      v(cos((i / 8) * Math.PI) * r * 1.02, y + sin((i / 8) * Math.PI) * r * 1.06, 0),
    );
    pipe(t, q, r * 0.09, 5);
  });
}

/** Two eyes that look at something: round, white, `gap` apart, `look` moves the pupils (−1 to 1). */
export function eyes(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  gap: number,
  look: readonly [number, number] = [0, 0],
): void {
  m.part(
    'paper',
    (t) => {
      for (const s of [-1, 1]) ball(t, x + (s * gap) / 2, y, z, r, 1.12, 10, 6);
    },
    { gloss: 1 },
  );
  pupils(m, x, y, z, r, gap, look);
}
export function pupils(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  gap: number,
  look: readonly [number, number] = [0, 0],
): void {
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1])
        ball(
          t,
          x + (s * gap) / 2 + look[0] * r * 0.4,
          y + look[1] * r * 0.4,
          z - r * 0.62,
          r * 0.5,
          1.1,
          8,
          5,
        );
    },
    shiny,
  );
}
/** A mouth: `up` 1 smiles, −1 is not so sure. */
export function mouth(t: Tris, x: number, y: number, z: number, w: number, up = 1, r = 0.012): void {
  pipe(t, bend([x - w / 2, y, z], [x, y - w * 0.62 * up, z], [x + w / 2, y, z], 6), r, 5);
}

/** A mouse sitting up, half a metre tall at 1: what it has on is its own affair. */
export function mouse(
  m: RoomMaker,
  c = 'mist',
  wear: 'none' | 'tie' | 'scarf' | 'hat' | 'cap' = 'none',
): void {
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.15, 0.02, 0.145, 1.08, 10, 6);
      ball(t, 0, 0.35, -0.03, 0.115, 0.95, 10, 6);
      lathe(t, [p(0.05, 0), p(0, 0.09)], 7, 0, 0);
      for (const s of [-1, 1]) {
        ball(t, s * 0.11, 0.45, 0, 0.078, 1, 8, 5);
        ball(t, s * 0.06, 0.02, -0.1, 0.045, 0.6, 6, 4);
        pipe(t, [v(s * 0.1, 0.22, -0.05), v(s * 0.05, 0.19, -0.15)], [0.034, 0.028], 5);
      }
      pipe(
        t,
        bend([0, 0.05, 0.14], [0.05, 0.0, 0.36], [0.26, 0.09, 0.34], 6),
        [0.028, 0.024, 0.02, 0.016, 0.012],
        5,
      );
    },
    { gloss: 0.2 },
  );
  m.part('icing', (t) => {
    for (const s of [-1, 1]) board(t, round(9, 0.05, s * 0.11, 0.45), -0.075, 0.02);
    ball(t, 0, 0.335, -0.15, 0.024, 0.9, 7, 4);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.045, 0.375, -0.128, 0.017, 1.2, 6, 4);
    },
    shiny,
  );
  if (wear === 'tie')
    m.part('tomato', (t) =>
      board(t, [p(-0.02, 0.26), p(0.02, 0.26), p(0.036, 0.12), p(0, 0.08), p(-0.036, 0.12)], -0.155, 0.014),
    );
  if (wear === 'scarf')
    m.part('tomato', (t) => {
      hoop(t, 0, 0.255, -0.01, 0.09, 0.03, 10, 5);
      soft(t, 0.03, 0.08, 0.1, 0.25, -0.15, -0.12, 0.012);
    });
  if (wear === 'hat' || wear === 'cap')
    m.part(
      wear === 'hat' ? 'sunflower' : 'pool',
      (t) => {
        drum(t, 0, -0.03, 0.44, 0.455, 0.12, 12, 0.005);
        dome(t, 0, 0.45, -0.03, 0.085, 0.08, 10, 4);
      },
      { gloss: 0.8 },
    );
}

// ---- belts

export interface BeltOptions {
  w: number;
  h?: number;
  d?: number;
  skin?: string;
  /** Seconds from one end to the other. */
  slow?: number;
  n: number;
  name?: string;
  sound?: RoomSound;
  says?: string[];
}
/**
 * A belt along x, `w` long, that never stops (unless it is tapped); it runs from −x to +x, right to left in the
 * picture. `make(i)` makes what rides on it, its foot at 0.
 */
export function beltOf(m: RoomMaker, o: BeltOptions, make: (i: number) => void): void {
  const { w, h = 0.66, d = 0.66, skin: c = 'one', slow = 14 } = o;
  const z = d / 2;
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1])
        soft(t, -w / 2, w / 2, h - 0.15, h + 0.04, s * z - 0.035, s * z + 0.035, 0.016);
      const n = Math.max(2, Math.round(w / 1.5) + 1);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.16 + (i * (w - 0.32)) / (n - 1);
        for (const s of [-1, 1])
          soft(t, x - 0.05, x + 0.05, 0, h - 0.1, s * (z - 0.05) - 0.05, s * (z - 0.05) + 0.05, 0.015, true);
      }
    },
    { gloss: 0.7 },
  );
  m.toy(
    { name: o.name ?? 'belt', on: true, sound: o.sound ?? 'belt', says: o.says ?? ['Mind your sleeves.'] },
    () => {
      m.part(
        'rubber',
        (t) => {
          box(t, -w / 2 + 0.05, w / 2 - 0.05, h - 0.03, h, -z + 0.03, z - 0.03, ['y-']);
          for (const s of [-1, 1])
            pipe(
              t,
              [v(s * (w / 2 - 0.05), h - 0.06, -z + 0.03), v(s * (w / 2 - 0.05), h - 0.06, z - 0.03)],
              0.06,
              9,
            );
        },
        { crease: 30 },
      );
      const lines = Math.max(3, Math.round(w / 0.55));
      for (let i = 0; i < lines; i++)
        m.move({ k: 'ride', way: [w - 0.16, 0, 0], every: slow, phase: i / lines }, () =>
          m.part(
            'gunmetal',
            (t) => box(t, -w / 2 + 0.06, -w / 2 + 0.1, h, h + 0.005, -z + 0.05, z - 0.05, ['y-', 'z-', 'z+']),
            flat,
          ),
        );
      for (let i = 0; i < o.n; i++)
        m.move({ k: 'ride', way: [w - 0.5, 0, 0], every: slow, phase: i / o.n }, () =>
          m.at({ at: [-w / 2 + 0.25, h + 0.005, 0] }, () => make(i)),
        );
    },
  );
  m.solid(-w / 2, w / 2, -z - 0.03, z + 0.03, h);
}

// ---- light

/** A factory lamp: an enamel shade as wide as a tray and a pool of light under it. */
export const factoryLamp = piece({
  id: 'in_w1_lamp',
  name: 'Factory lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 0.8, 0.2, 2.6, 0.05),
    skin: skin('two'),
    r: size('How wide', 0.36, 0.2, 0.8, 0.02),
    power: size('How bright', 1.5, 0.3, 3, 0.1),
    reach: size('How far it shines', 6, 2, 9, 0.5),
    c: skin('bulb', 'Its light'),
  },
  build(o, m) {
    const [y, r] = [-o.drop, o.r];
    m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, y + r * 0.5, 0)], 0.012, 4), { casts: false });
    m.toy({ name: 'lamp', sound: 'click', dusk: true, says: [] }, () => {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(r, y - r * 0.3),
              p(r * 1.04, y - r * 0.24),
              p(r * 0.72, y + r * 0.05),
              p(r * 0.3, y + r * 0.3),
              p(r * 0.2, y + r * 0.56),
              p(0, y + r * 0.6),
            ],
            18,
          ),
        { gloss: 0.9 },
      );
      m.part(
        'cream2',
        (t) =>
          lathe(t, [p(0, y + r * 0.2), p(r * 0.3, y + r * 0.2), p(r * 0.7, y), p(r * 0.99, y - r * 0.3)], 18),
        { glow: 0.8, casts: false },
      );
      m.part(o.c, (t) => ball(t, 0, y - r * 0.12, 0, r * 0.26, 1, 9, 6), lit);
      m.lamp([0, y - r * 0.9, 0], o.c, o.power, o.reach);
    });
  },
});

// ---- somebody's lunch

export function sandwich(m: RoomMaker, s = 1): void {
  const tri = [p(-0.13 * s, 0), p(0.13 * s, 0), p(0, 0.2 * s)];
  m.at({ lean: -90, at: [0, 0, 0.06 * s] }, () => {
    m.part('bread', (t) => {
      board(t, tri, -0.045 * s, 0.045 * s, 0.006);
      board(t, tri, -0.115 * s, 0.04 * s, 0.006);
    });
    m.part(
      'lettuce',
      (t) => board(t, [p(-0.15 * s, -0.01), p(0.15 * s, -0.01), p(0, 0.22 * s)], -0.075 * s, 0.026 * s),
      {
        gloss: 0.4,
      },
    );
  });
}
export function flask(m: RoomMaker, c = 'one'): void {
  m.part(c, (t) => drum(t, 0, 0, 0, 0.3, 0.075, 12, 0.012), { gloss: 0.7 });
  m.part('chrome', (t) => drum(t, 0, 0, 0.3, 0.4, 0.06, 12, 0.012), shiny);
}
export function apple(m: RoomMaker, c = 'red'): void {
  m.part(c, (t) => ball(t, 0, 0.075, 0, 0.08, 0.92, 9, 6), { gloss: 0.8 });
  m.part('walnut', (t) => pipe(t, [v(0, 0.13, 0), v(0.015, 0.19, 0)], 0.01, 4));
}
export const lunch = piece({
  id: 'in_w1_lunch',
  name: 'Somebody’s lunch',
  shelf: 'work',
  zero: 'middle',
  solid: 'none',
  params: {
    skin: skin('two'),
    in: pick('In it', ['sandwich', 'apple', 'cake', 'fish'], 'sandwich'),
    flask: yes('A flask', true),
    s: size('How big', 1.3, 0.8, 3, 0.1),
  },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'lunch',
          kind: 'once',
          secs: 3,
          sound: 'squeak',
          says: ['Somebody’s lunch. It says so. It says so twice.', 'Still there. That’s the good news.'],
        },
        () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.24, 0.24, 0, 0.15, -0.16, 0.16, 0.03);
            },
            { gloss: 0.8 },
          );
          m.part('cream2', (t) => box(t, -0.21, 0.21, 0.15, 0.153, -0.13, 0.13, ['y-']), flat);
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.15, 0.16], by: -0.24, every: 1.5 }, () =>
            m.at({ at: [0, 0.15, 0.16], lean: 66 }, () =>
              m.part(`${o.skin}+`, (t) => soft(t, -0.24, 0.24, -0.02, 0.05, -0.32, 0, 0.025), { gloss: 0.8 }),
            ),
          );
          if (o.in === 'sandwich') m.at({ at: [-0.06, 0.15, 0], deg: 20 }, () => sandwich(m, 0.95));
          else if (o.in === 'apple') m.at({ at: [-0.08, 0.13, 0] }, () => apple(m));
          else if (o.in === 'cake') {
            m.part('icing', (t) => soft(t, -0.17, 0.03, 0.14, 0.28, -0.08, 0.08, 0.03), { gloss: 0.5 });
            m.part('tomato', (t) => ball(t, -0.07, 0.31, 0, 0.035, 1, 7, 4), shiny);
          } else {
            m.part('steel', (t) => {
              ball(t, -0.03, 0.2, 0, 0.06, 1, 8, 5);
              pipe(t, [v(-0.17, 0.19, 0), v(0.12, 0.19, 0)], [0.05, 0.02], 7);
              board(t, [p(0.1, 0.19), p(0.2, 0.26), p(0.2, 0.12)], -0.012, 0.024);
            });
          }
          m.at({ at: [0.13, 0.13, 0.02] }, () => apple(m, o.in === 'apple' ? 'leaf' : 'red'));
        },
      ),
    );
    if (o.flask) m.at({ at: [0.36 * o.s, 0, 0.06], scale: o.s }, () => flask(m, 'three'));
  },
});

// ---- stairs, rails, ropes

/** Steps that stand by themselves, up to a platform's edge or a pot's rim. They climb away from the front. */
export const steps = piece({
  id: 'in_w1_steps',
  name: 'Steps',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 0.9, 0.5, 3, 0.1),
    h: size('Height', 1.2, 0.3, 3, 0.05),
    d: size('Length', 1.4, 0.5, 4, 0.1),
    skin: skin('three'),
    rails: yes('Rails', true),
  },
  build(o, m) {
    const n = Math.max(2, Math.round(o.h / 0.24));
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < n; i++)
          soft(
            t,
            -o.w / 2,
            o.w / 2,
            ((i + 1) * o.h) / n - 0.07,
            ((i + 1) * o.h) / n,
            -o.d / 2 + (i * o.d) / n,
            -o.d / 2 + ((i + 1) * o.d) / n + 0.03,
            0.015,
          );
        for (const s of [-1, 1])
          facingSlab(t, s * (o.w / 2 + 0.03), 0.06, -o.d / 2 - 0.02, 0, o.d / 2, o.h, 0.14);
      },
      { gloss: 0.6 },
    );
    if (o.rails)
      m.part(
        'steel',
        (t) => {
          for (const s of [-1, 1]) {
            const x = s * (o.w / 2 + 0.03);
            pipe(
              t,
              [
                v(x, 0.1, -o.d / 2 + 0.06),
                v(x, 0.78 + o.h * 0.05, -o.d / 2 + 0.06),
                v(x, o.h + 0.75, o.d / 2 - 0.04),
                v(x, o.h - 0.05, o.d / 2 - 0.04),
              ],
              0.025,
              5,
            );
          }
        },
        shiny,
      );
    m.step(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2, 0, o.h);
    for (const s of [-1, 1])
      m.solid(s * (o.w / 2 + 0.03) - 0.04, s * (o.w / 2 + 0.03) + 0.04, -o.d / 2, o.d / 2, o.h);
  },
});
/** A string board: a slab on edge at x, sloping from (z0, y0) to (z1, y1), `deep` tall. */
function facingSlab(
  t: Tris,
  x: number,
  thick: number,
  z0: number,
  y0: number,
  z1: number,
  y1: number,
  deep: number,
): void {
  const [a, b] = [x - thick / 2, x + thick / 2];
  const q = [p(z0, Math.max(0, y0 - deep)), p(z0, y0 + deep * 0.6), p(z1, y1), p(z1, y1 - deep)];
  for (const s of [a, b])
    facing(
      t,
      q.map(([z, y]) => v(s, y, z)),
      [s === a ? -1 : 1, 0, 0],
    );
  q.forEach((c, i) => {
    const d = q[(i + 1) % 4]!;
    facing(
      t,
      [v(a, c[1], c[0]), v(b, c[1], c[0]), v(b, d[1], d[0]), v(a, d[1], d[0])],
      [0, i === 1 ? 1 : i === 3 ? -1 : 0, i === 0 ? -1 : i === 2 ? 1 : 0],
    );
  });
}

/** A ladder leaning on whatever is higher than people. */
export const ladder = piece({
  id: 'in_w1_ladder',
  name: 'Ladder',
  shelf: 'work',
  zero: 'middle',
  params: { h: size('How long', 2.7, 1, 4, 0.1), lean: size('Leans', 14, 0, 30, 1), skin: skin('birch') },
  build(o, m) {
    m.at({ lean: o.lean }, () =>
      m.part(
        o.skin,
        (t) => {
          for (const s of [-1, 1]) soft(t, s * 0.24 - 0.035, s * 0.24 + 0.035, 0, o.h, -0.05, 0.05, 0.015);
          for (let y = 0.25; y < o.h - 0.1; y += 0.3) pipe(t, [v(-0.24, y, 0), v(0.24, y, 0)], 0.03, 6);
        },
        { gloss: 0.3 },
      ),
    );
  },
});

/** Rope between posts, for what is only to be looked at. */
export const rope = piece({
  id: 'in_w1_rope',
  name: 'Rope and posts',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.4, 0.6, 6, 0.1), n: count('Posts', 2, 2, 6), skin: skin('tomato') },
  build(o, m) {
    const x = (i: number) => -o.w / 2 + (i * o.w) / (o.n - 1);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          drum(t, x(i), 0, 0, 0.05, 0.15, 12, 0.015);
          pipe(t, [v(x(i), 0.04, 0), v(x(i), 0.74, 0)], 0.028, 7);
          ball(t, x(i), 0.79, 0, 0.06, 1, 8, 5);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < o.n; i++)
          pipe(t, bend([x(i), 0.7, 0], [(x(i) + x(i + 1)) / 2, 0.32, 0], [x(i + 1), 0.7, 0], 6), 0.036, 6);
      },
      { gloss: 0.2 },
    );
    m.solid(-o.w / 2 - 0.1, o.w / 2 + 0.1, -0.07, 0.07, 0.8);
  },
});

/** Links of a chain from a to b, each a little fatter than life. */
export function chain(t: Tris, a: V3, b: V3, r = 0.06): void {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
  const n = Math.max(1, Math.round(l / (r * 2.6)));
  const u: V3 = [dx / l, dy / l, dz / l];
  // (Two ways across: one level, one square to it.)
  const f = Math.sqrt(u[0] * u[0] + u[2] * u[2]);
  const s: V3 = f > 0.05 ? [-u[2] / f, 0, u[0] / f] : [1, 0, 0];
  const w: V3 = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]];
  for (let i = 0; i < n; i++) {
    const k = ((i + 0.5) / n) * l;
    const side = i % 2 ? s : w;
    const q: V3[] = [];
    for (let j = 0; j <= 8; j++) {
      const [c, e] = [cos((j / 8) * TAU) * (l / n) * 0.64, sin((j / 8) * TAU) * r];
      q.push([
        a[0] + u[0] * (k + c) + side[0] * e,
        a[1] + u[1] * (k + c) + side[1] * e,
        a[2] + u[2] * (k + c) + side[2] * e,
      ]);
    }
    pipe(t, q, r * 0.36, 5);
  }
}

/** A hole in the floor nobody planned: dark, with broken boards round it. */
export function holeOn(m: RoomMaker, r: number, c = 'floor', seed = 0): void {
  m.part('soot', (t) => patch(t, blot(r, 0, 0, seed, 15), 0.02), { ...flat, gloss: 0 });
  m.part('ink', (t) => patch(t, blot(r * 0.8, 0, r * 0.12, seed, 15), 0.042), { ...flat, gloss: 0 });
  m.part(`${c}-`, (t) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + seed;
      const [x, z] = [cos(a) * r * 1.02, sin(a) * r * 1.02];
      const k = 0.14 + ((i * 5) % 4) * 0.05;
      board3(t, x, z, a, k * 1.5, 0.2 + ((i * 3) % 4) * 0.05);
    }
  });
}
/** A splinter of a floorboard, standing up at the rim of a hole, leaning out. */
function board3(t: Tris, x: number, z: number, a: number, h: number, w: number): void {
  const [c, s] = [cos(a), sin(a)];
  const at = (along: number, y: number, out: number): V3 => [
    x - s * along + c * out,
    y,
    z + c * along + s * out,
  ];
  const [o0, o1] = [0, h * 0.5];
  const front = [
    at(-w / 2, 0, o0),
    at(w / 2, 0, o0),
    at(w * 0.36, h, o1),
    at(-w * 0.1, h * 0.7, o1 * 0.8),
    at(-w / 2, h * 0.86, o1),
  ];
  facing(t, front, [-c, 0.3, -s]);
  facing(
    t,
    front.map(([a0, b0, c0]) => v(a0 + c * 0.04, b0, c0 + s * 0.04)),
    [c, -0.3, s],
  );
}

/** A round or a square stand for what is to be admired. */
export const plinth = piece({
  id: 'in_w1_plinth',
  name: 'Stand',
  shelf: 'show',
  zero: 'middle',
  params: {
    r: size('Half its width', 0.32, 0.15, 1.6, 0.02),
    h: size('Height', 0.8, 0.1, 1.6, 0.05),
    skin: skin('snow'),
    band: skin('gold', 'Edge'),
    round: yes('Round', true),
  },
  build(o, m) {
    const { r, h } = o;
    if (o.round) {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(r * 1.2, 0),
              p(r * 1.2, h * 0.1),
              p(r * 0.92, h * 0.2),
              p(r * 0.88, h * 0.82),
              p(r * 1.1, h * 0.92),
              p(r * 1.1, h),
              p(0, h),
            ],
            20,
          ),
        { gloss: 0.5 },
      );
      m.part(o.band, (t) => hoop(t, 0, h * 0.92, 0, r * 1.08, 0.022, 20, 5), shiny);
    } else {
      m.part(o.skin, (t) => soft(t, -r, r, 0, h, -r, r, 0.03, true), { gloss: 0.5 });
      m.part(
        o.band,
        (t) => soft(t, -r - 0.03, r + 0.03, h - 0.1, h - 0.04, -r - 0.03, r + 0.03, 0.02),
        shiny,
      );
    }
  },
});

/** An umbrella up, its handle's foot at 0: canopy in two colours, `r` across half of it, `h` to its tip. */
export function brolly(
  m: RoomMaker,
  r: number,
  h: number,
  a: string,
  b: string,
  n = 8,
  handle = 'oak',
): void {
  const rise = r * 0.52;
  const rim = (i: number, k: number, y: number): V3 => v(cos((i / n) * TAU) * k, y, sin((i / n) * TAU) * k);
  for (const odd of [0, 1])
    m.part(
      odd ? b : a,
      (t) => {
        for (let i = odd; i < n; i += 2)
          for (const [k0, y0, k1, y1] of [
            [r, h - rise, r * 0.62, h - rise * 0.36],
            [r * 0.62, h - rise * 0.36, 0.01, h],
          ] as const) {
            const q = [rim(i, k0, y0), rim(i + 1, k0, y0), rim(i + 1, k1, y1), rim(i, k1, y1)];
            const out: V3 = [cos(((i + 0.5) / n) * TAU), 0.8, sin(((i + 0.5) / n) * TAU)];
            facing(t, q, out);
            facing(
              t,
              q.map(([x, y, z]) => v(x * 0.985, y - 0.012, z * 0.985)),
              [-out[0], -out[1], -out[2]],
            );
          }
      },
      { gloss: 0.35, crease: 20 },
    );
  m.part(
    'chrome',
    (t) => pipe(t, [v(0, h * 0.2, 0), v(0, h + 0.05 * r + 0.03, 0)], Math.max(0.01, r * 0.022), 5),
    shiny,
  );
  if (handle !== 'none')
    m.part(
      handle,
      (t) => {
        const q = Math.max(0.05, r * 0.12);
        pipe(
          t,
          [
            v(0, h * 0.26, 0),
            v(0, q * 0.6, 0),
            ...bend([0, q * 0.5, 0], [0, -q * 0.7, 0], [q * 1.3, q * 0.5, 0], 4),
          ],
          Math.max(0.016, r * 0.035),
          6,
        );
      },
      { gloss: 0.8 },
    );
}

/** A smooth line in the air through the points, `n` steps between each. */
export function wander(q: V3[], n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i + 1 < q.length; i++) {
    const [a, b, c, d] = [q[Math.max(0, i - 1)]!, q[i]!, q[i + 1]!, q[Math.min(q.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const at = (j: 0 | 1 | 2) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push(v(at(0), at(1), at(2)));
    }
  }
  out.push(q[q.length - 1]!);
  return out;
}
