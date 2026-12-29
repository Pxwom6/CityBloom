import { expect, it, vi } from 'vitest';
import { HomeClient } from '../src/client/home';
import type { Game } from '../src/game';
import { HOME_PART } from '../src/home/parts';

/** The mayor's bell (docs/plans/mayors-house.md): what is seen of it, by whoever is where. */
function page(at: { screen?: string; street?: object }, online = true) {
  const said: string[] = [];
  const game = {
    world: {
      on: vi.fn(),
      onCivics: vi.fn(),
      civics: new Map([[5, { id: 5, x: 1, z: 2 }]]),
      stats: { tick: 0 },
    },
    renderer: { home: {} },
    dig: {},
    net: {
      session: {
        you: 1,
        players: [
          { id: 1, name: 'Pip', online: true },
          { id: 3, name: 'Mo', online },
        ],
      },
    },
    audio: { play: vi.fn() },
    screen: null,
    street: null,
    toast: (text: string) => said.push(text),
    notice: vi.fn(),
    notify: vi.fn(),
    ...at,
  };
  const home = new HomeClient(game as unknown as Game);
  const ring = async (by: number, first = 0) => {
    home.heard([{ kind: 'homeBell', id: 5, info: { by, first } }]);
    await HOME_PART.load();
    await Promise.resolve();
    return said.splice(0);
  };
  return { home, ring };
}

it('somebody at home reads who is at the door: the card for it is out on the map, behind the room', async () => {
  const inside = page({ screen: 'inside' });
  expect(await inside.ring(3, 1)).toEqual(['Ding-dong! Mo is at the mayor’s door, with a duck.']);
  // (And finds the card there as they come out.)
  expect(inside.home.caller).toMatchObject({ by: 3, name: 'Mo' });
  const map = page({});
  expect(await map.ring(3)).toEqual([]);
  expect(map.home.caller).toMatchObject({ by: 3 });
});

it('whoever rings it from the map reads that it rang; at the gate it says so itself', async () => {
  expect(await page({}).ring(1)).toEqual(['Ding-dong! Everybody here has heard it.']);
  expect(await page({}, false).ring(1)).toEqual(['Nobody is in. You’re out here.']);
  expect(await page({ street: { say: vi.fn() } }).ring(1)).toEqual([]);
});
