import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '../src/game';
import { BState } from '../src/sim/world/buildings';
import { noEntry } from '../src/client/entry';
import { Ride } from '../src/home/ride';
import { CityPlace, type NearBuilding } from '../src/street/cityPlace';
import { Carry, Controls } from '../src/street/controls';
import { doorBy, doorOf, doorstep } from '../src/street/doors';
import { Indoors } from '../src/street/indoors';
import { humOf, type Behind } from '../src/street/roomHum';
import { Shoulder } from '../src/street/shoulder';
import type { Street } from '../src/street/street';
import { along, tour } from '../src/street/tour';
import { WALK, Walker } from '../src/street/walker';
import type { RoomOpening } from '../src/ui/inside/stage';
import { streetTown } from './streetTown';

/** Into a building by one of its doors, and out of the same one (`src/street/indoors.ts`). */

type Town = Awaited<ReturnType<typeof streetTown>>;
let town: Town;
beforeAll(async () => void (town = await streetTown('Saves/Ashton.citybloom')), 120_000);

/** Somebody's home, of an evening. */
const ROOM: Behind = { kind: 'R', pieces: ['in_fridge', 'in_fireplace'], people: 2, hour: 18 };

/** Somebody in the street with a room behind every door that opens when it is told to. */
function street(
  o: { hiding?: boolean; still?: boolean; refuse?: boolean; slow?: boolean; ride?: Ride } = {},
) {
  const place = new CityPlace(town.city);
  const controls = new Controls();
  const walker = new Walker();
  const view = new Shoulder();
  const heard: string[] = [];
  const said: string[] = [];
  let opening: RoomOpening | null = null;
  const game = {
    world: town.world,
    screen: null as string | null,
    lessMotion: !!o.still,
    mates: { here: { hiding: !!o.hiding } },
    goInside(on: RoomOpening) {
      if (o.refuse) return;
      opening = on;
      this.screen = 'inside';
    },
    comeOut() {
      this.screen = null;
      opening?.left?.();
    },
    drawNow: () => undefined,
    // (Out by the mayor's window, where there is one.)
    home: { way: () => (o.ride ? { ride: o.ride, landed: () => heard.push('splash') } : null) },
  };
  const s = {
    ...{ place, controls, walker, view, car: null, live: true, rests: 0 },
    game: game as unknown as Game,
    on: (what: string) => heard.push(what),
    say: (words: string) => said.push(words),
    nameOf: () => 'A house',
    shut: (b: NearBuilding) => noEntry(s.game, doorOf(b)),
    rested: () => s.rests++,
    sounds: {
      play: (what: string) => heard.push(what),
      room: (hum: readonly (readonly [string, number])[] | null) =>
        (s.hum = hum?.map(([kind]) => kind) ?? null),
    },
    hum: null as string[] | null,
  };
  const indoors = new Indoors(s as unknown as Street, () => !o.slow);
  /** Frames of it, sixty to a second. */
  const run = (seconds: number) => {
    for (let k = 0; k < seconds * 60; k++) indoors.frame(1 / 60);
  };
  return { ...{ place, controls, walker, view, heard, said, game, indoors, run, s }, room: () => opening };
}

/** The first building on a walk through the town: they stand on its step. */
function aDoor(at: ReturnType<typeof street>) {
  const path = tour(town.world, { seed: 4, length: 900, by: 'foot' });
  for (let m = 0; m < 900; m += 6) {
    const p = along(path, m);
    at.place.look(p.x, p.z);
    for (const b of at.place.buildings) {
      if (b.kind !== 'building') continue;
      const doors = at.place.doors(b);
      const step = doorstep(at.place, doors[0]!, WALK.r);
      if (!step || !at.walker.put(at.place, step.x, step.z, step.y + 0.5, step.heading)) continue;
      const by = doorBy(doors, at.walker.x, at.walker.y, at.walker.z);
      if (by) return { b, door: by.door, way: doors[by.door]! };
    }
  }
  throw new Error('no door');
}

describe('what a room sounds like', () => {
  const hum = (r: Partial<Behind>) => humOf({ ...ROOM, ...r }).map(([kind]) => kind);
  it('is told from what is in it and who is there; an empty one is quiet, and never more than two at once', () => {
    expect(hum({ kind: 'C', pieces: ['in_coffee_machine', 'in_table'], people: 5 })).toEqual([
      'kitchen',
      'chatter',
    ]);
    expect(hum({ kind: 'C', pieces: ['in_coffee_machine', 'in_table'], people: 0 })).toEqual([]);
    expect(hum({ kind: 'civic', pieces: ['in_school_desk', 'in_school_desk'], people: 2 })).toEqual([
      'school',
    ]);
    expect(hum({ pieces: ['in_fridge'], hour: 3 })).toEqual([]);
    expect(
      hum({ kind: 'C', pieces: ['in_arcade', 'in_coffee_machine', 'in_fireplace'], people: 9 }).length,
    ).toBe(2);
  });
});

