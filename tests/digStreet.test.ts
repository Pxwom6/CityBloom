import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DIG, FINDS, PIT_STATES } from '../src/data/dig';
import { GNOME_WORDS, gnomes as WORDS } from '../src/data/digs/gnomes';
import { clonk, further, told } from '../src/late/dig';
import { Army } from '../src/render/dig/army';
import { brushed, GENERAL, GNOMES, HOBBIES, tall } from '../src/render/dig/gnomes';
import { toCity, toLot } from '../src/render/dig/hole';
import { DEEPEST, floorAt } from '../src/render/dig/pit';
import { makeRoom, type DigEffects } from '../src/render/dig/show';
import { nextPiece, standBy } from '../src/render/dig/where';
import type { CivicData } from '../src/sim/protocol';
import { Brushing, crumbsOf } from '../src/street/dig/brushing';
import { facing, RESTLESS, sees, Watching } from '../src/street/dig/watching';
import type { StreetHost } from '../src/street/parts';

/**
 * Something under the hill from down in it (docs/plans/the-dig.md), without a screen: that a thumb rubs every piece free
 * on a phone either way up in a few strokes, and that the gnomes move only while nobody looks.
 */

const COST = { near: 180, clods: 60, shadows: false, close: { most: 9, within: 13, plain: 60 }, slim: false };
const AT = { x: 412, y: 12, z: 233, yaw: 0.7 };
const pitOf = (state: number, free = 0): CivicData =>
  ({ id: 7, def: 'dig', x: AT.x, y: AT.y, z: AT.z, angle: -AT.yaw, side: -1, dig: { find: 'gnomes', state, free } }) as unknown as CivicData; // prettier-ignore

const VIEWS = { upright: [390 / 844, 70], sideways: [844 / 390, 54], laptop: [1280 / 800, 54] } as const;

/** Somebody bent over a pit, and what they send to the city. */
function bent(state: number, view: keyof typeof VIEWS, free = 0) {
  const pit = pitOf(state, free);
  const army = new Army(state, free, COST);
  army.group.position.set(AT.x, AT.y, AT.z);
  army.group.rotation.y = AT.yaw;
  army.group.updateMatrixWorld(true);
  const sent: { type?: string; piece: number }[] = [];
  const street = {
    lens: null,
    say: vi.fn(),
    setDown: vi.fn(),
    sounds: { play: vi.fn() },
    game: {
      world: { stats: { treasury: 9_000 }, options: { sandbox: false } },
      lessMotion: false,
      drawNow: vi.fn(),
      dispatch: (c: { piece: number }) => {
        sent.push(c);
        if (c.piece === undefined) return Promise.resolve({ ok: true });
        pit.dig!.free |= 1 << c.piece;
        army.set(pit.dig!.free);
        return Promise.resolve({ ok: true });
      },
    },
  };
  const effects = { pit, find: army } as unknown as DigEffects;
  const lens = new Brushing(street as unknown as StreetHost, effects, () => null);
  (street as { lens: unknown }).lens = lens;
  const [aspect, fov] = VIEWS[view];
  const camera = new PerspectiveCamera(fov, aspect, 0.1, 500);
  /** Time goes by, as the street has it: its own view first, then the lens's. */
  const wait = (s: number) => {
    for (let t = 0; t < s; t += 1 / 30) {
      lens.frame(1 / 30);
      const by = standBy(pit);
      camera.position.set(by.x, AT.y + DEEPEST + 1.6, by.z);
      camera.lookAt(by.x + Math.cos(by.facing), AT.y + DEEPEST + 1.4, by.z + Math.sin(by.facing));
      if (street.lens) lens.aim(camera, 1 / 30);
      army.update(1 / 30, camera);
    }
  };
  return { lens, army, pit, sent, wait, camera, street };
}

