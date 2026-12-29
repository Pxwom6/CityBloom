import { beforeEach, expect, it, vi } from 'vitest';
import { HighClient } from '../src/client/high';
import type { Game } from '../src/game';
import { HIGH_PART } from '../src/render/highShow';

/**
 * A step of the High Street has just been paid for (docs/plans/high-street.md): whoever paid sees it come up, from near by
 * and with no card over it, and has something to show.
 */

function page(over: object = {}) {
  const on: (() => void)[] = [];
  const stats = { highStreet: 1 as number | null, tick: 0, population: 4000 };
  const curve = { length: 120, pointAt: () => ({ x: 200, z: 300 }), tangentAt: () => ({ x: 1, z: 0 }) };
  const goal = { x: 900, z: 900, distance: 700, yaw: 0.5, tilt: 0.2 };
  const nothing = { query: () => [] };
  const game = {
    mode: 'play',
    readOnly: false,
    lessMotion: false,
    street: null,
    selected: { kind: 'road', id: 9 } as object | null,
    world: {
      on: (_: string, f: () => void) => on.push(f),
      stats,
      netState: { segments: new Map([[9, { id: 9, high: 2, name: 'Elm Street' }]]) },
      net: { curve: () => curve },
      ...{ bldHash: nothing, civHash: nothing },
    },
    renderer: {
      high: { pays: null, onPop: null, onUp: null, effects: null } as Record<string, unknown>,
      controller: { goal, pitchFor: () => 0.4, setPose: vi.fn((p: object) => void Object.assign(goal, p)) },
    },
    audio: { play: vi.fn(), playThis: vi.fn() },
    select: vi.fn((s: object | null) => void (game.selected = s)),
    notice: vi.fn(),
    notify: vi.fn(),
    enterPhoto: vi.fn(),
    ...over,
  };
  const high = new HighClient(game as unknown as Game);
  const step = async (n: number) => {
    stats.highStreet = n;
    for (const f of on) f();
    await HIGH_PART.load();
    await Promise.resolve();
    await Promise.resolve();
  };
  const show = game.renderer.high as {
    pays: { step: number; eye: object | null } | null;
    onUp: (() => void) | null;
  };
  return { game, high, step, show };
}
let p: ReturnType<typeof page>;
beforeEach(async () => {
  p = page();
  await p.step(1);
});

it('for whoever paid: the card folds away, the view goes down there, and once all of it is up there is a picture to be had', async () => {
  const { game, high, step, show } = p;
  high.paying(2);
  await step(2);
  // (Asked for before the next picture is drawn: it would all be there for a moment otherwise.)
  expect(show.pays).toMatchObject({ step: 2, eye: { x: expect.any(Number), z: expect.any(Number) } });
  expect(game.selected).toBeNull();
  const pose = game.renderer.controller.setPose.mock.calls[0]![0] as { distance: number };
  expect(pose).toMatchObject({ x: 200, z: 300 });
  expect(pose.distance).toBeLessThan(151);
  // The notice is in the list, and not over the picture as well.
  expect(game.notice.mock.calls.map((c) => c.at(-1))).toEqual([false]);
  expect(high.moment).toBeNull();
  // (No tip and no news over it, from now until it has been looked at.)
  expect(high.showing).toBe(true);
  show.pays = null;
  show.onUp!();
  expect(high.moment).toEqual({ step: 2, name: 'Elm Street' });
  expect(high.showing).toBe(true);
  high.seen('picture');
  expect(high.showing).toBe(false);
  expect(high.moment).toBeNull();
  expect(game.enterPhoto).toHaveBeenCalledOnce();
});

it('what comes next is a press away, on the street’s card', async () => {
  const { game, high, step, show } = p;
  high.paying(2);
  await step(2);
  show.onUp!();
  high.seen('card');
  expect(game.selected).toEqual({ kind: 'road', id: 9 });
  expect(high.moment).toBeNull();
});

it('it is away as soon as anything else is touched', async () => {
  const { high, step, show } = p;
  high.paying(2);
  await step(2);
  show.onUp!();
  high.tapped();
  expect(high.moment).toBeNull();
});

it('a friend’s step comes up as well, and is told of, with nobody’s view taken away', async () => {
  const { game, high, step, show } = p;
  await step(2);
  expect(show.pays).toMatchObject({ step: 2, eye: null });
  expect(game.renderer.controller.setPose).not.toHaveBeenCalled();
  expect(game.selected).toEqual({ kind: 'road', id: 9 });
  expect(game.notice.mock.calls[0]!.at(-1)).toBe(true);
  expect(high.moment).toBeNull();
});

it('where no movement is wanted it is there at once, with the same words', async () => {
  p = page({ lessMotion: true });
  await p.step(1);
  p.high.paying(2);
  await p.step(2);
  expect(p.show.pays).toBeNull();
  expect(p.high.moment).toMatchObject({ step: 2 });
});
