import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  boardOpen,
  groupCode,
  keepBest,
  packRun,
  timeLeftWords,
  toPost,
  unpackRun,
  type PostReply,
} from '../src/client/challenge';
import { challengeFor } from '../src/data/challenges';
import { Game } from '../src/game';
import { weekStart } from '../relay/week';
import type { RunEntry } from '../src/sim/runReplay';
import { ChallengeEnd, ordinal } from '../src/ui/Challenge';
import { GameContext } from '../src/ui/hooks';
import { InviteButtons } from '../src/ui/menus/Pause';
import { GoalsPanel } from '../src/ui/Scenario';
import { miniPage } from './miniPage';

/**
 * M44: the page's side of the weekly challenge. A run packs small for the board and comes back whole;
 * a friend's group code is read as room codes are (look-alikes too); time left and places read well.
 */
describe('M44 the challenge on the page', () => {
  it('packs a run and gets it back whole', async () => {
    const entries: RunEntry[] = [];
    for (let i = 0; i < 2000; i++)
      entries.push(
        i % 50 === 0
          ? { tick: i * 30, settle: true }
          : {
              tick: i * 30,
              cmd: {
                type: 'buildRoad',
                road: 'street',
                points: [
                  { x: i, z: 3 },
                  { x: i + 100, z: 3 },
                ],
              },
            },
      );
    const packed = await packRun(entries, 70_000);
    expect(packed).toMatch(/^[A-Za-z0-9+/=]+$/);
    // Commands repeat a lot: gzip packs them well under the board's limit.
    expect(packed.length).toBeLessThan(JSON.stringify(entries).length / 5);
    expect(await unpackRun(packed)).toEqual({ v: 1, entries, end: 70_000 });
    expect(await unpackRun('not a run')).toBeNull();
    expect(await unpackRun(btoa('{"v":1}'))).toBeNull();
  });

  it('reads a group code as room codes are read', () => {
    expect(groupCode(' abc-234 ')).toEqual({ code: 'ABC234' });
    expect(groupCode('ab')).toEqual({ why: 'A group code is six letters and numbers' });
  });

  it('says time left and places in words', () => {
    const M = 60_000;
    expect(timeLeftWords(3 * 1440 * M + 4 * 60 * M + 30 * M)).toBe('3 days 4 hours');
    expect(timeLeftWords(5 * 60 * M + 10 * M)).toBe('5 hours 10 minutes');
    expect(timeLeftWords(60 * M)).toBe('1 hour');
    expect(timeLeftWords(12 * M)).toBe('12 minutes');
    expect(timeLeftWords(10_000)).toBe('less than a minute');
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '101st',
      '111th',
    ]);
  });
});

