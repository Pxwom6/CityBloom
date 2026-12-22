import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LESSONS } from '../src/client/lessons';
import { loadProgress, recordWin } from '../src/client/scenarioProgress';
import { touchWords } from '../src/client/touchWords';
import { SCENARIO, SCENARIOS } from '../src/data/scenarios';
import {
  SCENARIO_KINDS,
  SHELF_ORDER,
  goalParts,
  goalStanding,
  kindOf,
  nextTown,
  rulesMet,
} from '../src/ui/menus/scenarioCards';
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
      words: 'of buildings powered',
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

describe('which stars a win won', () => {
  const met = (id: string, stars: number, months: number, rules?: string) =>
    rulesMet(SCENARIO.get(id)!, { stars, months, rules });

  it('never says a rule was met that wasn’t, whichever were', () => {
    const unknown = new Set<string>();
    for (const s of SCENARIOS)
      for (let months = 1; months <= s.months; months++)
        for (const goals of [
          [false, false],
          [true, false],
          [false, true],
          [true, true],
        ]) {
          const truth = s.stars.map((r, k) => (r.months !== undefined ? months <= r.months : goals[k]!));
          // Two marks on one scale (65 % and 75 % approval): the harder one is never met alone.
          if (s.id === 'vote' && truth[1] && !truth[0]) continue;
          const stars = 1 + truth.filter(Boolean).length;
          const rules = truth.map((t) => (t ? '1' : '0')).join('');
          // Kept with the win, it is known for certain; an older win goes by its months.
          expect(met(s.id, stars, months, rules), `${s.id} ${rules}`).toEqual(truth);
          const told = met(s.id, stars, months);
          if (told[0] === undefined || told[1] === undefined) unknown.add(s.id);
          else expect(told, `${s.id} ${rules} in ${months} months`).toEqual(truth);
        }
    // Only Hold the Line's two bonuses (every factory, the money) can't be told apart afterwards.
    expect([...unknown]).toEqual(['holdline']);
  });

  it('reads Railhead won with the riders and not the time as just that', () => {
    expect(met('railhead', 2, 8)).toEqual([false, true]);
    expect(met('railhead', 2, 4)).toEqual([true, false]);
    // After the Flood begins eight hours into a month: 4.7 months is the fifth.
    expect(met('flood', 3, 4.7)).toEqual([true, true]);
    expect(met('flood', 2, 7.7)).toEqual([true, false]);
    expect(met('holdline', 2, 8)).toEqual([undefined, undefined]);
    expect(met('holdline', 2, 8, '01')).toEqual([false, true]);
  });
});

describe('the stars kept on this device', () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
    });
  });
  afterEach(() => void vi.unstubAllGlobals());

  it('say which rules the best win met, and older ones still count', () => {
    kept.set('citybloom.scenarios', JSON.stringify({ holdline: { stars: 2, months: 8 } }));
    expect(loadProgress()).toEqual({ holdline: { stars: 2, months: 8 } });
    recordWin('holdline', 2, 7, '01');
    recordWin('railhead', 2, 8, '01');
    // A win no better leaves the best as it was.
    recordWin('railhead', 2, 9, '10');
    expect(loadProgress()).toEqual({
      holdline: { stars: 2, months: 7, rules: '01' },
      railhead: { stars: 2, months: 8, rules: '01' },
    });
  });

  it('drop rules that don’t add up to the stars', () => {
    const bad = { brink: { stars: 3, months: 9, rules: '01' }, vote: { stars: 2, months: 9, rules: 'x' } };
    kept.set('citybloom.scenarios', JSON.stringify(bad));
    expect(loadProgress()).toEqual({ brink: { stars: 3, months: 9 }, vote: { stars: 2, months: 9 } });
  });
});

describe('how a goal stands', () => {
  const goal = { measure: 'traffic', label: '', value: 1.9, max: 3, met: true, held: 0, hold: 3 } as const;

  it('is done only once it has held for as long as it must', () => {
    expect(goalStanding(goal, 'playing')).toEqual({ done: false, held: 0, along: 1 });
    expect(goalStanding({ ...goal, held: 2 }, 'lost')).toMatchObject({ done: false, held: 2 });
    expect(goalStanding({ ...goal, held: 3 }, 'playing')).toMatchObject({ done: true, held: 3 });
    // Held long enough, waiting for the others, and slipped since: not done any more.
    expect(goalStanding({ ...goal, held: 4, met: false, value: 6 }, 'playing')).toMatchObject({
      done: false,
      held: 3,
      along: 0.5,
    });
    // One that only has to be right as a month closes is done while it is.
    expect(goalStanding({ ...goal, hold: 1 }, 'playing').done).toBe(true);
    // A win met them all, whatever the city has done since.
    expect(goalStanding({ ...goal, held: 3, met: false, value: 9 }, 'won').done).toBe(true);
  });

  it('never looks full before it’s right', () => {
    const near = goalStanding({ ...goal, value: 3.01, met: false }, 'playing');
    expect(near.along).toBeLessThan(0.98);
    const none = { ...goal, measure: 'loans', max: 0, value: 3, met: false } as const;
    expect(goalStanding(none, 'playing').along).toBe(0);
  });
});

describe('the town to play next', () => {
  it('goes along the shelves, past the ones won, and round again', () => {
    const next = (won: string[], after?: string) => nextTown((id) => won.includes(id), after);
    expect(next([])).toBe('cleanslate');
    expect(next(['cleanslate'])).toBe('terraces');
    expect(next(['cleanslate'], 'cleanslate')).toBe('terraces');
    expect(next(['cleanslate', 'terraces', 'gridlock'], 'gridlock')).toBe('crossroads');
    expect(next(['liberation'], 'liberation')).toBe('cleanslate');
    expect(next(['liberation', 'cleanslate'], 'liberation')).toBe('terraces');
    // Every one won: the next along.
    expect(next([...SHELF_ORDER], 'resort')).toBe('brink');
    expect(next([...SHELF_ORDER], 'liberation')).toBe('cleanslate');
    expect(next([...SHELF_ORDER])).toBe('cleanslate');
  });
});

describe('the brief’s tips on a touch screen', () => {
  it('name no key and no click', () => {
    for (const s of SCENARIOS)
      for (const h of s.hints)
        expect(touchWords(h), h).not.toMatch(/Shift|\bEsc\b|\([A-Z]\)|\([A-Z],|\bclick/i);
    expect(touchWords('Declare the war yourself (the war room, Shift+M, Diplomacy) once ready')).toBe(
      'Declare the war yourself (the war room, Diplomacy) once ready',
    );
  });
});

describe('the Learn screen', () => {
  it('has a picture for every lesson', () => {
    for (const l of LESSONS) expect(hasLessonArt(l.id), l.id).toBe(true);
  });
});
