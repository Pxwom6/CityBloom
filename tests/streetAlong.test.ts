import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DOINGS, STREET_LIMITS } from '../relay/street';
import { JOBS } from '../src/street/jobs/types';
import { toSample } from '../src/street/mates/track';
import { Town, type Page } from './streetPages';

// (The names behind the doors come from the build.)
vi.mock('virtual:citybloom-doors', () => ({ NAMES: {}, PLACES: {}, default: {} }));

/** Two in one car (docs/plans/two-in-a-car.md): what each page makes of it, with the room's own desk between them. */
let town: Town;
let ada: Page, sam: Page, mia: Page;
const last = (p: Page) => p.said.at(-1);
const here = (p: Page) => p.mates.along.report();

/** Ada drives, Sam sits beside her. */
function together(model: Parameters<Page['drive']>[0] = 'sedan') {
  ada.drive(model);
  town.run(0.6);
  sam.hopIn();
  town.run(0.6);
}

beforeEach(() => {
  town = new Town(3);
  [ada, sam, mia] = town.pages as [Page, Page, Page];
});
afterEach(() => vi.restoreAllMocks());

describe('getting in', () => {
  it('is offered beside a friend’s car that all but stands and has a place, and nowhere else', () => {
    town.run(0.5);
    expect(sam.offer()).toBeNull();
    ada.drive('sedan');
    town.run(0.6);
    expect(sam.offer()).toMatchObject({ label: 'Ride with Ada', note: 'Car' });
    // Off it goes: too fast to hop into, and then too far.
    ada.at.speed = 9;
    town.run(1);
    expect(sam.offer()).toBeNull();
    ada.at.speed = 0;
    town.run(1);
    expect(sam.offer()).toBeNull();
    sam.at.x = ada.at.x;
    sam.at.z = 2;
    expect(sam.offer()).not.toBeNull();
    // On the bridge over her head.
    sam.at.y = 7;
    expect(sam.offer()).toBeNull();
    sam.at.y = 0;
    // One seat only; and at a wheel of their own.
    ada.drive('scooter');
    town.run(0.6);
    expect(sam.offer()).toBeNull();
    ada.drive('van');
    sam.drive('hatch');
    town.run(0.6);
    expect(sam.offer()).toBeNull();
  });

  it('both see the same: Sam in Ada’s car, and the third friend sees them both', () => {
    together();
    expect(here(sam)).toMatchObject({ driver: 1, seat: 0 });
    expect(here(ada).aboard).toEqual([{ id: 2, seat: 0 }]);
    expect(ada.said).toContain('Sam hopped in!');
    // Who sits in it is part of it, on every page: it goes nowhere without them.
    expect((ada.street.car as { held(n: number): unknown }).held(0)).not.toBeNull();
    expect(mia.friend(1)!.car!.held(0)).not.toBeNull();
    expect(sam.friend(1)!.car!.held(0)).toBe(sam.figure);
    expect(mia.mates.along.whose(mia.friend(2)!)).toBe('in Ada’s car');
    expect(ada.mates.along.whose(ada.friend(2)!)).toBe('in your car');
  });

  it('two in one place make room, but nobody is moved from the car’s door, and nobody in it is moved at all', () => {
    for (const p of town.pages) p.makesRoom();
    // Whichever of the two came to the city first: one makes room to this side, the other to that.
    for (const [driver, by] of [
      [ada, sam],
      [mia, sam],
    ] as const) {
      driver.drive('sedan');
      const spots = [[0, 0.1], [0.3, 1], [-1, -1], [2, 0]] as const; // prettier-ignore
      for (const [x, z] of spots) {
        Object.assign(by.at, { x: driver.at.x + x, z: driver.at.z + z });
        town.run(3);
        expect(by.offer(), `${x}, ${z} from the middle of ${driver.id}’s car`).not.toBeNull();
        const { x: x0, z: z0 } = by.at;
        town.run(1);
        expect(Math.hypot(by.at.x - x0, by.at.z - z0), 'and there they stand').toBeLessThan(0.01);
      }
      by.hopIn();
      town.run(1);
      // Somebody stands right where the car does.
      const third = driver === ada ? mia : ada;
      const { x, z } = driver.at;
      Object.assign(third.at, { x: x + 0.2, z: z + 0.1 });
      town.run(2, () => {
        expect([driver.at.x, driver.at.z]).toEqual([x, z]);
        // (To the centimetre, as the street's word has it.)
        expect(Math.hypot(by.at.x - x, by.at.z - z)).toBeLessThan(0.01);
      });
      expect(here(by)).toMatchObject({ driver: driver.id, seat: 0 });
      by.hopOut();
      town.run(1);
      expect(by.offer(), 'and in again').not.toBeNull();
      driver.drive(null);
      town.run(1);
    }
  });

  it('nobody has a name over them for whoever sits in the same car, and both have one for whoever stands by', () => {
    together();
    const names = (p: Page) =>
      (p.mates as unknown as { named: { id: number }[] }).named.map((t) => t.id).sort();
    expect([names(ada), names(sam), names(mia)]).toEqual([[3], [3], [1, 2]]);
  });

  it('the passenger is where the car is, every frame, however fast it goes and however slow the line', () => {
    town.delay = 140;
    together();
    ada.at.speed = 16;
    let worst = 0;
    town.run(6, () => {
      ada.at.heading += 0.004;
      const f = sam.friend(1)!;
      worst = Math.max(worst, Math.hypot(f.at!.x - sam.at.x, f.at!.z - sam.at.z));
    });
    expect(sam.street.guest).not.toBeNull();
    expect(worst).toBe(0);
    // And it is the same car on the same road, a moment later (what a friend's own car lags anyway).
    expect(Math.hypot(sam.at.x - ada.at.x, sam.at.z - ada.at.z)).toBeLessThan(16 * 0.6);
  });

  it('a third gets the next seat; and of two who took the same one, the lower number keeps it', () => {
    together();
    mia.at.x = ada.at.x;
    mia.at.z = 2;
    // At the same moment: neither has heard of the other.
    sam.hopOut();
    town.run(1);
    sam.at.x = ada.at.x;
    sam.hopIn();
    mia.hopIn();
    expect([sam, mia].map((p) => here(p).seat)).toEqual([0, 0]);
    town.run(1);
    expect([sam, mia].map((p) => here(p).seat)).toEqual([0, 1]);
    expect(here(ada).aboard).toEqual([
      { id: 2, seat: 0 },
      { id: 3, seat: 1 },
    ]);
  });

  it('two at the one seat of a small car: one rides, the other is told, and nobody is stuck', () => {
    ada.drive('pickup');
    town.run(0.6);
    const n = (ada.street.car as unknown as { places: unknown[] }).places.length;
    const all = [sam, mia, town.comes(4)];
    town.run(0.6);
    for (const p of all) Object.assign(p.at, { x: ada.at.x, z: 2 });
    for (const p of all) p.hopIn();
    town.run(1.5);
    expect(all.filter((p) => p.street.guest)).toHaveLength(Math.min(3, n));
    if (n < 3) expect(all.some((p) => last(p) === 'It’s full!')).toBe(true);
    expect(here(ada).aboard).toHaveLength(Math.min(3, n));
  });

  it('a late joiner sees two in the car', () => {
    together();
    town.run(3);
    const tom = town.comes(4);
    town.run(1);
    expect(tom.friend(2)!.rides).toBe(1);
    expect(tom.friend(1)!.car!.held(0)).not.toBeNull();
    expect(tom.mates.along.spot(tom.friend(2)!)).toMatchObject({ nth: 1 });
  });
});

