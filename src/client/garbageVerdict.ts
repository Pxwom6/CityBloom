import { GARBAGE } from '../data/civic';
import type { CivicDetails } from '../sim/protocol';

type Garbage = NonNullable<CivicDetails['garbage']>;

/**
 * What a garbage site's figures say, in a line: that it takes no more, that nobody is paid to drive, that it keeps
 * up, or what would help. (A landfill that was full, its eight trucks in the yard, said that the piles were out of
 * reach and wanted a road.)
 */
export function garbageVerdict(g: Garbage): string {
  if (g.storage > 0 && g.storage - g.stored < GARBAGE.pickupMin)
    return 'It is full, so its trucks stay in. Build another landfill, a recycling centre or an incinerator.';
  if (g.trucks === 0) return 'Nobody is paid to drive its trucks: put the garbage budget up.';
  const behind = g.piles > 0 && g.collectedAllLastDay < g.producedPerDay * 0.95;
  if (!behind) return g.piles > 0 ? 'Clearing the last piles.' : 'The trucks are keeping up.';
  if (g.process > 0 && g.process - g.processedToday < GARBAGE.pickupMin)
    return 'It has done all it can for today, so its trucks stay in until midnight. Another site would take the rest.';
  const busy = g.out >= g.trucks;
  const far = g.roundHours >= 8;
  if (busy && g.extraTrucks < g.maxExtraTrucks)
    return far
      ? 'Every truck is out and rounds are long: buy a truck, or build a site closer to town.'
      : 'Every truck is out and garbage is piling up: buy another truck.';
  if (busy) return 'Every truck is out: build another site closer to the piles.';
  return 'Some piles are out of reach: connect them by road or build a site nearer.';
}
