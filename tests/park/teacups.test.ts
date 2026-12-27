import {
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  Vector3,
  type InstancedMesh,
  type Object3D,
} from 'three';
import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import { parseSettings } from '../../src/client/settings';
import type { ClientWorld } from '../../src/client/world';
import { PLAIN } from '../../src/look/look';
import { HATS } from '../../src/look/wardrobe';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe } from '../../src/models/kit/recipe';
import { CUP, SEAT, WHEEL } from '../../src/models/park/teacup';
import recipe from '../../src/models/recipes/park/teacups';
import type { ParkPicture } from '../../src/render/parkPicture';
import type { Sitter } from '../../src/seat/crew';
import { Hands } from '../../src/seat/hands';
import { oneForAll, rideName, roundOf } from '../../src/seat/ridable';
import type { Sat } from '../../src/seat/ridden';
import { Riders, type Seen as SeenRider } from '../../src/seat/riders';
import { overAt } from '../../src/seat/rides/cup';
import { Watched } from '../../src/seat/rides/replay';
import {
  bubblesOver,
  cupOf,
  CUPS,
  OVER,
  settles,
  SETTLES,
  SPIN,
  Stir,
  surpriseOf,
  TEA,
  TO_A_CUP,
} from '../../src/seat/rides/stir';
import { TeacupsCarrier, TeacupsRide } from '../../src/seat/rides/teacups';
import { seated } from '../../src/seat/sit';
import { GONE } from '../../src/seat/together';
import type { ParkThing } from '../../src/sim/park/plan';
import { eyeOn, HELD, seenBy, standing } from './seen';

/** The teacups, sat in (src/seat/rides): docs/plans/theme-park.md, "The teacups". */

const made = makeDesign(readRecipe(JSON.parse(JSON.stringify(recipe))).recipe!, {
  kind: 'civic',
  def: 'teacups',
  design: 1,
});
const model = dressed(made);
const thing = { id: 9, kind: 'teacups', u: 0, v: 60, turn: 0, y: 0 } as unknown as ParkThing;
const turns = model.turns!;
const floor = turns.findIndex((q) => !q.on);
const TAU = Math.PI * 2;

function drawn(stood = 0) {
  const by = new Map<object, readonly number[]>();
  const picture = {
    models: { get: () => model },
    plain: new MeshBasicMaterial(),
    angles: () => turns.map((_, i) => stood * (i + 1)),
    carry: (_: number, who: object, a: readonly number[] | null) =>
      void (a ? by.set(who, a) : by.delete(who)),
  } as unknown as ParkPicture;
  return { picture, by };
}
const sitter = (id: number, seat: number, hands = false): Sitter => ({
  ...{ id, seat, hands, look: PLAIN, shirt: '#d8433b' },
});
const sat = (seat: number, mates: Sitter[], calm = false) => ({
  ...{ seat, mates, up: 0, handsUp: false, clock: 3, speed: 0, calm, soft: false },
});
const named = (r: Object3D, name: string) => r.children.filter((o) => o.name === name);

/** A round of the sums alone: `held` says who has their hands on the wheel. */
function run(
  held: (t: number, seat: number, s: Stir) => boolean,
  seats: readonly number[] = [0],
  dt = 1 / 60,
  each: (s: Stir, t: number) => void = () => {},
) {
  const s = new Stir();
  const w = new Watched();
  const over: { t: number; cup: number }[] = [];
  for (let t = dt; t < TEA.seconds; t += dt) {
    const on = seats.map((q) => [q, { player: true, moves: w.moves(q, held(t, q, s), t, undefined, 0) }] as const); // prettier-ignore
    s.to(t, new Map(on), (cup) => over.push({ t, cup }));
    each(s, t);
  }
  return { s, over };
}
/** Hands on it whenever it is there to be turned. */
const always = (t: number, seat: number, s: Stir) => {
  const c = s.cup(cupOf(seat));
  return t > 5 && !bubblesOver(c) && !settles(c);
};