describe('the diggers, when somebody comes with a brush', () => {
  const past = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

  it('stand beyond it as one looks at it, and walk round as one does', () => {
    let at = makeRoom(null, 0.4, 0);
    for (const a of at) expect(past(a, 0.4)).toBeLessThan(1);
    // Once round it, the view on the other side each time: never in front of it for long, and never at a run.
    for (let k = 0; k < 900; k++) {
      const behind = 0.4 + (k / 900) * Math.PI * 2;
      const next = makeRoom(at, behind, 1 / 30);
      next.forEach((a, i) => {
        expect(past(a, at[i]!)).toBeLessThan(1 / 30 + 1e-9);
        expect(past(a, behind)).toBeLessThan(1.1);
      });
      expect(past(next[0]!, next[1]!)).toBeGreaterThan(0.6);
      at = next;
    }
    // Turned about in a moment, they are out of the way again within three seconds.
    for (let k = 0; k < 90; k++) at = makeRoom(at, 0.4 + Math.PI, 1 / 30);
    for (const a of at) expect(past(a, 0.4 + Math.PI)).toBeLessThan(1);
  });
});

describe('a brush in the hand', () => {
  it('has crumbs enough to rub at every piece, and no more than a phone can draw', () => {
    for (let state = 1; state <= PIT_STATES; state++)
      for (let piece = 0; piece < FINDS.gnomes.pieces[state - 1]!; piece++) {
        const n = crumbsOf(brushed(state, piece)!).length;
        expect(n, `state ${state}, piece ${piece}`).toBeGreaterThan(20);
        expect(n, `state ${state}, piece ${piece}`).toBeLessThan(520);
      }
  });

  for (const view of ['upright', 'sideways', 'laptop'] as const)
    it(`frees all of a pit, piece after piece, in a few strokes across each (${view})`, () => {
      for (let state = 1; state <= PIT_STATES; state++) {
        const { lens, sent, wait } = bent(state, view);
        const all = FINDS.gnomes.pieces[state - 1]!;
        wait(0.8);
        const strokes: number[] = [];
        for (let k = 0; k < all; k++) {
          expect(lens.piece, `state ${state}`).toBe(k);
          expect(lens.said).toBeNull();
          // To and fro, from the top of the picture down, a thumb's breadth apart.
          let n = 0;
          for (let y = 0.9; y > -0.95 && !lens.said; y -= 0.12, n++)
            for (let x = -1; x <= 1 && !lens.said; x += 0.03) lens.rub(n % 2 ? -x : x, y);
          strokes.push(n);
          expect(lens.said, `state ${state}, piece ${k}`).toBeTruthy();
          expect(sent.at(-1)).toMatchObject({ type: 'digBrush', civic: 7, piece: k });
          // Some of it is read before the next comes by itself.
          wait(1.2);
          expect(lens.piece).toBe(k);
          wait(1.2);
        }
        expect(sent).toHaveLength(all);
        expect(lens.over).toBe(true);
        expect(lens.count).toEqual({ out: all, all });
        expect(Math.max(...strokes), `state ${state}: ${strokes.join(' ')}`).toBeLessThanOrEqual(16);
      }
    });

  it('takes nothing off where nobody rubs', () => {
    const { lens, sent, wait } = bent(4, 'sideways');
    wait(0.8);
    for (let k = 0; k < 400; k++) lens.rub(0.97, 0.97);
    expect(lens.said).toBeNull();
    expect(sent).toEqual([]);
  });

  it('goes by itself for whoever holds the space bar, in a few seconds', () => {
    const { lens, sent, wait } = bent(1, 'laptop');
    wait(0.8);
    lens.held = true;
    wait(6);
    expect(sent.length).toBeGreaterThanOrEqual(1);
    lens.held = false;
  });

  it('is put down at once where somebody else had it out first, or where the pit is another one now', () => {
    const { lens, pit, wait, street } = bent(2, 'upright');
    wait(0.8);
    pit.dig!.free = 1;
    wait(0.1);
    expect(lens.said).toBeTruthy();
    const other = bent(2, 'upright');
    other.wait(0.8);
    (other.lens as unknown as { effects: { find: unknown } }).effects.find = null;
    other.wait(1);
    expect(other.street.lens).toBeNull();
    expect(street.lens).not.toBeNull();
  });

  it('has the next hole to order from down there, a moment after the last word, when the city can pay for it', async () => {
    const { lens, sent, wait, street, pit } = bent(1, 'sideways', 3);
    expect(lens.hint).toBe(WORDS.doing.how);
    wait(0.8);
    lens.held = true;
    wait(6);
    expect(lens.over).toBe(true);
    expect(pit.dig!.free).toBe(7);
    // (Not under the thumb that pressed "Next" for the last word.)
    lens.next();
    expect(lens.further).toBeNull();
    wait(0.8);
    expect(lens.further).toBe(DIG.costs[1]);
    street.game.world.stats.treasury = 7_999;
    expect(lens.further).toBeNull();
    street.game.world.options.sandbox = true;
    expect(lens.further).toBe(DIG.costs[1]);
    await lens.digOn();
    expect(sent.at(-1)).toEqual({ type: 'digOn', civic: 7 });
    expect(street.say).toHaveBeenCalledWith(WORDS.states[1]!.digging);
    // The next hole is there: they stand before what is in it, and have their hands free.
    expect(street.setDown).not.toHaveBeenCalled();
    Object.assign(pit.dig!, { state: 2, free: 0 });
    const { effects } = lens as unknown as { effects: { find: Army } };
    effects.find = new Army(2, 0, COST);
    wait(0.8);
    expect(street.setDown.mock.calls).toEqual([[standBy(pit)]]);
    expect(street.lens).toBeNull();
    // Whoever has done it once is told no more how it is done.
    const again = new Brushing(street as unknown as StreetHost, (lens as unknown as { effects: DigEffects }).effects, () => null); // prettier-ignore
    expect(again.hint).toBeNull();
    // From the last hole one goes up: there is a hall to be had, and all of it to be looked at first.
    const last = bent(4, 'sideways', (1 << FINDS.gnomes.pieces[3]!) - 1);
    last.lens.next();
    last.wait(1);
    expect([last.lens.over, last.lens.further]).toEqual([true, null]);
  });

  it('of two friends each has a piece of their own, and only the last of them is for both', () => {
    // Both began with the same one, each with the other's back before it.
    const all = { find: 'gnomes', state: 2 } as const;
    const n = FINDS.gnomes.pieces[1]!;
    const order = (nth: number) => {
      const out: number[] = [];
      for (let free = 0; out.length < n; free |= 1 << out.at(-1)!)
        out.push(nextPiece({ ...all, free }, nth)!);
      return out;
    };
    expect(order(0)).toEqual([...Array(n).keys()]);
    expect(order(1)).toEqual([...Array(n).keys()].reverse());
    let free = 0;
    for (let left = n; left > 0; left -= 2) {
      const [a, b] = [nextPiece({ ...all, free }, 0)!, nextPiece({ ...all, free }, 1)!];
      expect(a === b).toBe(left === 1);
      free |= (1 << a) | (1 << b);
    }
    for (const nth of [0, 1, 2, 3, 9]) expect(nextPiece({ ...all, free }, nth)).toBeNull();

    // The friend stands at the first piece. Whoever came into the room later goes to the last.
    const by = standBy(pitOf(2, 0));
    const at = { x: by.x, y: AT.y + DEEPEST, z: by.z, heading: 0 };
    const beside = (you: number, friend: object) => {
      const { lens, street } = bent(2, 'sideways');
      const friends = new Map([[2, { id: 2, at, inside: false, ...friend }]]);
      Object.assign(street.game, { net: { session: { you } }, mates: { here: { friends } } });
      Object.assign((lens as unknown as { effects: object }).effects, { at: AT });
      lens.next();
      return lens;
    };
    expect(beside(3, {}).piece).toBe(n - 1);
    expect(beside(1, {}).piece).toBe(0);
    // (Behind a door, or up at the other end of the town, they brush nothing.)
    expect(beside(3, { inside: true }).piece).toBe(0);
    expect(beside(3, { at: { ...at, x: at.x + 90 } }).piece).toBe(0);
  });

  it('a friend who stands before the lens is drawn beside it, as the diggers are', () => {
    const { lens, wait, camera } = bent(1, 'sideways');
    Object.assign((lens as unknown as { effects: object }).effects, { at: AT });
    wait(1);
    const l = lens.line!;
    const half = toCity(AT, (l.eye.x + l.at.x) / 2, (l.eye.z + l.at.z) / 2);
    const to = lens.past(half.x, half.z)!;
    const eye = toCity(AT, l.eye.x, l.eye.z);
    const it = toCity(AT, l.at.x, l.at.z);
    const long = Math.hypot(it.x - eye.x, it.z - eye.z);
    const off = Math.abs((to.x - eye.x) * (it.z - eye.z) - (to.z - eye.z) * (it.x - eye.x)) / long;
    expect(off).toBeGreaterThan(1);
    expect(
      camera.position.distanceTo(camera.position.clone().set(to.x, camera.position.y, to.z)),
    ).toBeGreaterThan(1);
    // Whoever is out of the way stays where they are.
    const far = toCity(AT, l.eye.x + 9, l.eye.z + 9);
    expect(lens.past(far.x, far.z)).toEqual(far);
    lens.leave();
    expect(lens.past(half.x, half.z)).toEqual(half);
  });

  it('begins where the others have left off, and whoever goes down stands before it', () => {
    const cramped: string[] = [];
    for (let state = 1; state <= PIT_STATES; state++) {
      const all = FINDS.gnomes.pieces[state - 1]!;
      for (let free = 0; free < 1 << all; free += state > 2 ? 7 : 1) {
        const pit = pitOf(state, free);
        const by = standBy(pit);
        const lot = toLot(AT, by.x, by.z);
        expect(floorAt(state, lot.x, lot.z), `state ${state}, free ${free}`).not.toBeNull();
        const next = nextPiece(pit.dig!);
        if (next === null) continue;
        expect(free & (1 << next)).toBe(0);
        const g = GNOMES[brushed(state, next)!.gnome]!;
        expect(Math.hypot(g.x - lot.x, g.z - lot.z)).toBeLessThan(3.2);
        // He looks at it, a little to one side: from behind him it isn't behind his back.
        const it = toCity(AT, g.x, g.z);
        const way = Math.atan2(it.z - by.z, it.x - by.x);
        const past = Math.atan2(Math.sin(by.facing - way), Math.cos(by.facing - way));
        expect(Math.abs(past)).toBeGreaterThan(0.3);
        expect(Math.abs(past)).toBeLessThan(0.45);
        // And there is room behind him for the view, down in the pit: no wall stands before it.
        const back = state > 1 ? 4.2 : 3.4;
        const eye = toLot(AT, by.x - Math.cos(by.facing) * back, by.z - Math.sin(by.facing) * back);
        if (floorAt(state, eye.x, eye.z) === null) cramped.push(`state ${state}, piece ${next}`);
      }
    }
    expect([...new Set(cramped)]).toEqual([]);
  });
});

