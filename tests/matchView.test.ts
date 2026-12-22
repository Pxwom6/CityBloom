import { describe, expect, it } from 'vitest';
import { decideMatch, newMatch, type MatchEnd, type MatchFig, type MatchResult } from '../relay/match';
import { MATCH, defaultMatch, type MatchMode } from '../src/data/match';
import {
  chartWords,
  firstPlace,
  headline,
  howItEnded,
  listed,
  places,
  scoreParts,
  sharesPlace,
} from '../src/ui/matchView';

/**
 * The results in words (the menu refresh), from the room's own verdict: cities level on everything it goes
 * by share first place, and the page says it's a draw instead of naming the one that joined first.
 */
const NAMES = ['Adaton', 'Samville', 'Kitford', 'Louwick'];
type City = Partial<MatchFig> & { out?: true };

function result(
  mode: MatchMode,
  cities: City[],
  endedBy: MatchEnd = 'time',
  samples?: number[][],
): MatchResult {
  const m = newMatch({ ...defaultMatch('mabc12'), mode, target: 5_000 });
  m.phase = 'final';
  m.endedBy = endedBy;
  m.players = cities.map(({ out, ...fig }, k) => ({
    slot: k + 1,
    ready: true,
    fig: { population: 0, treasury: 200_000, assets: 0, approval: 50, tick: 1440, ...fig },
    final: { tick: 1440 },
    samples: samples?.[k] ?? [],
    ...(out ? { out } : {}),
  }));
  return decideMatch(
    m,
    cities.map((_, k) => ({ slot: k + 1, name: NAMES[k]!, mayor: '', color: k, online: true })),
  );
}

describe('a match’s result in words', () => {
  it('names the winner, or the player', () => {
    const r = result('race', [{ population: 2_000 }, { population: 3_000 }]);
    expect(firstPlace(r).map((x) => x.slot)).toEqual([2]);
    expect(headline(r, 1)).toBe('Samville won');
    expect(headline(r, 2)).toBe('You won!');
    expect(howItEnded(r)).toBe('Time’s up.');
    expect(places(r)).toEqual([1, 2]);
  });

  it('calls cities level on everything a draw, whoever joined first', () => {
    for (const mode of ['race', 'rich', 'happy', 'mixed'] as const) {
      // Nobody built a thing.
      const r = result(mode, [{}, {}]);
      expect(r.winner, mode).toBe(1);
      expect(headline(r, 1), mode).toBe('It’s a draw!');
      expect(headline(r, 2), mode).toBe('It’s a draw!');
      expect(howItEnded(r), mode).toBe('Time’s up: Adaton and Samville finished level.');
      expect(places(r), mode).toEqual([1, 1]);
    }
    const three = result('race', [
      { population: 900 },
      { population: 1_200 },
      { population: 1_200 },
      { population: 1_200 },
    ]);
    expect(places(three)).toEqual([1, 1, 1, 4]);
    expect(howItEnded(three)).toBe('Time’s up: Samville, Kitford and Louwick finished level.');
    // Level lower down shares that place, and somebody still won.
    const second = result('race', [{ population: 900 }, { population: 1_200 }, { population: 900 }]);
    expect(places(second)).toEqual([1, 2, 2]);
    expect(headline(second, 1)).toBe('Samville won');
  });

  it('isn’t a draw when something still separates them, and says what', () => {
    // A Race reached in the same report but at different ticks: the earlier wins.
    const race = result(
      'race',
      [
        { population: 5_000, reached: 900 },
        { population: 5_000, reached: 880 },
      ],
      'race',
    );
    expect(headline(race, 1)).toBe('Samville won');
    expect(howItEnded(race)).toBe('Samville reached 5,000 residents first.');
    const same = result(
      'race',
      [
        { population: 5_000, reached: 900 },
        { population: 5_000, reached: 900 },
      ],
      'race',
    );
    expect(headline(same, 1)).toBe('It’s a draw!');
    expect(howItEnded(same)).toBe('Adaton and Samville reached 5,000 residents at the same moment.');
    // The same money, more residents.
    const rich = result('rich', [{ population: 1_000 }, { population: 1_400 }]);
    expect(howItEnded(rich)).toBe('Time’s up. Level on the score, so Samville took it with more residents.');
    // Both read 78 % happy: a fraction, or the residents, settled it.
    const pop = MATCH.happyMinPop;
    const happy = result('happy', [
      { population: pop, approval: 77.6 },
      { population: pop, approval: 78.3 },
    ]);
    expect(howItEnded(happy)).toBe('Time’s up. Samville took it by less than 1 %.');
    const fuller = result('happy', [
      { population: pop + 50, approval: 78 },
      { population: pop, approval: 78 },
    ]);
    expect(howItEnded(fuller)).toBe('Time’s up. Level on the score, so Adaton took it with more residents.');
  });

  it('leaves out a city that left', () => {
    const r = result('race', [{ population: 4_000, out: true }, { population: 10 }], 'alone');
    expect(headline(r, 2)).toBe('You won!');
    expect(howItEnded(r)).toBe('Everyone else left the match.');
    expect(places(r)).toEqual([1, null]);
    const gone = result('race', [{ out: true }, { out: true }]);
    expect(headline(gone, 1)).toBe('Nobody won');
    expect(places(gone)).toEqual([null, null]);
  });

  it('says a place is shared only where two cities stand in it', () => {
    const shared = (p: (number | null)[]) => p.map((_, k) => sharesPlace(p, k));
    expect(shared([1, 1, 3])).toEqual([true, true, false]);
    expect(shared([1, 2, 2, 4])).toEqual([false, true, true, false]);
    // Cities that left stand in no place, however many there are.
    expect(shared([1, null, null])).toEqual([false, false, false]);
    expect(shared([null, null])).toEqual([false, false]);
  });

  it('takes a score apart into its figure and what it counts', () => {
    expect(scoreParts('12,450 residents')).toEqual(['12,450', 'residents']);
    expect(scoreParts('1,850 of 2,000 residents')).toEqual(['1,850 of 2,000', 'residents']);
    expect(scoreParts('71 % happy')).toEqual(['71 %', 'happy']);
    expect(scoreParts('111.5 points')).toEqual(['111.5', 'points']);
    expect(scoreParts('−$12,300')).toEqual(['−$12,300', null]);
    expect(scoreParts('no score yet')).toEqual(['no score yet', null]);
  });

  it('lists names', () => {
    expect(listed([])).toBe('');
    expect(listed(['A'])).toBe('A');
    expect(listed(['A', 'B', 'C'])).toBe('A, B and C');
  });
});

describe('the results chart', () => {
  const money = (v: number) => `$${v / 1000}k`;
  it('labels its highest and lowest as that, not as a start and an end', () => {
    // Money dips below where both began, and ends in between.
    const r = result('rich', [{}, {}], 'time', [
      Array(60).fill(200_000).with(30, 150_000),
      Array(60).fill(240_000),
    ]);
    expect(chartWords(r, money)).toEqual({
      title: 'Money over the match',
      high: '$240k',
      low: '$150k',
      end: '20 min',
    });
  });

  it('ends where a match cut short did, and says one number for a flat line', () => {
    const r = result('race', [{}, {}], 'race', [Array(15).fill(0), Array(15).fill(0)]);
    // Fifteen of its sixty samples: five of the twenty minutes.
    expect(chartWords(r, money)).toEqual({
      title: 'Residents over the match',
      high: '0',
      low: null,
      end: '5:00',
    });
  });
});
