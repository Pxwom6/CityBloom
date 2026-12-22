import type { Game, Screen } from '../../game';

/**
 * Something a menu screen keeps while other screens stand over it (the pause menu's photograph, a report
 * half written), forgotten as soon as the screen itself is closed. That is however it closes: a screen
 * over it can close the whole menu (Settings' "Start the tutorial"), when there is nothing left on the
 * page to clear it.
 */
export function keptWhile<T>(screen: Screen) {
  let value: T | null = null;
  let stop: (() => void) | null = null;
  return {
    get: (): T | null => value,
    set(game: Pick<Game, 'screens' | 'subscribe'>, v: T): void {
      if (!game.screens.includes(screen)) return;
      value = v;
      stop ??= game.subscribe(() => {
        if (game.screens.includes(screen)) return;
        value = null;
        stop?.();
        stop = null;
      });
    },
  };
}
