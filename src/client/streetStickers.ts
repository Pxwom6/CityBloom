import type { PageCount } from '../data/stickers';
import type { Game } from '../game';
import { isPlain, myLook } from '../look/look';
import type { Jobs } from '../street/jobs/jobs';

/**
 * What the sticker book's "On foot" page is won with (docs/plans/first-steps.md): read off the street and the rooms once
 * a second, as the rest of what nobody announces is. The page's own counts, and nothing the city knows of.
 */

/** What there is to see just now. */
export interface StreetSeen {
  /** Down in the street, on their feet or at a wheel. */
  down: boolean;
  /** Metres walked since they came down. */
  walked: number;
  driving: boolean;
  /** Metres a second. */
  speed: number;
  /** In a room: whose door it is behind. */
  door: string | null;
  /** The card of a job just done, and what kind it was: a new one for every job. */
  won: { card: object; kind: string } | null;
  /** They have on what they chose. */
  dressed: boolean;
}

export interface Earned {
  counts: Partial<Record<PageCount, number>>;
  job: string | null;
}

/** Metres are told so many at once: the book is written to the browser's storage each time. */
const STRETCH = 50;

export class StreetWatch {
  private was: StreetSeen | null = null;
  /** Gone, and not told yet (m). */
  private readonly gone = { walked: 0, driven: 0 };

  /** `dt` seconds on: what has been earned since; null: nothing. */
  see(now: StreetSeen, dt: number): Earned | null {
    const { was, gone } = this;
    this.was = now;
    const counts: Earned['counts'] = {};
    if (now.down) {
      if (!was?.down) counts.streets = 1;
      // (Up and down again between two looks: their steps begin afresh.)
      gone.walked += was?.down && now.walked >= was.walked ? now.walked - was.walked : now.walked;
      if (now.driving) gone.driven += Math.abs(now.speed) * dt;
      if (now.dressed && !(was?.down && was.dressed)) counts.dressed = 1;
    }
    for (const k of ['walked', 'driven'] as const) {
      const n = Math.floor(gone[k]);
      if (n < STRETCH && (now.down || !n)) continue;
      counts[k] = n;
      gone[k] -= n;
    }
    if (now.door !== null && now.door !== was?.door) counts.rooms = 1;
    const job = now.won && now.won.card !== was?.won?.card ? now.won.kind : null;
    return job || Object.keys(counts).length ? { counts, job } : null;
  }
}

export function streetSeen(g: Game): StreetSeen {
  const s = g.street;
  const jobs = s?.parts.find((p) => (p as Partial<Jobs>).name === 'jobs') as Jobs | undefined;
  const card = jobs?.card;
  const on = g.screen === 'inside' ? g.insideOn : null;
  return {
    down: !!s && s.phase === 'on',
    walked: s?.walker.gone ?? 0,
    driving: !!s?.car,
    speed: s?.car && s.phase === 'on' && !on ? s.self.speed : 0,
    door: on && 'door' in on ? JSON.stringify(on.door) : null,
    won: card?.result.won ? { card, kind: card.result.kind } : null,
    dressed: !!s && !isPlain(myLook()),
  };
}
