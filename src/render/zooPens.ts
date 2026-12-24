import type { AnimalId } from '../data/zoo';

/**
 * What goes on in each enclosure (docs/plans/zoo.md): where its animals walk, stop, sit, bathe and sleep, in the
 * enclosure's own metres (x along its front, z back from it, its middle at 0). The ways round keep clear of what
 * stands in its recipe (`src/models/recipes/zoo_*.ts`) and every seat has something under it: a test holds the two
 * to each other.
 */

export type P3 = readonly [x: number, y: number, z: number];
/** What one does where it has stopped, or sits all day. */
export type Act =
  | 'look'
  /** Head down to the grass, the water or the sand; or up to a basket. */
  | 'eat'
  | 'drink'
  | 'lie'
  /** Asleep more than awake. */
  | 'doze'
  /** Its own thing: a trunk up, arms or wings out, on one leg. */
  | 'show'
  | 'bathe';
/** How it gets from one place to the next. */
export type Gait = 'walk' | 'waddle' | 'hop' | 'swim' | 'slide' | 'climb';

/** Some of them on one way round, all alike and evenly apart. */
export interface Round {
  /** Grown ones and young ones, the young last. */
  many: number;
  young?: number;
  way: readonly P3[];
  gait: Gait;
  /** Metres a second, and seconds at each stop. */
  speed: number;
  rest: number;
  /** What they do at their stops, in turn. */
  acts: readonly Act[];
  /** The share of the way between two stops; and nose to tail this far apart (m) instead of evenly round. */
  leg?: number;
  train?: number;
}

/** One with a place of its own. */
export interface Seat {
  at: P3;
  yaw: number;
  act: Act;
  young?: true;
  /** With what only some have: a mane, a joey, an orange. */
  extra?: true;
  /** Sitting up (its nose lifted, radians), as a panda does. */
  up?: number;
}

export interface PenLife {
  rounds: readonly Round[];
  seats: readonly Seat[];
  /** Penguins only: the way up, down the slide, through the water and round again. */
  circuit?: { many: number; way: readonly (readonly [P3, Gait])[]; beds: readonly P3[] };
  /** How long its stride is (m), and how far its legs swing. */
  stride: number;
  swing: number;
  /** Its head to the ground (radians) for eating and drinking. */
  down: number;
  /** Where drops fall from a shower, and steam rises (its middle and radius). */
  shower?: P3;
  steam?: { at: P3; r: number };
}

const FRONT = Math.PI / 2;
/** The ground inside a fence. */
const G = 0.15;

