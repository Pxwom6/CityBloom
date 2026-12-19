/**
 * The browser's Back in a city. A city opens by a page navigation, so Back (on a phone, a swipe in
 * from the screen's left edge, easily made while moving the map) went back to the main menu and the
 * city closed with whatever it hadn't saved. With the guard, Back in a city steps out of what is
 * open instead, as Escape does, down to the pause menu; leaving is the pause menu's Quit.
 *
 * How: the city puts one step of its own in the page's history and, when Back takes the page off
 * it, goes forward onto it again and steps back inside the game. The step is added at the player's
 * first press or key, not at start-up: browsers skip steps a page added before it was touched.
 * Going forward again (rather than adding a new step each time) keeps that true for every Back.
 */
const GUARD = 'citybloomCity';

/** The parts of `window` the guard uses (tests stand one in). */
export interface BackHost {
  history: { state: unknown; pushState(data: unknown, unused: string): void; forward(): void };
  addEventListener(type: string, on: (e: Event) => void, options?: AddEventListenerOptions | boolean): void;
}

export interface BackGuard {
  /** Whether the city's step is in the history yet. */
  readonly armed: boolean;
  /** Backs caught so far. */
  readonly caught: number;
}

const isGuard = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && (state as Record<string, unknown>)[GUARD] === true;

/**
 * Guard the page: while `inCity()` holds, Back calls `back()` and the page stays. `inCity` is false
 * on the main menu (its sub-menus keep their own steps), in the map editor and on a visit to a
 * neighbour's city (whose way back is the browser's).
 */
export function installBackGuard(
  inCity: () => boolean,
  back: () => void,
  host: BackHost = window,
): BackGuard {
  const guard = { armed: false, caught: 0 };
  const arm = () => {
    if (guard.armed || !inCity()) return;
    guard.armed = true;
    host.history.pushState({ [GUARD]: true }, '');
  };
  for (const type of ['pointerdown', 'keydown'])
    host.addEventListener(type, arm, { capture: true, passive: true });
  host.addEventListener('popstate', (e) => {
    // Arriving on the city's own step (the forward below) is nothing to act on.
    if (!guard.armed || isGuard((e as PopStateEvent).state) || !inCity()) return;
    guard.caught++;
    host.history.forward();
    back();
  });
  return guard;
}
