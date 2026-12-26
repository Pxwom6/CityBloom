import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Presses } from '../src/client/presses';
import { DEFAULT_SETTINGS } from '../src/client/settings';
import { ClientWorld } from '../src/client/world';
import { Game } from '../src/game';
import type { Command } from '../src/sim/commands';
import { roomRefusal, type SharedRules } from '../src/sim/rules';
import { Sim } from '../src/sim/sim';
import { CityPanel } from '../src/ui/CityPanel';
import { GameContext } from '../src/ui/hooks';
import { miniPage } from './miniPage';

/** A switch in a panel that the city, or a friend's room, turned down sprang back without a word. */
describe('what a panel’s button asks for and doesn’t get', () => {
  afterEach(() => vi.unstubAllGlobals());

  function guest() {
    const sim = Sim.create({ seed: 'rules', sandbox: true });
    const page = miniPage();
    // The host has let this player do nothing but build.
    const rules: SharedRules = { perms: { 2: [] }, host: 1, spendLimit: null };
    const g = Object.create(Game.prototype) as Game;
    Object.assign(g, {
      panel: 'city',
      toasts: [],
      toastId: 1,
      viewChanges: 0,
      net: null,
      match: { active: false },
      settings: DEFAULT_SETTINGS,
      subscribe: () => () => undefined,
      notify: () => undefined,
      dropToast: () => undefined,
      world: new ClientWorld(sim.snapshot()),
      dispatch: (cmd: Command) =>
        Promise.resolve({ ok: false as const, reason: roomRefusal(rules, 2, cmd) ?? 'No such thing' }),
    });
    const draw = () => {
      render(h(GameContext.Provider, { value: g }, h(CityPanel, null)), page as never);
      return page;
    };
    return { g, draw };
  }

  it('a policy the host hasn’t left to this player says so', async () => {
    const { g, draw } = guest();
    draw().find('city-tab-policies')!.click();
    await Promise.resolve();
    draw().find('policy-recycling')!.fire('change');
    await Promise.resolve();
    await Promise.resolve();
    expect(g.toasts.map((t) => t.text)).toEqual([expect.stringContaining('change policies')]);
  });

  it('is said once, where the picture has just said that the building still stands', async () => {
    const { g } = guest();
    const bulldoze: Command = { type: 'bulldoze', target: { kind: 'building', id: 7 } };
    const { reason } = (await g.dispatch(bulldoze)) as { reason: string };
    g.toast(`Still there: ${reason}`, 'bad');
    await g.order(bulldoze);
    expect(g.toasts).toHaveLength(1);
  });
});

/** Double-clicked by habit, a panel's button opened it and put it away again on a page slow to draw what it opened. */
describe('a panel’s button, double-clicked', () => {
  function bar() {
    let now = 1000;
    const g = Object.create(Game.prototype) as Game;
    Object.assign(g, {
      panel: null,
      panelBefore: null,
      presses: new Presses(() => now),
      setHint: () => undefined,
      oneSheet: () => undefined,
      drawNow: () => undefined,
    });
    /** Pressed `after` ms from the last press, and heard of `late` ms after that. */
    let made = now;
    const press = (p: Game['panel'], after: number, late = 0) => {
      made += after;
      g.presses.press({ clientX: 700, clientY: 20, timeStamp: made, pointerType: 'mouse' }, true);
      now = made + late;
      g.openPanel(p);
      return g.panel;
    };
    return { press };
  }

  it.each([0, 1000, 4000])('stays open, heard of %i ms late', (late) => {
    const { press } = bar();
    expect(press('budget', 1000, late)).toBe('budget');
    expect(press('budget', 200, late)).toBe('budget');
    // Pressed again a moment later, that is meant.
    expect(press('budget', 1000, late)).toBe(null);
  });

  it('nor does its second press bring back what the first put away', () => {
    const { press } = bar();
    press('budget', 1000);
    expect(press('budget', 1000)).toBe(null);
    expect(press('budget', 200)).toBe(null);
    expect(press('budget', 1000)).toBe('budget');
    // From one panel straight to another is never held up.
    expect(press('history', 1000)).toBe('history');
  });
});
