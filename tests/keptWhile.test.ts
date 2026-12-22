import { describe, expect, it } from 'vitest';
import type { Game, Screen } from '../src/game';
import { keptWhile } from '../src/ui/menus/keptWhile';

/** A game with only what a menu's screens need: the stack, and word of its changes. */
function menus(...screens: Screen[]) {
  const listeners = new Set<() => void>();
  const game = {
    screens,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
  } as Pick<Game, 'screens' | 'subscribe'>;
  const show = (...next: Screen[]) => {
    game.screens = next;
    for (const l of [...listeners]) l();
  };
  return { game, show, listeners };
}

describe('what a menu screen keeps (keptWhile)', () => {
  it('stays while other screens stand over it, and goes when it closes', () => {
    const { game, show, listeners } = menus('pause');
    const kept = keptWhile<string>('pause');
    kept.set(game, 'a photograph');
    show('pause', 'settings');
    expect(kept.get()).toBe('a photograph');
    show('pause');
    expect(kept.get()).toBe('a photograph');
    show();
    expect(kept.get()).toBeNull();
    expect(listeners.size, 'nothing left listening').toBe(0);
  });

  it('goes when a screen over it closes the whole menu at once', () => {
    const { game, show } = menus('pause', 'report');
    const kept = keptWhile<string>('report');
    kept.set(game, 'old words');
    show('pause', 'report', 'settings');
    show();
    expect(kept.get()).toBeNull();
    // And the next time it starts again.
    show('pause', 'report');
    expect(kept.get()).toBeNull();
    kept.set(game, 'new words');
    expect(kept.get()).toBe('new words');
  });

  it('keeps nothing for a screen that has already closed', () => {
    const { game, listeners } = menus();
    const kept = keptWhile<string>('pause');
    kept.set(game, 'a photograph taken too late');
    expect(kept.get()).toBeNull();
    expect(listeners.size).toBe(0);
  });
});
