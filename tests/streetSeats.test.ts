import { describe, expect, it } from 'vitest';
import { ALONG } from '../relay/street';
import { OwnCar, roofOver } from '../src/street/cars';
import { GARAGE_KINDS } from '../src/street/garage';
import { Figure } from '../src/street/people';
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
