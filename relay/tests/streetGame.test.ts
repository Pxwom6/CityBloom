import { describe, expect, it } from 'vitest';
import {
  begun,
  GAME,
  gameAct,
  gameBack,
  gameDue,
  gameLost,
  gameMoved,
  gameTick,
  makeGame,
  player,
  raceTime,
  standings,
  type GameKind,
  type GameRoom,
  type GameSpot,
  type StreetGame,
} from '../streetGame';

/** The rules of the street's games on their own: no room, no page, no clock but the numbers given. */
const T = 1_000_000;
function field(at: Record<number, Partial<GameSpot>> = {}): GameRoom & { at: typeof at } {
  return {
    at,
    spot: (id) => (at[id] ? { x: 0, y: 0, z: 0, drives: false, ...at[id] } : null),
    roll: () => 0,
  };
}
const make = (kind: GameKind, now = T): StreetGame =>
  makeGame(
    1,
    1,
    {
      a: 'make',
      kind,
      at: [0, 0, 0, 0],
      ...(kind === 'race' ? { to: [400, 0] as const, len: 500 } : {}),
    } as never,
    now,
  )!;
const started = (kind: GameKind, ids: number[], room: GameRoom): { g: StreetGame; off: number } => {
  let g = make(kind);
  for (const id of ids) if (id !== 1) g = gameAct(g, id, { a: 'join' }, T + 1000, room)!;
  g = gameAct(g, 1, { a: 'start' }, T + 2000, room)!;
  expect(g.phase).toBe('ready');
  const off = g.until;
  g = gameTick(g, off, room)!;
  expect(g.phase).toBe('go');
  return { g, off };
};