describe('a cup and its wheel', () => {
  it('turns slowly by itself, off gently and home gently, and has done with it in a minute', () => {
    const { s, over } = run(() => false);
    expect(over).toEqual([]);
    expect(s.round(0)).toBe(0);
    expect(s.idle / TAU).toBeGreaterThan(1.5);
    expect(s.goes).toBe(0);
    expect(roundOf(thing)).toBe(TEA.seconds);
    expect(TEA.seconds).toBeLessThan(70);
    expect(oneForAll(thing)).toBe(true);
    expect(rideName(thing, true)).toBe('the teacups');
  });

  it('turns the faster the more hands there are on it, and bubbles over the sooner', () => {
    const seats = [0, 1, 2, 3];
    const firsts = seats.map((n) => run(always, seats.slice(0, n + 1)).over);
    // Alone it is worth the while; all four have it over the rim in half the time, and oftener.
    expect(firsts[0]![0]!.t).toBeGreaterThan(9);
    expect(firsts[0]![0]!.t).toBeLessThan(14);
    expect(firsts[0]!.length).toBeGreaterThanOrEqual(3);
    for (const n of [1, 2, 3]) expect(firsts[n]![0]!.t).toBeLessThan(firsts[n - 1]![0]!.t - 0.4);
    expect(firsts[3]![0]!.t - 5).toBeLessThan((firsts[0]![0]!.t - 5) * 0.5);
    expect(firsts[3]!.length).toBeGreaterThan(firsts[0]!.length);
  });

  it('has another surprise in it every time, all three of them for one alone, and the lot for friends who go at it', () => {
    expect(run(always).over).toHaveLength(3);
    for (const n of [2, 3, 4]) {
      const { over } = run(always, [0, 1, 2, 3].slice(0, n));
      expect(over).toHaveLength(4);
      // (So there is time to laugh about the last one, too.)
      expect(over[3]!.t).toBeLessThan(TEA.seconds - OVER - 2);
    }
    expect([1, 2, 3, 4, 5].map(surpriseOf)).toEqual(['hats', 'beards', 'ducks', 'all', 'all']);
  });

  it('goes over the rim for one alone, too, whose friends only sit there', () => {
    const { over } = run((t, seat, s) => seat === 0 && always(t, 0, s), [0, 1, 2, 3]);
    expect(over.length).toBeGreaterThanOrEqual(2);
    expect(over[0]!.t - 5).toBeGreaterThan(9);
    expect(over[0]!.t - 5).toBeLessThan(16);
  });

  it('is never faster than is good for anybody, and never changes its mind at once', () => {
    let [most, worst, was] = [0, 0, 0];
    run(always, [0, 1, 2, 3], 1 / 60, (s) => {
      // (The floor turns the same way round, under it.)
      const goes = s.speed(0) + s.goes * SPIN.floor;
      most = Math.max(most, goes);
      worst = Math.max(worst, Math.abs(goes - was) * 60);
      was = goes;
    });
    // Three seconds for once round, at its very fastest; and more than a second from the one pace to the next.
    expect(TAU / most).toBeGreaterThan(2.7);
    expect(worst).toBeLessThan(1.4);
  });

  it('throws everybody’s hands off as it bubbles over, and they have to be put there anew', () => {
    // One holds on whatever happens.
    const { s, over } = run((t) => t > 5);
    expect(over).toHaveLength(1);
    expect(s.cup(0).times).toBe(1);
    // … and whoever puts them back while it still settles has them there when it is ready.
    const again = run((t, _, q) => t > 5 && !(q.cup(0).ago < 1));
    expect(again.over.length).toBeGreaterThanOrEqual(3);
    for (const [i, o] of again.over.slice(1).entries())
      expect(o.t - again.over[i]!.t).toBeGreaterThan(OVER + SETTLES + 3);
  });

  it('leaves the other cups to themselves', () => {
    const { s, over } = run(always, [0, 5]);
    expect(new Set(over.map((o) => o.cup))).toEqual(new Set([0, 1]));
    expect(s.cup(2).times).toBe(0);
    expect(s.round(2)).toBe(0);
  });

  it('is the same on a slow page as on a quick one', () => {
    // (Told when, a page's own frames don't matter: tests/park/sameEverywhere.test.ts.)
    const moves = [{ tick: 312, said: 0, out: true }];
    const at = (dt: number) => {
      const s = new Stir();
      for (let t = dt; t < 30; t += dt) s.to(t, new Map([[0, { player: true, moves }]]));
      s.to(30, new Map([[0, { player: true, moves }]]));
      return [s.round(0), s.cup(0).times, s.floor];
    };
    expect(at(1 / 120)).toEqual(at(1 / 9));
  });
});

