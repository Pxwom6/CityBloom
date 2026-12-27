import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAME } from '../relay/streetGame';
import { Company } from '../src/inside/company';
import { gather } from '../src/inside/gather';
import { pretend } from '../src/inside/pretend';
import { openSite } from '../src/inside/site';
import { PLAIN } from '../src/look/look';
import { HERE, Playground, type Player } from './gamePages';

/**
 * The games in the street, on pages of their own with lines that drop, are slow, or belong to somebody who is on a ride just then
 * (docs/plans/street-mates.md): what the room says of a game is one thing, and what a page does with its player another.
 */

// (What is behind which door is made with the game; nobody here goes in anywhere.)
vi.mock('virtual:citybloom-doors', () => ({ NAMES: {} }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A shop to be in. */
const recipes = gather(
  import.meta.glob<Record<string, unknown>>('../src/models/recipes/inside/*/*.ts', { eager: true }),
);
const someRoom = () =>
  openSite(
    pretend({ design: 'C001', seed: 3, when: { hour: 11, season: 'summer', weather: 'clear' } }),
    recipes.get('C001') ?? null,
  );

/** So many of them have said yes to a game that the first of them asked for, and it has begun. */
function begun(kind: 'hide' | 'race', count = 2, before?: (all: Player[]) => void, all = true) {
  const town = new Playground(count);
  const [ada, ...rest] = town.players as [Player, ...Player[]];
  ada.does((m) => expect(m.ask(kind)).toBeNull());
  expect(town.run(2, () => town.players.every((p) => p.mates.game?.phase === 'gather'))).toBe(true);
  for (const p of rest) p.does((m) => m.act('join'));
  expect(town.run(2, () => ada.mates.game?.players.length === count)).toBe(true);
  before?.(town.players);
  ada.does((m) => m.act('start'));
  expect(town.run(2, () => (all ? town.players : [ada]).every((p) => p.mates.game?.phase === 'ready'))).toBe(
    true,
  );
  town.run(0.5);
  return { town, ada, rest: rest as [Player, ...Player[]] };
}

describe('a line that drops for a moment', () => {
  it('while they are in somewhere by themselves leaves them in there for the others, and dressed', () => {
    const town = new Playground(2);
    const [ada, sam] = town.players as [Player, Player];
    sam.self.look = { ...PLAIN, hat: 3 };
    sam.indoors = true;
    const company = new Company(
      [0, 7, 0],
      someRoom(),
      { toy: () => undefined, heard: () => undefined },
      true,
    );
    sam.does((m) => m.indoors(company, { x: HERE.x, y: 0, z: HERE.z, heading: 0 }));
    const me = { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' as const };
    const run = (seconds: number) =>
      town.run(seconds, () => (sam.does(() => company.frame(town.t, 1 / 60, me)), false));
    const seen = () => {
      const f = ada.mates.friends.get(2);
      return f && [f.said?.m.r?.[1], f.look.hat];
    };
    run(8);
    expect(seen()).toEqual([7, 3]);
    town.cuts(sam);
    run(1);
    expect(seen()).toBeUndefined();
    town.joins(sam);
    run(1);
    expect(seen()).toEqual([7, 3]);
  });

  it('while they hide leaves them where they hid', () => {
    const { town, rest: [sam] } = begun('hide'); // prettier-ignore
    expect(sam.mates.game!.seeker).toBe(1);
    town.run(6);
    sam.goes(HERE.x + 70, HERE.z);
    town.run(4);
    const puts = sam.puts.length;
    town.cuts(sam);
    town.run(2);
    town.joins(sam);
    expect(town.run(2, () => sam.mates.game?.phase === 'ready')).toBe(true);
    town.run(1);
    expect([sam.far > 60, sam.puts.length]).toEqual([true, puts]);
    // And it goes on for them as for the others.
    expect(town.run(20, () => sam.mates.game?.phase === 'go')).toBe(true);
    expect(sam.mates.me?.state).toBe('in');
  });

  it('in the middle of a race doesn’t begin it anew for them, and costs them no time at the finish', () => {
    const { town, ada, rest: [sam] } = begun('race'); // prettier-ignore
    expect(town.run(8, () => sam.mates.game?.phase === 'go')).toBe(true);
    town.run(20);
    const said = [...sam.said];
    const puts = sam.puts.length;
    town.cuts(sam);
    town.run(1.5);
    town.joins(sam);
    expect(town.run(2, () => sam.mates.game?.phase === 'go')).toBe(true);
    town.run(1);
    expect([sam.said, sam.puts.length]).toEqual([said, puts]);
    // They come home, and the line is gone at that very moment.
    town.run(20);
    const [x, z] = sam.mates.game!.to!;
    sam.goes(x, z);
    const { began } = sam.mates.game!;
    const at = town.t + 1.7e12 - began;
    town.run(0.03);
    town.cuts(sam);
    town.run(1.5);
    town.joins(sam);
    expect(town.run(5, () => ada.mates.game!.players[1]!.state === 'done')).toBe(true);
    expect(Math.abs(ada.mates.game!.players[1]!.ms! - at)).toBeLessThan(200);
  });

  it('and doesn’t come back ends the game on their page when the room has stopped waiting', () => {
    const { town, rest: [sam] } = begun('hide'); // prettier-ignore
    town.cuts(sam);
    town.run(GAME.grace / 1000 - 1);
    expect(sam.mates.me).toBeTruthy();
    town.run(2);
    expect(sam.mates.game).toBeNull();
  });

  it('as it begins puts them in their place once they are back', () => {
    const { town, rest: [sam] } = begun('race', 2, ([, s]) => { // prettier-ignore
      s!.town.cuts(s!);
      s!.town.run(0.2);
    }, false); // prettier-ignore
    expect(sam.puts.length).toBe(0);
    town.joins(sam);
    expect(town.run(8, () => sam.mates.game?.phase === 'go')).toBe(true);
    expect(sam.puts.length).toBeGreaterThan(0);
  });
});

describe('a game that begins', () => {
  for (const kind of ['race', 'hide'] as const)
    it(`takes whoever said yes off the ride they are on meanwhile (${kind})`, () => {
      const { town, rest: [sam] } = begun(kind, 2, ([, s]) => void (s!.riding = true)); // prettier-ignore
      town.run(1);
      expect(sam.riding).toBe(false);
      expect(!!sam.self.car).toBe(kind === 'race');
    });

  it('has everybody on the grid, at the wheel, though the word of it comes to one of them seconds late', () => {
    const { sam } = begunLate();
    expect(sam.mates.game?.phase).toBe('go');
    expect([sam.puts.length, !!sam.self.car]).toEqual([1, true]);
    expect(sam.far).toBeLessThan(30);
    expect(sam.said).toEqual(['Go!']);
  });
});

/** The second of them hears of the beginning when it is over: their phone slept, or their line stood still. */
function begunLate() {
  const town = new Playground(2);
  const [ada, sam] = town.players as [Player, Player];
  ada.does((m) => expect(m.ask('race')).toBeNull());
  town.run(1);
  sam.does((m) => m.act('join'));
  town.run(1);
  sam.goes(HERE.x + 400, HERE.z);
  town.run(1);
  sam.lag = GAME.ready + 2000;
  ada.does((m) => m.act('start'));
  expect(town.run(40, () => sam.mates.game?.phase === 'go')).toBe(true);
  sam.lag = 40;
  town.run(0.5);
  return { town, sam };
}

describe('four of them, at random', () => {
  it('whoever presses, leaves, sleeps or loses the line: one game in the end, the same on every page and in the room', () => {
    const wrong: string[] = [];
    const seen = { made: 0, on: 0, over: 0, races: 0 };
    for (let seed = 0; seed < 14; seed++) {
      let n = seed * 7919 + 17;
      const roll = () => (n = (Math.imul(n, 1103515245) + 12345) >>> 0) / 2 ** 32;
      const town = new Playground(4);
      const one = () => town.players[Math.floor(roll() * 4)]!;
      const ids = new Set<number>();
      for (let k = 0; k < 120; k++) {
        const p = one();
        const what = roll();
        p.lag = 20 + roll() * 200;
        if (!p.online) town.joins(p);
        else if (what < 0.06) town.cuts(p);
        else if (what < 0.12) p.hides(!p.hidden);
        else if (what < 0.18) p.riding = true;
        else if (what < 0.24) p.does((m) => m.act('leave'));
        else if (what < 0.36) p.goes(HERE.x + roll() * 160 - 80, HERE.z);
        else {
          // Two of them press at the same moment.
          for (const q of [p, one()])
            q.does((m) => {
              const { game } = m;
              if (!game) void m.ask(roll() < 0.6 ? 'hide' : 'race');
              else if (game.phase === 'over') m.act('again');
              else if (game.phase === 'gather') m.act(game.by === q.id && roll() < 0.6 ? 'start' : 'join');
              else if (game.to && roll() < 0.5) q.goes(game.to[0], game.to[1]);
            });
        }
        town.run(roll() * 5);
        const g = town.desk.game;
        if (g) ids.add(g.id);
        if (g?.phase === 'go') seen.on++;
        if (g?.phase === 'over') seen.over++;
        if (g?.kind === 'race' && g.phase === 'go') seen.races++;
      }
      seen.made += ids.size;
      for (const p of town.players) {
        if (p.hidden) p.hides(false);
        if (!p.online) town.joins(p);
        p.lag = 40;
      }
      // (Longer than a word that was still on its way, and not so long that a page has given anything up.)
      town.run(2);
      const is = (
        g: { id: number; phase: string; players: readonly { id: number; state: string }[] } | null,
      ) => (g ? `${g.id} ${g.phase} ${g.players.map((o) => `${o.id}${o.state}`).join()}` : 'none');
      const room = is(town.desk.game);
      const pages = town.players.map((p) => is(p.mates.game));
      if (pages.some((q) => q !== room)) wrong.push(`${seed}: ${room} / ${pages.join(' / ')}`);
    }
    expect(wrong).toEqual([]);
    // (It has all been there.)
    for (const [what, many] of Object.entries(seen)) expect(many, what).toBeGreaterThan(6);
  });
});