describe('a race', () => {
  it('is asked for, joined, started by whoever asked, and off after 3, 2, 1', () => {
    const f = field();
    let g = make('race');
    g = gameAct(g, 2, { a: 'join' }, T, f)!;
    expect(gameAct(g, 2, { a: 'join' }, T, f)).toBe(g);
    expect(gameAct(g, 2, { a: 'start' }, T, f)).toBe(g);
    g = gameAct(g, 1, { a: 'start' }, T + 5, f)!;
    // Nobody gets in once it is starting, and nothing happens before its time.
    expect(gameAct(g, 3, { a: 'join' }, T + 6, f)).toBe(g);
    expect(gameTick(g, g.until - 1, f)).toBe(g);
    const off = gameTick(g, g.until + 40, f)!;
    // (Off when it was due, however late the room noticed.)
    expect(off).toMatchObject({ phase: 'go', began: g.until, until: g.until + raceTime(500) });
  });

  it('starts by itself with whoever is there when the wait is over', () => {
    const f = field();
    expect(gameTick(make('race'), T + GAME.gather, f)).toMatchObject({ phase: 'ready' });
    // Hide and seek wants two.
    expect(gameTick(make('hide'), T + GAME.gather, f)).toBeNull();
    expect(gameAct(make('hide'), 1, { a: 'start' }, T, f)!.phase).toBe('gather');
  });

  it('goes by each racer’s own watch, and the first one home gives the rest a while', () => {
    const f = field({ 1: { x: 398 }, 2: { x: 395 } });
    const { g: first, off } = started('race', [1, 2, 3], f);
    let g = first;
    // Two is told a moment late (a slow line), and was the quicker.
    g = gameAct(g, 1, { a: 'done', ms: 21_000 }, off + 21_050, f)!;
    expect(g.until).toBe(off + 21_050 + GAME.last);
    g = gameAct(g, 2, { a: 'done', ms: 20_400 }, off + 21_900, f)!;
    expect(standings(g).map((p) => [p.id, p.state, p.ms])).toEqual([
      [2, 'done', 20_400],
      [1, 'done', 21_000],
      [3, 'in', undefined],
    ]);
    g = gameTick(g, g.until, f)!;
    expect(g.phase).toBe('over');
    expect(gameTick(g, g.until, f)).toBeNull();
  });

  it('believes no racer who can’t have done it, and holds a wrong watch to the room’s', () => {
    const f = field({ 1: { x: 398 }, 2: { x: 20 } });
    const { g, off } = started('race', [1, 2], f);
    // Quicker than anything goes; from the wrong end of town; never seen down there at all.
    expect(gameAct(g, 1, { a: 'done', ms: 900 }, off + 900, f)).toBe(g);
    expect(gameAct(g, 2, { a: 'done', ms: 30_000 }, off + 30_000, f)).toBe(g);
    delete f.at[1];
    expect(gameAct(g, 1, { a: 'done', ms: 30_000 }, off + 30_000, f)).toBe(g);
    f.at[1] = { x: 398 };
    // A page that says it took a second has at most the slack a slow line needs.
    const won = gameAct(g, 1, { a: 'done', ms: 1 }, off + 30_000, f)!;
    expect(player(won, 1)!.ms).toBe(30_000 - GAME.watch);
    expect(gameAct(won, 1, { a: 'done', ms: 1 }, off + 31_000, f)).toBe(won);
    // One from somebody who isn't in it is nothing.
    expect(gameAct(g, 9, { a: 'done', ms: 30_000 }, off + 30_000, f)).toBe(g);
  });

  it('is over when everybody left in it is home, and gone when they have all left', () => {
    const f = field({ 1: { x: 400 } });
    const { g, off } = started('race', [1, 2], f);
    const home = gameAct(g, 1, { a: 'done', ms: 25_000 }, off + 25_000, f)!;
    expect(home.phase).toBe('go');
    expect(gameAct(home, 2, { a: 'leave' }, off + 26_000, f)!.phase).toBe('over');
    const alone = gameAct(g, 2, { a: 'leave' }, off + 1000, f)!;
    expect(gameAct(alone, 1, { a: 'leave' }, off + 2000, f)).toBeNull();
    // Whoever asked for it left while it gathered: the next one starts it.
    const two = gameAct(gameAct(make('race'), 2, { a: 'join' }, T, f)!, 1, { a: 'leave' }, T, f)!;
    expect(two.by).toBe(2);
  });

  it('that goes nowhere can’t be asked for', () => {
    const at: [number, number, number, number] = [0, 0, 0, 0];
    expect(makeGame(1, 1, { a: 'make', kind: 'race', at }, T)).toBeNull();
    expect(makeGame(1, 1, { a: 'make', kind: 'race', at, to: [5, 5], len: 500 }, T)).toBeNull();
    // Shorter by road than in a straight line: it isn't.
    expect(makeGame(1, 1, { a: 'make', kind: 'race', at, to: [300, 400], len: 100 }, T)!.len).toBe(500);
  });
});