describe('the cups', () => {
  it('stand where the city has them, three of them with an inside, and the city’s own are away meanwhile', () => {
    const { picture } = drawn();
    const c = new TeacupsCarrier(thing, picture);
    c.show({ all: [], t: 0, dt: 0, time: 1, mine: 0 });
    const cups = named(c.group, 'cup').map((o) => new Vector3().setFromMatrixPosition(o.matrix));
    expect(cups).toHaveLength(CUPS);
    const ats = turns.filter((q) => q.on === floor + 1).map((q) => q.at);
    expect(ats).toHaveLength(6);
    const taken = cups.map((p) => ats.findIndex(([x, , z]) => Math.hypot(x - p.x, z - p.z) < 1e-6));
    expect(new Set(taken).size).toBe(CUPS);
    expect(taken).not.toContain(-1);
    // Their own of the city are put away, the others are there.
    const [machine] = named(c.group, 'machine');
    expect(machine!.children.filter((o) => !o.visible)).toHaveLength(CUPS);
    // No cup touches the next one, however it is turned: its handle and its saucer reach furthest.
    for (const p of cups)
      for (const q of ats)
        if (Math.hypot(q[0] - p.x, q[2] - p.z) > 0.1)
          expect(Math.hypot(q[0] - p.x, q[2] - p.z)).toBeGreaterThan(2.1 + 2.17);
    c.dispose();
  });

  it('come to a stop for whoever gets on, from wherever they were, and are the park’s again afterwards', () => {
    const { picture, by } = drawn(0.4);
    const c = new TeacupsCarrier(thing, picture);
    const at = () => [...by.get(c)!];
    c.show({ all: [], t: 0, dt: 0, time: 1, mine: 0, eyes: true });
    let was = at();
    was.forEach((a, i) => expect(a).toBeCloseTo(0.4 * (i + 1), 6));
    for (let i = 0; i < 200; i++) {
      c.show({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0, eyes: true });
      const now = at();
      // (A quarter of a turn a second at most, and that for a moment.)
      now.forEach((a, k) => expect(Math.abs(a - was[k]!)).toBeLessThan(0.025));
      was = now;
    }
    c.show({ all: [], t: 0, dt: 1 / 60, time: 1, mine: 0, eyes: true });
    expect(at()).toEqual(was);
    c.dispose();
    expect(by.size).toBe(0);
  });

  it('have everybody on a lump of sugar, face to face, hands on the doughnut and never through each other', () => {
    const c = new TeacupsCarrier(thing, drawn(0.7).picture);
    const all = [0, 1, 2, 3].map((q) => sitter(q + 2, q, true));
    for (let t = 1 / 30; t < 9; t += 1 / 30) c.show({ all, t, dt: 1 / 30, time: t + 1 });
    const people = named(c.group, 'people')[0]!.children.slice(0, 4);
    const [cup] = named(c.group, 'cup');
    const mid = new Vector3().setFromMatrixPosition(cup!.matrix);
    const hips = people.map((p) => new Vector3(0, 0.74, 0).applyMatrix4(p.matrix));
    for (const [i, h] of hips.entries()) {
      expect(Math.hypot(h.x - mid.x, h.z - mid.z)).toBeCloseTo(SEAT.out, 3);
      // They look at the middle of it.
      const ahead = new Vector3(1, 0, 0).transformDirection(people[i]!.matrix);
      expect(ahead.dot(new Vector3(mid.x - h.x, 0, mid.z - h.z).normalize())).toBeCloseTo(1, 4);
      for (const o of hips.slice(i + 1)) expect(o.distanceTo(h)).toBeGreaterThan(1.4);
      // Their back is inside the cup.
      const back = new Vector3(-0.2, 0.9, 0).applyMatrix4(people[i]!.matrix);
      expect(Math.hypot(back.x - mid.x, back.z - mid.z)).toBeLessThan(CUP.in);
    }
    // The first two sit opposite each other.
    expect(hips[0]!.distanceTo(hips[1]!)).toBeCloseTo(2 * SEAT.out, 3);
    c.dispose();
  });

  it('have guests in them until players come, who lend a hand but never in more than three cups', () => {
    const count = (seats: number[], mine: number) => {
      const c = new TeacupsCarrier(thing, drawn().picture);
      c.show({ all: seats.map((s, i) => sitter(i + 2, s)), t: 5, dt: 0, time: 1, mine });
      const n = named(c.group, 'people')[0]!.children.length;
      c.dispose();
      return n;
    };
    // (Two in a cup without players.)
    expect([count([], 0), count([1], 0), count([1, 2, 3], 0), count([1, 2, 3, 4], 0)]).toEqual([7, 7, 7, 9]);
  });

  it('take nobody by surprise who gets on for another round', () => {
    const c = new TeacupsCarrier(thing, drawn().picture);
    c.mine = true;
    for (let t = 0.1; t < 20; t += 0.1) c.show({ all: [], t, dt: 0.1, time: t, mine: 0, eyes: true });
    expect(c.stir.cup(0).times).toBe(1);
    c.mine = false;
    const was = c.cup(0).at.clone();
    c.show({ all: [], t: 0, dt: 0.016, time: 30, mine: 0, eyes: true });
    expect(c.stir.cup(0)).toMatchObject({ times: 0, round: 0, spin: 0 });
    // It stands where the last round left it: nothing jumps.
    c.cup(0).at.elements.forEach((n, i) => expect(n).toBeCloseTo(was.elements[i]!, 1));
    c.dispose();
  });
});

