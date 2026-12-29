import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../relay/region';
import { defaultMatch } from '../src/data/match';
import { loopbackPair, type Link } from '../src/net/link';
import { attach, type Hub } from '../src/net/p2p';
import type { Game as GameClass } from '../src/game';
import type { Command, CommandResult } from '../src/sim/commands';
import { ClientWorld } from '../src/client/world';
import { giftWords } from '../src/client/regionWords';
import { Glide } from '../src/render/glide';
import { Sim } from '../src/sim/sim';

/**
 * The game's part in regions and rooms (December 2026), on a page with no picture: leaving a region
 * stays left, a match city never carries one in its saves, and a city is shared at the speed it was at.
 */
let Game: typeof GameClass;
let kept: Map<string, string>;
beforeEach(async () => {
  kept = new Map();
  const storage = {
    get length() {
      return kept.size;
    },
    key: (i: number) => [...kept.keys()][i] ?? null,
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  };
  vi.stubGlobal('localStorage', storage);
  ({ Game } = await import('../src/game'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const NONE = { power: 0, water: 0, garbage: 0 };
const REPORT = {
  population: 1,
  kind: 'suburb',
  workers: 0,
  jobs: 0,
  shoppers: 0,
  offers: { buy: NONE, sell: NONE },
  deals: [],
  projectBuilt: false,
};
const sink = { attach: () => undefined, detach: () => undefined };

/** A game with a city on it, as far as rooms and regions go. */
function game(match: { active: boolean } = { active: false }) {
  const commands: Command[] = [];
  const toasts: string[] = [];
  const g = Object.create(Game.prototype) as GameClass;
  const command = (cmd: Command): Promise<CommandResult> => {
    commands.push(cmd);
    return Promise.resolve({ ok: true, cost: 0 });
  };
  Object.assign(g, {
    readOnly: false,
    net: null,
    region: null,
    regionCode: null,
    regionKey: null,
    regionHost: null,
    regionHub: null,
    boundRegion: null,
    speed: 1,
    speedBeforeMenu: null,
    live: sink,
    friends: sink,
    atomRegion: sink,
    replays: sink,
    mates: { use: () => undefined },
    match: { ...sink, ...match, kind: 'online', invite: '', closed: () => false },
    pageAway: { wait: () => undefined },
    world: { stats: { cityName: 'Samford', war: null } },
    client: { command },
    dispatch: command,
    cityPort: () => ({
      command,
      report: () => Promise.resolve(REPORT),
      // (The last report and save take a moment: what the link says last comes after the player has left.)
      save: () => new Promise((r) => setTimeout(() => r({}), 20)),
      cityName: () => 'Samford',
    }),
    repostBattles: () => Promise.resolve(),
    notify: () => undefined,
    toast: (t: string) => toasts.push(t),
  });
  return { g, commands, toasts };
}

/** A region (or a match's) online, joined as `joinRegion` does. */
function region(match = false) {
  const room = new RegionRoom('7REGNS', 'online', new MemoryRegionStore(), { now: () => Date.now() });
  const connect = (): Promise<Link> => {
    const [mine, theirs] = loopbackPair();
    attach(room as Hub<RegionConn>, theirs);
    return Promise.resolve(mine);
  };
  const create = { name: 'Vale', ...(match ? { match: defaultMatch('mabc12') } : {}) };
  type Attach = (code: string, key: null, connect: () => Promise<Link>, extra: object) => Promise<void>;
  return {
    room,
    join: (g: GameClass) =>
      (g as unknown as { attachRegion: Attach }).attachRegion('7REGNS', null, connect, { create }),
  };
}

describe('Leave the region', () => {
  it('is for good: the city’s saves name no region, once the link has had its last word too', async () => {
    const { g, commands } = game();
    const r = region();
    await r.join(g);
    expect(g.boundRegion).toEqual({ invite: '7REGNS', slot: 1 });
    expect(kept.get('citybloom.region.7REGNS.1')).toBeTruthy();
    const link = g.region!;
    g.leaveRegion();
    await vi.waitFor(() => expect(link.state).toBe('closed'));
    await new Promise((res) => setTimeout(res, 30));
    expect(g.boundRegion).toBeNull();
    expect(kept.has('citybloom.region.7REGNS.1')).toBe(false);
    // What it gave the great work and never heard about comes home after that last word, not before.
    expect(commands.filter((c) => c.type === 'giftsBack')).toHaveLength(1);
  });

  it('going back to the menu keeps the tie, so the city comes back to its region', async () => {
    const { g } = game();
    await region().join(g);
    const link = g.region!;
    g.region = null;
    await link.leave();
    expect(g.boundRegion).toEqual({ invite: '7REGNS', slot: 1 });
    expect(kept.has('citybloom.region.7REGNS.1')).toBe(true);
  });

  it('a match’s city stands in no region: kept, it doesn’t try to go back to one', async () => {
    const { g } = game({ active: true });
    // (The link says it's a match's by its sink, as the real client attaches one.)
    g.match.attach = (link) => {
      link.match = { view: () => undefined, message: () => false, extend: (x) => x };
    };
    await region(true).join(g);
    expect(g.region!.state).toBe('in');
    expect(g.boundRegion).toBeNull();
    expect([...kept.keys()].filter((k) => k.startsWith('citybloom.region'))).toEqual([]);
    g.region!.forget();
  });

  it('a match’s code in the region box is turned away, and the city isn’t tied to it', async () => {
    const { g } = game();
    const r = region(true);
    await expect(r.join(g)).rejects.toThrow(/That code is a quick match’s/);
    expect(g.boundRegion).toBeNull();
    expect(r.room.record()?.cities ?? []).toHaveLength(0);
  });
});

describe('sharing a city', () => {
  it.each([
    [0, null, 0],
    [3, null, 3],
    // From the pause menu, which stopped it: the speed it goes back to.
    [0, 2, 2],
  ])('speed %i (before the menu: %s) is the room’s: %i', async (speed, before, want) => {
    const { Multiplayer } = await import('../src/net/multiplayer');
    const host = vi.spyOn(Multiplayer, 'host').mockRejectedValue(new Error('stop here'));
    const { g } = game();
    Object.assign(g, { speed, speedBeforeMenu: before });
    expect(await g.hostRoom('online')).toBe(false);
    expect(host.mock.calls[0]!.at(-1)).toBe(want);
  });
});

describe('the card on how rooms work', () => {
  it('is for a player joining a friend’s city, not for whoever opened the room', async () => {
    const { Multiplayer } = await import('../src/net/multiplayer');
    // (The room hasn't answered yet when the page takes it on: the session doesn't know its host.)
    const session = { isHost: false, players: [], start: () => Promise.resolve() };
    const mp = { session, code: '7ROOMS', invite: '7ROOMS' };
    vi.spyOn(Multiplayer, 'host').mockResolvedValue(mp as never);
    vi.stubGlobal('window', { addEventListener: () => undefined });
    const here = () => {
      const { g, toasts } = game();
      Object.assign(g, {
        settings: { roomIntro: false, tips: true },
        roomIntro: false,
        city: { id: 'c-1', opened: '2026-12-27T00:00:00.000Z' },
        roomModels: { attach: () => undefined },
        life: { paper: {} },
        here: {},
      });
      return { g, toasts };
    };
    const host = here();
    expect(await host.g.hostRoom('online'), host.toasts.join()).toBe(true);
    expect(host.g.roomIntro).toBe(false);
    const friend = here();
    friend.g.attachNet(mp as never);
    expect(friend.g.roomIntro).toBe(true);
    // The host again, back after a reload (which joins, as anybody does).
    const back = here();
    back.g.attachNet({ ...mp, session: { ...session, isHost: true } } as never);
    expect(back.g.roomIntro).toBe(false);
  });
});

describe('the speed a friend’s city goes at', () => {
  it('is what the buttons say from the start: a city that stands still is paused for whoever joins it', () => {
    vi.stubGlobal('window', { addEventListener: () => undefined });
    const { g } = game();
    const told: number[] = [];
    Object.assign(g, {
      settings: { roomIntro: true, tips: true },
      roomModels: { attach: () => undefined },
      life: { paper: {} },
    });
    Object.assign(g.client, { setSpeed: (speed: number) => told.push(speed) });
    const session = { isHost: false, players: [], state: 'joining', room: { speed: 0 } };
    g.attachNet({ session, code: '7ROOMS', invite: '7ROOMS' } as never);
    expect(g.speed).toBe(0);
    expect(told).toEqual([0]);
  });
});

describe('what was open for a friend or a room', () => {
  /** A game in a room with one friend, whose page draws frames without a picture. */
  function inRoom() {
    const { g } = game();
    const friend = { id: 2, name: 'Ash', color: 1, online: true, host: false };
    const cam = [100, 200, 300, 0, 0.5];
    const presence = new Map([[2, { at: null, tool: 'select', cam, heard: performance.now() }]]);
    const poses: { x: number }[] = [];
    const lines: unknown[] = [];
    const session = { state: 'playing', you: 1, isHost: false, players: [friend], presence, gone: true };
    Object.assign(g, {
      net: { session, invite: 'A7KQ2M', leave: () => undefined, host: null },
      following: 2,
      theirView: new Glide(650),
      followMoves: 0,
      roomKept: performance.now(),
      here: { at: null, sentAt: Infinity, camAt: 0, last: '' },
      pending: new Map(),
      tools: { activeId: 'select', place: { def: '' } },
      screenFit: { size: { w: 800, h: 600 } },
      renderer: {
        presence: { update: () => undefined },
        controller: { userMoves: 0, setPose: (p: { x: number }) => poses.push(p) },
      },
      life: { stickers: null },
      roomModels: { detach: () => undefined },
      mates: { use: (line: unknown) => lines.push(line) },
      city: { id: 'c', slot: 'auto' },
      panel: 'room',
      panelBefore: null,
      drawNow: () => undefined,
    });
    Object.assign(g.client, { setSpeed: () => undefined });
    const frame = () =>
      (g as unknown as { presenceFrame(now: number): void }).presenceFrame(performance.now());
    return { g, session, friend, presence, poses, lines, frame };
  }

  it('a friend who has left is no longer followed; one whose phone blinked still is', () => {
    const r = inRoom();
    r.frame();
    expect(r.poses).toHaveLength(1);
    r.friend.online = false;
    r.frame();
    expect(r.g.following).toBe(2);
    r.presence.get(2)!.heard -= 31_000;
    r.frame();
    expect(r.g.following).toBe(0);
    expect(r.poses).toHaveLength(2);
    // Off the list altogether.
    const again = inRoom();
    again.session.players.length = 0;
    again.frame();
    expect(again.g.following).toBe(0);
    expect(again.poses).toEqual([]);
  });

  it('the room’s panel closes with the room, and nobody there is followed any more', () => {
    const { g, lines } = inRoom();
    g.leaveRoom(false);
    // (Nor looked for down in the street.)
    expect(lines).toEqual([null]);
    expect(g.panel).toBeNull();
    expect(g.following).toBe(0);
  });
});

describe('a scenario that ends in a shared city', () => {
  it('is stopped by the players who may, and nobody else is told they may not', () => {
    const { g } = game();
    const asked: number[] = [];
    const room = { speed: 1, rules: { perms: { 2: ['money'] }, host: 1, spendLimit: null } };
    const session = { state: 'joining', you: 2, room, setSpeed: (speed: number) => asked.push(speed) };
    Object.assign(g, {
      world: new ClientWorld(Sim.create({ seed: 'over' }).snapshot()),
      net: { session },
      watchingRun: null,
      health: { again: () => undefined },
      dig: { heard: () => {} },
      home: { heard: () => {} },
    });
    const over = () =>
      (g as unknown as { onEvents(list: object[]): void }).onEvents([
        { kind: 'scenarioLost', id: 0, info: { reason: 'time' } },
      ]);
    over();
    expect(g.scenarioEnd).toMatchObject({ won: false, reason: 'time' });
    expect(asked).toEqual([]);
    session.you = 1;
    over();
    expect(asked).toEqual([0]);
  });
});

describe('random disasters in a shared city', () => {
  it('are shown on or off as the city has them, whoever switched them', async () => {
    const sim = Sim.create({ seed: 'storms' });
    const { g } = game();
    const world = { stats: sim.stats() };
    Object.assign(g, { world, chosenDisasters: null, notify: () => undefined });
    expect(g.randomDisasters).toBe(true);
    // A friend switches them off.
    sim.dispatch({ type: 'setDisasters', on: false }, 2);
    world.stats = sim.stats();
    expect(g.randomDisasters).toBe(false);
    // Chosen here it shows at once, and what the room refuses goes back to how the city is.
    g.toast = () => 0;
    g.dispatch = () => Promise.resolve({ ok: false, reason: 'The host decides that' });
    g.setRandomDisasters(true);
    expect(g.randomDisasters).toBe(true);
    await Promise.resolve();
    expect(g.randomDisasters).toBe(false);
  });
});

describe('the words for a gift', () => {
  it('thank for what counted, say what came back, and that one is still on its way', () => {
    const p = 'Sunfield Commons';
    expect(giftWords({ ok: true, cost: 100_000 }, p)).toEqual({
      text: 'You gave $100,000 to Sunfield Commons',
      tone: 'ok',
    });
    expect(giftWords({ ok: true, cost: 25_000, info: { back: 75_000 } }, p).text).toBe(
      'You gave $25,000 to Sunfield Commons: it needed no more, so $75,000 is back',
    );
    expect(giftWords({ ok: true, cost: 0, info: { waiting: 100_000 } }, p)).toMatchObject({
      text: expect.stringMatching(/^Your \$100,000 for Sunfield Commons is on its way/) as string,
      tone: 'info',
    });
    expect(giftWords({ ok: false, reason: 'Not enough money' }, p)).toEqual({
      text: 'Not enough money',
      tone: 'bad',
    });
  });
});
