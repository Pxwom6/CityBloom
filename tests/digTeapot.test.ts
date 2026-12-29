import { Color, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { BuildingData } from '../src/sim/protocol';
import { FINDS, type FindId } from '../src/data/dig';
import { POT_WORDS } from '../src/data/digs/teapot';
import { Goings, moves } from '../src/inside/motion';
import { buildRoom } from '../src/inside/recipe';
import room from '../src/models/recipes/inside/town/digteapot';
import { toCity, type Seat } from '../src/render/dig/hole';
import { DEEPEST } from '../src/render/dig/pit';
import { PLACES } from '../src/render/dig/teapotBody';
import { CUP_AT, heapAt, LID, lidAt, POPS, poseAt, POT, potAt, POURS, pullAt, RAMP, SHUT, SUNK, tipOf } from '../src/render/dig/teapotPieces'; // prettier-ignore
import { COLD, POT_COST, TeapotShow } from '../src/render/dig/teapotShow';
import { crockery, CUP } from '../src/render/dig/teapotThings';
import type { DigEffects } from '../src/render/dig/show';
import { standBy } from '../src/render/dig/where';
import type { CivicData } from '../src/sim/protocol';
import type { Down, Mate } from '../src/street/dig/find';
import { Peek, PEEKS } from '../src/street/dig/teapotPeek';
import { HOLDS, OPEN, PART, TeapotPlay } from '../src/street/dig/teapotPlay';
import { STEAM, Steaming } from '../src/street/dig/teapotSteam';
import type { StreetHost } from '../src/street/parts';
import { Standing, type Place } from '../src/street/place';
import { ShutIn } from '../src/street/shutIn';
import { outOfReach } from './inside/upright';

/** The giant's teapot under the hill (docs/plans/the-dig.md): its steam, how it comes up, its lid, its cup and its hall. */

const AT: Seat = { x: 412, y: 12, z: 233, yaw: 0.7 };
const ALL = (state: number) => (1 << FINDS.teapot.pieces[state - 1]!) - 1;

const show = (state: number, free: number) => {
  const s = new TeapotShow(state, free, POT_COST.phone);
  s.group.position.set(AT.x, AT.y, AT.z);
  s.group.rotation.y = AT.yaw;
  s.group.updateMatrixWorld(true);
  return s;
};
/** Whoever stands on the lot there, and the city as far as the pot asks for it. */
function street(friends: Mate[] = []) {
  const did: number[] = [];
  const said: string[] = [];
  const at = (f: Mate) => {
    const p = toCity(AT, f.x, f.z);
    return { at: { ...p, y: AT.y + DEEPEST } };
  };
  const host = {
    sounds: { play: vi.fn() },
    sound: () => null,
    say: (t: string) => said.push(t),
    self: { heading: 0 },
    lens: null as unknown,
    game: {
      lessMotion: false,
      drawNow: vi.fn(),
      dispatch: () => Promise.resolve({ ok: true }),
      mates: { here: { did: (n: number) => did.push(n), friends: new Map(friends.map((f) => [f.id, at(f)])) } }, // prettier-ignore
    },
  };
  return { host: host as unknown as StreetHost, did, said };
}

describe('a thumb on the steam', () => {
  function steaming(friends: Mate[] = []) {
    const s = show(3, 0);
    const pit = { id: 7, def: 'dig', x: AT.x, y: AT.y, z: AT.z, angle: -AT.yaw, side: -1, dig: { find: 'teapot' as FindId, state: 3, free: 0 } } as unknown as CivicData; // prettier-ignore
    const { host } = street(friends);
    const lens = new Steaming(host, { pit, find: s, at: AT } as unknown as DigEffects, () => null);
    (host as { lens: unknown }).lens = lens;
    lens.aspect = 844 / 390;
    const camera = new PerspectiveCamera(54, 844 / 390, 0.1, 500);
    const run = (secs: number) => {
      for (let k = 0; k < Math.round(secs * 60); k++) {
        lens.frame(1 / 60);
        const by = standBy(pit);
        camera.position.set(by.x, AT.y + DEEPEST + 1.6, by.z);
        lens.aim(camera, 1 / 60);
        s.update(1 / 60, camera);
      }
    };
    const hold = (secs: number) => {
      lens.press(0, 0);
      run(secs);
      lens.lift();
    };
    run(1.5);
    return { lens, run, hold, left: () => s.left(0).length };
  }

  it('is no use too soon, has one off in good time, and two at the very last moment', () => {
    const [soon, good, late] = [steaming(), steaming(), steaming()];
    soon.hold(STEAM.fills * 0.1);
    expect(soon.left()).toBe(3);
    good.hold(STEAM.fills * 0.5);
    expect(good.left()).toBe(2);
    late.hold(STEAM.fills * 0.9);
    expect(late.left()).toBe(1);
    late.hold(STEAM.fills * 0.5);
    expect(late.lens.said).not.toBeNull();
  });

  it('goes by itself under a thumb that never lets go, one at a time', () => {
    const { hold, left } = steaming();
    hold(STEAM.fills + STEAM.waits + 0.2);
    expect(left()).toBe(2);
  });

  it('gets there with taps as well', () => {
    const { hold, left, run } = steaming();
    for (let k = 0; k < 12 && left() === 3; k++) {
      hold(0.06);
      run(0.12);
    }
    expect(left()).toBe(2);
  });

  it('comes sooner with a friend by the heap', () => {
    const h = heapAt(3, 0);
    const [alone, both] = [steaming(), steaming([{ id: 4, x: h.x + 2, z: h.z - 2, way: 0 }])];
    alone.hold(STEAM.fills * 0.5);
    both.hold(STEAM.fills * 0.5);
    expect(alone.left()).toBe(2);
    expect(both.left()).toBe(1);
  });

  it('puts the thumb on the hole that is nearest to it, wherever in the picture it is put', () => {
    const { lens, run } = steaming();
    const on = () => (lens as unknown as { on: number | null }).on;
    const got = new Set<number>();
    for (const [x, y] of [
      [0, -1],
      [-1, 1],
      [1, 1],
      [0, 0],
    ] as const) {
      lens.press(x, y);
      expect(on(), `${x}, ${y}`).not.toBeNull();
      got.add(on()!);
      lens.lift();
      run(0.05);
    }
    expect(got.size).toBe(3);
  });
});

describe('how it comes up', () => {
  it('rattles, hops three times and stands on the ground it lay under', () => {
    expect(poseAt(-1)).toEqual({ up: 0, lean: 0, tall: 1 });
    expect(poseAt(POPS)).toEqual({ up: SUNK, lean: 0, tall: 1 });
    // No jump on the way: a sixtieth of a second is never more than a step.
    for (let t = 0; t < POPS + 0.2; t += 1 / 60)
      expect(Math.abs(poseAt(t + 1 / 60).up - poseAt(t).up), `at ${t.toFixed(2)} s`).toBeLessThan(0.3);
  });

  it('has a lid that flies round it and comes down on it, all of a piece', () => {
    const at = (t: number) => lidAt(t, 40 + t, potAt(poseAt(t)), SHUT).elements;
    for (let t = 0; t < POPS + 0.2; t += 1 / 60) {
      const [a, b] = [at(t), at(t + 1 / 60)];
      const far = Math.hypot(b[12]! - a[12]!, b[13]! - a[13]!, b[14]! - a[14]!);
      expect(far, `at ${t.toFixed(2)} s`).toBeLessThan(0.75);
    }
    let high = -Infinity;
    for (let t = LID.from; t < LID.on; t += 0.1) high = Math.max(high, at(t)[13]!);
    expect(high).toBeGreaterThan(4);
    expect(at(POPS)[12]).toBeCloseTo(POT.x);
    expect(at(POPS)[14]).toBeCloseTo(POT.z);
  });

  it('pours into the cup, and not beside it, all the way', () => {
    for (let k = 0.75; k <= 1; k += 0.05) {
      const p = tipOf(potAt(poseAt(POPS), k));
      expect(Math.hypot(p.x + 0.12 - CUP_AT.x, p.z - CUP_AT.z), `${k}`).toBeLessThan(CUP.r - 0.3);
    }
  });

  it('wears the town it stands by, all the way round it, wherever that lies', () => {
    const s = show(5, 0);
    const wears = (list: { a: number; far: number; def: string; density: number }[]) => {
      const all = list.map(({ a, far, ...o }) => ({ ...toCity(AT, POT.x + Math.cos(a) * far, POT.z + Math.sin(a) * far), ...o }) as BuildingData); // prettier-ignore
      s.look({ buildings: new Map(all.map((b, i) => [i, b])) }, AT);
      expect(s.picture).toHaveLength(PLACES);
      return s.picture;
    };
    const some = (n: number, a: number, def: string, density: number, far = 200) =>
      Array.from({ length: n }, (_, i) => ({ a: a + i * 0.012, far: far + i, def, density }));
    const count = (what: string) => s.picture.filter((w) => w === what).length;
    // Nobody lives there yet, or far too far off.
    wears(some(30, 1, 'R301', 3, 5_000));
    expect(count('tree')).toBe(PLACES);
    // A village behind it: houses all round, the works they work at, and trees.
    wears([...some(60, 2, 'R101', 1), ...some(4, 2.9, 'I101', 1)]);
    expect(count('tree')).toBe(PLACES / 5);
    expect(count('works')).toBeGreaterThan(0);
    expect(count('house')).toBeGreaterThan(PLACES / 2);
    // Towers and cottages: a town and not a fence, high and low by turns.
    wears([...some(200, -2, 'R301', 3), ...some(200, -2, 'R101', 1, 400)]).forEach((w, k) =>
      expect(w, `${k}`).toBe(k % 5 === 4 ? 'tree' : k % 2 ? 'tower' : 'house'),
    );
    s.update(0.05, new PerspectiveCamera());
    expect(s.where('tower3')).not.toBeNull();
    expect(s.where('house3')).toBeNull();
    s.dispose();
  });
});

describe('round it, once it stands there', () => {
  const s = show(4, ALL(4));
  const here: { x: number; y: number; z: number } = { x: 0, y: DEEPEST, z: 0 };
  const down = (friends: Mate[], me: { x: number; y: number; z: number }): Down =>
    ({ show: s, at: AT, camera: new PerspectiveCamera(), me, friends, busy: false }) as unknown as Down;
  const at = (p: { x: number; z: number }) => ({ x: p.x, y: DEEPEST, z: p.z });
  const play = (friends: Mate[] = []) => {
    const { host, did, said } = street(friends);
    const it = new TeapotPlay(host, { find: s, at: AT } as unknown as DigEffects);
    const camera = new PerspectiveCamera(55, 844 / 390, 0.1, 500);
    const run = (secs: number, me = here) => {
      for (let k = 0; k < secs * 30; k++) {
        if (host.lens instanceof Peek) {
          host.lens.frame(1 / 30);
          // (The street puts it where one stands, and whoever has a look in has it from there.)
          const p = toCity(AT, me.x, me.z);
          camera.position.set(p.x, AT.y + me.y + 1.7, p.z);
          host.lens?.aim(camera, 1 / 30);
        }
        it.frame(1 / 30, down(friends, me));
      }
    };
    run(0.1);
    const go = (p: { x: number; z: number }) => {
      run(0.04, at(p));
      it.offer(p)!.go();
    };
    return { it, host, camera, did, said, run, go };
  };
  const [l, r] = [pullAt('l', 5.6), pullAt('r', 5.6)];
  const mate: Mate = { id: 4, ...l, way: 0 };

  it('has a lid nobody can lift alone from where they stand', () => {
    const { it: p, did, said, run, go } = play();
    expect(p.offer(l)?.label).toBe(POT_WORDS.pull.label);
    go(l);
    run(1);
    expect(did).toEqual([PART.l]);
    expect(said).toEqual([POT_WORDS.shut[0]]);
    expect(s.played.lift.l).toBe(1);
    expect(s.played.lift.open).toBe(0);
    run(HOLDS + 1);
    expect(s.played.lift.l).toBe(0);
    // (Both at once are nobody's one pair of hands.)
    expect(Math.hypot(l.x - r.x, l.z - r.z)).toBeGreaterThan(6);
  });

  it('lifts it for two, or for one with quick legs, and then the moles are at home', () => {
    for (const both of [true, false]) {
      const { it: p, host, run, go } = play(both ? [mate] : []);
      if (both) p.heard(mate, PART.l);
      else go(l);
      run(1.8);
      go(r);
      run(1.5);
      expect(s.played.lift.open).toBe(1);
      expect((host.lens as Peek).said).toBe(POT_WORDS.open[0]);
      s.update(0.03, new PerspectiveCamera());
      expect(s.where('moles')).not.toBeNull();
      // While it is up there is nothing to pull at; and then it comes down by itself.
      expect(p.offer(l)).toBeNull();
      run(OPEN + 1);
      expect(s.played.lift).toEqual({ l: 0, r: 0, open: 0 });
      s.update(0.03, new PerspectiveCamera());
      expect(s.where('moles')).toBeNull();
    }
  });

  it('has whoever helped look in over its rim, for as long as it takes, and nobody else', () => {
    for (const orient of [844 / 390, 390 / 844]) {
      const { host, camera, run, go } = play([mate]);
      camera.aspect = orient;
      camera.updateProjectionMatrix();
      go(l);
      run(1);
      go(r);
      run(2);
      expect(host.lens).toBeInstanceOf(Peek);
      // All four of them are in the picture, and the lid is over them, not before them.
      s.update(0.03, camera);
      const home = s.where('moles')!;
      for (const [x, z] of [
        [-0.72, -0.35],
        [0.72, -0.3],
        [-0.2, 0.55],
        [0.42, 0.66],
      ] as const) {
        // prettier-ignore
        const p = s.group.localToWorld(new Vector3(x, 0.9, z).applyMatrix4(home)).project(camera);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y)), `${x}`).toBeLessThan(0.75);
      }
      run(PEEKS);
      expect(host.lens).toBeNull();
      run(OPEN);
    }
    // Two friends at it, and the player looks on from where they are.
    const { it: p, host, said, run } = play([mate]);
    p.heard(mate, PART.l);
    p.heard({ ...mate, id: 5 }, PART.r);
    run(2);
    expect(host.lens).toBeNull();
    expect(said.at(-1)).toBe(POT_WORDS.open[0]);
    run(OPEN);
  });

  it('is enough of a look for whoever puts a finger on it', () => {
    const { host, run, go } = play();
    go(l);
    go(r);
    run(1.2);
    (host.lens as Peek).press();
    run(0.6);
    expect(host.lens).toBeNull();
    run(OPEN);
  });

  it('fills the cup a bit at a time, until somebody very big drinks it', () => {
    const { did, said, run, go } = play();
    run(3);
    expect(s.played.level).toBeCloseTo(COLD);
    let n = 0;
    let most = 0;
    for (; n < 12 && !said.includes(POT_WORDS.slurp[0]); n++) {
      go(POURS);
      run(3.6, at(POURS));
      most = Math.max(most, s.played.level);
      run(2.4, at(POURS));
    }
    expect(n).toBeGreaterThan(3);
    expect(n).toBeLessThan(8);
    expect(did.every((d) => d === PART.pour)).toBe(true);
    expect(most).toBeGreaterThan(COLD + 0.3);
    expect(most).toBeLessThan(CUP.h);
    run(3);
    expect(s.played.level).toBeLessThan(COLD);
  });

  it('has a lump of sugar in the cup that shows nowhere through its side', () => {
    for (const slim of [false, true]) {
      const { pos, col } = crockery(slim).cup.soup;
      // (All that is as white as sugar is near the middle, or within the side as it is up there.)
      const white = new Color('#e4ebf2');
      const n = slim ? 14 : 22;
      const side = (y: number) => (y < 0.42 ? 0.86 : y < 0.95 ? 1.3 + ((y - 0.42) / 0.53) * 0.38 : 1.68);
      let seen = 0;
      for (let i = 0; i < pos.length; i += 3) {
        if (Math.hypot(col[i]! - white.r, col[i + 1]! - white.g, col[i + 2]! - white.b) > 0.004) continue;
        const [x, y, z] = [pos[i]!, pos[i + 1]!, pos[i + 2]!];
        seen++;
        expect(Math.hypot(x, z), `${slim ? 'phone' : 'high'}: at ${y.toFixed(2)}`).toBeLessThan(
          side(y) * Math.cos(Math.PI / n) - 0.01,
        );
      }
      expect(seen).toBeGreaterThan(40);
    }
  });

  it('has a cup one can walk up to and get into, and out of, whatever is in it', () => {
    for (const level of [0.72, COLD, 1.4]) {
      s.played.level = level;
      s.update(0.03, new PerspectiveCamera());
      const solid = s.solid!;
      // Up the biscuit, no step higher than a step.
      let y = 0;
      for (let z = RAMP.z - 0.3; z < CUP_AT.z - CUP.r + 0.1; z += 0.1) {
        const next = solid.floor(CUP_AT.x, z, y + 0.5);
        expect(next - y, `at ${z.toFixed(1)}`).toBeLessThan(0.5);
        y = Math.max(0, next);
      }
      expect(y).toBeGreaterThan(CUP.h);
      // In it one stands in the tea.
      const wet = solid.floor(CUP_AT.x - 0.4, CUP_AT.z, y + 0.3);
      expect(wet).toBeLessThan(CUP.foot + level);
      expect(wet).toBeGreaterThan(CUP.foot + 0.5);
      expect(TeapotShow.inCup(CUP_AT.x - 0.4, CUP_AT.z)).toBe(true);
      // And one walks out of it again by way of the sugar: nobody in there is taken for shut in.
      const cup = new Standing(solid, { x: 0, y: 0, z: 0, yaw: 0 });
      const place: Place = {
        floor: (x, z, up) => Math.max(0, cup.floor(x, z, up)),
        walls: (...o) => cup.walls(...o),
        posts: () => undefined,
      };
      const here = { x: CUP_AT.x - 0.4, y: wet, z: CUP_AT.z };
      expect(new ShutIn(place, [{ standing: cup }], here).look(Infinity), `tea at ${level}`).toBe(true);
    }
  });

  it('says so when somebody is in the tea', () => {
    const { said, run } = play();
    run(1.5, { x: CUP_AT.x - 0.4, y: DEEPEST + 0.8, z: CUP_AT.z });
    expect(said).toEqual([POT_WORDS.swim[0]]);
  });

  it('costs a phone no more than it has with everything going on at once', () => {
    Object.assign(s.played, { lift: { l: 1, r: 1, open: 1 }, bow: 1, pour: 1, level: 1.4 });
    const camera = new PerspectiveCamera();
    camera.position.set(AT.x, AT.y, AT.z + 8);
    s.lookFrom({ x: 2, z: 0 });
    for (let k = 0; k < 90; k++) s.update(1 / 30, camera);
    expect(s.triangles).toBeLessThan(11_000);
  });
});

