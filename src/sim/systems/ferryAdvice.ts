import { EDUCATION } from '../../data/balance';
import { ZONE_I, ZONE_NONE, ZONE_R } from '../../data/zones';
import { percent } from '../../data/percent';
import { formatInt } from '../dmath';
import type { Sim } from '../sim';
import { TICKS_PER_HOUR, calendarSpan } from '../time';
import { BState } from '../world/buildings';
import { civicDef, civicOnline, type Civic } from '../world/civic';
import type { Advice } from './advisors';
import { boatsStayIn, ferryRoom } from './crossings';
import { ferryLines, ferryTrouble } from './ferries';

/**
 * What the transport and utilities advisors say of places only a ferry reaches (City Life): boats that are full,
 * or stay in, and what such a place needs of its own, since power, water and fire engines don't go by boat. The
 * city's own figures hide it: an island of two hundred is nothing in a town of ten thousand.
 */

/** "a, b and c". */
const listed = (names: readonly string[]): string =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/** A place this big wants services of its own (as `SERVICES_WANTED` in town). */
const WANTED = 150;

export function ferryAdvice(sim: Sim): Advice[] {
  const out: Advice[] = [];
  const stretches = sim.ferryStretches();
  if (!stretches.length) return out;
  const s = sim.state;
  const transport = (severity: 1 | 2, title: string, text: string, at?: { x: number; z: number }) =>
    out.push({ advisor: 'transport', severity, title, text, ...(at ? { at } : {}) });

  if (boatsStayIn(sim))
    transport(
      1,
      'Ferries are staying in port',
      `It is too rough to sail until the storm has passed, in ${calendarSpan(Math.max(1, Math.ceil((s.weather.until - s.tick) / TICKS_PER_HOUR)))} or so. Nobody new moves over the water until then; those who live there keep their homes and jobs.`,
    );

  for (const { segs, join } of stretches) {
    const on = new Set(segs);
    const pier = s.civics.get(join.piers[0]!)!;
    const at = { x: pier.x, z: pier.z };
    const state = sim.boatsTo(segs[0]!)!;
    const civics = [...s.civics.values()].filter((c) => c.access && on.has(c.access.seg));
    let pop = 0;
    let buildings = 0;
    let zoned = false;
    let works = false;
    for (const id of segs) {
      const seg = s.net.segments.get(id)!;
      for (const bid of [seg.left, seg.right]) {
        const block = bid ? s.net.blocks.get(bid) : undefined;
        if (!block) continue;
        for (let i = 0; i < block.zone.length; i++) {
          if (block.zone[i] === ZONE_NONE || !block.valid[i]) continue;
          zoned = true;
          if (block.zone[i] === ZONE_I && !block.bld[i]) works = true;
        }
        for (const b of new Set(block.bld)) {
          const is = b ? s.buildings.get(b) : undefined;
          if (!is || is.state !== BState.Active) continue;
          buildings++;
          if (is.zone === ZONE_R) pop += is.pop;
        }
      }
    }

    // The boats themselves.
    if (!state.sails && !boatsStayIn(sim)) {
      const down = [...join.piers, ...join.across]
        .map((id) => s.civics.get(id))
        .find((c): c is Civic => !!c && !civicOnline(c));
      transport(
        2,
        'No ferry is running',
        `${down ? `A pier is ${down.flooded ? 'under water' : `being repaired (${calendarSpan(down.damage)} left)`}` : (ferryTrouble(sim, pier) ?? 'Its boats are held up')}. Until it runs again nobody crosses to work or to shop, and nobody new moves over the water.`,
        down ? { x: down.x, z: down.z } : at,
      );
    } else if (state.sails && !(state.people && state.vans)) {
      const line = ferryLines(sim).find((l) => l.stops.includes(pier.id));
      const room = line && ferryRoom(line);
      if (!state.people)
        transport(
          2,
          'The ferry is full',
          `Its ${line?.buses === 1 ? 'boat carries' : 'boats carry'} ${formatInt(room?.people ?? 0)} trips a day, and every seat is taken. No more homes come over the water until there is room: build another pier on either shore and more boats sail, give people shops and work over there, or build a bridge.`,
          at,
        );
      else
        transport(
          1,
          'The ferry has no room for more vans',
          `Shops over the water get their goods by van, and ${formatInt(room?.vans ?? 0)} a day fill the deck. No more shops or works open there until there is room: another pier on either shore, or a bridge.`,
          at,
        );
    }

    // What it needs of its own.
    const makes = (u: 'power' | 'water' | 'sewage') =>
      civics.some((c) => civicOnline(c) && (civicDef(c).output?.[u] ?? 0) > 0);
    const lacks = [
      ...(makes('power') ? [] : ['power']),
      ...(makes('water') ? [] : ['water']),
      ...(makes('sewage') ? [] : ['drains']),
    ];
    if (lacks.length && (zoned || buildings))
      out.push({
        advisor: 'utilities',
        severity: buildings ? 2 : 1,
        title: `No ${listed(lacks)} over the water`,
        text: `None of it goes by boat: a place only the ferry reaches needs its own. Build ${listed([
          ...(makes('power') ? [] : ['a wind turbine or a power plant']),
          ...(makes('water') ? [] : ['a water pump']),
          ...(makes('sewage') ? [] : ['septic tanks']),
        ])} there, or a bridge to bring it over.`,
        at,
        map: makes('power') ? (makes('water') ? 'sewage' : 'water') : 'power',
      });
    if (pop >= WANTED) {
      const stands = (test: (c: Civic) => boolean) => civics.some(test);
      const wants = [
        ...(stands((c) => civicDef(c).service?.kind === 'fire') ? [] : ['a fire station']),
        ...(stands((c) => civicDef(c).service?.kind === 'health') ? [] : ['a clinic']),
        ...(stands((c) => civicDef(c).service?.kind === 'police') ? [] : ['a police station']),
        ...(stands((c) => !!civicDef(c).garbage) ? [] : ['a landfill or a recycling centre']),
      ];
      if (wants.length)
        out.push({
          advisor: 'safety',
          severity: 1,
          title: 'No help comes by boat',
          text: `Fire engines, ambulances, police cars and bin lorries stay on their own side of the water. The ${formatInt(pop)} people over there still need ${listed(wants)}.`,
          at,
          map: 'fire',
        });
    }
    if (works && !join.port && s.totals.eduWorkforce[0] < EDUCATION.manufacturing)
      out.push({
        advisor: 'planning',
        severity: 1,
        title: 'Heavy industry won’t go over the water',
        text: `Its lorries don’t go by boat: it needs a bridge, or a seaport on that shore. Lighter industry sends its goods by van, and comes once ${percent(EDUCATION.manufacturing)} of workers have finished school (${percent(s.totals.eduWorkforce[0])} now).`,
        at,
      });
  }
  return out;
}