describe('they only move when nobody looks', () => {
  const pit = () => {
    const army = new Army(4, (1 << FINDS.gnomes.pieces[3]) - 1, COST);
    army.group.position.set(AT.x, AT.y, AT.z);
    army.group.rotation.y = AT.yaw;
    army.group.updateMatrixWorld(true);
    const camera = new PerspectiveCamera(70, 390 / 844, 0.1, 500);
    const said: string[] = [];
    const watching = new Watching((w) => said.push(w));
    /** Somebody stands on the lot at (u, v) and looks along `way` (radians there: 0 is +x) for so long. */
    const stand = (
      u: number,
      v: number,
      way: number,
      s: number,
      friends: { u: number; v: number; way: number }[] = [],
    ) => {
      const me = toCity(AT, u, v);
      const on = toCity(AT, u + Math.cos(way), v + Math.sin(way));
      camera.position.set(me.x - (on.x - me.x) * 2.5, AT.y + DEEPEST + 2.2, me.z - (on.z - me.z) * 2.5);
      camera.lookAt(on.x, AT.y + DEEPEST + 1.2, on.z);
      camera.updateMatrixWorld(true);
      const before = army.stood.map((o) => ({ ...o }));
      for (let t = 0; t < s; t += 0.05)
        watching.frame(0.05, {
          army,
          at: AT,
          camera,
          me: { x: u, z: v },
          friends: friends.map((f) => ({ x: f.u, z: f.v, way: f.way })),
          busy: false,
        });
      const moved = army.stood.flatMap((o, k) =>
        o.x !== before[k]!.x || o.z !== before[k]!.z || o.yaw !== before[k]!.yaw ? [k] : [],
      );
      return { moved, me: { u, v } };
    };
    const inPicture = (k: number) => {
      const p = toCity(AT, army.stood[k]!.x, army.stood[k]!.z);
      const q = new Vector3(p.x, AT.y + DEEPEST + tall(GNOMES[k]!) / 2, p.z).project(camera);
      return q.z < 1 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1;
    };
    return { army, stand, inPicture, said };
  };

  it('whoever is looked at stands as he stood; the others have turned to look back', () => {
    const { army, stand, inPicture } = pit();
    // Before the front rank, looking along it, then the other way about.
    const { moved, me } = stand(-13, -10.5, 0.35, 3);
    expect(moved.length).toBeGreaterThan(3);
    for (const k of moved) {
      expect(inPicture(k), `gnome ${k}`).toBe(false);
      const s = army.stood[k]!;
      expect(Math.abs(s.yaw - facing(me.u - s.x, me.v - s.z))).toBeLessThan(1e-9);
    }
  });

  it('nor does anybody move whom a friend looks at', () => {
    const alone = pit().stand(-13, -10.5, Math.PI, 3).moved;
    // A friend stands in the corner of the pit, and has them all before their eyes.
    const friend = { u: -17, v: -12, way: 0.75 };
    const seen = pit().stand(-13, -10.5, Math.PI, 3, [friend]).moved;
    expect(alone.length).toBeGreaterThan(20);
    for (const k of seen) expect(sees({ x: friend.u, z: friend.v, way: friend.way }, GNOMES[k]!.x, GNOMES[k]!.z)).toBe(false); // prettier-ignore
    expect(seen.length).toBeLessThan(alone.length / 2);
  });

  it('one of them comes along, a step behind, on the floor and in nobody’s way, and is noticed once', () => {
    const { army, stand, said, inPicture } = pit();
    const { moved } = stand(-14.8, -10.6, -2.4, 4);
    expect(moved).toContain(RESTLESS);
    const s = army.stood[RESTLESS]!;
    expect(floorAt(4, s.x, s.z)).toBe(DEEPEST);
    expect(inPicture(RESTLESS)).toBe(false);
    expect(Math.hypot(s.x + 14.8, s.z + 10.6)).toBeLessThan(7);
    for (const [k, o] of army.stood.entries())
      if (k !== RESTLESS) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(1.3);
    // They turn round, and there he is.
    stand(-14.8, -10.6, Math.atan2(s.z + 10.6, s.x + 14.8), 0.5);
    expect(inPicture(RESTLESS)).toBe(true);
    expect(said.filter((w) => w.startsWith('Wasn’t he'))).toHaveLength(1);
  });

  it('stands still while there is earth on him, and all of them while somebody brushes', () => {
    const army = new Army(4, 0, COST);
    for (const k of army.shown) expect(army.clean(k)).toBe(false);
    expect(new Army(4, 255, COST).clean(GENERAL)).toBe(true);
  });
});

describe('what is said', () => {
  it('has a line for every hobby and every piece, short enough for a phone', () => {
    for (const h of [...HOBBIES, 'ladle']) expect(GNOME_WORDS[h], h).toMatch(/^.{5,60}[.!?]$/);
    WORDS.pieces.forEach((l, k) => {
      expect(l).toHaveLength(FINDS.gnomes.pieces[k]!);
      for (const w of l) expect(w).toMatch(/^.{3,48}[.!?]$/);
    });
  });

  it('tells of each state, of the hall, and of the flag with and without a street', () => {
    for (let state = 1; state <= PIT_STATES; state++)
      expect(told('digDone', { find: 'gnomes', state })).toMatch(/\.$|!$|far\.$/);
    expect(told('digOpen', { find: 'gnomes' })).toContain('hall is open');
    expect(told('digDone', { find: 'gold', state: 1 })).toBeNull();
    expect(clonk('Mill Lane')).toBe(
      'Clonk! Somebody’s spade has hit something near Mill Lane. It isn’t a pipe.',
    );
    expect(clonk('')).not.toContain('near');
    expect(further('')).toMatch(/somewhere else now\.$/);
    expect(DIG.from).toBe(2_000);
  });
});
