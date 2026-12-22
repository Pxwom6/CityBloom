/**
 * A quick match's result in words (M43, the menu refresh): who won or that nobody did, each city's place,
 * what settled a close one, and what the chart shows. Pure, for `Match.tsx`.
 *
 * The room lists the cities in finishing order and names the first the winner; cities level on everything
 * it goes by stand there in the order they joined, so a first place shared is read from the rows here and
 * shown as the draw it is.
 */
import { percentPoints } from '../data/percent';
import type { MatchResult, MatchResultRow } from '../../relay/match';
import { matchScoreText, type MatchMode } from '../data/match';
import { formatInt } from '../sim/dmath';

/** Level on everything the room goes by (`decideMatch`): nothing but the order they joined in is left. */
function level(mode: MatchMode, a: MatchResultRow, b: MatchResultRow): boolean {
  if (a.out || b.out) return false;
  if (mode === 'race' && a.reached !== b.reached) return false;
  return a.score === b.score && a.population === b.population;
}

/** The cities in first place: one, or several when it's a draw; none when nobody was left in it. */
export function firstPlace(r: MatchResult): MatchResultRow[] {
  const top = r.rows.find((x) => x.slot === r.winner);
  return top ? r.rows.filter((x) => x === top || level(r.settings.mode, top, x)) : [];
}

/** Each row's place, level cities sharing one (1, 1, 3); null for a city that left. */
export function places(r: MatchResult): (number | null)[] {
  const out: (number | null)[] = [];
  r.rows.forEach((row, k) => {
    const before = r.rows[k - 1];
    out.push(row.out ? null : before && level(r.settings.mode, before, row) ? out[k - 1]! : k + 1);
  });
  return out;
}

/** Whether row `k` shares its place with another (cities that left have none to share). */
export function sharesPlace(at: readonly (number | null)[], k: number): boolean {
  return at[k] != null && (at[k] === at[k - 1] || at[k] === at[k + 1]);
}

/** A score in words as its figure and what it counts: "12,450" and "residents", "71%" and "happy". */
export function scoreParts(text: string): [figure: string, unit: string | null] {
  const m = /^(.*\d.*?) ([a-z]+)$/.exec(text);
  return m ? [m[1]!, m[2]!] : [text, null];
}

/** "Adaton, Samville and Kitford" */
export function listed(names: readonly string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** The results' title. `me` is this page's city. */
export function headline(r: MatchResult, me: number): string {
  const first = firstPlace(r);
  if (!first.length) return 'Nobody won';
  if (first.length > 1) return 'It’s a draw!';
  return first[0]!.slot === me ? 'You won!' : `${first[0]!.name} won`;
}

/** The line under it: how it ended, and what settled it when the scores look the same. */
export function howItEnded(r: MatchResult): string {
  const first = firstPlace(r);
  const target = formatInt(r.settings.target);
  if (first.length > 1) {
    const names = listed(first.map((x) => x.name));
    return r.endedBy === 'race'
      ? `${names} reached ${target} residents at the same moment.`
      : `Time’s up: ${names} finished level.`;
  }
  if (r.endedBy === 'race') return `${first[0]?.name ?? 'A city'} reached ${target} residents first.`;
  if (r.endedBy === 'alone') return 'Everyone else left the match.';
  return `Time’s up.${settledBy(r)}`;
}

function settledBy(r: MatchResult): string {
  const [a, b] = r.rows;
  if (!a || !b || a.out || b.out) return '';
  const text = (x: MatchResultRow) => matchScoreText(r.settings.mode, x, r.settings);
  if (text(a) !== text(b)) return '';
  // Happy town goes by approval, then residents; the others by the score, then residents.
  const residents = r.settings.mode === 'happy' ? a.approval === b.approval : a.score === b.score;
  return residents
    ? ` Level on the score, so ${a.name} took it with more residents.`
    : ` ${a.name} took it by less than ${r.settings.mode === 'happy' ? '1%' : 'a point'}.`;
}

const MEASURE: Record<MatchMode, string> = {
  race: 'Residents',
  rich: 'Money',
  happy: 'Approval',
  mixed: 'Points',
};

export interface ChartWords {
  title: string;
  /** The top and the foot of the chart: the highest and lowest any city had (null: nothing to say). */
  high: string | null;
  low: string | null;
  /** The end of its timeline. */
  end: string;
}

/** What the results chart says round its edges. `money` writes an amount. */
export function chartWords(r: MatchResult, money: (v: number) => string): ChartWords {
  const { mode, minutes } = r.settings;
  const all = r.rows.flatMap((x) => r.samples[x.slot] ?? []);
  const text = (v: number) =>
    mode === 'rich' ? money(v) : mode === 'happy' ? percentPoints(v) : formatInt(v);
  const [low, high] = all.length ? [text(Math.min(...all)), text(Math.max(...all))] : [null, null];
  // A match that ended early stops where its last sample is.
  const n = Math.max(0, ...r.rows.map((x) => (r.samples[x.slot] ?? []).length));
  const s = Math.min(minutes * 60, Math.round((n * r.sampleMs) / 1000));
  return {
    title: `${MEASURE[mode]} over the match`,
    high,
    low: low === high ? null : low,
    end: r.endedBy === 'time' ? `${minutes} min` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
  };
}
