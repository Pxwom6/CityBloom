import { MeshBasicMaterial, Vector3, type Mesh, type Object3D, type PerspectiveCamera } from 'three';
import { describe, expect, it } from 'vitest';
import type { DriveWord } from '../../relay/street';
import { dressed } from '../../src/client/parkModels';
import { PLAIN } from '../../src/look/look';
import type { Person } from '../../src/look/person';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import recipe from '../../src/models/recipes/park/dodgems';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import type { Sat } from '../../src/seat/ridden';
import { CARS, DODGE, HEN } from '../../src/seat/rides/bump';
import { DodgemsCarrier, DodgemsRide } from '../../src/seat/rides/dodgems';
import { bare, DECK } from '../../src/seat/rides/floor';
import { PIECE } from '../../src/seat/rides/pieces';
import { HeardDrive, WAYS } from '../../src/seat/rides/wheels';
import { seated } from '../../src/seat/sit';
import { GONE } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { eyeOn, HELD, seenBy, standing } from './seen';
import { Player } from './thumbs';

/** The dodgems as they are drawn and driven (src/seat/rides/dodgems.ts, floor.ts); the rule itself is in dodgems.test.ts. */

const model = dressed(
  makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, { kind: 'civic', def: 'dodgems', design: 1 }), // prettier-ignore
);
const thing = { id: 9, kind: 'dodgems', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
const SHIRT = '#3a7bd8';

function drawn() {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => (model.turns ?? []).map((_, i) => i * 0.3),
    carry: (_: number, who: object, a: readonly number[] | null) => void (a ? by.set(who, a) : by.delete(who)), // prettier-ignore
  } as unknown as ParkPicture;
  return { picture, by };
}

interface Round {
  steady?: boolean;
  calm?: boolean;
  aspect?: number;
  mates?: Sitter[];
  /** Till when (s). */
  till?: number;
  seed?: number;
  /** Which way the thumb is on the glass (radians to the right of straight up); null: it isn't. */
  thumb?: (t: number, r: DodgemsRide) => number | null;
}
/** A round as a player has it, in moments of a thirtieth of a second; with nothing else said, they play to win. */
function drives(
  o: Round,
  each: (r: DodgemsRide, cam: PerspectiveCamera, t: number, me: Person) => void,
): DodgemsRide {
  const { mates = [], calm = false, aspect = HELD.sideways, till = DODGE.seconds } = o;
  const r = new DodgemsRide(thing, drawn().picture);
  r.steady = o.steady ?? false;
  r.dresses(PLAIN, SHIRT);
  const me = seated(bare(PLAIN), SHIRT);
  r.pose(me);
  const s = { seat: 0, mates, up: 0, handsUp: false, thumb: null as { x: number; y: number } | null, clock: 0, speed: 0, calm, soft: false, nameOf: (id: number) => (id === 3 ? 'Theo' : 'Maximiliana von Blum') }; // prettier-ignore
  const plays = new Player(o.seed ?? 5);
  const dt = 1 / 30;
  r.place({ all: mates, t: 0, dt: 0, time: 0, mine: 0, eyes: true, out: false });
  eyeOn(r, s as unknown as Sat, 0, aspect);
  for (let t = dt; t < till; t += dt) {
    s.clock = t;
    let a: number | null;
    if (o.thumb) a = o.thumb(t, r);
    else {
      const way = plays.push(r.carrier.bump, 0, t) & 31;
      a = way ? ((way - 1) * 2 * Math.PI) / WAYS - r.floor().yaw : null;
    }
    s.thumb = a === null ? null : { x: Math.sin(a), y: Math.cos(a) };
    r.place({ all: mates, t, dt, time: t, mine: 0, eyes: true, out: true });
    const cam = eyeOn(r, s as unknown as Sat, dt, aspect);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    each(r, cam, t, me);
  }
  return r;
}
const car = (r: DodgemsRide, i = 0, high = 0.7) => {
  const { x, z } = r.carrier.car(i);
  return new Vector3(x, DECK + high, z);
};