describe('hide and seek', () => {
  it('one counts, the others are found when they are near, and help to look', () => {
    const f = field({ 1: {}, 2: { x: 40 }, 3: { x: 80 }, 4: { x: 82 } });
    const { g: first, off } = started('hide', [1, 2, 3, 4], f);
    let g = first;
    expect(g.seeker).toBe(1);
    expect(off - T - 2000).toBe(GAME.count);
    f.at[1] = { x: 36 };
    expect(gameMoved(g, 1, off + 5000, f)).toBe(g);
    // Near, but on the bridge overhead; and at the wheel, which doesn't count either.
    f.at[1] = { x: 39, y: 6 };
    expect(gameMoved(g, 1, off + 5000, f)).toBe(g);
    f.at[1] = { x: 39, drives: true };
    expect(gameMoved(g, 1, off + 5000, f)).toBe(g);
    f.at[1] = { x: 39 };
    g = gameMoved(g, 1, off + 6000, f)!;
    expect(player(g, 2)).toMatchObject({ state: 'found', ms: 6000, by: 1 });
    // The one found helps, after a moment.
    f.at[2] = { x: 79 };
    expect(gameMoved(g, 2, off + 7000, f)).toBe(g);
    g = gameMoved(g, 2, off + 6000 + GAME.help, f)!;
    expect(player(g, 3)).toMatchObject({ state: 'found', by: 2 });
    expect(player(g, 4)!.state).toBe('in');
    // Time is up: the one never found is first, then the last one found, and whoever counted comes last.
    g = gameTick(g, g.until, f)!;
    expect(g.phase).toBe('over');
    expect(standings(g).map((p) => p.id)).toEqual([4, 3, 2, 1]);
    // Again: the first one found counts, and the rest are in it.
    const again = gameAct(g, 4, { a: 'again' }, g.until - 1000, f)!;
    expect(again).toMatchObject({ phase: 'gather', by: 4, seeker: 2, id: 2 });
    expect(gameAct(again, 4, { a: 'start' }, g.until, f)).toMatchObject({ phase: 'ready', seeker: 2 });
  });

  it('is over when the last is found, or the one who looks goes home with nobody to help', () => {
    const f = field({ 1: {}, 2: { x: 40 }, 3: { x: 80 } });
    const { g, off } = started('hide', [1, 2, 3], f);
    expect(gameAct(g, 1, { a: 'leave' }, off + 1000, f)!.phase).toBe('over');
    f.at[1] = { x: 40 };
    const one = gameMoved(g, 1, off + 1000, f)!;
    expect(gameAct(one, 1, { a: 'leave' }, off + 1100, f)!.phase).toBe('go');
    f.at[1] = { x: 80 };
    expect(gameMoved(one, 1, off + 1200, f)!.phase).toBe('over');
    // The one who counts leaves while counting: there is no game.
    const counting = gameAct(gameAct(make('hide'), 2, { a: 'join' }, T, f)!, 1, { a: 'start' }, T, f)!;
    expect(gameAct(counting, 1, { a: 'leave' }, T + 1, f)).toBeNull();
  });

  it('too far off for too long is found; coming back in time is not', () => {
    const f = field({ 1: {}, 2: { x: GAME.area + 5 }, 3: { x: 50 } });
    const { g, off } = started('hide', [1, 2, 3], f);
    const far = gameMoved(g, 2, off + 100, f)!;
    expect(gameDue(far)).toBe(off + 100 + GAME.astray);
    f.at[2] = { x: 100 };
    expect(player(gameMoved(far, 2, off + 3000, f), 2)).toEqual({ id: 2, state: 'in' });
    expect(player(gameTick(far, off + 100 + GAME.astray, f), 2)).toMatchObject({ state: 'found', by: 0 });
  });
});

describe('a line that drops', () => {
  it('is waited for, then left out', () => {
    const f = field({ 1: {}, 2: {} });
    const { g, off } = started('race', [1, 2], f);
    const lost = gameLost(g, 2, off + 1000);
    expect(gameLost(lost, 2, off + 2000)).toBe(lost);
    expect(gameTick(lost, off + 1000 + GAME.grace - 1, f)).toBe(lost);
    expect(gameBack(lost, 2)).toEqual(g);
    expect(player(gameTick(lost, off + 1000 + GAME.grace, f), 2)).toBeUndefined();
    // The last one's too: the game is gone with them.
    expect(gameTick(gameLost(lost, 1, off + 1000), off + 60_000, f)).toBeNull();
  });
});

it('is off by the clock: a page that hears nothing begins when the room does, and as it does', () => {
  for (const kind of ['race', 'hide'] as const) {
    const room = field({ 1: {}, 2: {} });
    let g = gameAct(make(kind), 2, { a: 'join' }, T + 1000, room)!;
    g = gameAct(g, 1, { a: 'start' }, T + 2000, room)!;
    expect(begun(g, g.until - 1)).toBe(g);
    // (Its own word comes seconds later, and changes nothing.)
    const page = begun(g, g.until + 40);
    expect(page).toEqual(gameTick(g, g.until, room));
    expect(begun(page, g.until + 9000)).toBe(page);
  }
});

it('comes out the same whoever works it out: the same words in, the same game out', () => {
  const play = () => {
    const f = field({ 1: {}, 2: { x: 30 }, 3: { x: 60 } });
    const { g: first, off } = started('hide', [1, 2, 3], f);
    let g = first;
    for (let k = 1; k < 200; k++) {
      f.at[1] = { x: k * 0.4 };
      g = gameMoved(g, 1, off + k * 200, f) ?? g;
    }
    return JSON.stringify(g);
  };
  expect(play()).toBe(play());
});
