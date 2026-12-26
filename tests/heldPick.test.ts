import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyUiScale, Game } from '../src/game';

/** An upright phone, 400 by 800, with a card over its lower half. */
function onAPhone() {
  const box = (top: number, bottom: number) => ({
    getBoundingClientRect: () => ({ left: 0, right: 400, top, bottom, width: 400, height: bottom - top }),
  });
  const ui = { dataset: {} as Record<string, string>, toggleAttribute: () => undefined };
  const shown: Record<string, object> = { '#ui .topbar': box(0, 100), '#ui aside.inspector': box(400, 800) };
  vi.stubGlobal('document', {
    documentElement: { style: { setProperty: () => undefined }, clientWidth: 400, clientHeight: 800 },
    getElementById: () => ui,
    querySelector: (what: string) => shown[what] ?? null,
  });
  vi.stubGlobal('window', { innerWidth: 400, innerHeight: 800 });
  vi.stubGlobal('innerWidth', 400);
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('navigator', { userAgent: '' });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('getComputedStyle', () => ({ maxHeight: '400px' }));
  applyUiScale(1);
  expect(ui.dataset.phone).toBe('');

  const finger = { fingers: 1, isDragging: false };
  /** Where the view was asked to put what was picked. */
  const moved: { x: number; y: number }[] = [];
  const g = Object.create(Game.prototype) as Game;
  Object.assign(g, {
    selected: null,
    world: { buildings: new Map([[7, { x: 200, z: 600 }]]), civics: new Map() },
    renderer: {
      controller: Object.assign(finger, {
        // (A pixel is a metre of ground.)
        groundToScreen: (x: number, z: number) => ({ x, y: z }),
        moveSpot: (_x: number, _z: number, to: { x: number; y: number }) => moved.push(to),
      }),
    },
    select: (sel: Game['selected']) => (g.selected = sel),
  });
  g.selectByTouch({ kind: 'building', id: 7 }, { x: 200, z: 600 });
  /** The card, which is not up until the city has answered. */
  const card = (up: boolean) => {
    if (up) shown['#ui aside.inspector'] = box(400, 800);
    else delete shown['#ui aside.inspector'];
  };
  return { g, finger, moved, card };
}

describe('a building low on a phone’s screen, picked by finger', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('comes out from under its card when it was tapped', () => {
    const { g, finger, moved } = onAPhone();
    finger.fingers = 0;
    g.clearOfSheet();
    expect(moved).toHaveLength(1);
    expect(moved[0]!.y).toBeLessThan(400);
  });

  it('however long the city takes to fill the card (it was asked for once, a frame after the tap)', () => {
    const { g, finger, moved, card } = onAPhone();
    finger.fingers = 0;
    card(false);
    expect(g.clearOfSheet(), 'ask again').toBe(false);
    expect(g.clearOfSheet()).toBe(false);
    card(true);
    expect(g.clearOfSheet()).toBe(true);
    expect(moved).toHaveLength(1);
    // And no more than once.
    expect(g.clearOfSheet()).toBe(true);
    expect(moved).toHaveLength(1);
  });

  it('and when it was held, once the finger lifts (it stayed under the card)', () => {
    const { g, finger, moved } = onAPhone();
    g.clearOfSheet();
    expect(moved, 'not from under the finger').toHaveLength(0);
    finger.fingers = 0;
    g.fingerLifted();
    expect(moved).toHaveLength(1);
    // Once is enough: the next finger to lift moves nothing.
    g.fingerLifted();
    expect(moved).toHaveLength(1);
  });

  it('though the finger lifts before the card is up', () => {
    const { g, finger, moved } = onAPhone();
    finger.fingers = 0;
    g.fingerLifted();
    expect(moved).toHaveLength(0);
    g.clearOfSheet();
    expect(moved).toHaveLength(1);
  });

  it('not while the map is being moved, nor for something else picked since', () => {
    const a = onAPhone();
    a.finger.isDragging = true;
    a.g.clearOfSheet();
    a.finger.isDragging = false;
    a.finger.fingers = 0;
    a.g.fingerLifted();
    expect(a.moved).toHaveLength(0);

    const b = onAPhone();
    b.g.clearOfSheet();
    b.g.select({ kind: 'building', id: 8 });
    b.finger.fingers = 0;
    b.g.fingerLifted();
    expect(b.moved).toHaveLength(0);
  });
});
