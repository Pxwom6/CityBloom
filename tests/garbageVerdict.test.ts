import { describe, expect, it } from 'vitest';
import { garbageVerdict } from '../src/client/garbageVerdict';
import type { CivicDetails } from '../src/sim/protocol';

/** A garbage site's line in the inspector: it must fit the figures it stands under. */
describe('what a garbage site’s figures say', () => {
  type G = NonNullable<CivicDetails['garbage']>;
  /** A landfill in a town that makes more than is fetched, all its trucks out. */
  const site = (over: Partial<G> = {}): G => ({
    trucks: 8,
    out: 8,
    extraTrucks: 4,
    maxExtraTrucks: 4,
    stored: 10_000,
    storage: 200_000,
    processedToday: 0,
    process: 0,
    collectedToday: 0,
    collectedLastDay: 1_900,
    collectedAllLastDay: 13_577,
    producedPerDay: 14_880,
    backlog: 4_799,
    piles: 84,
    roundHours: 12,
    stopsPerRound: 3,
    loadPerRound: 322,
    truckCapacity: 400,
    ...over,
  });

  it('says a full landfill is full, not that the piles are out of its reach', () => {
    const full = garbageVerdict(site({ stored: 200_000, out: 0, collectedLastDay: 0 }));
    expect(full).toMatch(/^It is full/);
    expect(full).not.toMatch(/out of reach|by road/);
    // With nothing lying about as well: its trucks aren't "keeping up", they are in the yard.
    expect(garbageVerdict(site({ stored: 199_999, out: 0, piles: 0 }))).toMatch(/^It is full/);
  });

  it('says a plant has done its day’s work, and that trucks nobody is paid to drive stay in', () => {
    const plant = { storage: 0, stored: 0, process: 1_600 };
    expect(garbageVerdict(site({ ...plant, processedToday: 1_600, out: 0 }))).toMatch(
      /done all it can for today/,
    );
    expect(garbageVerdict(site({ trucks: 0, out: 0, extraTrucks: 0 }))).toMatch(/budget/);
  });

  it('and the rest as before', () => {
    expect(garbageVerdict(site())).toBe('Every truck is out: build another site closer to the piles.');
    expect(garbageVerdict(site({ extraTrucks: 1 }))).toMatch(/rounds are long: buy a truck/);
    expect(garbageVerdict(site({ out: 2 }))).toMatch(/out of reach/);
    expect(garbageVerdict(site({ collectedAllLastDay: 14_880 }))).toBe('Clearing the last piles.');
    expect(garbageVerdict(site({ piles: 0 }))).toBe('The trucks are keeping up.');
  });
});
