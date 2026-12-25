import { h, render } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
