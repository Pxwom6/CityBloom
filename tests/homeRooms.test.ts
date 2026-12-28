import { PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { checkRoom } from '../scripts/lib/roomCheck';
import { DISASTER_KINDS } from '../src/sim/systems/disasters';
import {
  fitsThere,
  HOME_KIND,
  HOME_KINDS,
  HOME_LIMITS,
  HOME_ROOMS,
  HU,
  rectOf,
  type HomeThing,
} from '../src/data/homeThings';
import { chuteY, leanOf, onLot, onMap, SLIDE, WATER, type Lot } from '../src/home/plot';
import { Ride, wade } from '../src/home/ride';
import { furnished, homeRecipe, spanOf } from '../src/home/rooms';
import { settle } from '../src/home/settle';
import { FURNITURE } from '../src/inside/pieces';
import { USUAL_PAINT } from '../src/inside/colours';
import { paintOf } from '../src/inside/paint';
import { buildRoom, paintFor, type RoomRecipe } from '../src/inside/recipe';
import down from '../src/models/recipes/inside/town/mayorhouse';
import up from '../src/models/recipes/inside/town/mayorhouse-2';
import { JARS } from '../src/models/recipes/inside/town/_home';
import type { ClientWorld } from '../src/client/world';
import { overHouse } from '../src/late/home';
import { buildingYaw } from '../src/render/buildings';
import { Pond } from '../src/render/home/ducks';
import { HomeEffects } from '../src/render/home/show';
import { leant } from '../src/render/leaning';
import type { CivicData } from '../src/sim/protocol';
import type { HomeShelf } from '../src/sim/systems/home';

/** The mayor's rooms, what a thumb puts into them, and the garden (docs/plans/mayors-house.md). */

const FULL: HomeShelf = { page: true, wheel: true, jar: 'tornado', gnome: true };
const EMPTY: HomeShelf = { page: false, wheel: false, jar: 'none', gnome: false };
const thing = (n: number, kind: string, x: number, z: number, turn = 0, room = 0): HomeThing => ({
  ...{ n, kind, room, x, z, turn },
});

describe('the house seen from the map', () => {
  it('shows the window its slide starts from and the pond, near enough to see a duck, and not behind the card', () => {
    const nothing = { query: () => [] };
    const world = { bldHash: nothing, civHash: nothing } as unknown as ClientWorld;
    for (const right of [0, 0.4])
      for (let k = 0; k < 8; k++) {
        const c = { id: 7, x: 500, y: 3, z: 400, angle: (k * Math.PI) / 4, side: 1 } as unknown as CivicData;
        const lot = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
        for (const yaw of [0, 1.7, 3.4, 5.1]) {
          const from = { x: 0, z: 0, distance: 900, yaw, tilt: 0.2 };
          const view = overHouse(world, c, from, { left: 0, right, top: 0, foot: 0 }, 2.17);
          expect(view.distance).toBeLessThan(70);
          // Where the eye is, on the lot's own axes: on the garden's side of the wall that window is in, and over the street.
          const back = view.distance * Math.cos(0.45);
          const [x, z] = [view.x + Math.sin(view.yaw) * back, view.z + Math.cos(view.yaw) * back];
          const eye = onLot(lot, x, z);
          expect(eye.x).toBeGreaterThan(SLIDE.x);
          expect(eye.z).toBeLessThan(-10);
          // As far to the left of the picture's middle as the card is wide: the middle of what it leaves.
          const [dx, dz] = [c.x - view.x, c.z - view.z];
          const aside = dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw);
          const half = Math.tan(Math.PI / 8) * view.distance * 2.17;
          expect(Math.abs(aside / half + right)).toBeLessThan(0.05);
        }
      }
  });
});

