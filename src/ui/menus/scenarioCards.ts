import type { ScenarioGoal } from '../../data/scenarios';

/**
 * How the scenario screen tells its towns apart (the menu refresh): what kind of trouble each one is in,
 * and a goal read as a figure and a few words. No drawing here, so tests can check all of them.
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
  const words = before && after ? `${after}, ${lower(before)}` : lower(before || after);
  return { figure, words, hold };
}
