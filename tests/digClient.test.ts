import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DigClient } from '../src/client/dig';
import { DIG } from '../src/data/dig';
import type { Game } from '../src/game';
import { DIG_PART } from '../src/render/digShow';
import type { DigSpot } from '../src/sim/systems/dig';
import { TICKS_PER_HOUR } from '../src/sim/time';

/** The flag over something under the hill, as a page has it: when it asks where, what it says, and once. */

const A = { x: 100, z: 200, angle: 0, side: 1, cost: 5_600 } as DigSpot;
const B = { x: 400, z: 200, angle: 0, side: 1, cost: 5_100 } as DigSpot;

function page(answers: (DigSpot | null)[]) {
  const on: (() => void)[] = [];
  const world = {
    stats: { tick: 0, peak: DIG.from as number, unlockAll: false, treasury: 9_000 },
    options: {},
    civics: new Map<number, { x: number; z: number; def: string; dig?: object }>(),
    buildings: new Map<number, { x: number; z: number }>(),
    civHash: { queryPoint: (): number[] => [] },
    bldHash: { queryPoint: (): number[] => [] },
    on: (_: string, l: () => void) => on.push(l),
    onCivics: (l: () => void) => on.push(l),
  };
  const query = vi.fn(() => Promise.resolve(answers.length > 1 ? answers.shift()! : answers[0]!));
  const game = {
    world,
    mode: 'play',
    readOnly: false,
    city: { id: 'c1' },
    client: { query },
    renderer: { dig: { flag: null as DigSpot | null } },
    names: { address: () => 'Mill Lane' },
    selected: null as { kind: string; id: number } | null,
    select: vi.fn((s: { kind: string; id: number } | null) => (game.selected = s)),
    notice: vi.fn(),
    notify: vi.fn(),
  };
  const dig = new DigClient(game as unknown as Game);
  /** Some game hours later. */
  const go = async (hours: number) => {
    world.stats.tick += hours * TICKS_PER_HOUR;
    for (const l of on) l();
    for (let k = 0; k < 5; k++) await Promise.resolve();
    await DIG_PART.load();
    for (let k = 0; k < 5; k++) await Promise.resolve();
  };
  return { dig, game, world, query, go };
}

describe('the flag', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => kept.set(k, v),
    });
  });

  it('is asked for once the town is big enough, stands, and is told of once', async () => {
    const { dig, game, world, query, go } = page([A]);
    world.stats.peak = DIG.from - 1;
    await go(1);
    expect(query).not.toHaveBeenCalled();
    world.stats.peak = DIG.from;
    await go(1);
    expect(query).toHaveBeenCalledTimes(1);
    expect(game.renderer.dig.flag).toBe(A);
    expect(dig.any).toBe(true);
    expect(game.notice).toHaveBeenCalledTimes(1);
    expect(game.notice.mock.calls[0]![1]).toContain('Clonk!');
    // Not asked again at every word from the sim, and nothing said while it stands where it stood.
    await go(1);
    await go(1);
    expect(query).toHaveBeenCalledTimes(1);
    await go(4);
    expect(query).toHaveBeenCalledTimes(2);
    expect(game.notice).toHaveBeenCalledTimes(1);
  });

  it('goes somewhere else at once when somebody builds on it, and its card with it', async () => {
    const { dig, game, world, query, go } = page([A, B]);
    await go(1);
    game.selected = { kind: 'dig', id: 0 };
    world.buildings.set(9, { x: A.x + 5, z: A.z });
    world.bldHash.queryPoint = () => [9];
    await go(0);
    expect(query).toHaveBeenCalledTimes(2);
    expect(dig.spot).toBe(B);
    expect(game.selected).toBeNull();
    expect(game.notice.mock.calls.at(-1)![1]).toContain('further than we thought');
  });

  it('is asked for once a day where there is none, and never while there is a pit, a visit or a menu', async () => {
    const { dig, game, world, query, go } = page([null, A]);
    await go(1);
    await go(12);
    expect(query).toHaveBeenCalledTimes(1);
    await go(12);
    expect(query).toHaveBeenCalledTimes(2);
    expect(dig.spot).toBe(A);
    world.civics.set(3, { x: 100, z: 200, def: 'dig', dig: {} });
    await go(30);
    expect(dig.spot).toBeNull();
    expect(dig.pit).toMatchObject({ def: 'dig' });
    expect(game.renderer.dig.flag).toBeNull();
    expect(query).toHaveBeenCalledTimes(2);
    world.civics.clear();
    game.readOnly = true;
    await go(30);
    game.readOnly = false;
    game.mode = 'menu';
    await go(30);
    expect(query).toHaveBeenCalledTimes(2);
  });

  it('is up again at once when the hole is taken back, in a city that stands still, and not told of again', async () => {
    const { dig, game, world, query, go } = page([A]);
    await go(1);
    world.civics.set(3, { x: 100, z: 200, def: 'dig', dig: {} });
    await go(0);
    expect(dig.spot).toBeNull();
    world.civics.clear();
    await go(0);
    expect(dig.spot).toBe(A);
    expect(query).toHaveBeenCalledTimes(2);
    expect(game.notice).toHaveBeenCalledTimes(1);
  });

  it('is not told of again when the same city is opened another day', async () => {
    const first = page([A]);
    await first.go(1);
    const again = page([A]);
    await again.go(1);
    expect(again.dig.spot).toBe(A);
    expect(again.game.notice).not.toHaveBeenCalled();
  });

  it('opens its card for whoever is taken to it, and the pit’s for whoever comes up out of it', async () => {
    const { dig, game, world, go } = page([A]);
    await go(1);
    dig.shown({ x: A.x + 1, z: A.z });
    expect(game.selected).toBeNull();
    dig.shown({ x: A.x, z: A.z });
    expect(game.selected).toEqual({ kind: 'dig', id: 0 });
    world.civics.set(3, { id: 3, x: 100, z: 200, def: 'dig', dig: {} } as never);
    await go(1);
    game.selected = null;
    dig.shown({ x: 100, z: 200 });
    expect(game.selected).toEqual({ kind: 'civic', id: 3 });
    // Up from somewhere else in town: that has nothing to do with it.
    game.selected = null;
    dig.cameUp({ x: 100 + DIG.w, z: 200 });
    expect(game.selected).toBeNull();
    dig.cameUp({ x: 110, z: 190 });
    expect(game.selected).toEqual({ kind: 'civic', id: 3 });
    // (Nor does a hall ask to be dug on with.)
    game.selected = null;
    world.civics.set(3, { id: 3, x: 100, z: 200, def: 'dighall', dig: {} } as never);
    dig.cameUp({ x: 110, z: 190 });
    expect(game.selected).toBeNull();
  });
});