describe('through a door', () => {
  it('to it, behind it, and out of the same one, facing away', () => {
    const t = street();
    const { b, door, way } = aDoor(t);
    t.indoors.enter(b, door);
    expect(t.indoors.phase).toBe('at');
    expect(t.room()).toBeNull();
    t.run(1);
    // Before the sill, facing the door, and still there: the room isn't open yet.
    expect(Math.hypot(t.walker.x - way.x, t.walker.z - way.z)).toBeLessThan(0.4);
    expect(Math.cos(t.walker.heading - way.out)).toBeLessThan(-0.99);
    expect(t.room()).toMatchObject({ door: { building: b.id }, bells: true });
    expect(t.indoors.away).toBe(true);
    t.room()!.entered!(ROOM);
    expect(t.indoors.phase).toBe('in');
    // Somebody cooks, and the fire is lit; the street is heard through the walls, until they are out in it again.
    expect(t.s.hum).toEqual(['kitchen', 'fire']);

    t.game.comeOut();
    expect(t.indoors.phase).toBe('leaving');
    expect(t.s.hum).toBeNull();
    expect(t.s.rests).toBe(1);
    t.run(1);
    expect(t.indoors.phase).toBe('out');
    expect(Math.cos(t.walker.heading - way.out)).toBeGreaterThan(0.99);
    const out = (t.walker.x - way.x) * Math.cos(way.out) + (t.walker.z - way.z) * Math.sin(way.out);
    expect(out).toBeGreaterThan(0.5);
    expect(out).toBeLessThan(4.5);
    // The camera has room behind them, or it would be in their hat, and looks away from the wall.
    expect(t.view.distance).toBeGreaterThan(2);
    expect(Math.cos(t.view.yaw - way.out)).toBeGreaterThan(0.3);
    expect(t.heard).toEqual(['knock', 'doorShut']);
  });

  it('from the foot of a lot’s wall: up on to it first, then to the door', () => {
    const t = street();
    const { b, door, way } = aDoor(t);
    const [c, s] = [Math.cos(way.out), Math.sin(way.out)];
    Object.assign(t.walker, { x: way.x + c * 6, y: way.y - 2, z: way.z + s * 6, grounded: true });
    t.indoors.enter(b, door);
    expect(t.heard).toEqual(['knock', 'jump']);
    let edge = -1;
    for (let k = 0; k < 90; k++) {
      t.run(1 / 60);
      const gone = 6 - ((t.walker.x - way.x) * c + (t.walker.z - way.z) * s);
      // (The wall is under a metre and a half from where they stand: they are over its top by then.)
      if (edge < 0 && gone > 1.2) edge = t.walker.y - way.y;
    }
    expect(edge).toBeGreaterThan(-0.05);
    expect(Math.hypot(t.walker.x - way.x, t.walker.z - way.z)).toBeLessThan(0.4);
    expect(t.walker.y).toBeCloseTo(way.y, 2);
  });

  it.each([false, true])(
    'out by the mayor’s window: down the slide, and on their feet in the pond (still: %s)',
    (still) => {
      const t = street({ still });
      const { b, door, way } = aDoor(t);
      // (A house of the mayor's round the back of this one: a slide needs no more than the ground it ends on.)
      const lot = { x: way.x - Math.cos(way.out) * 6, y: way.y, z: way.z - Math.sin(way.out) * 6, yaw: 0.7 };
      const ride = new Ride(lot, { did: ['slide', 'pond'], straight: 0 });
      const on = street({ still, ride });
      on.walker.put(on.place, t.walker.x, t.walker.z, t.walker.y + 0.5, t.walker.heading);
      on.indoors.enter(b, door);
      on.run(1);
      on.room()!.entered!(ROOM);
      on.game.comeOut();
      if (!still) {
        expect(on.indoors.slides).toBe(true);
        expect(on.walker.y - lot.y).toBeGreaterThan(3);
        on.run(1.5);
        expect(on.walker.y - lot.y).toBeLessThan(3);
        expect(on.indoors.phase).toBe('leaving');
        on.run(3);
        expect(on.heard).toContain('splash');
      }
      expect(on.indoors.phase).toBe('out');
      expect(on.indoors.slides).toBe(false);
      expect(Math.hypot(on.walker.x - ride.end.x, on.walker.z - ride.end.z)).toBeLessThan(0.01);
      expect(on.walker.speed).toBe(0);
      expect(on.walker.grounded).toBe(true);
    },
  );

  it('nobody opens: they stand where they stood, and nothing had to rest', () => {
    const t = street();
    const { b, door } = aDoor(t);
    t.indoors.enter(b, door);
    t.run(1);
    const at = { x: t.walker.x, z: t.walker.z };
    t.game.comeOut();
    expect(t.indoors.phase).toBe('out');
    expect(t.walker).toMatchObject(at);
    expect(t.s.rests).toBe(0);
  });

  it('a card that must be answered came up instead: the street is theirs again', () => {
    const t = street({ refuse: true });
    const { b, door } = aDoor(t);
    t.indoors.enter(b, door);
    t.run(1);
    expect(t.indoors.phase).toBe('out');
  });

  it('the rooms are slow to come: they knock again, and in the end the street is theirs again', () => {
    const t = street({ slow: true });
    const { b, door } = aDoor(t);
    t.indoors.enter(b, door);
    t.run(3);
    expect(t.indoors.phase).toBe('at');
    expect(t.said).toHaveLength(1);
    t.run(10);
    expect(t.indoors.phase).toBe('out');
    expect(t.said).toHaveLength(2);
    expect(t.room()).toBeNull();
  });

  it('an empty house is knocked at, and says why', () => {
    const t = street();
    const { b, door } = aDoor(t);
    const it_ = town.world.buildings.get(b.id)!;
    const was = it_.state;
    it_.state = BState.Abandoned;
    t.indoors.enter(b, door);
    it_.state = was;
    expect(t.indoors.phase).toBe('out');
    expect(t.said).toEqual([expect.stringMatching(/Nobody/)]);
  });

  it('nobody goes into a house on fire', () => {
    const at = street();
    const { b, door } = aDoor(at);
    const home = town.world.buildings.get(b.id)!;
    home.fire = 0.4;
    at.indoors.enter(b, door);
    home.fire = 0;
    expect(at.indoors.phase).toBe('out');
    expect(at.said.join()).toMatch(/warm/);
    at.indoors.enter(b, door);
    expect(at.indoors.phase).toBe('at');
  });

  it('it was pulled down meanwhile: they come out where its door was', () => {
    const t = street();
    const { b, door, way } = aDoor(t);
    t.indoors.enter(b, door);
    t.run(1);
    t.room()!.entered!(ROOM);
    const it_ = town.world.buildings.get(b.id)!;
    town.world.buildings.delete(b.id);
    t.place.look(1e5, 1e5);
    t.game.comeOut();
    t.run(1);
    town.world.buildings.set(b.id, it_);
    expect(Math.hypot(t.walker.x - way.x, t.walker.z - way.z)).toBeLessThan(5);
    expect(t.indoors.phase).toBe('out');
  });

  it('nobody hides indoors, and a race calls them out at once', () => {
    const hiding = street({ hiding: true });
    const d = aDoor(hiding);
    hiding.indoors.enter(d.b, d.door);
    expect(hiding.indoors.phase).toBe('out');
    expect(hiding.said).toHaveLength(1);

    const t = street();
    const { b, door } = aDoor(t);
    t.indoors.enter(b, door);
    t.run(1);
    t.room()!.entered!(ROOM);
    t.indoors.drop();
    expect(t.indoors.phase).toBe('out');
    expect(t.game.screen).toBeNull();
    expect(t.s.rests).toBe(1);
  });

  it('with less motion they are there at once', () => {
    const t = street({ still: true });
    const { b, door, way } = aDoor(t);
    t.indoors.enter(b, door);
    t.run(1);
    t.room()!.entered!(ROOM);
    t.game.comeOut();
    expect(t.indoors.phase).toBe('out');
    expect(Math.hypot(t.walker.x - way.x, t.walker.z - way.z)).toBeGreaterThan(0.5);
  });
});

describe('a key held across a doorway', () => {
  const heading = (c: Controls, yaw: number) => {
    const s = c.steps(yaw);
    return Math.atan2(s.z, s.x);
  };
  it('goes on meaning the way they went, until it is let go of or turned', () => {
    const c = new Controls();
    c.key('KeyS', true);
    // (Down the picture and out of the door; in the street they face away from it, and so does the camera.)
    const carry = new Carry(c, 1);
    expect(heading(c, carry.yaw(1))).toBeCloseTo(1);
    // A little to the side of it is still it.
    c.key('KeyA', true);
    c.key('KeyS', false);
    expect(Math.cos(heading(c, carry.yaw(1)) - (1 - Math.PI / 2))).toBeCloseTo(1);
    // And from now on the keys mean what they always do.
    c.key('KeyA', false);
    c.key('KeyS', true);
    expect(Math.cos(heading(c, carry.yaw(1)) - (1 + Math.PI))).toBeCloseTo(1);
  });
  it('nothing held: nothing changes', () => {
    const c = new Controls();
    const carry = new Carry(c, 1);
    c.key('KeyW', true);
    expect(heading(c, carry.yaw(2))).toBeCloseTo(2);
  });
});
