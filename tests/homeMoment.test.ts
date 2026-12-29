import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HomeClient } from '../src/client/home';
import type { Game } from '../src/game';
import { HOME_PART } from '../src/home/parts';
import { covers } from '../src/late/home';

/**
 * Something has just been paid for at the mayor's house (docs/plans/mayors-house.md): it is seen. On a phone the house's
 * card lay over the house, upright all of it and sideways with the rail and a tip the rest.
 */

const nothing = { query: () => [] };
function page(phone: boolean) {
  const ui = phone ? { dataset: { phone: '' } } : { dataset: {} };
  vi.stubGlobal('document', { getElementById: () => ui });
  vi.stubGlobal('innerWidth', phone ? 402 : 1400);
  vi.stubGlobal('innerHeight', phone ? 874 : 900);
  const house = { id: 5, def: 'mayorhouse', x: 100, y: 2, z: 200, angle: 0, side: 1 };
  const did: string[] = [];
  const slide = vi.fn();
  const goal = { x: 0, z: 0, distance: 900, yaw: 0.5, tilt: 0.2 };
  const game = {
    world: {
      ...{ on: vi.fn(), onCivics: vi.fn(), stats: { tick: 0 }, bldHash: nothing, civHash: nothing },
      ...{ buildings: new Map(), civics: new Map([[5, { ...house, home: { did, straight: 0 } }]]) },
    },
    renderer: { home: { effects: { slide } }, controller: { goal, setPose: vi.fn() } },
    dig: {},
    mates: {},
    lessMotion: false,
    selected: { kind: 'civic', id: 5 } as object | null,
    select: vi.fn((s: object | null) => void (game.selected = s)),
    audio: { play: vi.fn() },
    notice: vi.fn(),
    notify: vi.fn(),
    enterPhoto: vi.fn(),
  };
  const home = new HomeClient(game as unknown as Game);
  const comes = async (work: string, times = 0) => {
    if (work !== 'straight') did.push(work);
    home.heard([{ kind: 'homeDone', id: 5, info: { work, times } }] as never);
    await HOME_PART.load();
    await Promise.resolve();
    await Promise.resolve();
  };
  return { game, home, comes, slide };
}
beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('on a phone its card folds away, the house is looked at, and somebody tries the slide', async () => {
  const { game, home, comes, slide } = page(true);
  home.paying('slide');
  await comes('slide');
  expect(game.selected).toBeNull();
  expect(home.moment).toMatch(/slide is up/);
  const pose = game.renderer.controller.setPose.mock.calls[0]![0] as { distance: number };
  expect(pose.distance).toBeLessThan(70);
  vi.runAllTimers();
  expect(slide).toHaveBeenCalledOnce();
  // On to a picture of it, or to what else there is.
  home.looked('card');
  expect(game.selected).toEqual({ kind: 'civic', id: 5 });
  expect(home.moment).toBeNull();
  home.paying('straight');
  await comes('straight', 1);
  expect(home.moment).toMatch(/leans the other way/);
  home.looked('picture');
  expect(game.enterPhoto).toHaveBeenCalledOnce();
  vi.runAllTimers();
  expect(slide).toHaveBeenCalledOnce();
});

it('on a larger screen its card stays open beside it', async () => {
  const { game, home, comes } = page(false);
  home.paying('pond');
  await comes('pond');
  expect(game.selected).toEqual({ kind: 'civic', id: 5 });
  expect(home.moment).toBeNull();
  expect(game.renderer.controller.setPose).toHaveBeenCalledOnce();
});

it('what a friend pays for takes nobody’s view away', async () => {
  const { game, home, comes, slide } = page(true);
  await comes('slide');
  vi.runAllTimers();
  expect(game.renderer.controller.setPose).not.toHaveBeenCalled();
  expect(game.selected).toEqual({ kind: 'civic', id: 5 });
  expect(home.moment).toBeNull();
  expect(slide).not.toHaveBeenCalled();
  expect(game.notice).toHaveBeenCalledOnce();
});

it('there is always room left for it between what covers the picture', () => {
  for (const [w, h, phone] of [
    [874, 402, true],
    [402, 874, true],
    [667, 375, true],
    [1280, 800, false],
  ] as const)
    for (const open of [false, true]) {
      const c = covers(w, h, phone, open);
      expect(1 - c.left - c.right).toBeGreaterThan(0.2);
      expect(1 - c.top - c.foot).toBeGreaterThan(0.2);
    }
});
