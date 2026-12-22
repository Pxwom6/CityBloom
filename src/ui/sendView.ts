/**
 * What the war room's Map and Send tabs say about the ways to a neighbour (the war polish), from the same
 * facts the sim refuses a force by: the map drew a sea lane to every town once the city had a boat, and
 * the form offered it, worked out the hours and refused only after the press.
 */
import { TRAVEL, type BattleRoute } from '../data/battle';
import { percent } from '../data/percent';
import { UNIT, type UnitKind } from '../data/war';
import type { ForceData } from '../sim/protocol';
import { hasCoast } from '../sim/systems/expeditions';
import { travelHours } from '../sim/systems/raids';
import type { Neighbour } from '../sim/systems/region';
import type { WarSummary } from '../sim/systems/war';
import { TARGETS } from './raidWords';

/** Why no force can go this way to that town, or null. */
export function routeShut(
  route: BattleRoute,
  n: Pick<Neighbour, 'name' | 'kind' | 'player'>,
  routes: { rail: boolean },
): string | null {
  if (route === 'sea' && !hasCoast(n as Neighbour)) return `${n.name} is inland`;
  if (route === 'rail' && !routes.rail) return 'no rail link';
  return null;
}

/** The hours beside a town on the war room's map: the ways a force could take there now, as the city's research speeds them. */
export function laneHours(
  n: Pick<Neighbour, 'name' | 'kind' | 'player' | 'side'>,
  routes: { rail: boolean; sea: boolean },
  travel: number,
): { text: string; sea: boolean } {
  const h = (r: BattleRoute) => `${travelHours(r, n.side, [], travel)} h`;
  const sea = routes.sea && !routeShut('sea', n, routes);
  return {
    text: `road ${h('highway')}${routes.rail ? ` · rail ${h('rail')}` : ''}${sea ? ` · sea ${h('sea')}` : ''} · air ${h('air')}`,
    sea,
  };
}

/** How much longer infantry on foot takes, for the line under the map ("40%"). */
export const ON_FOOT = percent(TRAVEL.walking - 1);

/**
 * The line above the map while a raid is on its way: who, how many, what for, and what will meet them (the
 * units at home fit to fight, and the defences with a crew and power). An hour's notice is seven seconds
 * of play, and the warning led to a tab that said nothing of it.
 */
export function incomingLine(
  r: Pick<NonNullable<WarSummary['incoming']>, 'from' | 'units' | 'target'>,
  forces: Pick<ForceData, 'units'> | null,
  defences: { manned: number; all: number },
): string {
  const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  const home = (forces?.units ?? []).filter((u) => !u.away && UNIT.get(u.kind as UnitKind)).length;
  const guns =
    defences.all === 0
      ? 'no defences'
      : defences.manned === defences.all
        ? many(defences.manned, 'manned defence')
        : `${defences.manned} manned defence${defences.manned === 1 ? '' : 's'} (${defences.all - defences.manned} stand empty)`;
  return `${r.from} is sending ${many(r.units, 'unit')} against ${TARGETS[r.target] ?? r.target}. ${home ? `${many(home, 'unit')} at home` : 'No units at home'} and ${guns} will meet ${r.units === 1 ? 'it' : 'them'}.`;
}