describe('the hall of the teapot', () => {
  const built = buildRoom(room);
  const toy = (name: string) => built.toys.findIndex((t) => t.name === name);

  it('has nothing out of a finger’s reach on a phone held upright, and most of it in sight of the door', () => {
    const { toys, first, never } = outOfReach('digteapot');
    expect(never).toEqual([]);
    expect(first.length, first.join(', ')).toBeLessThanOrEqual(3);
    expect(toys).toBeGreaterThanOrEqual(14);
  });

  it('has a cup that fills when one holds it and somebody else has the tap, and not otherwise', () => {
    const [a, b] = [toy('the tap'), toy('the big cup')];
    expect(built.toys[a]!.pair?.with).toBe(b);
    expect(built.toys[b]!.pair?.with).toBe(a);
    // Too far apart for one pair of feet.
    const at = (i: number) => {
      const { min, max } = built.toys[i]!.box;
      return [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2] as const;
    };
    expect(Math.hypot(at(a)[0] - at(b)[0], at(a)[1] - at(b)[1])).toBeGreaterThan(1.4);
    /** How much of the straw there is, so long after both or one of them. */
    const straw = built.parts.findIndex((p) => {
      let [lo, hi] = [Infinity, -Infinity];
      for (let i = 1; i < p.t.length; i += 3) [lo, hi] = [Math.min(lo, p.t[i]!), Math.max(hi, p.t[i]!)];
      return hi > 5.5 && (p.toy === a || p.toy === b);
    });
    expect(straw).toBeGreaterThanOrEqual(0);
    const seen = (which: readonly number[]) => {
      const go = new Goings(built.toys, built.cues);
      for (const i of which) go.press(i);
      for (let k = 0; k < 90; k++) go.step(1 / 30);
      let size = 0;
      moves(
        built.movers,
        go,
        { hour: 12, folds: built.walls.map(() => 0), h: built.h, calm: false },
        (i, m) => {
          if (i === built.parts[straw]!.mover) size = Math.hypot(m[0]!, m[1]!, m[2]!);
        },
      );
      return size;
    };
    expect(seen([a])).toBeLessThan(0.01);
    expect(seen([b])).toBeLessThan(0.01);
    expect(seen([a, b])).toBeGreaterThan(0.99);
  });

  it('has a thread that comes off the wall stripe by stripe, and is back by the time it is over', () => {
    const go = new Goings(built.toys, built.cues);
    const i = toy('the loose thread');
    const mine = built.parts.map((p, k) => (p.toy === i ? k : -1)).filter((k) => k >= 0);
    const gone = () => {
      const size: number[] = [];
      moves(built.movers, go, { hour: 12, folds: built.walls.map(() => 0), h: built.h, calm: false }, (k, m) => (size[k] = Math.hypot(m[0]!, m[1]!, m[2]!))); // prettier-ignore
      return mine.filter((k) => size[built.parts[k]!.mover]! < 0.01).length;
    };
    const still = gone();
    go.press(i);
    const counts: number[] = [];
    for (let k = 0; k < 270; k++) {
      go.step(1 / 30);
      if (k % 15 === 14) counts.push(gone());
    }
    expect(Math.max(...counts)).toBeGreaterThanOrEqual(still + 6);
    expect(counts[0]).toBeLessThan(still + 4);
    expect(counts.at(-1)).toBe(still);
  });
});
