import { LEAGUE } from '../data/festivals';
import type { MatchSummary } from '../sim/systems/season';

/** What the match has come to at a tick: the score, the minute, and which half. */
export interface Scoreline {
  phase: 'before' | 'first' | 'break' | 'second' | 'over';
  home: number;
  away: number;
  /** 0 to 90. */
  minute: number;
  pens?: [number, number];
}

export function scoreAt(m: MatchSummary, tick: number): Scoreline {
  const t = tick - m.kickOff;
  const { half } = LEAGUE;
  const rest = LEAGUE.break;
  const home = m.home.filter((g) => g <= t).length;
  const away = m.away.filter((g) => g <= t).length;
  if (t < 0) return { phase: 'before', home: 0, away: 0, minute: 0 };
  if (t < half) return { phase: 'first', home, away, minute: Math.floor(t) + 1 };
  if (t < half + rest) return { phase: 'break', home, away, minute: 45 };
  if (tick < m.until) return { phase: 'second', home, away, minute: Math.min(90, Math.floor(t - rest) + 1) };
  return { phase: 'over', home, away, minute: 90, ...(m.pens ? { pens: m.pens } : {}) };
}

/**
 * The minute as a match's clocks show it, the board over the ground and the City panel alike: to the next five (a
 * minute is an eighth of a second), so that no two of them on a screen, or on two friends', say different ones.
 */
export const matchClock = (line: Scoreline): string => `${Math.max(5, Math.ceil(line.minute / 5) * 5)}′`;
