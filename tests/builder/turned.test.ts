import { beforeEach, expect, it, vi } from 'vitest';
import { STARTS } from '../../src/builder/starts';
import { MyBuildings } from '../../src/client/myBuildings';
import { Works } from '../../src/client/works';
import type { Game } from '../../src/game';
import type { BuilderView } from '../../src/render/builderView';
import { Studio } from '../../src/ui/builder/studio';
import { pageHere } from './pageHere';

pageHere();
beforeEach(() => void vi.stubGlobal('window', globalThis));

it('a phone turned with a building on its plot shows the whole of it again', () => {
  const game = { works: new Works(), buildings: new MyBuildings(), looksInCity: () => [] } as unknown as Game;
  const studio = new Studio(game);
  const frame = vi.fn();
  studio.view = { frame, resize: () => {}, show: () => {} } as unknown as BuilderView;
  studio.begin(STARTS.find((s) => s.id === 'cafe')!.recipe, 'Cafe', null);
  const free = { x: 0, y: 60, w: 400, h: 300 };
  studio.place(874, 402, free);
  expect(frame).toHaveBeenCalledTimes(1);
  // The tray pulled up, or Safari's bars sliding away: the view the player chose is theirs.
  studio.place(874, 402, { ...free, h: 200 });
  studio.place(874, 380, free);
  expect(frame).toHaveBeenCalledTimes(1);
  // Upright, what filled the low screen is wider than the narrow one.
  studio.place(402, 874, free);
  expect(frame).toHaveBeenCalledTimes(2);
  expect(frame.mock.calls[1]![0]).toBe(studio.session!.recipe.pieces);
});
