import { describe, expect, it } from 'vitest';
import { challengeFor } from '../src/data/challenges';
import { goalParts, leftParts } from '../src/ui/Challenge';

/**
 * The weekly challenge's poster (the menu refresh): a goal's label split into its number, big, and what
 * it counts, small; and the time left as one number for the sticker on its corner.
 */
describe('the challenge poster', () => {
  it('splits a goal into its number and what it counts', () => {
    expect(goalParts('1,500 residents')).toEqual({ big: '1,500', tail: '', small: 'residents' });
    expect(goalParts('$7,500 in the bank')).toEqual({ big: '$7,500', tail: '', small: 'in the bank' });
    expect(goalParts('Approval 52 % or more')).toEqual({ big: '52 %', tail: 'or more', small: 'approval' });
    expect(goalParts('Pollution 8 or less')).toEqual({ big: '8', tail: 'or less', small: 'pollution' });
    // One the owner wrote another way is shown as written.
    expect(goalParts('A thousand tram riders a day')).toBeNull();
    expect(goalParts('Win 3 votes in a row')).toBeNull();
  });

  it('loses nothing of any goal the generator sets', () => {
    for (let week = 0; week < 120; week++)
      for (const g of challengeFor(week).goals) {
        const p = goalParts(g.label);
        expect(p, g.label).not.toBeNull();
        const words = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean).sort();
        expect(words(`${p!.big} ${p!.tail} ${p!.small}`)).toEqual(words(g.label));
      }
  });

  it('gives the time left as one number', () => {
    const [min, hour, day] = [60_000, 3_600_000, 86_400_000];
    expect(leftParts(5 * day + 6 * hour)).toEqual({ n: '5', unit: 'days left' });
    expect(leftParts(day)).toEqual({ n: '1', unit: 'day left' });
    expect(leftParts(day - min)).toEqual({ n: '23', unit: 'hours left' });
    expect(leftParts(hour + min)).toEqual({ n: '1', unit: 'hour left' });
    expect(leftParts(12 * min)).toEqual({ n: '12', unit: 'minutes left' });
    expect(leftParts(20_000)).toEqual({ n: '<1', unit: 'minute left' });
    // Over, or not known yet: no number.
    expect(leftParts(0)).toBeNull();
    expect(leftParts(null)).toBeNull();
  });
});