describe('driving with a thumb', () => {
  it('goes the way one pushes, as one sees it, however one looks at it', () => {
    for (const aspect of Object.values(HELD))
      for (const steady of [false, true])
        for (const [way, a] of [
          ['away', 0],
          ['right', Math.PI / 2],
          ['here', Math.PI],
          ['left', -Math.PI / 2],
        ] as const) {
          // (Pushed for less than a second: before anybody can have run into them, and before the view has come round.)
          let from: { cam: PerspectiveCamera; at: Vector3 } | null = null;
          let to = new Vector3();
          drives({ aspect, steady, till: 4, thumb: (t) => (t > 2.9 ? a : null) }, (r, cam, t) => {
            if (t < 3) from = { cam, at: car(r) };
            else to = car(r);
          });
          const { cam, at } = from!;
          const went = to.clone().sub(at);
          const [right, , back] = [0, 1, 2].map((i) =>
            went.dot(new Vector3().setFromMatrixColumn(cam.matrixWorld, i)),
          ) as [number, number, number];
          const as = `${way}, ${aspect > 1 ? 'sideways' : 'upright'}${steady ? ', steady' : ''}`;
          // (From the side the kerb is right behind them there.)
          if (way === 'away') expect(-back, as).toBeGreaterThan(steady ? 0.3 : 1);
          if (way === 'here') expect(back, as).toBeGreaterThan(0.2);
          if (way === 'right') expect(right, as).toBeGreaterThan(0.35);
          if (way === 'left') expect(right, as).toBeLessThan(-0.35);
        }
  });

  it('is somewhere in the middle of the picture all round, from under the wires; the view never spins, and finds the hen', () => {
    for (const [held, aspect] of Object.entries(HELD))
      for (const steady of [false, true]) {
        const as = `${held}${steady ? ', steady' : ''}`;
        const off = { across: 0, up: 0, down: 0 };
        const at = new Vector3();
        let [n, out, near, high, was, turns, hen] = [0, 0, 99, 0, NaN, 0, 0];
        drives({ aspect, steady }, (r, cam, t) => {
          // (Once it is over it is the hen they look at.)
          if (t > DODGE.nest) {
            at.setFromMatrixPosition(r.carrier.hen).project(cam);
            hen = Math.max(hen, Math.abs(at.x), Math.abs(at.y));
          }
          if (t > DODGE.bell) return;
          at.copy(car(r)).project(cam);
          n++;
          if (Math.abs(at.x) > 0.6 || at.y < -0.85 || at.y > 0.35) out++;
          off.across = Math.max(off.across, Math.abs(at.x));
          off.up = Math.max(off.up, at.y);
          off.down = Math.min(off.down, at.y);
          near = Math.min(near, cam.position.distanceTo(car(r)));
          high = Math.max(high, cam.position.y);
          const { yaw } = r.floor();
          const by = Math.abs(yaw - was - 2 * Math.PI * Math.round((yaw - was) / (2 * Math.PI))) * 30;
          if (t > 0.1) turns = Math.max(turns, by);
          was = yaw;
        });
        expect(out / n, `${as}: ${JSON.stringify(off)}`).toBeLessThan(0.02);
        expect(Math.max(off.across, off.up, -off.down), as).toBeLessThan(1);
        expect(hen, as).toBeLessThan(0.95);
        expect(near, as).toBeGreaterThan(3);
        // (The rim hangs down to 3.95 m, and the wires at 4.5. From the side one looks in over the one, between the others.)
        if (!steady) expect(high, as).toBeLessThan(3.8);
        // At most this many radians a second, whatever hits them.
        expect(turns, as).toBeLessThan(steady ? 0.001 : 3.2);
      }
  }, 60_000);

  it('they see themselves, hats and all, whatever stands about', () => {
    const roof = standing(model);
    /** The back of a head with a hat pulled down over it is no more than this of the picture; and less is nothing. */
    const HARDLY = 0.0005;
    for (const [held, aspect] of Object.entries(HELD)) {
      let next = 4;
      const all: number[] = [];
      const before: string[] = [];
      drives({ aspect, till: 77 }, (r, cam, t, me) => {
        if (t < next) return;
        next += 2.3;
        const { group } = r.carrier;
        const kinds: (readonly [string, Object3D])[] = [['roof', roof], ...group.children.map((o) => [o.name, o] as const), ['me', me.group]]; // prettier-ignore
        me.group.updateMatrixWorld(true);
        const seen = seenBy(cam, kinds, aspect > 1 ? 160 : 74);
        all.push(seen.part('me'));
        // (What is there instead, just where their head is.)
        const p = car(r, 0, 1.4).project(cam);
        if (all.at(-1)! < HARDLY) before.push(`${t.toFixed(1)} s: ${seen.at[Math.floor((1 - p.y) * 0.5 * seen.h) * seen.w + Math.floor((p.x + 1) * 0.5 * seen.w)]}`); // prettier-ignore
      });
      const hidden = all.filter((k) => k < HARDLY).length / all.length;
      expect(
        hidden,
        `${held}: ${all.map((k) => (k * 100).toFixed(2)).join(' ')}; ${before.join()}`,
      ).toBeLessThan(0.1);
    }
  }, 120_000);
});