describe('what a passenger does', () => {
  it('honks and waves from the seat, and everybody hears it, once each', () => {
    together();
    const { heard } = ada;
    heard.length = mia.heard.length = 0;
    sam.street.guest!.toot();
    town.run(0.4);
    sam.street.guest!.toot();
    sam.street.guest!.wave();
    town.run(0.6);
    expect(heard.filter((h) => h === 'hornSqueeze')).toHaveLength(2);
    expect(mia.heard.filter((h) => h === 'hornSqueeze')).toHaveLength(2);
    expect(heard).not.toContain('horn');
  });

  it('what they throw is for the driver’s page to throw', () => {
    together();
    expect(ada.mates.along.full).toBe(true);
    const thrown = () => ada.mates.along.takeThrows();
    expect(thrown()).toEqual([]);
    sam.mates.along.threw({ id: 41, great: true });
    town.run(0.4);
    expect(thrown()).toEqual([{ id: 41, great: true }]);
    expect(thrown()).toEqual([]);
    // Two at once, in one word: both of them, and each to whom it went.
    sam.mates.along.threw({ id: 7, great: false });
    sam.mates.along.threw({ id: 9_999_999, great: true });
    town.run(0.4);
    expect(thrown()).toEqual([
      { id: 7, great: false },
      { id: 9_999_999, great: true },
    ]);
    // Said again from the seat, it is no new one; and it is said to nobody but the driver.
    town.run(5);
    expect(thrown()).toEqual([]);
    expect(mia.friend(2)!.said!.m.o).toBeUndefined();
    expect(town.words.findLast((w) => w.from === 2)!.m.o).toBeUndefined();
  });

  it('costs few words, and never more than a room takes of one', () => {
    together();
    ada.at.speed = 12;
    const of = (p: Page) => town.words.filter((w) => w.from === p.id).length;
    const was = of(sam);
    town.run(20);
    // (Nothing to say but that they are still there.)
    expect(of(sam) - was).toBeLessThanOrEqual(6);
    const now = of(sam);
    town.run(5, () => sam.street.guest!.toot());
    expect((of(sam) - now) / 5).toBeLessThan(STREET_LIMITS.rate + 1);
    const { size } = new Blob([JSON.stringify(town.words.findLast((w) => w.from === 2))]);
    expect(size).toBeLessThan(200);
  });
});

