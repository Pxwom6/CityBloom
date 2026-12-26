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

/** The same news is a line in the list each time, and on the screen after so long (ms) since the last: first, second… */
const AGAIN = [20_000, 60_000, 180_000, 600_000];
/** After so long (ms) without it, it is news again. */
const FORGOTTEN = 1_200_000;
/**
 * What happens in every town every few minutes, and is told each time as if it never had: in the second hour, played,
 * "A crime, and no police here yet" came 22 times. (Anything else is told whenever it comes, 20 s apart.)
 */
const EVERYDAY: ReadonlySet<string> = new Set(['crime', 'death', 'closed', 'abandoned', 'fire', 'fireOut']);

/** Whether a notice goes on the screen, or only in the list. */
export class Told {
  private readonly last = new Map<string, { at: number; times: number }>();

  /** `text` too: "Police coverage is thin" is news to whoever has heard twenty times that there are none. */
  shows(kind: string, text: string, now: number): boolean {
    const key = EVERYDAY.has(kind) ? `${kind}:${text}` : kind;
    const was = this.last.get(key);
    const times = was && now - was.at < FORGOTTEN ? was.times : 0;
    const wait = EVERYDAY.has(kind) ? AGAIN[Math.min(times, AGAIN.length) - 1]! : AGAIN[0]!;
    if (was && times && now - was.at < wait) return false;
    this.last.set(key, { at: now, times: times + 1 });
    return true;
  }
}

/** Engines are on their way to every fire: the fire's own notice said "Fire!", and there is nothing to do. */
export const seenTo = (a: Pick<Advice, 'title' | 'text'>): boolean =>
  / burning$/.test(a.title) && a.text === 'Engines are on their way.';