/** How high the middle of each hat is just now (m), as the graphics chip is told. */
const heights = (r: { carrier: DodgemsCarrier }) => {
  const mesh = r.carrier.group.children.find((o) => o.name === 'pieces')!.children[0] as Mesh & { skeleton: { boneTexture: { image: { data: Float32Array } } } }; // prettier-ignore
  const { data } = mesh.skeleton.boneTexture.image;
  return (hat: number) => new Vector3().fromArray(data, (PIECE.hats + hat) * 16 + 12);
};

describe('the piles', () => {
  it('stand on the heads they belong to, one hat over the other, and never higher than the hen can sit', () => {
    let [seen, tall] = [0, 0];
    drives({}, (r, _, t) => {
      if (t < 1 || Math.round(t * 30) % 20) return;
      const at = heights(r);
      for (let i = 0; i < CARS; i++) {
        const pile = r.carrier.bump.pile(i);
        // (Some are in the air just now.)
        const { x, z } = r.carrier.car(i);
        const all = pile.map(at);
        if (all.some((p) => Math.hypot(p.x - x, p.z - z) > 0.95)) continue;
        for (let k = 1; k < all.length; k++) if (all[k]!.y - all[k - 1]!.y > 0.04) seen++;
        tall = Math.max(tall, r.carrier.top(i, new Vector3()).y);
      }
    });
    expect(seen).toBeGreaterThan(500);
    expect(tall).toBeGreaterThan(2.6);
    expect(tall).toBeLessThan(4.4);
  });

  it('are light enough: nine cars, all the hats and a hen in two draws, and no more of it than half a ride of teacups', () => {
    const r = drives({ till: 1 }, () => {});
    expect(r.floor().triangles).toBeLessThan(23_000);
    expect(r.carrier.group.children.find((o) => o.name === 'pieces')!.children).toHaveLength(2);
  });

  it('get a hen on top of the tallest, who is on it for the photo', () => {
    const r = drives({ till: DODGE.photo }, () => {});
    const best = r.floor().tallest;
    const top = r.carrier.top(best, new Vector3());
    const hen = new Vector3().setFromMatrixPosition(r.carrier.hen);
    expect(hen.distanceTo(top)).toBeLessThan(0.05);
    expect(best).not.toBe(HEN);
    // Both of them are on the photo: the winner with the hen, and the player with whatever is left.
    const s = { seat: 0, mates: [] } as unknown as Sat;
    expect(r.twoInOne()).toBe(best !== 0);
    for (const [nth, who] of [
      [0, best],
      [1, 0],
    ] as const) {
      const cam = eyeOn(r, { ...s, calm: false } as Sat, 0, 1);
      const [look, up] = [new Vector3(), new Vector3()];
      cam.fov = r.photographer(s, cam, look, up, nth);
      cam.lookAt(look.add(cam.position));
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld(true);
      for (const p of [car(r, who, 0.5), r.carrier.top(who, new Vector3())]) {
        p.project(cam);
        expect(Math.max(Math.abs(p.x) * 2, Math.abs(p.y)), `${nth}`).toBeLessThan(1);
      }
    }
  });
});