/** A round as a player has it, in moments of a thirtieth of a second. */
function sits(
  o: { seat?: number; mates?: Sitter[]; calm?: boolean; steady?: boolean; aspect?: number; stood?: number },
  each: (r: TeacupsRide, cam: PerspectiveCamera, t: number, s: Sat & { up: number }) => void | boolean,
  hands: (t: number, r: TeacupsRide) => boolean = (t, r) => always(t, o.seat ?? 0, r.carrier.stir),
) {
  const { seat = 0, mates = [], calm = false, aspect = HELD.sideways } = o;
  const r = new TeacupsRide(thing, drawn(o.stood ?? 0.3).picture);
  r.steady = o.steady ?? false;
  const s = { ...sat(seat, mates, calm) };
  const dt = 1 / 30;
  for (let t = dt; t < TEA.seconds; t += dt) {
    s.clock = t + 1;
    s.handsUp = hands(t, r);
    s.up = s.handsUp ? Math.min(1, s.up + dt * 6) : Math.max(0, s.up - dt * 6);
    r.place({ all: mates, t, dt, time: t + 1, mine: seat, eyes: true, out: true });
    s.speed = r.speedAt();
    if (each(r, eyeOn(r, s, dt, aspect), t, s) === false) break;
  }
  return r;
}