describe('the things for the mayor’s rooms', () => {
  it('come in the colours of the pictures they are bought by, whoever lives next door', () => {
    // (The pictures wear the usual paint. The rooms left some pots to the house's own dice: a red sofa came out yellow.)
    for (const room of [down, up] as unknown as RoomRecipe[])
      for (const given of [
        {},
        ...[0, 1, 5, 12].map((roll) => paintOf({ wall: '#4a7dbd', roof: '#c23b22' }, roll)),
      ])
        for (const pot of ['wood', 'trim', 'metal', 'one', 'two', 'three'] as const)
          expect(paintFor(room, given)[pot], `${room.id}: ${pot}`).toBe(USUAL_PAINT[pot]);
  });

  it.each(HOME_KINDS.map((k) => [k.id, k] as const))('%s is as large as its place, and no richer', (_, k) => {
    expect(FURNITURE.has(k.p)).toBe(true);
    const [x0, z0, x1, z1] = spanOf(k);
    // (Two centimetres over: nobody sees that between two of them.)
    expect(x1 - x0).toBeLessThanOrEqual(k.w / HU + 0.04);
    expect(z1 - z0).toBeLessThanOrEqual(k.d / HU + 0.04);
    const bare = buildRoom({ ...down, pieces: [] });
    const with_ = buildRoom(furnished({ ...down, pieces: [] }, 0, [thing(1, k.id, 14, 14)]).recipe);
    const tris = (b: typeof bare) => b.parts.reduce((s, p) => s + p.t.length / 9, 0);
    expect(tris(with_) - tris(bare)).toBeLessThanOrEqual(k.tris * 100);
  });

  it('a room with the richest in it that it may have is no richer than any room may be', () => {
    const rich = [...HOME_KINDS].sort((a, b) => b.tris - a.tris);
    for (const [room, base] of [down, up].entries()) {
      const things: HomeThing[] = [];
      let left: number = HOME_LIMITS.tris;
      for (const k of [...rich, ...rich, ...rich]) {
        if (things.length >= HOME_LIMITS.things || k.tris > left) continue;
        const at = settle(room, k, { x: 0, z: 0 }, 0, things);
        if (!at) continue;
        left -= k.tris;
        things.push(thing(things.length + 1, k.id, at.x, at.z, at.turn, room));
      }
      expect(things.length).toBeGreaterThan(5);
      const { recipe } = furnished(homeRecipe(base, room, ['slide', 'pond'], FULL), room, things);
      const tris = buildRoom(recipe).parts.reduce((s, p) => s + p.t.length / 9, 0);
      expect(tris).toBeLessThan(26_000);
    }
  });
});

describe('put down by a thumb', () => {
  const K = (id: string) => HOME_KIND.get(id)!;
  const { w, d } = HOME_ROOMS[0]!;

  it('stands where it is let go of, if there is room', () => {
    const at = settle(0, K('beanbag'), { x: 0.5, z: -0.6 }, 0, [])!;
    const [x0, z0, x1, z1] = rectOf(K('beanbag'), at.x, at.z, at.turn);
    expect(Math.abs((x0 + x1) / 2 / HU - w / HU / 2 - 0.5)).toBeLessThanOrEqual(0.5 / HU);
    expect(Math.abs((z0 + z1) / 2 / HU - d / HU / 2 + 0.6)).toBeLessThanOrEqual(0.5 / HU);
  });

  it('turns its back to the wall it comes to, whichever that is', () => {
    const sofa = K('sofa');
    // (0 faces the street, 1 the left wall as one sees it from there, and so on round.)
    expect(settle(0, sofa, { x: 0, z: 2.3 }, 2, [])).toMatchObject({ turn: 0, z: d - sofa.d });
    expect(settle(0, sofa, { x: 3, z: 0.6 }, 0, [])).toMatchObject({ turn: 1, x: w - sofa.d });
    expect(settle(0, sofa, { x: -3, z: 0.6 }, 0, [])).toMatchObject({ turn: 3, x: 0 });
    // In the middle of the room it stays as it was turned.
    expect(settle(0, sofa, { x: -0.5, z: -0.4 }, 2, [])!.turn).toBe(2);
  });

  it('never on anything else, nor before the door; and nowhere at all when there is no room', () => {
    const things: HomeThing[] = [];
    const bed = K('bed');
    for (let n = 1; n < 40; n++) {
      const spot = { x: Math.sin(n * 9.1) * 3.4, z: Math.cos(n * 5.3) * 2.6 };
      const at = settle(0, bed, spot, n % 4, things);
      if (!at) break;
      expect(fitsThere(0, bed, at, things)).toBe(true);
      things.push(thing(n, 'bed', at.x, at.z, at.turn));
    }
    expect(things.length).toBeGreaterThan(3);
    expect(things.length).toBeLessThan(12);
    expect(settle(0, bed, { x: 0, z: 0 }, 0, things)).toBeNull();
  });
});