describe('nobody is left stuck', () => {
  const out = (p: Page, words: string | RegExp) => {
    expect(p.street.guest).toBeNull();
    expect(p.said.at(-1)).toMatch(words);
    expect(p.at.doing).not.toBe('inside');
    expect(p.mates.friends.get(1)?.car?.held(0) ?? null).toBeNull();
    town.run(1);
    expect(here(ada).aboard).toEqual([]);
  };

  it('the driver hops out', () => {
    together();
    ada.drive(null);
    town.run(0.6);
    out(sam, 'Ada hopped out');
    // And they may walk off, and be seen to.
    sam.at.x += 3;
    town.run(1);
    expect(ada.friend(2)!.at!.x).toBeCloseTo(sam.at.x, 0);
  });

  it('the driver goes up to the city', () => {
    together();
    town.send(ada, { t: 'st', up: true });
    (ada.street as unknown as { phase: string }).phase = 'up';
    town.run(0.6);
    out(sam, 'Ada has gone up to the city');
  });

  it('the driver goes into a room, or on a coaster', () => {
    together();
    ada.asleep = true;
    const s = toSample({ ...ada.at, speed: 0, doing: 'inside' }, town.clock.t);
    town.send(ada, { t: 'st', s, r: [0, 7, 0, 0, 0, 100, 0, 0, 0] });
    town.run(0.6);
    expect(sam.street.guest).toBeNull();
    expect(last(sam)).toBe('Ada has gone in somewhere');
  });

  it('the driver puts the phone away', () => {
    together();
    ada.asleep = true;
    town.send(ada, { t: 'st', s: toSample({ ...ada.at, speed: 0, doing: 'away' }, town.clock.t) });
    town.run(0.6);
    expect(sam.street.guest).toBeNull();
    expect(last(sam)).toBe('Ada is away for a moment');
  });

  it('the driver’s page is shut in the middle of the road', () => {
    together();
    ada.at.speed = 12;
    town.run(1);
    town.drops(ada);
    town.run(1);
    expect(sam.street.guest).toBeNull();
    expect(last(sam)).toBe('Ada has gone');
    expect(sam.mates.friends.has(1)).toBe(false);
  });

  it('the passenger puts theirs away: their seat is empty, and they are back in it when they look again', () => {
    together();
    sam.asleep = true;
    town.send(sam, { t: 'st', s: toSample({ ...sam.at, speed: 0, doing: 'away' }, town.clock.t) });
    ada.at.speed = 10;
    town.run(3);
    expect(here(ada).aboard).toEqual([]);
    expect(ada.friend(2)!.away).toBe(true);
    sam.asleep = false;
    sam.mates.along.fresh();
    town.run(0.6);
    expect(here(ada).aboard).toEqual([{ id: 2, seat: 0 }]);
    expect(Math.hypot(sam.at.x - ada.at.x, sam.at.z - ada.at.z)).toBeLessThan(6);
  });

  it('their line drops: they stay in it for a few seconds, and ride on if it is back by then', () => {
    together();
    town.drops(sam);
    town.run(3);
    expect(sam.street.guest).not.toBeNull();
    town.back(sam);
    town.run(1);
    expect(sam.street.guest).not.toBeNull();
    expect(here(ada).aboard).toEqual([{ id: 2, seat: 0 }]);
    // And not for ever.
    town.drops(sam);
    town.run(6.5);
    expect(sam.street.guest).toBeNull();
    expect(last(sam)).toBe('You’re not connected just now.');
    expect(sam.mates.friends.size).toBe(0);
  });

  it('and a line that drops for a moment costs them neither their place nor what they wear', () => {
    sam.at.look = { ...sam.at.look, hat: 3 };
    together();
    const hat = () => [ada, mia].map((p) => p.friend(2)?.look.hat);
    expect(hat()).toEqual([3, 3]);
    town.drops(sam);
    town.run(1);
    expect(ada.friend(2)).toBeNull();
    town.back(sam);
    town.run(0.6);
    expect(here(ada).aboard).toEqual([{ id: 2, seat: 0 }]);
    expect(mia.friend(2)?.rides).toBe(1);
    expect(hat()).toEqual([3, 3]);
  });

  it('the driver changes into something with one seat, or into another car', () => {
    together();
    ada.drive('van');
    town.run(0.6);
    expect(sam.street.guest).not.toBeNull();
    expect(sam.friend(1)!.car!.model).toBe('van');
    expect(sam.friend(1)!.car!.held(0)).toBe(sam.figure);
    ada.drive('scooter');
    town.run(0.6);
    expect(sam.street.guest).toBeNull();
    expect(last(sam)).toBe('There’s only one seat in this one!');
  });

  it('they hop out by themselves', () => {
    together();
    sam.hopOut();
    town.run(0.5);
    expect(ada.said.at(-1)).toBe('Sam hopped out');
    expect(ada.friend(2)!.rides).toBeNull();
    expect((ada.street.car as { held(n: number): unknown }).held(0)).toBeNull();
  });
});

