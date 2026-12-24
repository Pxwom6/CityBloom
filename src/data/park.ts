import type { Mood, Ring } from '../sim/park/ring';

/**
 * The theme park's own numbers (docs/plans/theme-park.md). Not in the game yet: the tests, the tools and the pictures
 * read them.
 */

export interface ReadyCoaster {
  id: string;
  /** What the sign at its station says; the player may call it something else. */
  name: string;
  mood: Mood;
  /** The room it takes (m), its middle at 0 and its station on the side of the road (−z). */
  w: number;
  d: number;
  ring: Ring;
}

/** Three to put down in one tap, and then to bend however one likes: a coaster like any that is drawn. */
export const READY_COASTERS: readonly ReadyCoaster[] = [
  {
    id: 'caterpillar',
    name: 'The Hungry Caterpillar',
    mood: 'gentle',
    w: 72,
    d: 40,
    ring: {
      corners: [
        { x: -30, z: -16, r: 10 },
        { x: 30, z: -16, r: 11 },
        { x: 32, z: 14, r: 11 },
        { x: -3.5, z: 15, r: 9 },
        { x: -12, z: 2, r: 9 },
        { x: -32, z: 5, r: 8 },
      ],
      runs: [
        [{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 9.7 }],
        [{ t: 'drop', to: 2 }],
        [{ t: 'hill', h: 2.7 }],
        [],
        [],
        [],
      ],
    },
  },
  {
    id: 'dipper',
    name: 'Grandad’s Dipper',
    mood: 'classic',
    w: 128,
    d: 72,
    ring: {
      corners: [
        { x: -56, z: -14, r: 11.5 },
        { x: 60, z: -14, r: 15.5 },
        { x: 60, z: 24, r: 13 },
        { x: -60, z: 29, r: 14.5 },
        { x: -60, z: 6, r: 10 },
        { x: 32, z: 12.5, r: 9.5 },
        { x: 4, z: -31, r: 14 },
        { x: -60, z: -32, r: 8 },
      ],
      runs: [
        [{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 23.2 }],
        [],
        [
          { t: 'drop', to: 1.6 },
          { t: 'hill', h: 12.1 },
          { t: 'hill', h: 4 },
        ],
        [],
        [
          { t: 'hill', h: 6.8 },
          { t: 'hill', h: 2.6 },
        ],
        [],
        [],
        [],
      ],
    },
  },
  {
    id: 'noodle',
    name: 'The Mighty Noodle',
    mood: 'wild',
    w: 132,
    d: 100,
    ring: {
      corners: [
        { x: -60, z: -25, r: 10 },
        { x: 61.5, z: -25, r: 13 },
        { x: 61, z: 2, r: 12 },
        { x: 27, z: 41, r: 20 },
        { x: -57, z: 39.5, r: 18 },
        { x: -58.5, z: 7.5, r: 15.5 },
        { x: 39.5, z: 8.5, r: 9 },
        { x: 28, z: -11, r: 10 },
        { x: -6, z: -6, r: 11.5 },
        { x: -32, z: -45.5, r: 10.5 },
        { x: -62, z: -46.5, r: 10.5 },
      ],
      runs: [
        [{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 28.6 }],
        [],
        [{ t: 'drop', to: 1.6 }],
        [{ t: 'loop', r: 9 }],
        [],
        [
          { t: 'loop', r: 8.5, side: -1 },
          { t: 'hill', h: 9.1 },
        ],
        [],
        [],
        [{ t: 'hill', h: 3.7 }],
        [],
        [],
      ],
    },
  },
];

/**
 * What the park's things may cost to draw: triangles close up, from afar and on the skyline. A whole park (one of
 * each, the wild coaster and eight stalls) then stays under what two blocks of towers cost.
 */
export const PARK_BUDGETS = {
  /** A ride, and its toy people. */
  ride: { near: 6000, far: 3000, sky: 450 },
  /** A stall, a gate, a bench, rails. */
  small: { near: 2600, far: 900, sky: 260 },
  /** A coaster: its station and people, and so much a metre; its train by the car, people and all. */
  base: { near: 1800, far: 900, sky: 260 },
  track: { near: 36, far: 8, sky: 1 },
  car: { near: 1000, far: 220 },
} as const;
