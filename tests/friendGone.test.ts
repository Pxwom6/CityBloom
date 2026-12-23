import { h, render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game';
import type { DiplomacySummary } from '../src/sim/systems/diplomacy';
import { Apart } from '../src/ui/Apart';
import { FriendsDiplomacy } from '../src/ui/DiplomacyFriends';
import { GameContext } from '../src/ui/hooks';
import { miniPage, type MiniNode } from './miniPage';

/** The war room's friends (M39) when one of them leaves the region while the player is dealing with them. */
let page: MiniNode;
beforeEach(() => {
  vi.useFakeTimers();
  page = miniPage();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const friend = (id: number, name: string) => ({
  id,
  slot: id,
  name,
  mayor: 'Ash',
  online: true,
  population: 5000,
  declare: null,
  breaks: false,
  overlord: false,
  subject: false,
  dues: null,
  taxes: 1000,
});

describe('terms being written to a friend', () => {
  it('are put away when the friend leaves, and the others stay', async () => {
    const news = new Set<() => void>();
    const game = {
      viewChanges: 0,
      subscribe: (f: () => void) => {
        news.add(f);
        return () => news.delete(f);
      },
      client: { query: () => Promise.resolve({ problem: null }) },
      world: { stats: { money: 1000, tick: 0, region: { neighbours: [] }, war: null } },
      region: null,
      friends: {
        view: () => ({
          now: 0,
          me: 1,
          wars: [],
          pacts: [],
          vassals: [],
          incoming: [],
          outgoing: [],
          history: [],
        }),
        refusal: () => null,
        clearRefusal: () => undefined,
      },
    } as unknown as Game;
    const draw = (friends: ReturnType<typeof friend>[]) =>
      render(
        h(
          GameContext.Provider,
          { value: game },
          h(
            Apart,
            null,
            h(FriendsDiplomacy, {
              d: { friends, wars: [], pacts: [], subjects: [], vassal: null } as unknown as DiplomacySummary,
            }),
          ),
        ),
        page as never,
      );
    draw([friend(2, 'Elmvale'), friend(3, 'Kingsby')]);
    await vi.advanceTimersByTimeAsync(50);
    page.find('dip-fpropose-3')!.click();
    await vi.advanceTimersByTimeAsync(50);
    expect(page.find('dip-fbuilder')).not.toBeNull();
    draw([friend(2, 'Elmvale')]);
    await vi.advanceTimersByTimeAsync(50);
    expect(page.find('dip-friends'), 'the war room is still there').not.toBeNull();
    expect(page.text).toContain('Elmvale');
    expect(page.find('dip-fbuilder')).toBeNull();
  });
});
