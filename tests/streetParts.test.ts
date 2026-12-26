import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { wrap } from '../src/street/body';
import { DRIVE, steerOf, ToyCar } from '../src/street/car';
import { OwnCar } from '../src/street/cars';
import { Controls } from '../src/street/controls';
import { Glide } from '../src/street/glide';
import { GEARS, Pace, streetFps, THIRTY } from '../src/street/pace';
import { SolidPlace, Standing, type Place } from '../src/street/place';
import { FOLLOW, Shoulder } from '../src/street/shoulder';
import { Solid } from '../src/street/solid';
import { carParts } from '../src/street/toys';
import { WALK, Walker } from '../src/street/walker';

/** The triangles of a box from corner to corner (its outsides). */
function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number[] {
  const p = (x: number, y: number, z: number) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => [...a, ...b, ...c, ...a, ...c, ...d];
  return [
    ...quad(p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0)),
    ...quad(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)),
    ...quad(p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0)),
    ...quad(p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), p(0, 0, 1)),
    ...quad(p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), p(0, 0, 0)),
    ...quad(p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)),
  ];
}
/** A room 8 by 6 m, its floor at 0 and its walls 3 m high, a table 0.8 m high in it, turned where it stands. */
function room(yaw = 0): SolidPlace {
  const pos = [
    ...box(-4, -0.2, -3, 4, 0, 3),
    ...box(-4.2, 0, -3, -4, 3, 3),
    ...box(4, 0, -3, 4.2, 3, 3),
    ...box(-4, 0, -3.2, 4, 3, -3),
    ...box(-4, 0, 3, 4, 3, 3.2),
    ...box(1, 0, -1, 2.5, 0.8, 1),
  ];
  return new SolidPlace([new Standing(new Solid(pos), { x: 100, y: 20, z: 50, yaw })]);
}
const PLAIN: Place = { floor: () => 0, walls: () => undefined, posts: () => undefined };
const { radius } = carParts('sedan');
const RUN = { x: 0, z: 0, jump: false };

describe('a room, or anywhere else', () => {
  it('is walked about in with the city’s own code: on its floor, along its walls, round its table', () => {
    for (const yaw of [0, 0.7, -2.1]) {
      const place = room(yaw);
      for (let k = 0; k < 24; k++) {
        const w = new Walker();
        expect(w.put(place, 100, 50, 21)).toBe(true);
        const a = (k / 24) * Math.PI * 2;
        for (let i = 0; i < 150; i++) {
          w.step(place, { ...RUN, x: Math.cos(a), z: Math.sin(a) }, 1 / 30);
          const at = place.parts[0]!.into(w.x, w.z);
          expect(w.y).toBeCloseTo(20, 5);
          expect(Math.abs(at.x)).toBeLessThan(4 - WALK.r + 0.02);
          expect(Math.abs(at.z)).toBeLessThan(3 - WALK.r + 0.02);
          // Never in the table.
          expect(at.x > 1 && at.x < 2.5 && Math.abs(at.z) < 1).toBe(false);
        }
      }
    }
  });

  it('may lie at any height: what is laid in the city’s own metres counts as well', () => {
    // (A pavement drawn at 11 m over the sea was left out once, and everybody waded in it to the shins.)
    const high = box(0, 110, 0, 10, 110.34, 10);
    expect(new Solid(high, { top: Infinity }).floor(5, 5, 111)).toBeCloseTo(110.34, 4);
    expect(new Solid(high).floor(5, 5, 111)).toBe(-Infinity);
  });
});

