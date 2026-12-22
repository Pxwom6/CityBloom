import { describe, expect, it } from 'vitest';
import { adviceKey, unreadProblems } from '../src/client/adviceNotices';

describe('advice announced as a notice', () => {
  const fires = (n: number) =>
    adviceKey({ advisor: 'safety', title: `${n} ${n === 1 ? 'fire' : 'fires'} burning`, map: 'fire' });

  it('one fire fewer is the same news, not a new alarm', () => {
    expect(fires(1)).toBe(fires(2));
    expect(fires(12)).toBe(fires(1_204));
  });

  it('different problems are told apart', () => {
    const power = adviceKey({ advisor: 'utilities', title: '12 buildings without power', map: 'power' });
    const water = adviceKey({ advisor: 'utilities', title: '12 buildings without water', map: 'water' });
    expect(power).not.toBe(water);
    expect(adviceKey({ advisor: 'finance', title: 'Bankrupt' })).not.toBe(
      adviceKey({ advisor: 'finance', title: 'The treasury is empty' }),
    );
  });
});

describe('the number on the bell', () => {
  const notes = [
    { tone: 'bad', time: 1_000 },
    { tone: 'ok', time: 2_000 },
    { tone: 'bad', time: 3_000 },
  ];

  it('counts recent problems until the list is opened, then only what came since', () => {
    expect(unreadProblems(notes, 4_000, -Infinity)).toBe(2);
    expect(unreadProblems(notes, 4_000, 3_500)).toBe(0);
    expect(unreadProblems([...notes, { tone: 'bad', time: 5_000 }], 6_000, 3_500)).toBe(1);
    // Old ones drop off by themselves, read or not.
    expect(unreadProblems(notes, 200_000, -Infinity)).toBe(0);
  });
});
