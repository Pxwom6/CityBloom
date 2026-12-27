import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ALONG } from '../relay/street';
import { OwnCar, roofOver } from '../src/street/cars';
import { GARAGE_KINDS } from '../src/street/garage';
import { Figure } from '../src/street/people';
import { MIRRORS } from '../src/street/mirrors';
import { outOf } from '../src/street/seats';
import { FOLLOW } from '../src/street/shoulder';
import { carParts, type CarModel } from '../src/street/toys';

/** Where whoever rides along sits (`src/street/seats.ts`), in everything there is to drive. */
const ALL: readonly CarModel[] = ['sedan', 'hatch', 'van', 'truck', ...GARAGE_KINDS];
const NONE = ['bubble', 'scooter', 'tram', 'tramMiddle', 'motorboat', 'rowboat'];

describe('the seats of a car', () => {
  it('everybody fits: inside it, under its roof, and nobody in another’s lap', () => {
    for (const model of ALL) {
      const car = new OwnCar(model, '#445566');
      const { places } = car;
      expect(places.length, model).toBeLessThanOrEqual(ALONG.seats);
      const { seat } = carParts(model);
      const { half, wide } = car.body.size;
      places.forEach((p, n) => {
        const what = `${model}/${n}`;
        expect(Math.abs(p[0]), what).toBeLessThan(half - 0.3);
        expect(Math.abs(p[2]), what).toBeLessThan(wide);
        // (Head and hat under it, sitting; or as much room as whoever drives has.)
        const room = roofOver(model, n)[0] - p[1];
        expect(room, what).toBeGreaterThan(Math.min(1.2, roofOver(model)[0] - seat[1] - 0.01));
        for (const o of [seat, ...places.slice(0, n)])
          expect(Math.hypot(p[0] - o[0], p[2] - o[2]), what).toBeGreaterThan(0.55);
      });
      car.dispose();
    }
  });

  it('there are three in a car, and none in what has one seat, runs on rails or floats', () => {
    const count = Object.fromEntries(ALL.map((m) => [m, new OwnCar(m, '#445566').places.length]));
    expect(count).toMatchObject({ sedan: 3, hatch: 3, taxi: 3, police: 3, van: 2, fire: 2, delivery: 2 });
    for (const [m, n] of Object.entries(count)) expect(n > 0, m).toBe(!NONE.includes(m));
  });

  it('two in front can be told from behind and from the side, in everything that has a box behind its cab', () => {
    const lean: string[] = [];
    const stand: string[] = [];
    const hidden: string[] = [];
    for (const model of ALL) {
      const car = new OwnCar(model, '#445566');
      const { body, seat } = carParts(model);
      if (!outOf(model, seat)) {
        car.dispose();
        continue;
      }
      const { aside } = outOf(model, seat)!;
      (aside ? lean : stand).push(model);
      const people = [0, 1, 2].map(() => new Figure({ shirt: '#2f7fd0' })) as [Figure, Figure, Figure];
      const [driver, beside, third] = people;
      car.seat(driver);
      const alone = driver.group.position.clone();
      const seen = (from: Vector3, to: Vector3) => {
        const way = to.clone().sub(from);
        const ray = new Raycaster(from, way.clone().normalize(), 0, way.length() - 0.3);
        return !ray.intersectObject(new Mesh(body, new MeshBasicMaterial({ side: DoubleSide }))).length;
      };
      const head = (who: Figure) => {
        who.group.updateMatrixWorld(true);
        car.group.updateMatrixWorld(true);
        return car.group.worldToLocal(who.group.localToWorld(new Vector3(0, 1.45, 0)));
      };
      const { back, up } = car.view!;
      const eye = new Vector3(-back * Math.cos(FOLLOW.car.pitch), up - back * Math.sin(FOLLOW.car.pitch), 0);
      const go = (seconds: number) => {
        for (let t = 0; t < seconds; t += 1 / 60) {
          expect(car.hold(0, beside)).toBe(true);
          car.show(1 / 60, false);
        }
      };
      go(1);
      car.hold(1, third);
      for (const [who, s] of [
        [driver, -1],
        [beside, 1],
      ] as const) {
        const at = head(who);
        if (!seen(eye, at)) hidden.push(`${model}: from behind`);
        if (!seen(new Vector3(at.x, eye.y, s * back), at)) hidden.push(`${model}: from the side`);
        expect(at.z * s, model).toBeGreaterThan(aside ? car.body.size.wide + 0.1 : 0.4);
        if (!aside) continue;
        // (Through the window, and not through the door or its post.)
        const o = outOf(model, [seat[0], seat[1], s * 0.5])!;
        const chest = new Vector3(0, 0.98, 0).applyAxisAngle(new Vector3(1, 0, 0), o.aside);
        const sill = new Vector3(...o.at).add(chest);
        if (!seen(new Vector3(sill.x, sill.y, 0), sill.clone().setZ(s * 2.3)))
          hidden.push(`${model}: the window`);
      }
      if (!seen(eye, head(third))) hidden.push(`${model}: the third, from behind`);
      expect(third.group.position.toArray(), model).toEqual(outOf(model, car.places[1]!)!.at);
      expect(car.tall, model).toBeGreaterThan(third.group.position.y + third.crown - 0.01);
      // Alone again they sit as they always did.
      car.letGo(beside);
      car.letGo(third);
      for (let k = 0; k < 60; k++) car.show(1 / 60, false);
      expect(driver.group.position.distanceTo(alone), model).toBeLessThan(1e-6);
      expect(driver.group.rotation.x, model).toBe(0);
      car.dispose();
    }
    expect(hidden).toEqual([]);
    expect(lean.sort()).toEqual(['delivery', 'fire', 'icecream', 'plough', 'van']);
    expect(stand.sort()).toEqual(['ambulance', 'bus', 'garbage', 'truck']);
  });

  it('whoever sits beside looks out of the mirror on their own side, at no triangle more', () => {
    const car = new OwnCar('taxi', '#445566');
    const mirrors = () =>
      car.group.children[0]!.children.filter((o) => o instanceof Mesh).map((o) => o.geometry.attributes);
    const [a, b] = [new Figure({ shirt: '#2f7fd0' }), new Figure({ shirt: '#d8433b' })];
    car.seat(a);
    const last = () => mirrors().at(-1)!;
    const colours = (s: 1 | -1) => {
      const { position: p, color: c } = last();
      const out = new Set<string>();
      for (let i = 0; i < p!.count; i++)
        if (p!.getZ(i) * s > 0.9)
          out.add([c!.getX(i), c!.getY(i), c!.getZ(i)].map((n) => n.toFixed(2)).join());
      return [...out].sort();
    };
    const [left, right, count] = [colours(-1), colours(1), last().position!.count];
    expect(right).toEqual(left);
    car.hold(0, b);
    car.hold(0, b);
    expect(last().position!.count).toBe(count);
    expect(colours(-1)).toEqual(left);
    expect(MIRRORS.taxi).toBeDefined();
    if (a.face.cap !== b.face.cap) expect(colours(1)).not.toEqual(left);
    car.letGo(b);
    expect(colours(1)).toEqual(left);
    car.dispose();
  });

  it('whoever sits there goes where the car goes, and is let go of', () => {
    const car = new OwnCar('taxi', '#445566');
    const [a, b] = [new Figure({ shirt: '#2f7fd0' }), new Figure({ shirt: '#2f7fd0' })];
    const alone = car.passenger;
    expect(car.hold(0, a)).toBe(true);
    expect(car.hold(1, b)).toBe(true);
    expect(car.hold(9, b)).toBe(false);
    expect(car.held(0)).toBe(a);
    expect(a.group.parent).not.toBeNull();
    // The fare moves over for them, and squeezes in where they are all taken.
    expect(car.passenger).not.toEqual(alone);
    expect(car.passenger).toEqual(car.places[2]);
    car.hold(2, new Figure({ shirt: '#2f7fd0' }));
    expect(car.places).not.toContainEqual(car.passenger);
    car.letGo(a);
    expect(a.group.parent).toBeNull();
    expect(car.held(0)).toBeNull();
    expect(car.passenger).toEqual(alone);
    // Twice is once.
    car.letGo(a);
    expect(car.held(1)).toBe(b);
    car.dispose();
  });
});