describe('the two rooms', () => {
  it('are fit to be opened, whatever is on the shelf and whether or not there is a slide', () => {
    const wrong = [
      ...JARS.map((jar) => checkRoom('mayorhouse', homeRecipe(down, 0, [], { ...FULL, jar }))),
      checkRoom('mayorhouse', homeRecipe(down, 0, [], EMPTY)),
      checkRoom('mayorhouse-2', homeRecipe(up, 1, [], EMPTY)),
      checkRoom('mayorhouse-2', homeRecipe(up, 1, ['slide'], EMPTY)),
    ].flatMap((r, i) => r.problems.map((p) => `${i}: ${p}`));
    expect(wrong).toEqual([]);
  });

  it('have a jar for every disaster there is', () => {
    expect([...JARS].sort()).toEqual(['none', ...DISASTER_KINDS].sort());
  });

  it('are as large as the city thinks they are', () => {
    for (const [i, r] of [down, up].entries())
      expect([r.w * HU, r.d * HU]).toEqual([HOME_ROOMS[i]!.w, HOME_ROOMS[i]!.d]);
  });
});

describe('the garden', () => {
  const lot: Lot = { x: 400, y: 12, z: -250, yaw: 0.8 };

  it('a place on the lot is one in the city, and back', () => {
    const p = onMap(lot, 3.5, -7);
    const q = onLot(lot, p.x, p.z);
    expect(q.x).toBeCloseTo(3.5, 9);
    expect(q.z).toBeCloseTo(-7, 9);
  });

  it.each([
    [['slide'], false],
    [['slide', 'pond'], true],
  ] as const)('the slide (%s) goes down all the way, and ends where it says', (did, wet) => {
    for (const straight of [0, 1]) {
      const ride = new Ride(lot, { did, straight });
      let landed = 0;
      ride.onLand = () => landed++;
      const first = ride.on(0);
      const start = onLot(lot, first.x, first.z);
      expect(start.x).toBeCloseTo(SLIDE.x + SLIDE.h * leanOf(straight), 5);
      expect(first.y).toBeCloseTo(lot.y + chuteY(SLIDE.h, 0), 5);
      let was = first;
      let far = 0;
      while (!ride.done) {
        const now = ride.on(1 / 60);
        // (A child's behind goes at eleven metres a second at the most.)
        expect(Math.hypot(now.x - was.x, now.y - was.y, now.z - was.z)).toBeLessThan(11 / 60);
        far = Math.max(far, Math.hypot(now.x - first.x, now.z - first.z));
        was = now;
      }
      expect(landed).toBe(1);
      expect(ride.wet).toBe(wet);
      const { end } = ride;
      expect(Math.hypot(was.x - end.x, was.z - end.z)).toBeLessThan(1e-6);
      expect(Math.abs(was.y - end.y)).toBeLessThan(0.06);
      const e = onLot(lot, end.x, end.z);
      const off = Math.hypot((e.x - WATER.x) / WATER.rx, (e.z - WATER.z) / WATER.rz);
      if (wet) expect(off).toBeLessThan(0.75);
      expect(far).toBeGreaterThan(SLIDE.out);
    }
  });

  it('one after the other on the slide, whoever they are; and nobody who was to come down while nobody looked', () => {
    const show = new HomeEffects(() => '#ff0000');
    const house = {
      ...{ id: 1, def: 'mayorhouse', x: 0, y: 0, z: 0, angle: 0, side: 1 },
      home: { did: ['slide', 'pond'], straight: 0, things: [], ducks: [] },
    } as unknown as CivicData;
    show.look(house);
    const camera = new PerspectiveCamera();
    camera.position.set(20, 30, 20);
    let time = 0;
    const run = (seconds: number, each: () => void = () => undefined) => {
      for (let k = 0; k < seconds * 60; k++) {
        show.update({ camera, time: (time += 1 / 60) } as never);
        each();
      }
    };
    run(0.1);
    const splashes: number[] = [];
    const landed = (pond: boolean, off: number) => {
      expect([pond, off < 60]).toEqual([true, true]);
      splashes.push(time);
    };
    for (let k = 0; k < 6; k++) show.slide('#00ff00', landed);
    show.slide('#0000ff', landed, true);
    expect(show.state.riders).toBe(4);
    let most = 0;
    run(9, () => (most = Math.max(most, show.state.drops)));
    // (Six at once: four of them go, never two in one place.)
    expect(splashes).toHaveLength(4);
    for (let k = 1; k < 4; k++) expect(splashes[k]! - splashes[k - 1]!).toBeGreaterThan(0.7);
    expect(most).toBeGreaterThan(10);
    expect(show.state.riders).toBe(0);
    // A friend on foot is drawn already: of them there is the splash.
    show.slide('#0000ff', landed, true);
    run(0.5);
    expect(show.state.riders).toBe(0);
    run(4);
    expect(splashes).toHaveLength(5);
    // Told of while the page was in a room: by the time they are out, it is over.
    const now = vi.spyOn(performance, 'now').mockReturnValue(performance.now());
    show.slide('#00ff00', landed);
    now.mockReturnValue(performance.now() + 3_000);
    run(4);
    now.mockRestore();
    expect(splashes).toHaveLength(5);
  });

  it('whoever stands in the pond is in it to the knees, and nobody else is', () => {
    const at = (u: number, v: number, up = 0.2) => {
      const p = onMap(lot, u, v);
      return wade(lot, p.x, lot.y + up, p.z);
    };
    expect(at(WATER.x, WATER.z)).toBeCloseTo(0.42, 5);
    expect(at(WATER.x + WATER.rx * 0.95, WATER.z)).toBeLessThan(0.2);
    expect(at(WATER.x + WATER.rx + 0.3, WATER.z)).toBe(0);
    expect(at(SLIDE.x, SLIDE.z)).toBe(0);
    // Up in the air over it, on the way in.
    expect(at(WATER.x, WATER.z, 1.1)).toBe(0);
  });

  it('the ducks stay on their pond and off each other, whoever comes and whoever lands in it', () => {
    const pond = new Pond();
    pond.house([-1, -2, -3, 2, 3, 5]);
    let least = Infinity;
    let gone = 0;
    for (let i = 0; i < 60 * 240; i++) {
      if (i === 60 * 60) pond.splash(WATER.x - 1.5, WATER.z);
      const was = pond.ducks.map((d) => ({ ...d }));
      pond.step(1 / 60, i > 60 * 120 && i < 60 * 180 ? { x: WATER.x, z: WATER.z - 6 } : null);
      for (const [k, d] of pond.ducks.entries()) {
        expect(Math.hypot((d.x - WATER.x) / WATER.rx, (d.z - WATER.z) / WATER.rz)).toBeLessThan(1.0001);
        gone += Math.hypot(d.x - was[k]!.x, d.z - was[k]!.z);
        if (i > 600 && Math.abs(i - 3700) > 200)
          for (const o of pond.ducks) if (o !== d) least = Math.min(least, Math.hypot(o.x - d.x, o.z - d.z));
      }
      // Whoever stands at the edge has them all before them.
      if (i === 60 * 150) for (const d of pond.ducks) expect(d.z).toBeLessThan(WATER.z);
    }
    expect(least).toBeGreaterThan(0.3);
    expect(gone).toBeGreaterThan(60);
    // A friend's stays where it was when another comes.
    const { x, z } = pond.ducks[3]!;
    pond.house([-1, -2, -3, 2, 3, 5, 9]);
    expect(pond.ducks[3]).toMatchObject({ of: 2, x, z });
    expect(pond.ducks).toHaveLength(7);
  });

  it('what leans is as far over as it is high, on every level, and is made once', () => {
    const level = (y: number) => ({
      pos: Float32Array.from([1, 0, 2, 1, y, 2, 3, y, 2]),
      nrm: Float32Array.from([0, 0, 1, 0, 1, 0, 1, 0, 0]),
      col: new Float32Array(9),
      emi: new Float32Array(3),
      height: y,
    });
    const m = { ...level(10), far: level(8), sky: level(6) };
    const l = leant(m as never, 0.1);
    expect([...l.pos].map((v) => +v.toFixed(3))).toEqual([1, 0, 2, 2, 10, 2, 4, 10, 2]);
    expect(l.far!.pos[3]).toBeCloseTo(1.8, 5);
    expect(l.sky!.pos[3]).toBeCloseTo(1.6, 5);
    // (A roof that was level faces a little to the side now, a wall to the side a little down.)
    expect(l.nrm[3]).toBe(0);
    expect(l.nrm[7]).toBeLessThan(0);
    expect(leant(m as never, 0.1)).toBe(l);
    expect(leant(m as never, -0.1)).not.toBe(l);
  });
});
