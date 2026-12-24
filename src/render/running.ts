import { CIVIC } from '../data/civic';
import type { Dept } from '../data/economy';
import type { ClientWorld } from '../client/world';
import type { BuildingData, CivicData } from '../sim/protocol';
import type { Running } from './turning';

/**
 * What of a building runs now, for what turns on it (`TurnTable.run`): only from what the page was told already. Of
 * a home, shop or factory that is its own state. Of a city building the page knows its site and its road; whether its
 * street has power it sees by the houses there, and whether its department is paid by the budget it has read.
 */

/** Of `BuildingData.flags`: no way to the highway, no power, closed, on fire, under water. */
const FLAG = { cutOff: 1, noPower: 2, closed: 32, fire: 128, water: 1024 } as const;
const STATE_ACTIVE = 1;
const STATE_ABANDONED = 2;

/** A home, shop or factory: nothing on an empty one; no machine without power or anybody who could come to mind it. */
export function buildingRuns(b: Pick<BuildingData, 'state' | 'flags' | 'fire'>): Running {
  const { cutOff, noPower, closed, fire, water } = FLAG;
  const well = b.state !== STATE_ABANDONED && b.fire <= 0 && !(b.flags & (closed | fire | water));
  return { power: well && !(b.flags & (noPower | cutOff)), wind: well };
}

/** What the page knows of a city building besides what it was sent about it. */
export interface Around {
  /** Its street has no power. */
  dark: boolean;
  /** Nobody can get there from the highway. */
  cutOff: boolean;
  /** Its department's funding (%): with none it is switched off. */
  funding: number;
  /** Nobody serves at it (the forces' buildings), or it says itself why it isn't at work. */
  idle: boolean;
}

/**
 * A city building: not while it is being built, repaired or stands in water, nor without a road to it. Its machines
 * need power and somebody to mind them, and nothing runs that nobody pays for.
 */
export function civicRuns(
  c: Pick<CivicData, 'def' | 'stage' | 'damage' | 'flooded' | 'access'>,
  a: Around,
): Running {
  const on = c.stage === undefined && c.damage <= 0 && !c.flooded && c.access && a.funding > 0;
  return {
    power: on && !a.cutOff && !a.idle && (!a.dark || OWN_POWER.has(CIVIC.get(c.def)?.category ?? '')),
    wind: on,
  };
}
/** What makes power has it; and water goes on being pumped and cleaned when the lights are out, so its wheels do too. */
const OWN_POWER: ReadonlySet<string> = new Set(['power', 'water']);

/** How far a city building's street goes (m), and how many of its nearest neighbours are asked. */
const STREET = 120;
const ASKED = 6;
/** The least share of the forces' posts filled for their buildings to work (`WAR.minStaffed`), and of their power. */
const CREW = 0.25;
const SERVED = 0.5;

/** Looks round a city building, on the page's own copy of the city. */
export class Surroundings {
  /** Funding by department (%), once the page has read the city's budget. */
  funding: Partial<Record<Dept, number>> = {};

  constructor(private world: Pick<ClientWorld, 'buildings' | 'bldHash' | 'stats'>) {}

  of(c: CivicData): Around {
    const def = CIVIC.get(c.def);
    const near: { d: number; flags: number }[] = [];
    const box = { minX: c.x - STREET, minZ: c.z - STREET, maxX: c.x + STREET, maxZ: c.z + STREET };
    for (const id of this.world.bldHash.query(box)) {
      const b = this.world.buildings.get(id);
      if (b?.state === STATE_ACTIVE) near.push({ d: (b.x - c.x) ** 2 + (b.z - c.z) ** 2, flags: b.flags });
    }
    near.sort((a, b) => a.d - b.d);
    const asked = near.slice(0, ASKED);
    /** Is it so of most of them? */
    const most = (flag: number) => asked.filter((b) => b.flags & flag).length * 2 > asked.length;
    const { power } = this.world.stats.utilities;
    const war = def?.category === 'military' ? this.world.stats.war : null;
    return {
      // (With no neighbours it is as dark as the city: only when nobody at all has power.)
      dark: asked.length ? most(FLAG.noPower) : power.unserved > 0 && power.served === 0,
      cutOff: most(FLAG.cutOff),
      funding: war?.funding ?? (def && this.funding[def.dept]) ?? 100,
      idle:
        !!war &&
        (war.staff.filled < war.staff.jobs * CREW ||
          war.power.served < war.power.need * SERVED ||
          (c.def === 'enrichment' && !!war.atom?.fuelWait)),
    };
  }
}