describe('what there is to see from a cup', () => {
  const stands = standing(model);
  const kinds = (r: TeacupsRide, friends: number): (readonly [string, Object3D])[] => {
    const { group } = r.carrier;
    return [
      ['park', stands],
      ...named(group, 'machine').map((o) => ['park', o] as const),
      ...named(group, 'pot').map((o) => ['pot', o] as const),
      ...named(group, 'cup').map((o) => ['cup', o] as const),
      ...named(group, 'wheel').map((o) => ['wheel', o] as const),
      ...named(group, 'tea').map((o) => ['tea', o] as const),
      ...named(group, 'pour').filter((o) => o.visible).map((o) => ['pour', o] as const), // prettier-ignore
      ...named(group, 'foam').map((o) => ['foam', o] as const),
      ...named(group, 'people')[0]!.children.map(
        (o, i) => [i < friends ? `friend ${i}` : 'guest', o] as const,
      ),
    ];
  };

  it('is every friend’s face, whatever they have on their head, on every screen; through foam and all', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    for (const [held, aspect] of Object.entries(HELD))
      for (const wears of ['none', 'straw', 'wizard', 'horns']) {
        const mates = [1, 2, 3].map((q) => ({ ...sitter(q + 1, q), look: { ...PLAIN, hat: hat(wears) } }));
        const least = [1, 1, 1];
        let next = 7;
        let foam = 0;
        sits({ mates, aspect }, (r, cam, t) => {
          if (t < next) return;
          next += 1.7;
          const seen = seenBy(cam, kinds(r, 3), aspect > 1 ? 110 : 52);
          least.forEach((n, i) => (least[i] = Math.min(n, seen.part(`friend ${i}`))));
          foam = Math.max(foam, seen.part('foam'));
          // The wheel is there, and doesn't take up the picture.
          expect(seen.part('wheel')).toBeLessThan(0.2);
        });
        // The one opposite; sideways the two beside them as well.
        expect(least[0], `${held}, ${wears}`).toBeGreaterThan(0.015);
        if (aspect > 1) for (const n of least.slice(1)) expect(n, `${held}, ${wears}`).toBeGreaterThan(0.03);
        // As it bubbles over there is foam wherever one looks, and still a view.
        expect(foam, held).toBeGreaterThan(0.12);
        expect(foam, held).toBeLessThan(aspect > 1 ? 0.55 : 0.7);
      }
  }, 60_000);

  it('has both of one’s own hands on the doughnut while they turn it, and right up when it bubbles over', () => {
    for (const aspect of Object.values(HELD)) {
      const hands = new Hands('#3a7bd8', '#e2b08a');
      const wheel = new Vector3();
      const spots: number[] = [];
      let [on, up] = [0, 0];
      const r = sits({ aspect, seat: 1 }, (q, cam, t, s) => {
        q.holds(s, hands);
        hands.group.updateMatrixWorld(true);
        wheel.set(0, WHEEL.y, 0).applyMatrix4(q.carrier.cup(0).at);
        // (Sleeve, hand, sleeve, hand.)
        cam.updateMatrixWorld();
        const palms = [1, 3].map((i) => new Vector3().setFromMatrixPosition(hands.group.children[i]!.matrixWorld)); // prettier-ignore
        const over = overAt(q.carrier.stir.cup(0).ago);
        if (s.up === 1 && !over)
          for (const p of palms) {
            const far = Math.hypot(p.x - wheel.x, p.z - wheel.z);
            expect(far).toBeCloseTo(WHEEL.r, 2);
            expect(p.y - wheel.y).toBeGreaterThan(0.08);
            expect(p.y - wheel.y).toBeLessThan(0.2);
            spots.push(Math.atan2(p.z - wheel.z, p.x - wheel.x));
            const eye = p.clone().project(cam);
            if (Math.abs(eye.x) < 1 && eye.y > -1) on++;
          }
        if (over > 0.99) for (const p of palms) if (p.y > wheel.y + 0.5) up++;
        return t < 20;
      });
      expect(on).toBeGreaterThan(spots.length * 0.9);
      expect(up).toBeGreaterThan(40);
      // One after the other they go round with it.
      expect(new Set(spots.map((a) => a.toFixed(1))).size).toBeGreaterThan(8);
      hands.dispose();
      r.dispose();
    }
  });

  /** How far round the world goes for whoever sits there (radians a second), and the way the pot is from where they look. */
  const world = (o: Parameters<typeof sits>[0]) => {
    const [went, pots]: number[][] = [[], []];
    let was = NaN;
    const look = new Vector3();
    const r = sits(o, (_, cam, t) => {
      cam.getWorldDirection(look);
      const a = Math.atan2(look.z, look.x);
      if (!Number.isNaN(was) && t > 0.2) went!.push(Math.abs(a - was - TAU * Math.round((a - was) / TAU)) * 30); // prettier-ignore
      was = a;
      const p = cam.position;
      const to = Math.atan2(-p.z, -p.x) - a;
      pots!.push(to - TAU * Math.round(to / TAU));
    });
    const { times } = r.carrier.stir.cup(cupOf(o.seat ?? 0));
    r.dispose();
    return { went: went!, pots: pots!, times };
  };

  it('stays steady for whoever wants it, or asked for less movement anywhere: the pot before them, and the fun in the cup', () => {
    const spins = world({});
    expect(Math.max(...spins.went)).toBeGreaterThan(1.8);
    for (const o of [{ steady: true }, { calm: true }])
      for (const seat of [0, 1, 2, 3, 5, 10])
        for (const stood of [0, 1.1]) {
          const { went, pots, times } = world({ ...o, seat, stood });
          const say = `${JSON.stringify(o)}, seat ${seat}`;
          // No more than the floor itself goes round: half a minute for once round.
          expect(Math.max(...went.slice(90)), say).toBeLessThan(SPIN.floor + 0.03);
          expect(Math.max(...went), say).toBeLessThan(0.32);
          // (The friend opposite has a place of their own beside it.)
          for (const a of pots.slice(60)) expect(Math.abs(Math.abs(a) - 0.6), say).toBeLessThan(0.3);
          expect(times, say).toBeGreaterThan(2);
        }
  });

  it('can be made steady on the way, and let go again, without a jolt', () => {
    const went: number[] = [];
    let was: number | null = null;
    let pace: number | null = null;
    const look = new Vector3();
    let worst = 0;
    sits({}, (q, cam, t) => {
      // (As it bubbles over, of all moments.)
      if (t > 13) q.steady = t < 30;
      cam.getWorldDirection(look);
      const a = Math.atan2(look.z, look.x);
      if (was !== null) {
        const now = (a - was - TAU * Math.round((a - was) / TAU)) * 30;
        if (pace !== null && t > 3) worst = Math.max(worst, Math.abs(now - pace) * 30);
        pace = now;
        if (t > 22 && t < 30) went.push(Math.abs(now));
      }
      was = a;
    });
    expect(Math.max(...went)).toBeLessThan(0.6);
    expect(worst).toBeLessThan(3.6);
  });

  it('has the teapot in it over everybody’s hat, whatever they wear, whenever it is anywhere ahead', () => {
    const hat = (n: string) => HATS.findIndex(([m]) => m === n);
    for (const wears of ['none', 'straw', 'ranch', 'top', 'wizard'])
      for (const calm of [false, true]) {
        const mates = [1, 2, 3].map((q) => ({ ...sitter(q + 1, q), look: { ...PLAIN, hat: hat(wears) } }));
        let next = 5;
        let [ahead, there] = [0, 0];
        sits({ mates, calm }, (r, cam, t) => {
          if (t < next) return;
          next += 0.9;
          const p = cam.position;
          const look = cam.getWorldDirection(new Vector3());
          const off = Math.atan2(-p.z, -p.x) - Math.atan2(look.z, look.x);
          if (Math.abs(off - TAU * Math.round(off / TAU)) > 0.75) return;
          if (overAt(r.carrier.stir.cup(0).ago) > 0) return;
          const eyes = named(r.carrier.group, 'pot').slice(1).map((o) => ['eye', o] as const);
          const rest = kinds(r, 3).filter(([k]) => k !== 'pot');
          ahead += seenBy(cam, [...rest.filter(([k]) => !k.startsWith('friend')), ...eyes], 120).part('eye');
          there += seenBy(cam, [...rest, ...eyes], 120).part('eye');
        }, () => false); // prettier-ignore
        // (Under the tallest of hats somebody may have to lean aside.)
        const tall = wears === 'top' || wears === 'wizard';
        expect(there / ahead, `${wears}, ${calm}`).toBeGreaterThan(tall && !calm ? 0.8 : 0.95);
      }
  }, 60_000);

  it('is remembered, once they have said so', () => {
    expect(parseSettings({}).steadySeat).toBe(false);
    expect(parseSettings({ steadySeat: true }).steadySeat).toBe(true);
    for (const junk of ['yes', 1, null, {}])
      expect(parseSettings({ steadySeat: junk }).steadySeat).toBe(false);
  });

  it('leaves foam on every head, then a beard on every chin, then a duck on everybody, and at last all of it', () => {
    const foam: number[] = [];
    const ducks: number[] = [];
    const mates = [1, 2, 3].map((q) => sitter(q + 1, q, false));
    const all = (t: number, q: TeacupsRide) => {
      for (const m of mates) m.hands = always(t, m.seat, q.carrier.stir);
      return always(t, 0, q.carrier.stir);
    };
    const r = sits({ mates }, (q) => {
      const { ago, times } = q.carrier.stir.cup(0);
      if (ago < 5.9 || ago > 6) return;
      const [blobs, flock] = ['foam', 'ducks'].map((n) => named(q.carrier.group, n)[0] as InstancedMesh);
      foam[times] = blobs!.visible ? blobs!.count : 0;
      ducks[times] = flock!.visible ? flock!.count : 0;
    }, all); // prettier-ignore
    // (Four blobs to a hat and seven to a beard, for three friends, and what one sees of one's own; give or take a small one
    // on the tea.)
    const about = (n: number, is: number) => expect(Math.abs(n - is), `${foam.join()}`).toBeLessThan(4);
    about(foam[2]! - foam[1]!, 3 * (7 - 4));
    about(foam[1]! - foam[3]!, 3 * 4 + 6);
    expect(ducks.slice(1)).toEqual([0, 0, ducks[4], ducks[3]]);
    expect(ducks[3]).toBeGreaterThanOrEqual(4 + 3);
    expect(foam[4]).toBeGreaterThan(foam[2]!);
    r.dispose();
  });

  it('has no duck swim into the player’s eyes', () => {
    const mates = [1, 2, 3].map((q) => sitter(q + 1, q, false));
    const [at, m] = [new Vector3(), new Matrix4()];
    const all = (t: number, q: TeacupsRide) => {
      for (const m of mates) m.hands = always(t, m.seat, q.carrier.stir);
      return always(t, 0, q.carrier.stir);
    };
    let least = Infinity;
    let seen = 0;
    const r = sits({ mates }, (q, cam) => {
      const ducks = named(q.carrier.group, 'ducks')[0] as InstancedMesh;
      if (!ducks.visible) return;
      for (let i = 0; i < ducks.count; i++) {
        ducks.getMatrixAt(i, m);
        least = Math.min(least, at.setFromMatrixPosition(m).applyMatrix4(ducks.matrixWorld).distanceTo(cam.position)); // prettier-ignore
        seen++;
      }
    }, all); // prettier-ignore
    expect(seen).toBeGreaterThan(100);
    // (From their middles: a duck’s head is 0.4 m from it.)
    expect(least).toBeGreaterThan(0.73);
    r.dispose();
  });

  it('says in a word what happened, takes their hands off the wheel once each time, and sums it up', () => {
    const said: string[] = [];
    let drops = 0;
    let held = false;
    const r = sits({}, (q) => {
      const line = q.tells();
      if (line) said.push(line);
      if (q.drops()) {
        drops++;
        held = false;
      }
    }, (t, q) => (held ||= t > 5 && always(t, 0, q.carrier.stir))); // prettier-ignore
    const { times } = r.carrier.stir.cup(0);
    expect(times).toBeGreaterThanOrEqual(3);
    expect(drops).toBe(times);
    expect(said[0]).toMatch(/^It bubbles over!/);
    expect(said[1]).toMatch(/^Atchoo!/);
    expect(new Set(said).size).toBe(said.length);
    expect(said).toHaveLength(times + 1);
    expect(r.words(9).fact).toMatch(/^\d+ turns in a teacup$/);
    expect(r.words(9).said).toContain('bubbled over');
    r.dispose();
    // Somebody who never touched it is told nothing, and has had their tea.
    const quiet = sits({}, (q) => void expect(q.tells() ?? q.drops()).toBe(false), () => false); // prettier-ignore
    expect(quiet.words(0)).toEqual({ fact: '2 turns in a teacup', said: 'A quiet cup of tea.' });
    expect(quiet.gauge()).toEqual(['0%', 'bubbles']);
    quiet.dispose();
  });

  it('the photo has the faces of all four in it, under their hats of foam', () => {
    for (const [mine, mates] of [
      [0, []],
      [1, [0]],
      [2, [0, 1, 3]],
      [3, [0]],
      [4, [0, 1, 2, 3, 5]],
      [9, [8]],
    ] as const)
      for (const stood of [0, 0.35, 0.9]) {
        const all = mates.map((q, i) => sitter(i + 2, q, true));
        const me = seated(PLAIN, '#3a7bd8');
        let done = false;
        const r = sits({ seat: mine, mates: all, stood }, (q, _, t, s) => {
          if (t < q.photoAt) return;
          done = true;
          q.pose(me, s, true);
          q.carrier.show({ all, t, dt: 0, time: t + 1, mine, out: true });
          const people = named(q.carrier.group, 'people')[0]!.children;
          const near = [...people].filter((p) => new Vector3().setFromMatrixPosition(p.matrix).distanceTo(new Vector3().setFromMatrixPosition(q.carrier.cup(cupOf(mine)).at)) < 1.4); // prettier-ignore
          expect(near).toHaveLength(TO_A_CUP - 1);
          const cam = new PerspectiveCamera(50, 1.5, 0.12, 100);
          const [look, up] = [new Vector3(), new Vector3()];
          cam.fov = q.photographer(s, cam, look, up);
          cam.up.copy(up);
          cam.lookAt(look.clone().add(cam.position));
          const faces: Object3D[] = [me.group, ...near];
          const rest = kinds(q, 0).filter(([, o]) => !near.includes(o));
          const seen = seenBy(cam, [...faces.map((o, i) => [String(i), o] as const), ...rest], 150);
          const say = `${mine}: ${mates.join()} (${stood})`;
          faces.forEach((p, i) => {
            const head = new Vector3(0, 1.4, 0).applyMatrix4(p.matrix).project(cam);
            expect(Math.abs(head.x), `${say}, ${i}`).toBeLessThan(0.9);
            expect(Math.abs(head.y), `${say}, ${i}`).toBeLessThan(0.85);
            expect(seen.part(String(i)), `${say}, ${i}`).toBeGreaterThan(i ? 0.004 : 0.012);
            // Nobody shows only the back of their head: it is turned to the lens, or nearly.
            const to = cam.position.clone().applyMatrix4(p.matrix.clone().invert());
            expect(Math.abs(Math.atan2(to.z, to.x)), `${say}, ${i}`).toBeLessThan(2.1);
          });
          expect(seen.part('foam'), say).toBeGreaterThan(0.1);
          expect(q.caption()).toBe('100% bubbles · and over the rim');
          return false;
        });
        expect(done).toBe(true);
        me.dispose();
        r.dispose();
      }
  });
});

