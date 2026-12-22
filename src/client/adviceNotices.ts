import type { Advice } from '../sim/systems/advisors';

/**
 * What one piece of advice is about, whatever its figures: "2 fires burning" and "1 fire burning" are
 * the same advice, so it is announced once and keeps one row in the log.
 */
export function adviceKey(a: Pick<Advice, 'advisor' | 'title' | 'map'>): string {
  return `${a.advisor}:${a.map ?? a.title.replace(/[0-9,]+/g, '#')}`;
}

/** Problems a player hasn't seen: those of the last two minutes, since the list was last open. */
export function unreadProblems(
  notes: readonly { tone: string; time: number }[],
  now: number,
  readAt: number,
): number {
  return notes.filter((n) => n.tone === 'bad' && n.time > readAt && now - n.time < 120_000).length;
}
