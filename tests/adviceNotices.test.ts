import { describe, expect, it } from 'vitest';
import { Told, adviceKey, seenTo, unreadProblems } from '../src/client/adviceNotices';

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

/** The second hour, played: 22 times "A crime, and no police here yet", 15 times an ambulance, in 38 minutes. */
describe('what happens every day', () => {
  /** The minutes at which a notice that comes every so many seconds is on the screen. */
  const shown = (told: Told, kind: string, text: string, every: number, minutes: number) => {
    const at: number[] = [];
    for (let s = 0; s < minutes * 60; s += every) if (told.shows(kind, text, s * 1_000)) at.push(s / 60);
    return at;
  };

  it('is told at once, and then less and less often', () => {
    expect(shown(new Told(), 'crime', 'no police', 60, 38)).toEqual([0, 1, 2, 5, 15, 25, 35]);
    expect(shown(new Told(), 'death', 'too late', 90, 38)).toEqual([0, 1.5, 3, 6, 16.5, 27, 37.5]);
    // (Twice in a few seconds is once, as it is for everything.)
    expect(shown(new Told(), 'crime', 'no police', 5, 1)).toEqual([0, 20 / 60]);
  });

  it('is news again when it says something else, or after a long quiet', () => {
    const told = new Told();
    shown(told, 'crime', 'no police', 60, 10);
    expect(told.shows('crime', 'no police', 601_000)).toBe(false);
    expect(told.shows('crime', 'Police coverage is thin', 601_000)).toBe(true);
    expect(told.shows('crime', 'no police', 2_000_000)).toBe(true);
    expect(told.shows('crime', 'no police', 2_021_000)).toBe(true);
  });

  it('is not what a strike, a deal or a disaster is: those are told whenever they come', () => {
    expect(shown(new Told(), 'raid', 'A raid is coming', 60, 38)).toHaveLength(38);
  });

  it('leaves a fire that engines are driving to with its own notice; one that nobody can reach is an alarm', () => {
    expect(seenTo({ title: '1 fire burning', text: 'Engines are on their way.' })).toBe(true);
    const none = 'No fire station can reach them quickly. Build one nearby.';
    expect(seenTo({ title: '5 fires burning', text: none })).toBe(false);
    const some =
      'Engines are on their way to 1 of them. The rest wait until one is free: another fire station would help.';
    expect(seenTo({ title: '3 fires burning', text: some })).toBe(false);
  });
});
