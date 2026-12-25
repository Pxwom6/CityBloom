import { h, render } from 'preact';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game';
import { PresenceLayer } from '../src/render/presence';
import { GameRenderer } from '../src/render/renderer';
import { PhotoMode } from '../src/ui/PhotoMode';
import { GameContext } from '../src/ui/hooks';
import { miniPage } from './miniPage';

interface Tag {
  style: Record<string, string> & { setProperty: () => void };
  children: Tag[];
  textContent?: string;
}
const tag = (): Tag => ({
  style: { setProperty: () => undefined } as unknown as Tag['style'],
  children: [],
  ...{
    appendChild(this: Tag, t: Tag) {
      this.children.push(t);
    },
    insertBefore(this: Tag, t: Tag) {
      this.children.push(t);
    },
    remove: () => undefined,
  },
});

/** A photo taken in a shared city is of the city: a mate's cursor and the road in their hand used to be in it. */
describe('photo mode in a shared city', () => {
  beforeAll(() => vi.stubGlobal('document', { createElement: tag }));
  afterAll(() => vi.unstubAllGlobals());

  it('puts the mates’ cursors, names and outlines out of sight, and back after', () => {
    const page = tag();
    const presence = new PresenceLayer(() => 0, { parentElement: page } as unknown as HTMLCanvasElement);
    const part = () => ({ visible: true });
    const r = Object.create(GameRenderer.prototype) as GameRenderer;
    Object.assign(r, {
      photo: null,
      hidden: [],
      icons: { points: part() },
      ghost: { group: part() },
      routeTint: { group: part() },
      coverageMap: { group: part() },
      zones: { group: part() },
      life: { festivals: { signs: [] }, water: { marks: [] } },
      controller: {},
      camera: {},
      lens: { dispose: () => undefined },
      presence,
    });
    const names = page.children[0]!;
    r.setPhoto({} as never);
    // One who joins in, or asks for a look, meanwhile is no more in it than the others.
    presence.ping([5, 5], '#f80', 'Sam', 0);
    expect(presence.group.visible).toBe(false);
    expect(names.style.display).toBe('none');
    r.setPhoto(null);
    expect(presence.group.visible).toBe(true);
    expect(names.style.display).toBe('');
  });
});

describe('the photo panel in a shared city', () => {
  afterAll(() => vi.unstubAllGlobals());

  it('offers to stop the city only where the player can: a room’s runs at the room’s speed', () => {
    const drawn = (net: object | null) => {
      const page = miniPage();
      vi.stubGlobal('window', { devicePixelRatio: 1, innerWidth: 900, innerHeight: 600 });
      vi.stubGlobal('requestAnimationFrame', () => 0);
      const game = {
        net,
        photo: { panel: true, hour: null, season: null, weather: null, fov: 40, scale: 1, running: true },
        world: { displayTick: 0, stats: {} },
        renderer: { canvas: { clientWidth: 900, clientHeight: 600 } },
        subscribe: () => () => undefined,
      };
      render(h(GameContext.Provider, { value: game as unknown as Game }, h(PhotoMode, null)), page as never);
      const shown = ['photo-running', 'photo-zones'].map((id) => !!page.find(id));
      render(null, page as never);
      return shown;
    };
    expect(drawn(null)).toEqual([true, true]);
    expect(drawn({})).toEqual([false, true]);
  });
});