describe('the teacups with friends in them, for whoever watches', () => {
  it('go round with them, and they have their names over their own place', () => {
    const world = {
      buildings: new Map([[1, { x: 100, z: 0 }]]),
      park: {
        things: new Map<number, unknown>([
          [1, { id: 1, kind: 'gate', u: 0, v: 0, turn: 0, y: 0, at: { x: 0, z: 0, angle: 0 } }],
          [9, thing],
        ]),
      },
    } as unknown as ClientWorld;
    const { picture, by } = drawn();
    const r = new Riders(world, () => picture);
    const seen = (id: number, seat: number, hands: boolean): SeenRider => ({
      ...{ id, seat, state: GONE, at: 0, hands, coaster: 9, look: PLAIN, shirt: '#d8433b' },
    });
    const eye = { x: 0, z: 30 };
    const been: number[] = [];
    for (let t = 1; t < 30; t += 0.1) {
      r.frame([seen(2, 0, t > 5), seen(3, 1, false)], t * 1000, 0.1, eye, null);
      const [a, b] = [r.spot(2)!, r.spot(3)!];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(2 * SEAT.out, 1);
      expect(a.y).toBeGreaterThan(2.4);
      been.push(a.x);
    }
    expect(Math.max(...been) - Math.min(...been)).toBeGreaterThan(4);
    expect(by.size).toBe(1);
    r.frame([], 0, 0.1, eye, null);
    expect(by.size).toBe(0);
    r.dispose();
  });
});
