import { BufferGeometry, Group, Mesh, MeshBasicMaterial, Vector3, type Object3D, type PerspectiveCamera } from 'three'; // prettier-ignore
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
import { CARS, DODGE, HATS, HEN } from '../../src/seat/rides/bump';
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

/** Some of the pieces, by what moves them, as things of their own. */
function only(r: DodgemsRide, joints: (joint: number) => boolean): Object3D {
  const all = new Group();
  for (const o of r.carrier.group.children.find((c) => c.name === 'pieces')!.children as (Mesh & {
    skeleton?: unknown;
  })[]) {
    // prettier-ignore
    const bone = o.geometry.getAttribute('skinIndex');
    const of: number[] = [];
    for (let i = 0; i < bone.count; i += 3) if (joints(bone.getX(i))) of.push(i, i + 1, i + 2);
    const g = new BufferGeometry();
    for (const k of ['position', 'skinIndex']) g.setAttribute(k, o.geometry.getAttribute(k));
    g.setIndex(of);
    all.add(Object.assign(new Mesh(g), { skeleton: o.skeleton }));
  }
  return all;
}
const HEN_JOINT = (j: number) => j >= PIECE.hen && j < PIECE.hen + 3;

describe('which car is mine', () => {
  const roof = standing(model);

  it('stands on the floor of the ride as it is drawn, and so does the ring round it', () => {
    const p = roof.geometry.getAttribute('position');
    const of = roof.geometry.index!;
    let floor = 0;
    for (let i = 0; i < of.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, of.getX(i + k)));
      const flat = Math.max(a!.y, b!.y, c!.y) - Math.min(a!.y, b!.y, c!.y) < 1e-4;
      // (As large as the floor, and under their heads.)
      const large = b!.clone().sub(a!).cross(c!.clone().sub(a!)).length() / 2;
      if (flat && large > 60 && a!.y < 1.5) floor = Math.max(floor, a!.y);
    }
    expect(DECK).toBeCloseTo(floor, 2);
  });

  it('is in one place of the picture, and its ring is there to be seen; and an arrow over it as they set off', () => {
    for (const [held, aspect] of Object.entries(HELD)) {
      const [across, up, ring, own, other]: number[][] = [[], [], [], [], []];
      const arrows = { early: [] as number[], late: 0, all: 0 };
      const cut: string[] = [];
      let next = 0.5;
      drives({ aspect, till: DODGE.bell }, (r, cam, t) => {
        const at = car(r).project(cam);
        across!.push(Math.abs(at.x));
        up!.push(at.y);
        const arrow = heights(r)(PIECE.arrow - PIECE.hats).y > 0.5;
        if (t < 8) arrows.early.push(arrow ? 1 : 0);
        else [arrows.late, arrows.all] = [arrows.late + (arrow ? 1 : 0), arrows.all + 1];
        if (t < next) return;
        next += 2.9;
        const cars = Array.from({ length: CARS }, (_, i) => [`car ${i}`, only(r, (j) => j === PIECE.cars + i)] as const); // prettier-ignore
        const seen = seenBy(cam, [['roof', roof], ['ring', only(r, (j) => j === PIECE.mark)], ['hats', only(r, (j) => j >= PIECE.hats && j < PIECE.hats + HATS)], ...cars], aspect > 1 ? 160 : 74); // prettier-ignore
        // (Is a post before it? Then there would be a good deal more of it without the roof.)
        const free = seenBy(cam, cars, aspect > 1 ? 160 : 74).part('car 0');
        if (seen.part('car 0') < free * 0.6 && seen.part('hats') < free) cut.push(`${t.toFixed(0)} s`);
        ring!.push(seen.part('ring'));
        own!.push(seen.part('car 0') + seen.part('ring'));
        other!.push(Math.max(...cars.slice(1).map(([k]) => seen.part(k))));
      });
      const at = (a: number[], u: number) => [...a].sort((p, q) => p - q)[Math.floor(u * (a.length - 1))]!;
      const plain = own!.filter((k, i) => k > other![i]!).length / own!.length;
      const f = (a: number[]) => [0.05, 0.5, 0.95].map((u) => at(a, u).toFixed(3)).join(' ');
      console.info(`dodgems, ${held}: my car aside ${f(across!)}, up ${f(up!)}; ring ${f(ring!)}; the largest car there ${(plain * 100).toFixed(0)} % of the time; arrow ${((100 * arrows.late) / arrows.all).toFixed(0)} % later on; cut off by something of the roof at ${cut.join() || 'no time'}`); // prettier-ignore
      expect(at(across!, 0.95), held).toBeLessThan(0.15);
      expect(at(up!, 0.95) - at(up!, 0.05), held).toBeLessThan(0.3);
      expect(ring!.filter((k) => k > 0.002).length / ring!.length, held).toBeGreaterThan(0.9);
      expect(plain, held).toBeGreaterThan(0.7);
      expect(cut.length / own!.length, `${held}: ${cut.join()}`).toBeLessThan(0.1);
      expect(Math.min(...arrows.early), held).toBe(1);
      expect(arrows.late / arrows.all, held).toBeLessThan(0.35);
    }
  }, 120_000);

  it('goes round to whoever has won: never over their heads, never in a spin, and not through a post or a pile of hats', () => {
    const [look, was, at] = [new Vector3(), new Vector3(), new Vector3()];
    const won = new Set<boolean>();
    for (let seed = 0; seed < 8; seed++)
      for (const [held, aspect] of Object.entries(HELD)) {
        const as = `${held}, round ${seed}`;
        let [down, turns, post, hats] = [0, 0, 99, 99];
        drives({ aspect, seed, till: 82 }, (r, cam, t) => {
          cam.getWorldDirection(look);
          if (t > DODGE.bell) {
            const by = Math.atan2(was.z, was.x) - Math.atan2(look.z, look.x);
            turns = Math.max(turns, Math.abs(by - 2 * Math.PI * Math.round(by / (2 * Math.PI))) * 30);
            down = Math.max(down, -look.y);
            const p = cam.position;
            for (const x of [-10, 0, 10])
              for (const z of [-6.15, 6.15]) post = Math.min(post, Math.hypot(p.x - x, p.z - z));
            for (let i = 0; i < CARS; i++)
              if (r.carrier.top(i, at).y > p.y - 0.1)
                hats = Math.min(hats, Math.hypot(p.x - at.x, p.z - at.z));
          }
          was.copy(look);
          won.add(r.floor().tallest === 0);
        });
        // (Straight down is 1. A thing nearer than that would be larger than the glass.)
        expect(down, as).toBeLessThan(0.6);
        expect(turns, as).toBeLessThan(3.2);
        expect(post, as).toBeGreaterThan(0.8);
        expect(hats, as).toBeGreaterThan(0.6);
      }
    expect(won.size).toBe(2);
  }, 60_000);

  it('sees the hen sit down, with no post before her, whoever has won', () => {
    // The posts of its roof, from the kerb up to the rim, and all the rest of what stands there.
    const [posts, rest_] = [new Mesh(roof.geometry.clone()), new Mesh(roof.geometry.clone())];
    const p = roof.geometry.getAttribute('position');
    const all = [...(roof.geometry.index!.array as Uint32Array)];
    const isPost = (k: number) => Math.abs(Math.abs(p.getZ(k)) - 6.15) < 0.2 && [-9.9, 0, 9.9].some((x) => Math.abs(p.getX(k) - x) < 0.2); // prettier-ignore
    const [of, other]: number[][] = [[], []];
    for (let i = 0; i < all.length; i += 3) {
      const tri = all.slice(i, i + 3);
      const ys = tri.map((k) => p.getY(k));
      (tri.every(isPost) && Math.max(...ys) - Math.min(...ys) > 3 ? of : other)!.push(...tri);
    }
    expect(of!.length / 3).toBeGreaterThanOrEqual(6 * 8);
    posts.geometry.setIndex(of!);
    rest_.geometry.setIndex(other!);
    const won = new Set<boolean>();
    for (let seed = 0; seed < 6; seed++)
      for (const [held, aspect] of Object.entries(HELD)) {
        let next = 80.7;
        drives({ aspect, seed, till: 84 }, (r, cam, t) => {
          if (t < next) return;
          next += 1.1;
          const best = r.floor().tallest;
          won.add(best === 0);
          const [hen, seat] = [only(r, HEN_JOINT), only(r, (j) => j === PIECE.cars + best)];
          const rest = only(r, (j) => !HEN_JOINT(j) && j !== PIECE.cars + best && j < PIECE.mark);
          const w = aspect > 1 ? 160 : 74;
          const seen = seenBy(cam, [['hen', hen], ['car', seat], ['rest', rest], ['roof', rest_], ['post', posts]], w); // prettier-ignore
          const free = seenBy(
            cam,
            [
              ['hen', hen],
              ['car', seat],
            ],
            w,
          );
          const as = `${held}, round ${seed}, ${t.toFixed(1)} s`;
          // (Upright she only flies into the picture.) All of her but for a pole of somebody's car, and as large as can be.
          if (t > 81.5) {
            expect(seen.part('hen'), as).toBeGreaterThan(free.part('hen') * 0.8);
            expect(seen.part('hen'), as).toBeGreaterThan(0.004);
          }
          expect(seen.part('car'), as).toBeGreaterThan(free.part('car') * 0.35);
          // And no post before any of it: her, the hats she sits on, or whoever has won. (Behind them there may be one.)
          const pile = r.carrier.bump.pile(best).map((h) => PIECE.hats + h);
          const nest = only(r, (j) => HEN_JOINT(j) || j === PIECE.cars + best || pile.includes(j));
          const all = seenBy(cam, [['nest', nest]], w).part('nest');
          expect(seenBy(cam, [['nest', nest], ['post', posts]], w).part('nest'), as).toBeGreaterThan(all * 0.97); // prettier-ignore
        });
      }
    expect(won.size).toBe(2);
  }, 120_000);
});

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
