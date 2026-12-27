import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { FINDS, type FindId } from '../src/data/dig';
import { DECK_WORDS } from '../src/data/digs/ship';
import { Goings, moves } from '../src/inside/motion';
import { buildRoom } from '../src/inside/recipe';
import room from '../src/models/recipes/inside/town/digship';
import type { Seat } from '../src/render/dig/hole';
import { DEEPEST } from '../src/render/dig/pit';
import { heapAt, homeOf, LAIN, lieAt, PIECES, POPS, type ShipBit } from '../src/render/dig/shipPieces';
import { SHIP_COST, ShipShow } from '../src/render/dig/shipShow';
import { PLANK } from '../src/render/dig/shipThings';
import type { DigEffects } from '../src/render/dig/show';
import { standBy } from '../src/render/dig/where';
import type { CivicData } from '../src/sim/protocol';
import type { Down, Mate } from '../src/street/dig/find';
import { Hauling } from '../src/street/dig/shipHaul';
import { BASKET, PART, ShipPlay, targetOf } from '../src/street/dig/shipPlay';
import type { StreetHost } from '../src/street/parts';
import { Standing, type Place } from '../src/street/place';
import { Walker } from '../src/street/walker';
import { outOfReach } from './inside/upright';

/** The pirate ship under the hill (docs/plans/the-dig.md): her ropes, how she comes up, her deck, her cannon and her hall. */

const AT: Seat = { x: 412, y: 12, z: 233, yaw: 0.7 };
const ALL = (state: number) => (1 << FINDS.ship.pieces[state - 1]!) - 1;

const show = (state: number, free: number) => {
  const s = new ShipShow(state, free, SHIP_COST.phone);
  s.group.position.set(AT.x, AT.y, AT.z);
  s.group.rotation.y = AT.yaw;
  s.group.updateMatrixWorld(true);
  return s;
};
/** Whoever stands on the lot there, and the city as far as the ship asks for it. */
function street(friends: Mate[] = []) {
  const did: number[] = [];
  const said: string[] = [];
  const host = {
    sounds: { play: vi.fn() },
    sound: () => null,
    say: (t: string) => said.push(t),
    self: { heading: 0 },
    game: {
      lessMotion: false,
      drawNow: vi.fn(),
      dispatch: () => Promise.resolve({ ok: true }),
      mates: {
        here: { did: (n: number) => did.push(n), friends: new Map(friends.map((f) => [f.id, spot(f)])) },
      },
    },
  };
  return { host: host as unknown as StreetHost, did, said };
}
/** Where in the city somebody is whose place on the lot is known. */
const spot = (f: Mate & { inside?: boolean }) => {
  const [c, s] = [Math.cos(AT.yaw), Math.sin(AT.yaw)];
  const at = { x: AT.x + f.x * c + f.z * s, y: AT.y + DEEPEST, z: AT.z - f.x * s + f.z * c };
  return { at, inside: !!f.inside };
};

describe('a rope with something at its end', () => {
  function hauling(friends: Mate[] = []) {
    const s = show(3, 0);
    const pit = { id: 7, def: 'dig', x: AT.x, y: AT.y, z: AT.z, angle: -AT.yaw, side: -1, dig: { find: 'ship' as FindId, state: 3, free: 0 } } as unknown as CivicData; // prettier-ignore
    const { host } = street(friends);
    const lens = new Hauling(host, { pit, find: s, at: AT } as unknown as DigEffects, () => null);
    (host as { lens: unknown }).lens = lens;
    lens.aspect = 844 / 390;
    const camera = new PerspectiveCamera(54, 844 / 390, 0.1, 500);
    const run = (secs: number) => {
      for (let k = 0; k < secs * 30; k++) {
        lens.frame(1 / 30);
        const by = standBy(pit);
        camera.position.set(by.x, AT.y + DEEPEST + 1.6, by.z);
        lens.aim(camera, 1 / 30);
        s.update(1 / 30, camera);
      }
    };
    const pull = () => {
      lens.press(0, 0.9);
      for (let y = 0.9; y >= -0.9; y -= 0.1) lens.drag(0, y);
      lens.lift();
    };
    const come = () => (lens as unknown as { come: number }).come;
    run(1.5);
    return { lens, run, pull, come, piece: () => lens.piece };
  }

  it('comes a bit with every pull, and gives some of it back if nobody holds on, but not all', () => {
    const { run, pull, come } = hauling();
    pull();
    const once = come();
    expect(once).toBeGreaterThan(0.3);
    expect(once).toBeLessThan(0.7);
    run(1);
    expect(come()).toBeLessThan(once);
    run(20);
    // (Where a lump of its earth has come off, it stays.)
    expect(come()).toBe(0.34);
  });

  it('comes sooner with a friend on it, wherever they stand by the heap', () => {
    const h = heapAt(3, 0);
    const [alone, both] = [hauling(), hauling([{ id: 4, x: h.x + 2, z: h.z - 2, way: 0 }])];
    alone.pull();
    both.pull();
    expect(both.piece()).toBe(alone.piece());
    expect(both.come()).toBeGreaterThan(alone.come() * 1.5);
    // (Somebody who sits in a car up there by the fence has no hand on it.)
    const sits = hauling([{ id: 4, x: h.x + 2, z: h.z - 2, way: 0, inside: true } as Mate]);
    sits.pull();
    expect(sits.come()).toBeCloseTo(alone.come(), 5);
  });
});