describe('the camera behind the shoulder', () => {
  it('stands behind them, never through a wall, and out again when there is room', () => {
    const place = room();
    const view = new Shoulder();
    const who = { x: 100, y: 20, z: 50, heading: 0, speed: 0 };
    view.set(who, false);
    for (let k = 0; k < 60; k++) view.follow(place, who, 1 / 60);
    expect(view.distance).toBeGreaterThan(3);
    expect(view.x).toBeLessThan(who.x - 2.5);
    // Up against the wall behind them.
    who.x = 96.6;
    view.follow(place, who, 1 / 60);
    expect(view.x).toBeGreaterThan(96);
    expect(view.distance).toBeLessThan(1);
    // Whichever way it is turned.
    for (let k = 0; k < 200; k++) {
      view.turn(0.21, Math.sin(k) * 0.3);
      view.follow(place, who, 1 / 60);
      expect(view.x).toBeGreaterThan(96);
      expect(Math.abs(view.z - 50)).toBeLessThan(3);
      expect(view.y).toBeGreaterThan(20);
    }
    who.x = 101;
    view.yaw = 0;
    for (let k = 0; k < 120; k++) view.follow(place, who, 1 / 60);
    expect(view.distance).toBeGreaterThan(3);
  });

  it('steps round a lamp post that would stand before them, and back', () => {
    for (const off of [-0.4, -0.1, 0, 0.2, 0.5])
      for (const back of [0.5, 1, 2, 2.8]) {
        const who = { x: 0, y: 0, z: 0, heading: 0, speed: 0 };
        const post = { x: -back, z: off, r: 0.12, y0: -0.5, y1: 6 };
        const lamp: Place = { ...PLAIN, posts: (_x, _z, _r, _lo, _hi, each) => each(post) };
        const view = new Shoulder();
        view.set(who, false);
        for (let k = 0; k < 90; k++) view.follow(lamp, who, 1 / 60);
        const long = Math.hypot(view.x, view.z);
        const beside = Math.abs(post.x * view.z - post.z * view.x) / long;
        expect(beside, `${off} ${back}`).toBeGreaterThan(0.3);
        // They stay where they were in the picture, upright phones included.
        const seen = Math.atan2(-view.z, -view.x) - view.look;
        expect(seen).toBeCloseTo(-Math.atan2(FOLLOW.foot.side, 3.5 * Math.cos(FOLLOW.foot.pitch)), 2);
        expect(view.yaw, 'and "on" is on for the stick').toBe(0);
        const was = view.z;
        view.follow(lamp, who, 1 / 60);
        expect(Math.abs(view.z - was), 'stands still').toBeLessThan(0.01);
        for (let k = 0; k < 200; k++) view.follow(PLAIN, who, 1 / 60);
        expect(view.z).toBeCloseTo(FOLLOW.foot.side, 2);
      }
  });

  it('sees over a car left standing behind them', () => {
    const who = { x: 0, y: 0, z: 0, heading: 0, speed: 0 };
    const view = new Shoulder();
    view.set(who, false);
    view.turn(0, 0.13);
    const car = (x: number) => (x < -1 && x > -3.2 ? 1.55 : -Infinity);
    for (let k = 0; k < 90; k++) view.follow(PLAIN, who, 1 / 60, 0, car);
    // The line from their shoulders to it clears the roof.
    const at = (t: number) => FOLLOW.foot.up + (view.y - FOLLOW.foot.up) * t;
    for (const x of [-1.1, -2, -3.1]) expect(at(x / view.x)).toBeGreaterThan(1.55);
  });

  it('comes round behind the car by itself once the hand rests', () => {
    const view = new Shoulder();
    const who = { x: 0, y: 0, z: 0, heading: 0, speed: 12 };
    view.set(who, true);
    view.turn(1.5, 0);
    for (let k = 0; k < 30; k++) view.follow(PLAIN, who, 1 / 60);
    expect(view.yaw).toBeCloseTo(1.5, 5);
    for (let k = 0; k < 60 * (FOLLOW.rest + 2); k++) view.follow(PLAIN, who, 1 / 60);
    expect(Math.abs(view.yaw)).toBeLessThan(0.05);
  });
});

describe('the way down and back up', () => {
  it('ends where it should, and never leans', () => {
    const camera = new PerspectiveCamera(45, 2);
    const from = new Vector3(200, 180, -90);
    camera.position.copy(from);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const glide = new Glide(camera, 1.5, true);
    const right = new Vector3();
    let there = false;
    for (let k = 0; k < 120 && !there; k++) {
      // (Every frame the camera is first stood where it is going to.)
      camera.position.set(4, 1.7, 3);
      camera.lookAt(-3, 1.6, 40);
      there = glide.place(camera, 1 / 60);
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      expect(Math.abs(right.y)).toBeLessThan(1e-6);
      expect(camera.position.y).toBeGreaterThan(1.6);
    }
    expect(there).toBe(true);
    expect(camera.position.distanceTo(new Vector3(4, 1.7, 3))).toBeLessThan(1e-6);
  });
});

