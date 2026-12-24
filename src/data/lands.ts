import { CIVIC, type CivicDef } from './civic';
import { MILESTONES } from './progression';

/**
 * What City Life's two lands do their own way (docs/plans/city-life.md, feature 6): the building each is known
 * for comes early there and is worth having, so a first town has something of the land's own to save up for.
 * Everywhere else a building is as `civic.ts` has it. The sim, the balance mayor and the page all read a
 * building through `defOn`, by the land the city stands on (`gen.params.land?.kind`).
 */
export type LandKind = 'islands' | 'desert';

type Terms = Partial<Pick<CivicDef, 'cost' | 'unlockPopulation' | 'resource'>>;

export const LAND_TERMS: Readonly<Record<LandKind, Readonly<Record<string, Terms>>>> = {
  // The next island is in plain sight from the first day, and so are its boats: a pier for a village.
  islands: { ferrypier: { unlockPopulation: 800, cost: 10_000 } },
  // The oil lies shallow under a desert: a well is cheaper to sink and gives half as much again (a well in the
  // middle of a field is paid off in under two years, homes in half of one). Solar farms follow for a town.
  desert: {
    oilwell: {
      unlockPopulation: 800,
      cost: 20_000,
      resource: { kind: 'oil', perDay: 60, price: 24, reserve: 45_000 },
    },
    solar: { unlockPopulation: 2_000 },
  },
};

const made = new Map<string, CivicDef>();

/** A building on the terms of the land the city stands on (the building itself on any other land). */
export function defOn(land: LandKind | undefined, def: CivicDef): CivicDef {
  const terms = land && LAND_TERMS[land][def.id];
  if (!terms) return def;
  const key = `${land}:${def.id}`;
  let d = made.get(key);
  if (!d) made.set(key, (d = { ...def, ...terms }));
  return d;
}

/** The same, by the building's id. */
export const civicOn = (land: LandKind | undefined, id: string): CivicDef | undefined => {
  const def = CIVIC.get(id);
  return def && defOn(land, def);
};

/** A milestone's few words: no snow falls on the new lands, so nobody there is promised a plough. */
export function milestoneBlurb(k: number, land?: LandKind): string {
  const m = MILESTONES[k]!;
  if (land && m.population === 800)
    return land === 'islands'
      ? 'Enough people for a bus route, a town square and a ferry to the next island.'
      : 'Enough people for a bus route, a town square and a well of its own: an oil well.';
  return m.blurb;
}