/** The end card came up once, and closing it left the score nowhere to be posted from. */
describe('a finished challenge whose end card was closed', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const WEEK = 50;
  const HOUR = 3_600_000;

  /** A challenge town on the page a day into its week, its time up. */
  function ended() {
    vi.useFakeTimers({ now: weekStart(WEEK) + 24 * HOUR });
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
    });
    const page = miniPage();
    const def = challengeFor(WEEK);
    const post = vi.fn((): Promise<PostReply> =>
      Promise.resolve({ ok: false, why: 'The board is asleep', status: 503 }),
    );
    const g = Object.assign(Object.create(Game.prototype) as Game, {
      viewChanges: 0,
      subscribe: () => () => undefined,
      drawNow: () => undefined,
      notify: () => undefined,
      presses: { again: () => false },
      setSpeed: vi.fn(),
      net: null,
      watchingRun: null,
      health: { trouble: null },
      scenarioBrief: false,
      scenarioEnd: { won: false, stars: 0, reason: 'time', months: 12 },
      panel: 'goals',
      challenges: { online: true, post },
      challengePost: { busy: false, reply: null },
      client: {
        challengeRun: () => Promise.resolve({ entries: [], end: 9, hash: 'h', score: 420, final: true }),
      },
      world: {
        options: { challenge: def },
        stats: {
          scenario: {
            id: def.id,
            status: 'lost',
            stars: 0,
            reason: 'time',
            monthsLeft: 0,
            monthsTaken: 12,
            challenge: { week: WEEK, score: 420, final: true },
            goals: [],
          },
        },
      },
    });
    const draw = (part: () => unknown) => {
      render(h(GameContext.Provider, { value: g }, h(part as typeof GoalsPanel, null)), page as never);
      return page;
    };
    return { g, post, draw };
  }

  it('is posted from the goals panel, which brings the card back', () => {
    const { g, draw } = ended();
    // Escape, or a phone's Back.
    expect(g.leaveModal()).toBe(true);
    expect(g.modal).toBeNull();
    draw(GoalsPanel).find('goals-post')!.click();
    expect(g.scenarioEnd).toEqual({ won: false, stars: 0, reason: 'time', months: 12 });
    expect(g.setSpeed).toHaveBeenCalledWith(0);
    const card = draw(ChallengeEnd);
    expect(card.find('challenge-score')!.text).toContain('420');
    expect(card.find('challenge-post')!.text).toBe('Post score');
  });

  it('is offered until the board has it, and while the board still takes that week', async () => {
    const { g, post, draw } = ended();
    keepBest(WEEK, 420);
    expect(toPost(WEEK)).toBe(true);
    // The board was out of reach: it can be tried again, today or tomorrow.
    await g.postChallenge('Ash');
    expect(toPost(WEEK)).toBe(true);
    post.mockResolvedValue({ ok: true, id: 1, rank: 3, best: true });
    await g.postChallenge('Ash');
    expect(toPost(WEEK)).toBe(false);
    // A better try later in the week is worth posting too.
    keepBest(WEEK, 500);
    expect(toPost(WEEK)).toBe(true);
    // The week over, the board takes its scores for an hour.
    const over = weekStart(WEEK + 1);
    expect([over - 1, over + HOUR / 2, over + 2 * HOUR].map((t) => boardOpen(WEEK, t))).toEqual([
      true,
      true,
      false,
    ]);
    vi.setSystemTime(over + 2 * HOUR);
    expect(draw(GoalsPanel).find('goals-post')).toBeNull();
  });

  it('isn’t offered while it is played, or in a run being watched', () => {
    const { g, draw } = ended();
    Object.assign(g, { watchingRun: { week: WEEK } });
    expect(draw(GoalsPanel).find('goals-post')).toBeNull();
    Object.assign(g, { watchingRun: null, scenarioEnd: null });
    const sc = g.world.stats.scenario!;
    Object.assign(sc, { status: 'playing', challenge: { week: WEEK, score: 100, final: false } });
    expect(draw(GoalsPanel).find('goals-post')).toBeNull();
    g.openChallengeEnd();
    expect(g.scenarioEnd).toBeNull();
  });

  it('says so where it was played with friends, which is asked before the city is shared', async () => {
    const { g, post, draw } = ended();
    const hostRoom = vi.fn(() => Promise.resolve(false));
    Object.assign(g, { hostRoom, closeScreen: () => undefined });
    vi.stubGlobal('window', { addEventListener: () => undefined, removeEventListener: () => undefined });
    const menu = () => draw(InviteButtons);
    g.world.stats.scenario!.status = 'playing';
    menu().find('pause-invite')!.click();
    await Promise.resolve();
    expect(hostRoom).not.toHaveBeenCalled();
    menu().find('pause-invite-yes')!.click();
    expect(hostRoom).toHaveBeenCalledTimes(1);
    // Its run would be missing what they did: the worker keeps none.
    g.world.stats.scenario!.status = 'lost';
    Object.assign(g.client, { challengeRun: () => Promise.resolve(null) });
    const refused = { ok: false, why: expect.stringContaining('Played with friends') as string };
    expect(await g.postChallenge('Ash')).toMatchObject(refused);
    expect(post).not.toHaveBeenCalled();
  });
});
