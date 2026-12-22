import type { ScenarioDef, ScenarioGoal } from '../../data/scenarios';
import type { ScenarioSummary } from '../../sim/systems/scenario';

/**
 * How the scenario screen tells its towns apart (the menu refresh): what kind of trouble each one is in,
 * a goal read as a figure and a few words, which town comes next, which stars a win won and how far along
 * a goal is. No drawing here, so tests can check all of them.
 */

/** The shelves of the scenario screen, in order. Every scenario stands on one. */
export const SCENARIO_KINDS = [
  { id: 'build', name: 'Build it up', scenarios: ['cleanslate', 'terraces', 'resort'] },
  { id: 'money', name: 'Money and votes', scenarios: ['brink', 'vote', 'stadium'] },
  { id: 'traffic', name: 'Beat the traffic', scenarios: ['gridlock', 'crossroads', 'railhead', 'market'] },
  { id: 'rescue', name: 'Town in trouble', scenarios: ['winter', 'harbour', 'smokestack', 'flood'] },
  { id: 'war', name: 'War', scenarios: ['holdline', 'cleanwar', 'liberation'] },
] as const;

export type ScenarioKind = (typeof SCENARIO_KINDS)[number]['id'];

/** The shelf a scenario stands on (one that was forgotten goes with the towns to build up). */
export function kindOf(id: string): ScenarioKind {
  return SCENARIO_KINDS.find((k) => (k.scenarios as readonly string[]).includes(id))?.id ?? 'build';
}

/** Every town in the order the shelves show them. */
export const SHELF_ORDER: readonly string[] = SCENARIO_KINDS.flatMap((k) => [...k.scenarios]);

/**
 * The town to suggest: the first along the shelves not won yet, starting after `after` and going round.
 * With every one of them won, simply the next along.
 */
export function nextTown(won: (id: string) => boolean, after?: string): string {
  const from = after === undefined ? 0 : SHELF_ORDER.indexOf(after) + 1;
  const round = SHELF_ORDER.map((_, k) => SHELF_ORDER[(from + k) % SHELF_ORDER.length]!);
  return round.find((id) => id !== after && !won(id)) ?? round[0]!;
}

/** What is known of a win: its stars, the months it took, and (kept since the menu refresh) its star rules. */
export interface Win {
  stars: number;
  months: number;
  /** Which of the two star rules were met: '10' is the first and not the second. */
  rules?: string;
}

/**
 * Which of the two star rules a win met. Each is a star of its own, won in any order, so two stars may be
 * the first rule's or the second's: the win says which, or the months it took do. `undefined` is a rule
 * nothing can be said about.
 */
export function rulesMet(
  def: Pick<ScenarioDef, 'stars'>,
  win: Win,
): [boolean | undefined, boolean | undefined] {
  const extra = win.stars - 1;
  if (extra <= 0) return [false, false];
  if (extra >= 2) return [true, true];
  if (win.rules === '10' || win.rules === '01') return [win.rules === '10', win.rules === '01'];
  // Won by time, or not (the sim counts a month begun as a month; saved months are to a tenth).
  const inTime = (k: 0 | 1) => {
    const m = def.stars[k].months;
    return m === undefined ? undefined : Math.ceil(win.months - 1e-6) <= m;
  };
  const [a, b] = [inTime(0), inTime(1)];
  // One star between two rules: knowing about either of them is knowing about both.
  if (a !== undefined && b !== undefined) return a === b ? [undefined, undefined] : [a, b];
  if (a !== undefined) return [a, !a];
  if (b !== undefined) return [!b, b];
  // Two marks on one scale: the easier one.
  const [g, h] = [def.stars[0].goal, def.stars[1].goal];
  if (g && h && g.measure === h.measure && g.zone === h.zone && g.min !== undefined && h.min !== undefined)
    return [g.min < h.min, h.min < g.min];
  return [undefined, undefined];
}

/**
 * How a goal stands: `done` once its value is right and has been for as many month closes as it asks; the
 * months counted so far; and how near the value is while it's still wrong (0 to 1). A win met them all.
 */
export function goalStanding(
  g: ScenarioSummary['goals'][number],
  status: ScenarioSummary['status'],
): { done: boolean; held: number; along: number } {
  const held = Math.min(g.held, g.hold);
  const done = status === 'won' || (g.met && (g.hold <= 1 || held >= g.hold));
  let along = 0;
  if (g.met) along = 1;
  else if (g.min !== undefined) along = g.min > 0 ? g.value / g.min : 0;
  else if (g.max !== undefined) along = g.value > 0 ? g.max / g.value : 0;
  // Not there yet never looks full.
  return { done, held, along: g.met ? 1 : Math.max(0, Math.min(0.97, along)) };
}

export interface GoalParts {
  /** The big line: a figure ("10,000", "Under 3 min"), or the goal itself when it has none. */
  figure: string;
  /** What the figure counts. */
  words: string;
  /** Months in a row it must hold, when more than one. */
  hold: number;
}

const HOLD = /,\s*\d+ months running$/;
/** "10,000", "$50,000", "under 3 minutes", "of 60 % or more", "(99 %)", as the goals' labels write them. */
const AMOUNT = /(^|[\s(])(?:of )?([Uu]nder )?(\$?\d[\d,]*(?:\.\d+)?)( ?%| minutes?)?(?: or more)?\)?(?=\s|$)/;

/** A sentence's first word made fit for the middle of one ("Busiest road" → "busiest road"). */
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** A goal's label split into its figure and its words, for a tile with an icon. */
export function goalParts(g: Pick<ScenarioGoal, 'label' | 'hold'>): GoalParts {
  const hold = g.hold ?? 1;
  const label = g.label.replace(HOLD, '').trim();
  const m = AMOUNT.exec(label);
  if (!m) {
    // Nothing to count: the goal is its own big line, and an aside in brackets goes under it.
    const [, main, aside] = /^(.*?)\s*\((.*)\)$/.exec(label) ?? [null, label, ''];
    return { figure: main!, words: aside!, hold };
  }
  const unit = (m[4] ?? '').replace(/ minutes?/, ' min');
  const figure = `${m[2] ? 'Under ' : ''}${m[3]}${unit}`;
  const before = label.slice(0, m.index).trim();
  const after = label
    .slice(m.index + m[0].length)
    .trim()
    .replace(/ or more$/, '');
  // "Every building powered (99 %)" is 99 % of buildings, not 99 % of every one.
  const all = /^every (\w+) (.+)$/i.exec(before);
  if (all && !after) return { figure, words: `of ${all[1]!.toLowerCase()}s ${all[2]}`, hold };
  const words = before && after ? `${after}, ${lower(before)}` : lower(before || after);
  return { figure, words, hold };
}