describe('the car, in numbers', () => {
  const car = (v = 0) => {
    const c = new ToyCar({ half: 2.2, wide: 0.9, axle: 1.38 });
    c.put(PLAIN, 0, 0, 1, 0, v);
    return c;
  };
  const drive = (c: ToyCar, s: number, ask: Partial<Record<'go' | 'brake' | 'steer', number>>) => {
    for (let t = 0; t < s; t += 1 / 60)
      c.step(PLAIN, { go: 0, brake: 0, steer: 0, ...ask }, 1 / 60, () => true);
  };

  it('is off at once, at half its speed in little over a second, and stops within three car lengths', () => {
    const c = car();
    drive(c, 1.2, { go: 1 });
    expect(c.v).toBeGreaterThan(DRIVE.top * 0.5);
    drive(c, 5, { go: 1 });
    expect(c.v).toBeGreaterThan(DRIVE.top * 0.95);
    const from = c.x;
    drive(c, 1, { brake: 1 });
    expect(c.v).toBeLessThan(0.5);
    expect(c.x - from).toBeLessThan(14);
  });

  it('turns within a street at a walking pace, and wider the faster it goes', () => {
    const circle = (v: number) => v / car(v).turnRate(v);
    expect(circle(4)).toBeLessThan(5);
    expect(circle(12)).toBeLessThan(11);
    expect(circle(25)).toBeGreaterThan(35);
  });

  it('holds its line under a thumb that trembles, and comes round to the road when let go', () => {
    expect(steerOf(0.08)).toBe(0);
    expect(steerOf(-0.3)).toBeGreaterThan(-0.1);
    expect(steerOf(1)).toBe(1);
    const c = car(15);
    c.guide = { heading: 0, top: Infinity };
    c.heading = 0.3;
    drive(c, 2.5, { go: 0.6 });
    expect(Math.abs(c.heading)).toBeLessThan(0.02);
    // A thumb on the stick has the last word, and there may be no road to follow.
    drive(c, 0.5, { go: 0.6, steer: 0.6 });
    expect(c.heading).toBeGreaterThan(0.2);
    const wild = car(15);
    wild.heading = 0.8;
    drive(wild, 1, { go: 0.6 });
    expect(wild.heading).toBeCloseTo(0.8, 2);
  });

  it('stands with all four wheels on what is under them, half up on a kerb or along a bank', () => {
    const step: Place = { ...PLAIN, floor: (_x, z) => (z > 0 ? 0.34 : 0) };
    const bank: Place = { ...PLAIN, floor: (x, z) => 0.18 * z + 0.1 * x };
    for (const place of [step, bank, PLAIN])
      for (const heading of [0, 0.4, 2, -1.3]) {
        const own = new OwnCar('sedan', '#d8433b');
        own.body.put(place, 0, 0, 2, heading);
        for (let k = 0; k < 60; k++) own.settle(place);
        own.show(1 / 60, true);
        own.group.updateMatrixWorld(true);
        const wheels = own.group.children.filter((o) => o.position.y > 0.2 && o.children.length === 1);
        expect(wheels.length).toBe(4);
        for (const w of wheels) {
          // (The very bottom of the tyre: its own radius under its hub, as the car stands.)
          const low = own.group.localToWorld(new Vector3(w.position.x, w.position.y - radius, w.position.z));
          const floor = place.floor(low.x, low.z, 9)!;
          // A wheel that stands across the kerb's very edge may be on either side of it.
          if (place === step && Math.abs(low.z) < 0.25) continue;
          expect(Math.abs(low.y - floor), `heading ${heading}`).toBeLessThan(0.09);
        }
        own.dispose();
      }
  });

  it('works its way out from nose against a wall with the pedal alone', () => {
    const pos = [...box(-30, -0.2, -30, 30, 0, 30), ...box(6, 0, -12, 7, 2, 12)];
    const place = new SolidPlace([new Standing(new Solid(pos), { x: 0, y: 0, z: 0, yaw: 0 })]);
    const c = car();
    let after = 0;
    for (let k = 0; k < 60 * 8 && Math.abs(c.z) < 4; k++) {
      c.step(place, { go: 1, brake: 0, steer: 0 }, 1 / 60, () => true);
      after = k / 60;
      expect(c.x).toBeLessThan(6 - 0.85);
    }
    expect(after).toBeLessThan(5);
  });
});

