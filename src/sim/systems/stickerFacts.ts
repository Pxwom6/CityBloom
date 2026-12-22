import type { StickerFact } from '../../data/stickers';
import type { Sim } from '../sim';
import { civicDef } from '../world/civic';

/**
 * Figures the sticker book asks the city for (City Life, feature 5; the `stickers` query). Each only reads
 * the state: nothing here is saved, announced or hashed, so a new sticker changes no city. (The 14 old
 * achievements stay in `progress.ts`, where being won is part of the city.)
 */
const FACTS: Record<StickerFact, (sim: Sim) => number> = {
  parks: (sim) => {
    let n = 0;
    for (const c of sim.state.civics.values()) if (civicDef(c).category === 'parks' && !c.build) n++;
    return n;
  },
  visitors: (sim) => sim.state.tourism.visitors,
  stops: (sim) => sim.state.transit.stops.size,
};

export type StickerFacts = Record<StickerFact, number>;

export function stickerFacts(sim: Sim): StickerFacts {
  const out = {} as StickerFacts;
  for (const k of Object.keys(FACTS) as StickerFact[]) out[k] = FACTS[k](sim);
  return out;
}