export const PENS: Record<AnimalId, PenLife> = {
  elephant: {
    rounds: [
      {
        many: 2,
        young: 1,
        way: [
          [-9.8, G, -4],
          [-6, G, -7.6],
          [-1, G, -7.4],
          [4.5, G, -6.6],
          [6.2, G, -4.6],
          [2, G, -3.6],
          [-2.8, G, 0.5],
          [-4.2, G, 4],
          [-8.5, G, 3.4],
        ],
        gait: 'walk',
        speed: 0.8,
        rest: 9,
        acts: ['show', 'eat', 'look', 'eat'],
        leg: 0.24,
      },
    ],
    seats: [{ at: [4.9, -0.75, 4.3], yaw: 0, act: 'show' }],
    stride: 2.6,
    swing: 0.32,
    down: 0.35,
    shower: [8, 6, 4.4],
  },
  giraffe: {
    rounds: [
      {
        many: 3,
        young: 1,
        way: [
          [-4, G, -5.5],
          [1, G, -7.5],
          [6, G, -6],
          [8.6, G, -1],
          [6, G, 3.4],
          [0.5, G, 5.4],
          [-3.4, G, 2.6],
          [-6.4, G, -1.5],
        ],
        gait: 'walk',
        speed: 1,
        rest: 8,
        acts: ['look', 'eat', 'look', 'lie'],
        leg: 0.21,
      },
    ],
    seats: [{ at: [-2.1, G, -1.5], yaw: 0, act: 'look' }],
    stride: 3,
    swing: 0.28,
    down: 1.15,
  },
  penguin: {
    rounds: [],
    circuit: {
      many: 6,
      way: [
        [[-13.1, G, -3], 'climb'],
        [[-12.7, 0.65, -3], 'climb'],
        [[-12.2, 1.4, -3], 'climb'],
        [[-11.6, 2.25, -3], 'climb'],
        [[-11.1, 2.85, -3], 'climb'],
        [[-10.6, 3.15, -3], 'waddle'],
        [[-9.5, 3.15, -3], 'slide'],
        [[-8, 2.42, -3], 'slide'],
        [[-6.5, 1.35, -3], 'slide'],
        [[-5.2, 0.6, -3], 'slide'],
        [[-4, 0.45, -3], 'slide'],
        [[-2.9, 0.1, -3], 'swim'],
        [[-1.5, 0.1, -3.4], 'swim'],
        [[3, 0.1, -7.4], 'swim'],
        [[9.3, 0.1, -7.2], 'swim'],
        [[11, 0.1, -1.5], 'swim'],
        [[6, 0.1, 1.4], 'swim'],
        [[2.6, 0.1, 1.9], 'swim'],
        [[-0.7, 0.1, 0.9], 'climb'],
        [[-3, 0.2, 2.2], 'waddle'],
        [[-6, G, 3.2], 'waddle'],
        [[-10, G, 2.4], 'waddle'],
        [[-12.6, G, 0], 'waddle'],
      ],
      beds: [
        [-10.9, G, 4.4],
        [-11.6, G, 5.6],
        [-10.4, G, 5.8],
        [-11.1, G, 7],
        [-12.4, G, 6.8],
        [-12.6, G, 4.6],
      ],
    },
    seats: [
      { at: [-1.7, G, 6.4], yaw: 1.9, act: 'show' },
      { at: [-0.4, G, 7.1], yaw: 2.6, act: 'look', young: true },
      { at: [-1.1, G, 7.9], yaw: 1.4, act: 'doze', young: true },
    ],
    stride: 0.5,
    swing: 0.5,
    down: 0.7,
  },
  lion: {
    rounds: [
      {
        many: 2,
        young: 1,
        way: [
          [-5.6, G, 0],
          [-3.6, G, -4.4],
          [0.5, G, -5.8],
          [4, G, -3.6],
          [3.8, G, 0.8],
          [0, G, 3.4],
          [-4.2, G, 3.4],
        ],
        gait: 'walk',
        speed: 1.1,
        rest: 10,
        acts: ['lie', 'look', 'doze', 'look'],
        leg: 0.3,
      },
    ],
    seats: [
      { at: [6.4, 4.05, 8.2], yaw: FRONT, act: 'lie', extra: true },
      { at: [-0.6, 2.3, 9], yaw: FRONT + 0.7, act: 'doze', young: true },
      // In the cardboard box. Of course.
      { at: [-8.5, 0.75, -7.5], yaw: FRONT - 0.8, act: 'look' },
    ],
    stride: 1.8,
    swing: 0.38,
    down: 0.5,
  },
  monkey: {
    rounds: [
      {
        many: 3,
        young: 1,
        way: [
          [-4.3, G, -3],
          [-1, G, -4.6],
          [2.6, G, -3.1],
          [3.4, G, 0.6],
          [1.6, G, 3.2],
          [-1.5, G, 5],
          [-4.2, G, 3.2],
        ],
        gait: 'walk',
        speed: 1.6,
        rest: 4,
        acts: ['show', 'look', 'eat', 'show'],
        leg: 0.29,
      },
    ],
    seats: [
      { at: [3.6, 5.95, 6.4], yaw: FRONT, act: 'show' },
      { at: [8.4, 3.85, 6.4], yaw: FRONT + 0.6, act: 'look' },
      { at: [6.75, 1.5, -2.9], yaw: FRONT, act: 'doze', young: true },
      { at: [6.75, 3.2, -6], yaw: FRONT - 0.5, act: 'show' },
    ],
    stride: 0.9,
    swing: 0.6,
    down: 0.4,
  },
  flamingo: {
    rounds: [
      {
        many: 4,
        way: [
          [-7.4, 0.05, -4],
          [-4.6, 0.05, -8],
          [0.5, 0.05, -8.3],
          [6.7, 0.05, -8.1],
          [9.2, 0.05, -4.4],
          [8.6, 0.05, 0.4],
          [5.9, 0.05, 3.9],
          [0, 0.05, 4.5],
          [-4.6, 0.05, 3.3],
          [-7.2, 0.05, 0.5],
        ],
        gait: 'walk',
        speed: 0.7,
        rest: 9,
        acts: ['drink', 'show', 'drink', 'look'],
        leg: 0.17,
      },
    ],
    seats: [
      { at: [-3.4, 0.05, -3.2], yaw: 1.2, act: 'show' },
      { at: [-1.4, 0.05, -4.2], yaw: 2.2, act: 'show' },
      { at: [-3.6, 0.05, -0.6], yaw: 0.6, act: 'drink' },
      { at: [-1.6, 0.05, 1.2], yaw: 1.7, act: 'doze' },
      { at: [1.2, 0.05, -4.4], yaw: 0.2, act: 'show' },
    ],
    stride: 1.1,
    swing: 0.45,
    down: 1.75,
  },
  turtle: {
    rounds: [
      {
        many: 2,
        young: 1,
        way: [
          [-1, 0.02, -3],
          [2, 0.02, -6.8],
          [6.8, 0.02, -7],
          [10, 0.02, -4],
          [9.4, 0.02, 0.5],
          [5.5, 0.02, 2.4],
          [1, 0.02, 1.2],
        ],
        gait: 'swim',
        speed: 0.7,
        rest: 5,
        acts: ['look'],
        leg: 0.35,
      },
      {
        many: 1,
        young: 1,
        way: [
          [-5.6, G, -6],
          [-5.4, G, 0],
          [-6.8, G, 2.4],
          [-8.1, G, -0.5],
          [-7.7, G, -5.5],
        ],
        gait: 'walk',
        speed: 0.25,
        rest: 6,
        acts: ['look', 'eat', 'doze'],
        leg: 0.2,
      },
    ],
    seats: [
      { at: [5.4, 0.4, -3], yaw: FRONT - 0.4, act: 'doze' },
      { at: [-10, G, -2.9], yaw: FRONT - 0.9, act: 'doze' },
    ],
    stride: 0.8,
    swing: 0.5,
    down: 0.3,
  },
  panda: {
    rounds: [
      {
        many: 1,
        young: 1,
        way: [
          [-4.4, G, -4.4],
          [-1.4, G, -7],
          [3.2, G, -7],
          [5, G, -4.2],
          [1.6, G, -0.4],
          [-2.4, G, 1.4],
          [-5.4, G, -0.5],
        ],
        gait: 'walk',
        speed: 0.9,
        rest: 6,
        acts: ['look', 'eat', 'lie', 'look'],
        leg: 0.23,
      },
    ],
    seats: [
      { at: [-0.6, 0.45, -3.4], yaw: FRONT, act: 'eat', up: 0.95, extra: true },
      { at: [-6, 0.5, 8.4], yaw: FRONT + 0.4, act: 'doze' },
    ],
    stride: 1.5,
    swing: 0.36,
    down: 0.6,
  },
  kangaroo: {
    rounds: [
      {
        many: 3,
        young: 1,
        way: [
          [-8, G, -3],
          [-4, G, -6.4],
          [0.4, G, -5],
          [4.8, G, -3.4],
          [8.4, G, -0.5],
          [7, G, 4],
          [2.5, G, 5.8],
          [-3, G, 4.4],
          [-7.4, G, 2.4],
        ],
        gait: 'hop',
        speed: 3.2,
        rest: 7,
        acts: ['look', 'eat', 'look', 'show'],
        leg: 0.23,
      },
    ],
    seats: [
      { at: [-1.2, G, 0.2], yaw: FRONT - 0.3, act: 'look', extra: true },
      { at: [2.2, G, 1.2], yaw: FRONT + 0.8, act: 'doze' },
    ],
    stride: 2.4,
    swing: 0.55,
    down: 0.75,
  },
  echidna: {
    rounds: [
      {
        many: 3,
        young: 1,
        way: [
          [-5, G, -5],
          [0, G, -6],
          [3.6, G, -3.4],
          [6, G, 0],
          [3, G, 3],
          [0, G, 5.2],
          [-4.5, G, 4.8],
          [-6, G, 0],
        ],
        gait: 'walk',
        speed: 0.45,
        rest: 6,
        acts: ['eat', 'look', 'eat'],
        leg: 0.16,
        // In a line behind the first, as they do: it is called an echidna train.
        train: 2.3,
      },
    ],
    seats: [],
    stride: 0.7,
    swing: 0.5,
    down: 0.3,
  },
  capybara: {
    rounds: [
      {
        many: 2,
        young: 2,
        way: [
          [-2, G, -8.8],
          [3, G, -8.6],
          [8, G, -8.9],
          [8, G, -11.4],
          [3, G, -11.8],
          [-2, G, -11.5],
        ],
        gait: 'walk',
        speed: 0.7,
        rest: 10,
        acts: ['eat', 'lie', 'look', 'doze'],
        leg: 0.3,
      },
    ],
    seats: [
      { at: [2, 0, 0.6], yaw: FRONT - 0.4, act: 'bathe', extra: true },
      { at: [4.6, 0, 1.6], yaw: FRONT, act: 'bathe' },
      { at: [6.4, 0, -0.6], yaw: FRONT + 0.5, act: 'bathe', extra: true },
      { at: [3.8, 0, -2.6], yaw: FRONT - 0.2, act: 'bathe' },
    ],
    stride: 1.2,
    swing: 0.42,
    down: 0.75,
    steam: { at: [4, 1, -0.75], r: 3.8 },
  },
  koala: {
    rounds: [],
    seats: [
      { at: [6.9, 4.82, -3.5], yaw: FRONT - 0.3, act: 'doze' },
      { at: [6.7, 5.9, -5.4], yaw: FRONT + 0.2, act: 'show' },
      { at: [-5.8, 4.32, -6.4], yaw: FRONT, act: 'lie' },
      { at: [-5.9, 5.28, -4.8], yaw: FRONT - 0.8, act: 'doze', young: true },
      { at: [7.2, 5.82, 6.7], yaw: FRONT, act: 'doze' },
    ],
    stride: 1,
    swing: 0.3,
    down: 0.35,
  },
};