describe('how she comes up', () => {
  it('is one way only: she lies, she shakes, she stands with all her sails, and leans', () => {
    expect(lieAt(-1)).toEqual(LAIN);
    const last = lieAt(POPS);
    for (const k of ['mid', 'top', 'mizzen', 'main', 'course', 'lateen'] as const) {
      expect(LAIN[k], k).toBe(0);
      expect(last[k], k).toBeCloseTo(1);
    }
    expect(last.deck).toBeGreaterThan(LAIN.deck + 1);
    expect(Math.abs(last.heel)).toBeGreaterThan(0.02);
    // No jump on the way: a sixtieth of a second is never more than a hand's breadth.
    for (let t = 0; t < POPS + 0.2; t += 1 / 60)
      expect(Math.abs(lieAt(t + 1 / 60).deck - lieAt(t).deck), `at ${t.toFixed(2)} s`).toBeLessThan(0.28);
  });

  it('has a pole that shoots up over the lawn as soon as nothing holds it, flag and all', () => {
    const her = show(1, 0);
    const flag = () => her.where('flag')?.elements[13] ?? -Infinity;
    const run = (secs: number) => {
      for (let t = 0; t < secs; t += 1 / 30) her.update(1 / 30, new PerspectiveCamera());
    };
    her.set(3);
    run(3);
    expect(her.lie).toEqual(LAIN);
    her.set(7);
    run(3);
    expect(flag()).toBeGreaterThan(1.5);
    // (And there it stays: in the next hole it stands as it stood in this one.)
    const next = show(2, 0);
    next.update(1 / 30, new PerspectiveCamera());
    expect(next.where('flag')!.elements[13]!).toBeCloseTo(flag(), 3);
    her.dispose();
    next.dispose();
  });

  it('waits for the last thing that holds her', () => {
    const camera = new PerspectiveCamera();
    const s = show(4, ALL(4) & ~8);
    for (let k = 0; k < 300; k++) s.update(1 / 30, camera);
    expect(s.stands).toBe(false);
    s.set(ALL(4));
    let popped = 0;
    s.popped = () => popped++;
    for (let k = 0; k < 300; k++) s.update(1 / 30, camera);
    expect(s.stands).toBe(true);
    expect(popped).toBe(1);
    s.dispose();
  });

  it('leaves everything that was dug up in its place on her', () => {
    const up = lieAt(POPS);
    for (const list of PIECES) for (const p of list) for (const b of p.bits) expect(homeOf(b as ShipBit, up), b).not.toBeNull(); // prettier-ignore
  });
});