describe('two thumbs, or keys', () => {
  it('keep what is held on the way down for the moment they stand there, and forget what was tapped', () => {
    const c = new Controls();
    c.stick.y = 1;
    c.key('KeyW', true);
    c.press('jump');
    c.look(1, 0);
    c.wait();
    expect(c.took('jump')).toBe(false);
    expect(c.takeLook(0, false).x).toBe(0);
    expect(c.steps(0).x).toBeGreaterThan(0.5);
    c.key('KeyW', false);
    expect(c.steps(0).x, 'the thumb alone').toBeGreaterThan(0.9);
  });

  it('a thumb walks where the view looks; pushed up at the wheel it drives, pulled down it brakes', () => {
    const c = new Controls();
    c.stick.y = 1;
    const ahead = c.steps(Math.PI / 2);
    expect(ahead.z).toBeCloseTo(1, 5);
    expect(ahead.x).toBeCloseTo(0, 5);
    expect(c.drive()).toMatchObject({ go: 1, brake: 0, steer: 0 });
    c.stick.y = -1;
    expect(c.drive()).toMatchObject({ go: 0, brake: 1 });
    // The big button and the stick together: it steers, and brakes for nobody.
    c.pedals.go = true;
    c.stick.x = 1;
    c.stick.y = -0.4;
    expect(c.drive()).toEqual({ go: 1, brake: 0, steer: 1 });
    c.release();
    expect(c.drive()).toEqual({ go: 0, brake: 0, steer: 0 });
  });

  it('a press counts once, a held key is one press, and other keys are left to the page', () => {
    const c = new Controls();
    expect(c.key('KeyF', true)).toBe(true);
    c.key('KeyF', true, true);
    expect([c.took('act'), c.took('act')]).toEqual([true, false]);
    expect(c.key('KeyZ', true)).toBe(false);
    c.key('KeyW', true);
    c.key('ShiftLeft', true);
    expect(Math.hypot(c.steps(0).x, c.steps(0).z)).toBeCloseTo(1, 5);
    c.key('ShiftLeft', false);
    expect(c.steps(0).x).toBeLessThan(0.8);
  });
});

describe('the picture a phone keeps up with', () => {
  const feed = (p: Pace, gap: number, work = 5, n = 130) => {
    for (let k = 0; k < n; k++) p.note(gap, work);
  };
  it('stays as it is while frames come on time, and shifts down until they do', () => {
    const p = new Pace(0);
    feed(p, 16.7);
    expect(p.gear).toBe(0);
    // Slow at first, and better once shadows are off.
    for (let k = 0; k < 900; k++) p.note(p.now.shade ? 24 : 16.7, 14);
    expect(p.now).toMatchObject({ fps: 60, shade: false });
  });

  it('goes to thirty on a screen that offers no more, without a coarser picture; a saver starts there', () => {
    const p = new Pace(0);
    feed(p, 33.3, 6);
    expect(p.gear).toBe(THIRTY);
    expect(p.now.sharp).toBe(GEARS[0]!.sharp);
    expect(new Pace(0, THIRTY).now.fps).toBe(30);
  });

  it('is never drawn oftener than the player allows, on a phone or off it', () => {
    const [sixty, thirty] = [GEARS[0]!, GEARS[THIRTY]!];
    const free = { fpsCap: 0, batterySaver: false };
    expect([sixty, thirty, null].map((g) => streetFps(g, free))).toEqual([60, 30, 0]);
    expect([sixty, thirty, null].map((g) => streetFps(g, { ...free, fpsCap: 30 }))).toEqual([30, 30, 30]);
    expect([sixty, thirty, null].map((g) => streetFps(g, { ...free, fpsCap: 60 }))).toEqual([60, 30, 60]);
    expect([sixty, null].map((g) => streetFps(g, { fpsCap: 60, batterySaver: true }))).toEqual([30, 30]);
  });

  it('takes no notice of the page having been away', () => {
    const p = new Pace(0);
    for (let k = 0; k < 300; k++) p.note(k % 3 ? 16.7 : 900, 5);
    expect(p.gear).toBe(0);
  });
});

it('a heading is kept within half a turn', () => {
  for (const a of [0, 3, -3, 7, -20]) {
    expect(Math.abs(wrap(a))).toBeLessThanOrEqual(Math.PI + 1e-9);
    expect(Math.cos(wrap(a))).toBeCloseTo(Math.cos(a), 9);
  }
});
