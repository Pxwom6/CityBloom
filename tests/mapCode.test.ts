import { h, render, type ComponentType } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goTo } from '../src/client/goTo';
import type { MapSource } from '../src/client/mapModel';
import type { Game } from '../src/game';
import { GameContext } from '../src/ui/hooks';
import { MapsScreen } from '../src/ui/Maps';
import { NewGame } from '../src/ui/menus/NewCity';
import { miniPage, type MiniNode } from './miniPage';

/** The land on the table (its model is drawn with three.js, which has no place here). */
const table = vi.hoisted(() => ({ key: '' }));
vi.mock('../src/ui/menus/MapStage', () => ({
  MapStage: (p: { src: MapSource }) => {
    table.key = p.src.key;
    return null;
  },
  MapFactsRow: () => null,
  mapPicture: () => null,
}));
vi.mock('../src/ui/menus/notices', () => ({ useNoticesClear: () => undefined }));
vi.mock('../src/client/goTo', () => ({ goTo: vi.fn() }));

describe('the map code on the screens that start on a map', () => {
  let page: MiniNode;
  beforeEach(() => {
    vi.useFakeTimers();
    page = miniPage();
    vi.stubGlobal('window', { addEventListener: () => undefined, removeEventListener: () => undefined });
    vi.stubGlobal('location', { pathname: '/' });
    vi.mocked(goTo).mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const screens: [string, ComponentType, string, string][] = [
    ['New city', NewGame, 'new-seed', 'new-start'],
    ['The map editor', MapsScreen, 'maps-seed', 'maps-new'],
  ];
  it.each(screens)(
    '%s starts on the land it shows, the code box emptied or not',
    async (_, part, box, go) => {
      const game = {
        settings: { disasters: true, elections: true, quality: 'low' },
        updateSettings: () => undefined,
      } as unknown as Game;
      render(h(GameContext.Provider, { value: game }, h(part, null)), page as never);
      for (const typed of ['ashton', '', '   ']) {
        page.find(box)!.enter(typed);
        await Promise.resolve();
        page.find(go)!.click();
        const to = new URLSearchParams(vi.mocked(goTo).mock.lastCall![0].split('?')[1]);
        expect(`${to.get('preset')}:${to.get('seed')}`, `“${typed}” in the box`).toBe(table.key);
      }
    },
  );
});
