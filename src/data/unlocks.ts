import { DENSITY_UNLOCK_POPULATION } from './buildings';
import { CIVIC_DEFS } from './civic';
import { defOn, type LandKind } from './lands';
import { LOAN_OPTIONS } from './economy';
import { MODULES } from './modules';
import { POLICIES } from './policies';
import { ROAD_TYPES } from './roads';
import { formatInt } from '../sim/dmath';

/**
 * Everything that unlocks at exactly this population, as short labels for the UI. Military buildings
 * (M34) only for a city with war on: a peaceful city is never told about barracks. City Life's lands open a
 * building or two of their own early (`LAND_TERMS`), named first.
 */
export function unlocksAt(population: number, war = false, land?: LandKind): string[] {
  const out: string[] = [];
  // Denser buildings grow by themselves on the zones there are, as big as the road allows: there is no
  // zone of theirs to look for in the zone tool.
  if (population > 0 && population === DENSITY_UNLOCK_POPULATION[1])
    out.push('Bigger buildings along streets and avenues');
  if (population > 0 && population === DENSITY_UNLOCK_POPULATION[2])
    out.push('Tall buildings along avenues and boulevards');
  for (const d of CIVIC_DEFS) {
    const here = defOn(land, d);
    if (here !== d && here.unlockPopulation === population && population > 0) out.unshift(d.name);
  }
  for (const r of Object.values(ROAD_TYPES))
    if (r.buildable && r.unlockPopulation === population && population > 0) out.push(r.name);
  for (const d of CIVIC_DEFS)
    if (
      defOn(land, d) === d &&
      // (No snow falls on either land: a depot of ploughs is nothing to look forward to.)
      !(land && d.plough) &&
      d.unlockPopulation === population &&
      population > 0 &&
      (war || !d.military) &&
      // The atom bomb's buildings (M40) open with research, not with a size: no announcement.
      !d.military?.atom &&
      // (What is under the hill is a surprise.)
      !d.dig
    )
      out.push(d.name);
  for (const m of MODULES) if (m.unlockPopulation === population) out.push(`${m.name} (module)`);
  for (const p of POLICIES) if (p.unlockPopulation === population) out.push(`${p.name} (policy)`);
  for (const l of LOAN_OPTIONS)
    if (l.unlockPopulation === population && population > 0) out.push(`$${formatInt(l.amount)} loan`);
  return out;
}