describe('the driver’s job', () => {
  const FIRE = JOBS.indexOf('fire');

  it('is told to whoever rides along, soon when it changes and seldom when not, and to nobody else', () => {
    ada.job = [0, 5, 100, 400, 0, 1];
    town.run(2);
    expect(town.words.some((w) => w.m.j)).toBe(false);
    together();
    town.run(0.5);
    expect(sam.jobs.at(-1)).toEqual([0, 5, 100, 400, 0, 1]);
    expect(mia.jobs).toEqual([]);
    const n = sam.jobs.length;
    // Only the clock runs on: that is for each page to count.
    town.run(6, () => void (ada.job![2]! -= 1));
    expect(sam.jobs.length - n).toBeLessThanOrEqual(5);
    ada.job = [0, 5, 60, 400, 0, 2];
    town.run(0.5);
    expect(sam.jobs.at(-1)![5]).toBe(2);
    // None any more; and out of the car there is none to hear of.
    ada.job = null;
    town.run(2);
    expect(sam.jobs.at(-1)).toEqual([]);
    sam.hopOut();
    expect(sam.jobs.at(-1)).toBeNull();
  });

  it('at a fire they get out together, with a hose each, and both are seen', () => {
    ada.job = [FIRE, 2, 100, 400, 0, 0];
    together('fire');
    town.run(0.5);
    ada.drive(null);
    town.run(0.6);
    expect(sam.street.guest).toBeNull();
    expect(here(sam)).toMatchObject({ driver: null, fire: 1 });
    sam.mates.along.hose = 3;
    town.run(0.5);
    expect(ada.mates.along.fellows).toMatchObject([{ id: 2, seat: -1, hose: 3 }]);
    // The other way about, too: whoever drove is there to be drawn with theirs.
    expect(sam.mates.along.lead).toMatchObject({ x: expect.closeTo(ada.at.x, 1) });
    // It is out: they are two people in the street again.
    ada.job = null;
    town.run(2);
    expect(here(sam).fire).toBeNull();
    expect(ada.mates.along.fellows).toEqual([]);
  });

  it('at a fire, too, a line that drops for a moment leaves them the hose, and for longer it doesn’t', () => {
    ada.job = [FIRE, 2, 100, 400, 0, 0];
    together('fire');
    town.run(0.5);
    ada.drive(null);
    town.run(0.6);
    sam.mates.along.hose = 3;
    town.run(0.5);
    const n = sam.jobs.length;
    town.drops(sam);
    town.run(2);
    town.back(sam);
    town.run(1);
    expect(here(sam).fire).toBe(1);
    expect(sam.jobs.slice(n)).not.toContain(null);
    expect(sam.jobs.length).toBeGreaterThan(n);
    expect(ada.mates.along.fellows).toMatchObject([{ id: 2, seat: -1, hose: 3 }]);
    town.drops(sam);
    town.run(6.5);
    expect(here(sam).fire).toBeNull();
    expect(sam.jobs.at(-1)).toBeNull();
    expect(sam.mates.friends.size).toBe(0);
  });

  it('whoever wanders off from a fire is no longer at it', () => {
    ada.job = [FIRE, 2, 100, 400, 0, 0];
    together('fire');
    town.run(0.5);
    ada.drive(null);
    town.run(0.6);
    sam.at.x += 90;
    town.run(0.5);
    expect(here(sam).fire).toBeNull();
    expect(sam.jobs.at(-1)).toBeNull();
  });
});

it('the numbers of what they do are as the room has them', () => {
  expect(DOINGS.indexOf('inside')).toBeGreaterThan(0);
  expect(JOBS).toEqual(['taxi', 'delivery', 'fire', 'chase']);
});
