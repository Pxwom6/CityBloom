/** What the player is told about money for the region's great work (December 2026). */
import type { CommandResult } from '../sim/commands';
import { formatInt } from '../sim/dmath';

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