/** How many live there, on the way round and at home. */
export const headcount = (p: PenLife): number =>
  p.rounds.reduce((n, r) => n + r.many, 0) + p.seats.length + (p.circuit?.many ?? 0);

/** A smooth closed way through some points, measured: where one is after so many metres, and which way it looks. */
export class Way {
  readonly length: number;
  private readonly at: Float32Array;
  private readonly n: number;
  /** Metres at which each point of the list is passed. */
  readonly marks: number[] = [];

  constructor(points: readonly P3[], straight = false) {
    const fine = 8;
    const line: P3[] = [];
    const m = points.length;
    for (let i = 0; i < m; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + m) % m]!) as [P3, P3, P3, P3];
      for (let k = 0; k < fine; k++) {
        const t = k / fine;
        const p = [0, 1, 2].map((j) => {
          const [p0, p1, p2, p3] = [a[j]!, b[j]!, c[j]!, d[j]!];
          if (straight || j === 1) return p1 + (p2 - p1) * t;
          return (
            0.5 *
            (2 * p1 +
              (p2 - p0) * t +
              (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
              (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
          );
        });
        line.push(p as unknown as P3);
      }
    }
    this.n = line.length;
    this.at = new Float32Array((this.n + 1) * 4);
    let s = 0;
    for (let i = 0; i <= this.n; i++) {
      const p = line[i % this.n]!;
      if (i) {
        const q = line[i - 1]!;
        s += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      }
      if (i % fine === 0 && i < this.n) this.marks.push(s);
      this.at.set([p[0], p[1], p[2], s], i * 4);
    }
    this.length = s;
  }

  /** Where one is `s` metres along; `out` gets x, y, z and the way it looks (three's yaw) and climbs (radians). */
  place(s: number, out: { x: number; y: number; z: number; yaw: number; rise: number }): void {
    const { at, n } = this;
    s = ((s % this.length) + this.length) % this.length;
    let lo = 0;
    let hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (at[mid * 4 + 3]! <= s) lo = mid;
      else hi = mid;
    }
    const [i, j] = [lo * 4, hi * 4];
    const d = at[j + 3]! - at[i + 3]! || 1;
    const t = (s - at[i + 3]!) / d;
    out.x = at[i]! + (at[j]! - at[i]!) * t;
    out.y = at[i + 1]! + (at[j + 1]! - at[i + 1]!) * t;
    out.z = at[i + 2]! + (at[j + 2]! - at[i + 2]!) * t;
    // It looks to where it will be in a step or two, so that it never turns a corner with a jerk.
    const k = ((lo + 3) % n) * 4;
    const [dx, dz] = [at[k]! - out.x, at[k + 2]! - out.z];
    out.yaw = Math.atan2(-dz, dx);
    out.rise = Math.atan2(at[j + 1]! - at[i + 1]!, Math.hypot(at[j]! - at[i]!, at[j + 2]! - at[i + 2]!));
  }
}

/** A stretch of the penguins' circuit: how it is done, and when. */
export interface Leg {
  gait: Gait;
  from: number;
  to: number;
  s0: number;
  s1: number;
}
const PACE: Record<Gait, number> = { walk: 1, waddle: 0.75, hop: 3, swim: 1.9, slide: 4.6, climb: 0.7 };
/** Seconds each looks down the slide before it goes. */
const NERVES = 2.2;

/** The circuit against the clock: how long each stretch takes. */
export function circuitWay(way: NonNullable<PenLife['circuit']>['way']): {
  line: Way;
  legs: Leg[];
  round: number;
} {
  const line = new Way(way.map(([p]) => p));
  const legs: Leg[] = [];
  let t = 0;
  way.forEach(([, gait], i) => {
    const s0 = line.marks[i]!;
    const s1 = line.marks[i + 1] ?? line.length;
    if (gait === 'slide' && way[i - 1]?.[1] !== 'slide') {
      legs.push({ gait: 'waddle', from: t, to: t + NERVES, s0, s1: s0 });
      t += NERVES;
    }
    const dt = (s1 - s0) / PACE[gait];
    legs.push({ gait, from: t, to: t + dt, s0, s1 });
    t += dt;
  });
  return { line, legs, round: t };
}
