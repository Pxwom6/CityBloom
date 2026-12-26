import type { JobKind, Result } from './types';

/**
 * The jobs' numbers, in seconds, metres and coins. A go is worth about a hundred coins however far it went, so that a
 * best score is a better drive and not a longer road.
 */
export const RULES = {
  /** Seconds for setting off, stopping and finding the ring, over what the way itself takes. */
  setOff: 7,
  /** Stopped, for arriving: no faster than this (m/s), for this long (s). */
  still: 2.2,
  wait: 0.35,

  taxi: {
    /** How far a fare goes (s of driving): the way asked for first, then whatever there is. */
    ride: [22, 60],
    least: 5,
    /** Slower than this many times the way's own seconds, and the tip for being quick is gone. */
    slack: 2.1,
    fare: 40,
    quick: 30,
    smooth: 30,
    /** What a bump of so many m/s, and a second over the grass, take off a smile (0 to 1). */
    bump: 0.035,
    most: 0.4,
    rough: 0.1,
  },
  delivery: {
    drops: 3,
    /** Seconds of driving from one to the next, at most, and how much longer than the way the clock gives. */
    leg: [5, 26],
    slack: 1.25,
    /** How far off whoever waits can catch (m), and how fast going makes it a great throw (m/s). */
    reach: 17,
    onFoot: 7,
    fly: 8,
    /**
     * A throw of a friend's from the seat beside is judged by where the car has been in the last few seconds, not by
     * where it is as this page hears of it: near enough to that home at any moment of them, and so much to spare (m)
     * for a car that is drawn a little beside its way on another's screen. And with the time up, a throw that is still
     * on its way to this page is waited for (s).
     */
    ago: 3,
    spare: 6,
    waits: 0.8,
    each: 20,
    great: 5,
    /** For what is left on the clock at the end, out of all of it. */
    quick: 40,
  },
  fire: {
    ride: [12, 45],
    least: 3,
    flames: 6,
    /** Seconds of water a flame takes, and how fast one grows back while nobody wets it. */
    soak: 0.75,
    regrow: 0.12,
    /** How near the hose reaches (m). */
    reach: 27,
    call: 30,
    quick: 35,
    each: 5,
    slack: 1.9,
    /** The hose's own par: seconds for all the flames. */
    hose: 16,
    tidy: 10,
  },
  chase: {
    last: 90,
    /** He keeps this far ahead (m) while he has the breath; he goes this fast (m/s), and slower on foot. */
    lead: 26,
    speed: 14,
    walk: 4.3,
    /** The breath he starts with (s) and what he comes down to. */
    breath: [16, 52],
    tired: 0.42,
    /** Near enough to tag him (m), at the wheel and on foot. */
    tag: 5.2,
    onFoot: 2.4,
    /** Every so many metres a coin falls out of the sack. */
    every: 9,
    coins: 36,
    pick: 3,
    caught: 45,
    quick: 20,
  },
  /** Coins for two stars and for three. */
  stars: [45, 78],
} as const;

export const starsFor = (coins: number): 1 | 2 | 3 =>
  coins >= RULES.stars[1] ? 3 : coins >= RULES.stars[0] ? 2 : 1;

/** What is left of a tip of `most` coins when `took` seconds were spent on what should take `par`. */
export function quickness(most: number, took: number, par: number, slack: number): number {
  // (All of it up to a little over par, then less and less, gone at `slack` times.)
  const k = 1 - (took - par * 1.05) / (par * (slack - 1.05));
  return Math.round(most * Math.max(0, Math.min(1, k)));
}

export function result(
  kind: JobKind,
  won: boolean,
  title: string,
  words: string,
  lines: Result['lines'],
): Result {
  const kept = lines.filter((l) => l.coins > 0);
  const coins = kept.reduce((n, l) => n + l.coins, 0);
  return { kind, won, title, words, lines: kept, coins, stars: won ? starsFor(coins) : 1 };
}