describe('her deck', () => {
  const s = show(4, ALL(4));
  const here = { x: 0, y: 0, z: 0 };
  const down = (friends: Mate[], me = here): Down =>
    ({ show: s, at: AT, camera: new PerspectiveCamera(), me, friends, busy: false }) as unknown as Down;
  const on = (x: number, z: number) => {
    const p = s.deckAt(x, z);
    return { x: p.x, y: p.y, z: p.z };
  };
  const play = (friends: Mate[] = [], me = here) => {
    const { host, did, said } = street(friends);
    const it = new ShipPlay(host, { find: s, at: AT } as unknown as DigEffects);
    it.frame(1 / 30, down(friends, me));
    const run = (secs: number) => {
      for (let k = 0; k < secs * 30; k++) it.frame(1 / 30, down(friends, me));
    };
    const socks = () => (it as unknown as { socks: { count: number } }).socks.count;
    return { it, did, said, run, socks };
  };

  it('can be walked: up the plank, along the planks, and her masts can’t', () => {
    const solid = s.solid!;
    const hold = (x: number, z: number) => {
      const p = s.deckAt(x, z);
      return { got: solid.floor(p.x, p.z, p.y - DEEPEST + 0.3), want: p.y - DEEPEST };
    };
    for (const [x, z] of [
      [3.4, 0.4],
      [-1.7, 1.6],
      [6.5, -1.6],
      [-3, 0],
    ] as const) {
      const { got, want } = hold(x, z);
      expect(Math.abs(got - want), `${x}, ${z}`).toBeLessThan(0.3);
    }
  });

  it('is walked all over, without a jump: up the plank, to the cannon, to the parrot, up to the wheel, and off again', () => {
    const her = new Standing(s.solid!, { x: 0, y: 0, z: 0, yaw: 0 });
    const place: Place = {
      floor: (x, z, up) => Math.max(0, her.floor(x, z, up)),
      walls: (...o) => her.walls(...o),
      posts: () => undefined,
    };
    const plank = homeOf('plank', s.lie)!;
    const from = new Vector3(0, 0, PLANK.long + 1).applyMatrix4(plank);
    const me = new Walker();
    expect(me.put(place, from.x, from.z, 0.3)).toBe(true);
    const { it: p } = play();
    const walk = (name: string, to: { x: number; z: number }, near = 0.35) => {
      for (let k = 0; k < 12 * 30; k++) {
        const [dx, dz] = [to.x - me.x, to.z - me.z];
        const d = Math.hypot(dx, dz);
        if (d < near) return;
        me.step(place, { x: (dx / d) * 0.5, z: (dz / d) * 0.5, jump: false }, 1 / 30);
      }
      expect.fail(`${name}: they come no nearer than ${Math.hypot(to.x - me.x, to.z - me.z).toFixed(1)} m, ${me.y.toFixed(2)} m up`); // prettier-ignore
    };
    const offered = () => {
      const at = { x: me.x, y: me.y + DEEPEST, z: me.z };
      p.frame(1 / 30, down([], at));
      return p.offer(at)?.label;
    };
    walk('the plank', new Vector3(0, 0, -0.6).applyMatrix4(plank));
    walk('the cannon', on(3, 0.2));
    expect(offered()).toBe(DECK_WORDS.fire.label);
    walk('the parrot', on(-1.7, 1.6));
    expect(offered()).toBe(DECK_WORDS.parrot.label);
    walk('the steps', on(-3.6, 0.7));
    // (Beside the mast that stands there: round it is for them to see to.)
    walk('the poop', on(-6.4, 0.8));
    walk('the wheel', on(-7.4, 0));
    expect(offered()).toBe(DECK_WORDS.wheel.label);
    walk('the poop again', on(-6.4, 0.8));
    walk('the deck', on(-3.6, 0.7));
    walk('the plank again', new Vector3(0, 0, -0.6).applyMatrix4(plank));
    walk('the floor', from);
    expect(me.y).toBeLessThan(0.05);
    p.dispose();
  });

  it('has three things to do, one at a time, and none of them from the floor beside her', () => {
    const { it: p } = play([], on(3.4, 0.4));
    expect(p.offer(on(3.4, 0.4))?.label).toBe(DECK_WORDS.fire.label);
    const aft = on(-9.1, 0);
    p.frame(1 / 30, down([], aft));
    expect(p.offer(aft)?.label).toBe(DECK_WORDS.wheel.label);
    const by = on(-1.7, 2.9);
    p.frame(1 / 30, down([], by));
    expect(p.offer(by)?.label).toBe(DECK_WORDS.parrot.label);
    p.frame(1 / 30, down([], { ...by, y: DEEPEST }));
    expect(p.offer(by)).toBeNull();
    p.dispose();
  });

  it('fires one sock at a time, into the basket when nobody else is there', () => {
    const me = on(3.4, 0.4);
    const { it: p, did, said, run, socks } = play([], me);
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    p.offer(me)!.go!();
    // (The next one isn't in yet.)
    p.offer(me)!.go!();
    expect(did).toEqual([PART.sock]);
    run(0.2);
    expect(socks()).toBe(1);
    run(2.2);
    expect(said).toContain(DECK_WORDS.basket[0]);
    expect(socks()).toBe(1);
    vi.restoreAllMocks();
    p.dispose();
  });

  it('hits the friend who is nearest to it, and the friend who fired it hits you', () => {
    const me = on(3.4, 0.4);
    const mate: Mate = { id: 4, x: BASKET.x - 2, z: BASKET.z - 1, way: 0 };
    const { it: p, said, run, socks } = play([mate, { id: 9, x: 30, z: -20, way: 0 }], me);
    p.offer(me)!.go!();
    run(2.2);
    expect(said).toContain(DECK_WORDS.friend[0]);
    p.heard(mate, PART.sock);
    run(2.2);
    expect(said).toContain(DECK_WORDS.me[0]);
    expect(socks()).toBe(2);
    // They come off by themselves after a while.
    run(17);
    expect(socks()).toBe(0);
    p.dispose();
  });

  it('has a target every page works out the same way', () => {
    const gun = { x: 0, z: 0 };
    expect(targetOf(gun, 0, [{ id: 0, x: 0, z: 0 }])).toBeNull();
    const all = [{ id: 0, x: 0, z: 1 }, { id: 2, x: 3, z: 0 }, { id: 5, x: 0, z: 3 }]; // prettier-ignore
    expect(targetOf(gun, 0, all)).toBe(2);
    expect(targetOf(gun, 2, all)).toBe(0);
    expect(targetOf(gun, 0, [{ id: 3, x: 60, z: 0 }])).toBeNull();
  });
});