describe('what is said on the way', () => {
  it('is short enough for a phone, however long a friend’s name is, and tells them who the hen has picked', () => {
    const mates = [1, 2, 3].map((q): Sitter => ({
      id: q + 1,
      seat: q,
      hands: false,
      look: PLAIN,
      shirt: SHIRT,
    }));
    const all = new Set<string>();
    for (let seed = 0; seed < 14; seed++) {
      let last = '';
      const r = drives({ mates: seed % 3 ? mates : [], seed }, (r, _, t) => {
        const line = r.tells();
        if (line) all.add((last = line));
        if (t > 87) return;
        const cap = r.caption();
        expect(cap.length, cap).toBeLessThanOrEqual(48);
        expect(cap).toMatch(/^\S.* · \S.*$/);
        // (Only the hen is written small.)
        expect(cap).not.toMatch(/theo|The hen/);
      });
      expect(last).toMatch(r.floor().tallest === 0 ? /YOURS\. You win!/ : /^The hen picks ((Maximiliana…|Theo)’s!|somebody else’s\. Next time!)$/); // prettier-ignore
      expect(r.words().said.length).toBeLessThanOrEqual(60);
    }
    for (const line of all) expect(line.length, line).toBeLessThanOrEqual(42);
    for (const some of ['Nose to nose!', 'has YOUR hat!', 'own hat', 'Ten seconds!', 'You win!'])
      expect([...all].some((l) => l.includes(some)), some).toBe(true); // prettier-ignore
  });
});

describe('whoever only looks on', () => {
  it('has every car and every hat where they are, from the words that are said', () => {
    const left = 5_000_000;
    const heard = new HeardDrive();
    const { picture, by } = drawn();
    const watch = new DodgemsCarrier(thing, picture);
    const [wrong, near] = [[] as string[], [] as number[]];
    const slow: { at: number; d: DriveWord }[] = [];
    const r = drives({}, (r, _, t) => {
      const now = left + t * 1000;
      const d = r.drives.own.word(now, 1, 0);
      if (d) slow.push({ at: now + 90, d });
      while (slow.length && slow[0]!.at <= now) heard.hear([9, 0, left, GONE, 0], slow.shift()!.d);
      if (Math.round(t * 30) === 3) heard.hear([9, 0, left, GONE, 0], undefined);
      const all = [{ id: 2, seat: 0, hands: false, drove: heard.now, look: PLAIN, shirt: SHIRT }];
      watch.show({ all, t, dt: 1 / 30, time: t, left });
      if (t < 1) return;
      for (let i = 0; i < CARS; i++) {
        const [a, b] = [r.carrier.car(i), watch.car(i)];
        near.push(Math.hypot(a.x - b.x, a.z - b.z));
        if (t > 80 && r.carrier.bump.pile(i).join() !== watch.bump.pile(i).join()) wrong.push(`${t.toFixed(1)} s, car ${i}`); // prettier-ignore
      }
    });
    near.sort((a, b) => a - b);
    // A tenth of a second or two late with every push, and mostly within a hand's breadth all the same.
    expect(near[Math.floor(near.length * 0.5)]).toBeLessThan(0.05);
    expect(near[Math.floor(near.length * 0.95)]).toBeLessThan(1.5);
    expect(wrong).toEqual([]);
    expect(watch.bump.done.length).toBe(r.carrier.bump.done.length);
    // The city's own cars are away meanwhile, and stand where they stood when all is over.
    expect([...by.values()]).toEqual([(model.turns ?? []).map((_, i) => i * 0.3)]);
    watch.dispose();
    expect(by.size).toBe(0);
  });

  it('knows it by name, and that there is one floor for everybody', () => {
    expect(roundOf(thing)).toBe(88);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the dodgems');
  });
});
