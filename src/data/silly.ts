/**
 * Silly disasters (docs/plans/silly-disasters.md): the flying saucer that looks a town over one evening, and the
 * giant rubber duck that comes out of the water for its breakfast. Nobody is ever hurt by either. Distances in
 * metres, times in ticks (a tick is a game minute; eight of them a second at normal speed). The sim side is
 * `src/sim/systems/silly.ts`, what they look like `src/render/silly.ts`.
 */
export type SillyKind = 'ufo' | 'duck';
export const SILLY_KINDS: readonly SillyKind[] = ['ufo', 'duck'];
/**
 * Has the duck had its fill? It has eaten, and been here for `SILLY.duck.most` ticks: then no bread will turn it from
 * the water. In the middle of a meal, asked as things will be when that is eaten.
 */
export function duckFull(
  d: { start: number; visit?: { act: string; until: number; meals?: number } },
  tick: number,
): boolean {
  const v = d.visit;
  if (!v) return false;
  const eating = v.act === 'eat';
  return (eating || !!v.meals) && (eating ? v.until : tick) - d.start > SILLY.duck.most;
}

export const isSilly = (kind: unknown): kind is SillyKind => kind === 'ufo' || kind === 'duck';

export const SILLY = {
  /**
   * By themselves they come only to a town that has grown, with disasters on: the first after `from` months, each
   * at least `gap` months after the last, and then one month in `every` for each of the two (so about one visit in
   * five or six game years).
   */
  minPopulation: 2500,
  from: 24,
  gap: 30,
  every: 70,
  /** The hour each is first seen, and the hour it comes: the saucer in the evening, the duck for breakfast. */
  seen: { ufo: 13, duck: 3 } as Record<SillyKind, number>,
  comes: { ufo: 20, duck: 8 } as Record<SillyKind, number>,
  /** Set loose from the disasters menu, it is here this many ticks later: time to put the bread out. */
  toolWarning: 60,

  ufo: {
    /** How far from where it stops first it goes looking for things to take. */
    reach: 320,
    /** Ticks: coming down, going once round the town (at this distance), then for each thing: the beam. */
    arrive: 40,
    look: 48,
    circleAt: 95,
    beam: 24,
    drop: 14,
    /** Ticks to fly between two spots: metres a tick, at least and at most. */
    speed: 11,
    hop: [9, 26] as [number, number],
    /** Ticks it takes to press a crop circle, and to be gone. */
    press: 46,
    leave: 34,
    /** A service building whose roof it borrows is shut for this many hours. */
    civicHours: 10,
    /** The crop circle's radius: after a good look round, where no field has room for that, and in a dark town. */
    circle: { lit: 34, some: 25, dark: 17 },
    /** It is seen from the road for this many months, and looks for a field no farther off than this. */
    circleMonths: 6,
    circleReach: 1100,
  },

  /** Lights out: what the shops lose an hour for each resident, while the town sits in the dark. */
  lights: { perResident: 0.1 },

  duck: {
    /**
     * One foot comes down every `stride` ticks, a `step` on: about `steps` of them to wherever it is going, each
     * between these many metres (the farther its breakfast, the more of a hurry it is in). The feet are `side`
     * either side.
     */
    stride: 8,
    step: [14, 23] as [number, number],
    steps: 44,
    side: 6,
    /** How far it sways from its way, waddling: into the front gardens on both sides. */
    sway: 9,
    /** What lies within this of a foot is squashed or trodden flat. */
    foot: 7,
    /** No farther than this from where it is wanted does it come out of the water; else it falls from the sky. */
    water: 1000,
    /** Ticks: coming up out of the water, falling under its parachute, eating, settling down to float. */
    rise: 24,
    fall: 64,
    eat: 84,
    settle: 22,
    up: 56,
    /** However much bread there is, it has had enough after this many ticks. */
    most: 2400,
    /** It stops this short of its bread, so as not to stand on it. */
    reach: 21,
    /** At most this share of the town's buildings is trodden on, between these numbers. */
    squash: { share: 0.03, min: 3, max: 12 },
    /** A road it treads on is cracked one time in this many, and shut for these hours. */
    crack: 2,
    roadHours: 5,
    /** At most so many service buildings lose a corner to it, and are shut for these hours. */
    civics: 2,
    civicHours: 8,
    /** Dripping wet for this many steps out of the water. */
    drips: 26,
    /** Months its footprints last, and it floats on the water (or its egg stands in the park). */
    printMonths: 5,
    floatMonths: 4,
    /** Two of them never float (nor two eggs stand) nearer to each other than this. */
    apart: 60,
  },

  /** Bread: a plaza of stalls put up for a duck. */
  bread: { cost: 1500, most: 3 },

  /** What it left on a roof or in the wrong garden stays there for this many months. */
  oddMonths: 5,
  /** Visitors a day to see what is left (before the city's size counts): most at first, none at the end. */
  visitors: { circle: 460, duck: 380, egg: 300 },
  /** Marks kept at most: the oldest footprints go first. */
  marks: 140,
};
