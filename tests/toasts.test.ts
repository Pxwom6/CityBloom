import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AfterCard } from '../src/client/afterCard';
import { Told } from '../src/client/adviceNotices';
import type { Game as GameClass } from '../src/game';

/** Passing messages: the same words twice are one message, said again. */
describe('passing messages', () => {
  let g: GameClass;
  beforeEach(async () => {
    const { Game } = await import('../src/game');
    vi.useFakeTimers();
    g = Object.create(Game.prototype) as GameClass;
    Object.assign(g, { toasts: [], toastId: 1, notify: () => {} });
  });
  afterEach(() => vi.useRealTimers());
  const shown = () => g.toasts.map((t) => t.text);

  it('says the same thing once, and starts its time again', () => {
    g.toast('No room for even a mini roundabout.', 'bad', 3_000);
    g.toast('Saved.', 'ok', 5_000);
    vi.advanceTimersByTime(2_000);
    g.toast('No room for even a mini roundabout.', 'bad', 3_000);
    expect(shown()).toEqual(['Saved.', 'No room for even a mini roundabout.']);
    // The first one's time runs out here: the second stays for all of its own.
    vi.advanceTimersByTime(1_500);
    expect(shown()).toContain('No room for even a mini roundabout.');
    vi.advanceTimersByTime(1_600);
    expect(shown()).toEqual([]);
  });

  it('keeps different messages side by side, four at most', () => {
    for (const t of ['a', 'b', 'c', 'd', 'e']) g.toast(t);
    expect(shown()).toEqual(['b', 'c', 'd', 'e']);
  });
});

/** News from the city: what is told twice at once is one notice, but two pieces of news are two. */
describe('news of a blackout tower', () => {
  it('says what came of it, a few seconds after saying it was charging', async () => {
    const { Game } = await import('../src/game');
    const said: string[] = [];
    const g = Object.create(Game.prototype) as GameClass;
    Object.assign(g, {
      notifications: [],
      noticeId: 1,
      told: new Told(),
      world: {
        civics: new Map(),
        buildings: new Map(),
        disasters: { active: [] },
        stats: { tick: 0 },
      },
      audio: null,
      dig: { heard: () => {} },
      home: { heard: () => {} },
      afterCard: new AfterCard(() => false),
      toast: (text: string) => said.push(text),
      notify: () => {},
    });
    const hear = (kind: string, info: object) =>
      (g as unknown as { onEvents(e: object[]): void }).onEvents([{ kind, id: 7, info }]);
    hear('blackoutCharging', { to: 'Calhaven' });
    hear('blackoutCharging', { to: 'Calhaven' });
    hear('blackoutRefused', { to: 'Calhaven', reason: 'it is under a treaty' });
    expect(said).toEqual([
      'The blackout tower is charging at Calhaven: an hour to go.',
      'The region turned the blackout at Calhaven away: it is under a treaty. The tower stands ready.',
    ]);
    expect(g.notifications.map((n) => [n.tone, n.count])).toEqual([
      ['bad', 1],
      ['info', 2],
    ]);
  });
});
