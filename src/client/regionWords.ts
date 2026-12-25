/** What the Region panel shows and the player is told about trade and money in the region (December 2026). */
import { DEAL_RESOURCES, type DealDirection, type DealResource } from '../data/region';
import type { CommandResult } from '../sim/commands';
import { formatInt } from '../sim/dmath';
import type { Deal } from '../sim/systems/region';

const money = (n: unknown): string => `$${formatInt(typeof n === 'number' ? n : 0)}`;

/**
 * How a gift went (`RegionLink.contribute`): thanked for what the region counted, told what came back
 * when it needed no more, or that it's still on its way when the region hasn't said.
 */
export function giftWords(r: CommandResult, project: string): { text: string; tone: 'ok' | 'info' | 'bad' } {
  if (!r.ok) return { text: r.reason, tone: 'bad' };
  if (r.info?.waiting)
    return {
      text: `Your ${money(r.info.waiting)} for ${project} is on its way: the region hasn’t answered yet. Whatever it doesn’t count comes back to you.`,
      tone: 'info',
    };
  const gave = `You gave ${money(r.cost)} to ${project}`;
  return r.info?.back
    ? { text: `${gave}: it needed no more, so ${money(r.info.back)} is back`, tone: 'ok' }
    : { text: gave, tone: 'ok' };
}

/** The city's deals with these neighbours went with them: a friend's city has their place, or had one in its last region. */
export function partedWords(names: readonly string[]): string {
  const who = names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`;
  return `Your deals with ${who} have ended: ${names.length < 2 ? 'it isn’t your neighbour' : 'they aren’t your neighbours'} any more`;
}

/**
 * The deals a neighbour's card has a row for: what it offers now, and every deal of the city's own,
 * so one can be ended when nothing is on offer any more. (The neighbour's own deals have lines of their own.)
 */
export function dealRows(
  n: { id: number; offers: Record<DealDirection, Record<DealResource, number>> },
  deals: readonly Deal[],
): { dir: DealDirection; res: DealResource }[] {
  const has = (dir: DealDirection, res: DealResource, remote: boolean) =>
    deals.some(
      (d) => d.neighbour === n.id && d.direction === dir && d.resource === res && !!d.remote === remote,
    );
  return (['buy', 'sell'] as const).flatMap((dir) =>
    DEAL_RESOURCES.filter(
      (res) => has(dir, res, false) || (n.offers[dir][res] > 0 && !has(dir, res, true)),
    ).map((res) => ({ dir, res })),
  );
}