describe('the room under her deck', () => {
  const built = buildRoom(room);
  const toy = (name: string) => built.toys.findIndex((t) => t.name === name);

  it('leans when somebody turns the wheel, and only so long', () => {
    const go = new Goings(built.toys, built.cues);
    go.step(1 / 30, true);
    const run = (s: number) => {
      for (let k = 0; k < s * 30; k++) go.step(1 / 30);
    };
    expect(go.roll()).toBe(0);
    go.press(toy('the ship’s wheel'));
    run(1);
    expect(go.roll()).toBeGreaterThan(0.08);
    expect(go.roll()).toBeLessThan(0.2);
    run(8);
    expect(go.roll()).toBe(0);
  });

  it('has a barrel that takes its time across the deck, and back', () => {
    const go = new Goings(built.toys, built.cues);
    go.step(1 / 30, true);
    // Where the middle of each part is, from side to side.
    const middles = built.parts.map((p) => {
      const sum = [0, 0, 0];
      p.t.forEach((v, i) => (sum[i % 3]! += v));
      return sum.map((v) => (v * 3) / p.t.length);
    });
    const stand = () => {
      const at: number[][] = [];
      moves(built.movers, go, { hour: 12, folds: built.walls.map(() => 0), h: built.h, calm: false }, (i, m) => (at[i] = [...m])); // prettier-ignore
      return built.parts.map((p, i) => {
        const [m, c] = [at[p.mover]!, middles[i]!];
        return m[0]! * c[0]! + m[3]! * c[1]! + m[6]! * c[2]! + m[9]!;
      });
    };
    const still = stand();
    const most = () => Math.max(...stand().map((x, i) => Math.abs(x - still[i]!)));
    go.press(toy('the ship’s wheel'));
    for (let k = 0; k < 24; k++) go.step(1 / 30);
    expect(most()).toBeLessThan(3);
    for (let k = 0; k < 90; k++) go.step(1 / 30);
    expect(most()).toBeGreaterThan(4);
    for (let k = 0; k < 300; k++) go.step(1 / 30);
    expect(most()).toBeLessThan(0.2);
  });

  it('has nothing out of a finger’s reach on a phone held upright, and most of it in sight of the door', () => {
    const { toys, first, never } = outOfReach('digship');
    expect(never).toEqual([]);
    expect(toys - first.length, first.join(', ')).toBeGreaterThanOrEqual(toys - 2);
    expect(first).not.toContain('the porthole');
    expect(first).not.toContain('the ship’s bell');
  });

  it('has a chest that opens for two keys, and not for one', () => {
    const [a, b] = [toy('the left key'), toy('the right key')];
    expect(built.toys[a]!.pair?.with).toBe(b);
    expect(built.toys[b]!.pair?.with).toBe(a);
    // Too far apart for one pair of feet.
    const at = (i: number) => {
      const { min, max } = built.toys[i]!.box;
      return new Vector3((min[0] + max[0]) / 2, 0, (min[2] + max[2]) / 2);
    };
    expect(at(a).distanceTo(at(b))).toBeGreaterThan(2);
  });
});
