import type { CivicDef } from './civic';

/**
 * The mayor's house (docs/plans/mayors-house.md): its plot, and what one can have done to it. What goes into it is in
 * `homeThings.ts`.
 */

/** What can be done to the house, each once. */
export const HOME_WORKS = ['slide', 'pond'] as const;
export type HomeWork = (typeof HOME_WORKS)[number];

export const HOME = {
  /** Residents a city has had at least before it gives its mayor a house. */
  from: 2_000,
  /** The plot (m): the house on its right, as seen from the street, and the garden on its left. */
  w: 32,
  d: 24,
  costs: { slide: 8_000, pond: 12_000 } satisfies Record<HomeWork, number>,
  /** Having it put straight: the first time, twice as much every time after that, and never more than this. */
  straight: 500,
  straightMost: 64_000,
  /** What of its price a thing fetches; and so many of those that were sold last can still be had back. */
  sells: 0.5,
  back: 8,
  /** So many friends' ducks there is room for. */
  ducks: 12,
} as const;

/** What the builder wants for putting it straight, who has done it so many times already. */
export const straightCost = (times: number): number =>
  Math.min(HOME.straightMost, HOME.straight * (1 << Math.min(times, 12)));

export const HOME_DEFS: CivicDef[] = [
  {
    id: 'mayorhouse',
    name: 'Mayor’s house',
    category: 'parks',
    dept: 'parks',
    w: HOME.w,
    d: HOME.d,
    cost: 0,
    upkeep: 0,
    // (A little cheer: less than half of what a pocket park gives the land.)
    landValue: { radius: 80, value: 0.05 },
    blurb: 'A present from the town. It leans a bit. Go in and make it yours.',
    unlockPopulation: HOME.from,
    unique: true,
    // (As a thing out of it that is sold.)
    refundShare: HOME.sells,
    model: 'mayorhouse',
    home: true,
  },
];
