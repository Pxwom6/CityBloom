import { describe, expect, it } from 'vitest';
import { LESSONS } from '../src/client/lessons';
import { SCENARIOS } from '../src/data/scenarios';
import { SCENARIO_KINDS, goalParts, kindOf } from '../src/ui/menus/scenarioCards';
import { hasLessonArt } from '../src/ui/menus/lessonArt';
import { goalIcon, scenarioBadge } from '../src/ui/menus/scenarioIcons';

/** The scenario and Learn screens' cards (the menu refresh): nothing left off a shelf or without a picture. */
describe('the scenario screen', () => {
  it('has every scenario on one shelf, once, with a badge of its own', () => {
    const shelved = SCENARIO_KINDS.flatMap((k) => [...k.scenarios]);
    expect([...shelved].sort()).toEqual(SCENARIOS.map((s) => s.id).sort());
    for (const k of SCENARIO_KINDS) for (const id of k.scenarios) expect(kindOf(id)).toBe(k.id);
    for (const s of SCENARIOS) expect(scenarioBadge(s.id), s.id).toBeDefined();
  });

  it('shows each goal’s own number, with a picture', () => {
    for (const s of SCENARIOS)
      for (const g of s.goals) {
        const { figure, words, hold } = goalParts(g);
        expect(figure, g.label).not.toBe('');
        expect(goalIcon(g.measure), g.label).toBeDefined();
        expect(hold, g.label).toBe(g.hold ?? 1);
        // A figure is the target itself, "under" where less is better; the words never repeat it.
        const n = /\d[\d,.]*/.exec(figure)?.[0].replaceAll(',', '');
        if (n !== undefined) expect(Number(n), g.label).toBe(g.min ?? g.max);
        if (n !== undefined && g.max !== undefined) expect(figure, g.label).toMatch(/^Under /);
        expect(words, g.label).not.toMatch(/months running|minutes|or more/);
      }
  });

  it('reads goals as a figure and what it counts', () => {
    expect(goalParts({ label: 'Average commute under 3 minutes, 3 months running', hold: 3 })).toEqual({
      figure: 'Under 3 min',
      words: 'average commute',
      hold: 3,
    });
    expect(goalParts({ label: 'Every building powered (99 %), 2 months running', hold: 2 })).toEqual({
      figure: '99 %',
      words: 'every building powered',
      hold: 2,
    });
    expect(goalParts({ label: '$250,000 in the bank' })).toMatchObject({
      figure: '$250,000',
      words: 'in the bank',
    });
    expect(goalParts({ label: 'Win a war with Norcombe (a score of +60, or its surrender)' })).toMatchObject({
      figure: 'Win a war with Norcombe',
      words: 'a score of +60, or its surrender',
    });
  });
});

describe('the Learn screen', () => {
  it('has a picture for every lesson', () => {
    for (const l of LESSONS) expect(hasLessonArt(l.id), l.id).toBe(true);
  });
});
