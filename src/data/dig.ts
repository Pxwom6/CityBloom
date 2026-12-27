import type { CivicDef } from './civic';

/**
 * Something under the hill (docs/plans/the-dig.md): what is down there, what digging it up costs, and how many pieces
 * come out of the earth in each state. Small: every page has it. What is said about them is in `digs/`.
 */

/** What may be down there. One a city, by its seed. (New ones go at the end: a city that has begun knows its own.) */
export const FIND_IDS = ['gnomes', 'tram', 'bones', 'ship', 'teapot'] as const;
export type FindId = (typeof FIND_IDS)[number];

export interface FindDef {
  /** Pieces to be freed in each of the four states of a pit. */
  pieces: readonly [number, number, number, number];
  /** The hall that is built over it: a building of its own, by this id. */
  hall: string;
  name: string;
  blurb: string;
  /** It can be shown. (Until then no city stands on one.) */
  drawn: boolean;
}
export const FINDS: Readonly<Record<FindId, FindDef>> = {
  gnomes: {
    pieces: [3, 6, 8, 8],
    hall: 'dighall',
    name: 'Hall of the gnomes',
    blurb: 'Forty garden gnomes, standing to attention. Try not to blink.',
    drawn: true,
  },

  tram: {
    pieces: [2, 4, 4, 4],
    hall: 'digtram',
    name: 'The 8:14',
    blurb: 'A tram from 1911, at a stop of its own. It is running late.',
    drawn: true,
  },

  bones: {
    pieces: [3, 5, 5, 5],
    hall: 'digbones',
    name: 'Hall of the digger',
    blurb: 'Somebody very large was digging here first.',
    drawn: true,
  },

  ship: {
    pieces: [3, 6, 6, 6],
    hall: 'digship',
    name: 'Hall of the ship',
    blurb: 'A pirate ship, a long way from the sea. Mind the step: she leans.',
    drawn: true,
  },

  teapot: {
    pieces: [3, 4, 4, 5],
    hall: 'digteapot',
    name: 'Hall of the teapot',
    blurb: 'A teapot, three floors high, and somebody has kept it warm. Bring a cup.',
    drawn: true,
  },
};
/** Those a city may stand on. */
export const DRAWN: readonly FindId[] = FIND_IDS.filter((f) => FINDS[f].drawn);

export const DIG = {
  /** Residents a city has had at least before a spade goes clonk. */
  from: 2_000,
  /** The plot: the hole, its ramp and heap, and the hall over it later (m). */
  w: 48,
  d: 40,
  /** What each of the four states costs as it is begun, and the hall after them ($). */
  costs: [5_000, 8_000, 12_000, 15_000] as readonly number[],
  hall: 20_000,
  /** The diggers have all the pieces of a state out in so many game hours; the hall takes as long. */
  hours: 24,
  /** How far from the middle of the town the flag stands (m): in sight of it, and at its edge. */
  near: [80, 600] as const,
  far: 1_500,
  /** With no room by a road: so far behind the houses (m from the kerb to the lot), and a path that far to it. */
  behind: [20, 44, 68, 92, 116] as readonly number[],
  path: 122,
  /** Homes, shops and works a town has before it has a middle. */
  town: 20,
  /** Levelling the plot costs no more than this ($): a flag on a slope is no present. In hills, no more than the other. */
  level: 1_500,
  steep: 6_000,
  /** It lies this high over the water (m), or the pit's floor would be wet. */
  dry: 5.2,
  /** So many plots of a kind are looked at closely before it is given up for the day. */
  tries: 300,
} as const;

/** The states with a hole; the one after is the hall going up. */
export const PIT_STATES = 4;

export const DIG_DEFS: CivicDef[] = [
  {
    id: 'dig',
    name: 'Dig',
    category: 'landmark',
    dept: 'tourism',
    w: DIG.w,
    d: DIG.d,
    cost: DIG.costs[0]!,
    upkeep: 0,
    blurb: 'Something is down there.',
    unlockPopulation: DIG.from,
    unique: true,
    // (Nobody buys a hole.)
    refundShare: 0,
    model: 'dig',
    dig: 'pit',
  },
  // (A hall each: what was found says what it looks like, and what is in it.)
  ...DRAWN.map((find): CivicDef => ({
    id: FINDS[find].hall,
    name: FINDS[find].name,
    category: 'landmark',
    dept: 'tourism',
    w: DIG.w,
    d: DIG.d,
    cost: DIG.hall,
    upkeep: 200,
    tourism: { draw: 500 },
    landValue: { radius: 220, value: 0.12 },
    blurb: FINDS[find].blurb,
    unlockPopulation: DIG.from,
    unique: true,
    model: FINDS[find].hall,
    dig: 'hall',
  })),
];
