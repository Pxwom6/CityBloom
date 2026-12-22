import { describe, expect, it } from 'vitest';
import { installBackGuard, type BackHost } from '../src/client/backGuard';
import { atScreenEdge, EDGE_SWIPE } from '../src/ui/touch';

/** A page's history and events, enough for the guard: Back and forward move along the steps. */
function fakeHost() {
  const listeners = new Map<string, ((e: Event) => void)[]>();
  const steps: unknown[] = [null];
  let at = 0;
  const fire = (type: string, e: object = {}) => {
    for (const on of listeners.get(type) ?? []) on(e as Event);
  };
  const host: BackHost = {
    history: {
      get state() {
        return steps[at];
      },
      pushState(data: unknown) {
        steps.length = at + 1;
        steps.push(data);
        at++;
      },
      forward() {
        if (at < steps.length - 1) {
          at++;
          fire('popstate', { state: steps[at] });
        }
      },
    },
    addEventListener(type, on) {
      listeners.set(type, [...(listeners.get(type) ?? []), on]);
    },
  };
  return {
    host,
    fire,
    /** The browser's Back: a step down the history; false when it would leave the page. */
    back() {
      if (at === 0) return false;
      at--;
      fire('popstate', { state: steps[at] });
      return true;
    },
    get at() {
      return at;
    },
    get steps() {
      return steps.length;
    },
  };
}

describe('the guard on the browser’s Back in a city', () => {
  it('adds its step at the first press, not before, and only in a city', () => {
    const page = fakeHost();
    let inCity = false;
    const guard = installBackGuard(
      () => inCity,
      () => {},
      page.host,
    );
    expect(page.steps).toBe(1);
    page.fire('pointerdown');
    expect(guard.armed, 'the main menu keeps its own steps').toBe(false);
    inCity = true;
    expect(page.steps, 'nothing before the player touches the page').toBe(1);
    page.fire('pointerdown');
    expect(guard.armed).toBe(true);
    expect(page.steps).toBe(2);
    // Once only.
    page.fire('keydown');
    page.fire('pointerdown');
    expect(page.steps).toBe(2);
  });

  it('turns every Back into a step inside the game and stays on the page', () => {
    const page = fakeHost();
    let backs = 0;
    const guard = installBackGuard(
      () => true,
      () => backs++,
      page.host,
    );
    page.fire('keydown');
    for (let k = 1; k <= 5; k++) {
      expect(page.back(), 'Back has a step to take').toBe(true);
      expect(backs).toBe(k);
      expect(page.at, 'and the page is on the city’s step again').toBe(1);
      expect(page.steps, 'with no step added (browsers skip steps added without a press)').toBe(2);
    }
    expect(guard.caught).toBe(5);
  });

  it('lets Back through where the page is not a city’s (a visit, the menu)', () => {
    const page = fakeHost();
    let inCity = true;
    let backs = 0;
    installBackGuard(
      () => inCity,
      () => backs++,
      page.host,
    );
    page.fire('pointerdown');
    inCity = false;
    expect(page.back()).toBe(true);
    expect(backs).toBe(0);
    expect(page.at).toBe(0);
  });

  it('does nothing until its step is there', () => {
    const page = fakeHost();
    let backs = 0;
    installBackGuard(
      () => true,
      () => backs++,
      page.host,
    );
    page.fire('popstate', { state: null });
    expect(backs).toBe(0);
  });
});

describe('a touch at a side of the screen', () => {
  it('is one that begins within the edge strip, left or right', () => {
    expect(atScreenEdge(0, 390)).toBe(true);
    expect(atScreenEdge(EDGE_SWIPE - 1, 390)).toBe(true);
    expect(atScreenEdge(EDGE_SWIPE, 390)).toBe(false);
    expect(atScreenEdge(195, 390)).toBe(false);
    expect(atScreenEdge(390 - EDGE_SWIPE, 390)).toBe(false);
    expect(atScreenEdge(390 - EDGE_SWIPE + 1, 390)).toBe(true);
  });
});
