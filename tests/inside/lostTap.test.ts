import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Vector3 } from 'three';
import { insidePlan } from '../../src/inside/plan';
import { page, SIDEWAYS, Together, type Glass } from './glass';
import { Hands } from '../../src/ui/inside/hands';
import type { RoomStage } from '../../src/ui/inside/stage';

/**
 * No tap in a room is lost without a word (docs/plans/lost-tap.md): it does what the finger is on, a moment later if it
 * must, or it is said why not. From the finger to the toy on both friends' pages, without a browser.
 */
beforeEach(page);
afterEach(() => vi.unstubAllGlobals());

type Spot = [x: number, y: number];
const { free } = SIDEWAYS;
/** Every spot so many px apart that nothing lies over, or of a part of it. */
function* spots(step: number, [l, t, r, b] = [free.x, free.y, free.x + free.w, free.y + free.h]) {
  for (let y = Math.max(t, free.y); y <= Math.min(b, free.y + free.h); y += step)
    for (let x = Math.max(l, free.x); x <= Math.min(r, free.x + free.w); x += step) yield [x, y] as Spot;
}
const on = (p: Glass, toy: number) => p.stage.view!.toys[toy]!.on;
const under = (p: Glass, [x, y]: Spot) => {
  const it = p.stage.view!.under(x, y);
  return it && 'toy' in it ? it.toy : -1;
};
/** Whether a tap there is anything but the floor's. */
const finds = (p: Glass, [x, y]: Spot) =>
  !!(p.stage as unknown as { meant(x: number, y: number, touch: boolean): object | null }).meant(x, y, true);
/** Where on the canvas a seat is, as its tap is measured. */
const seatOn = (p: Glass, i: number): Spot => {
  const [x, y, z] = p.stage.opened!.ground.places[i]!.at;
  return p.stage.view!.toScreen(x, y + 0.1, z);
};
const toyOf = (p: Glass, name: string) => p.toys.findIndex((t) => t.name === name);
/** Ada was here first, and Sam comes in behind her. */
async function two(design: string) {
  const w = new Together();
  const ada = await w.enter(design, 1);
  w.run(200);
  const sam = await w.enter(design, 2);
  w.run(900);
  expect([ada, sam].map((p) => p.stage.company!.others)).toEqual([1, 1]);
  return { w, ada, sam };
}
const stand = (p: Glass, { x, z }: { x: number; z: number }) => {
  Object.assign(p.stage, { stroll: null });
  Object.assign(p.stage.walker!, { x, z });
};
/** Beside a toy, looking at it. */
const reach = (p: Glass, toy: number) => {
  const { from, x, z } = p.stage.opened!.ground.toys[toy]!;
  stand(p, { x: from![0], z: from![1] });
  p.stage.walker!.heading = Math.atan2(z - from![1], x - from![0]);
};

describe('a finger on a toy', () => {
  it('on one end of the see-saw tips it for both, though a chair is behind it', async () => {
    const { w, ada, sam } = await two('R003-3');
    const that = toyOf(sam, 'that end of the see-saw');
    const seats = sam.stage.opened!.ground.places.flatMap((p, i) => (p.pose === 'sit' ? [i] : []));
    const far = ([a, b]: Spot, [x, y]: Spot) => Math.hypot(a - x, b - y);
    // On the plank itself, and nearer to a chair at the table than to the plank's middle.
    const at = () => {
      const [box] = sam.toys[that]!.spots;
      const middle: Spot = [(box![0] + box![2]) / 2, (box![1] + box![3]) / 2];
      const { x, y } = sam.stage.state().friends[0]!.on;
      return [...spots(5, box)].filter((s) => {
        const chair = Math.min(...seats.map((i) => far(seatOn(sam, i), s)));
        // (Clear of the friend's name, and of the chair's very middle: those are theirs.)
        const theirs = far([x, y], s) < 16 || chair < 11;
        return chair < 26 && chair < far(middle, s) && !theirs && under(sam, s) === that;
      });
    };
    const its = at();
    expect(its.length).toBeGreaterThan(2);
    expect(sam.stage.state(its).found).toEqual(its.map(() => that));
    sam.tap(...its[0]!);
    expect(on(sam, that)).toBe(true);
    w.run(200);
    expect(on(ada, that), 'on the other page').toBe(true);
    w.run(4000);
    expect(sam.stage.seat).toBeNull();
  });

  it('is the toy’s though a friend is at it as well: behind it, or beside the finger', async () => {
    for (const design of ['C203-3', 'R223']) {
      const { w, ada, sam } = await two(design);
      const its = sam.toys.flatMap((t, i) => (t.tread && t.kind === 'once' ? [i] : []));
      stand(ada, sam.toys[its[0]!]!.pads[0]!);
      stand(sam, sam.toys[its[1]!]!.pads[0]!);
      w.run(900);
      const { friends } = sam.stage.state();
      const name = friends[0]!.on;
      let [mine, waved] = [0, 0];
      for (const box of its.flatMap((i) => sam.toys[i]!.spots))
        for (const s of spots(9, box)) {
          if (!its.includes(under(sam, s))) continue;
          // (By their name, or as good as on them, it is still the friend.)
          if (Math.abs(s[0] - name.x) < 14 || s[1] < name.y + 12) continue;
          const hit = sam.stage.view!.pick(...s, 24);
          if (hit && 'who' in hit) waved++;
          else mine++;
        }
      expect(mine, design).toBeGreaterThan(8);
      expect(waved, design).toBe(0);
    }
  });

  it('and a friend is still waved to by a tap on them, or on their name', async () => {
    const { w, sam } = await two('C203-3');
    w.run(600);
    const { x, y } = sam.stage.state().friends[0]!.on;
    for (const s of [
      [x, y + 5],
      [x, y + 25],
    ] as Spot[]) {
      sam.tap(...s);
      expect(sam.stage.state().doing, s.join()).toBe('wave');
      w.run(2000);
    }
  });

  it('two who reach for one lamp at the same moment have switched it on once', async () => {
    const { w, ada, sam } = await two('R003-3');
    const lamp = toyOf(ada, 'lamp');
    const at = (p: Glass): Spot => {
      const s = [...spots(3, p.toys[lamp]!.spots[0])];
      const { found } = p.stage.state(s);
      return s[found.indexOf(lamp)]!;
    };
    const [hers, his] = [at(ada), at(sam)];
    for (const gap of [0, 40, 100, 200]) {
      const was = on(ada, lamp);
      ada.tap(...hers);
      w.run(gap);
      sam.tap(...his);
      w.run(400);
      expect([on(ada, lamp), on(sam, lamp)], `${gap} ms after her`).toEqual([!was, !was]);
    }
    // Once he has had time to see it, his tap is one of its own.
    const was = on(ada, lamp);
    ada.tap(...hers);
    w.run(700);
    sam.tap(...his);
    w.run(300);
    expect([on(ada, lamp), on(sam, lamp)]).toEqual([was, was]);
  });
});

describe('a chair', () => {
  /** One at the garden table, clear of everything, that a finger finds. */
  const chair = (p: Glass) =>
    p.stage.state().seats.findIndex((s) => s.pose === 'sit' && !s.taken && s.at[1]! < 0.6);
  const index = (p: Glass) => {
    const { at } = p.stage.state().seats[chair(p)]!;
    return p.stage.opened!.ground.places.findIndex((q) => q.at.every((v, k) => v === at[k]));
  };

  it('is sat down on by a tap on its middle, whatever stands before it', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    p.tap(...seatOn(p, index(p)));
    w.run(9000);
    expect(p.stage.state().doing).toBe('sit');
  });

  it('that somebody else has sat down on meanwhile: it is said', async () => {
    const { w, ada, sam } = await two('R003-3');
    const i = index(sam);
    sam.tap(...seatOn(sam, i));
    w.run(100);
    const [x, , z] = ada.stage.opened!.ground.places[i]!.at;
    Object.assign(ada.stage.walker!, { x, z });
    Object.assign(ada.stage, { stroll: null, seat: i });
    w.run(9000);
    expect(sam.stage.seat).toBeNull();
    // (It goes again after a while, as every line does.)
    expect(sam.lines.join()).toMatch(/Too late|Taken/);
  });

  it('both sit down on at once: one of them gets up, and is told why', async () => {
    const { w, ada, sam } = await two('R003-3');
    const i = index(sam);
    for (const p of [ada, sam]) {
      const [x, , z] = p.stage.opened!.ground.places[i]!.at;
      Object.assign(p.stage.walker!, { x, z });
      Object.assign(p.stage, { stroll: null, seat: i });
    }
    w.run(1500);
    expect([ada.stage.seat, sam.stage.seat]).toEqual([i, null]);
    expect([ada, sam].map((p) => /Too late|Taken/.test(p.lines.join()))).toEqual([false, true]);
  });

  it('tapped while the other thumb walks: they go there once that is lifted', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    const { stick } = p.stage.controls;
    Object.assign(stick, { x: 0, y: 0.8, held: true });
    w.run(200);
    p.tap(...seatOn(p, index(p)));
    w.run(600);
    expect(p.stage.state().doing).toBeNull();
    Object.assign(stick, { x: 0, y: 0, held: false });
    w.run(9000);
    expect(p.stage.state().doing).toBe('sit');
    // But long after, or once something else was tapped, it is forgotten.
    Object.assign(stick, { x: 0, y: -0.8, held: true });
    w.run(700);
    p.tap(...seatOn(p, index(p)));
    w.run(3200);
    Object.assign(stick, { x: 0, y: 0, held: false });
    w.run(9000);
    expect(p.stage.state().doing).toBeNull();
  });

  it('or the floor, tapped by somebody who dances: the dance is over, and they go there', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    p.stage.dance();
    w.run(300);
    expect(p.stage.state().doing).toBe('dance');
    p.tap(...seatOn(p, index(p)));
    w.run(9000);
    expect(p.stage.state().doing).toBe('sit');
  });
});

describe('the rest of a room', () => {
  it.each(['R003-3', 'R022-3', 'C001'])('%s: a tap high on a wall goes to the foot of it', async (design) => {
    const w = new Together();
    const p = await w.enter(design, 1, null);
    w.run(1500);
    const v = p.stage.view!;
    const { walls } = p.stage.opened!.ground;
    /** Where the line of sight comes to the ground, walls or no walls. */
    const beyond = ([px, py]: Spot): Spot => {
      const o = v.camera.position;
      const q = new Vector3((px / SIDEWAYS.w) * 2 - 1, 1 - (py / SIDEWAYS.h) * 2, 0.5).unproject(v.camera);
      const t = -o.y / (q.y - o.y);
      return [o.x + (q.x - o.x) * t, o.z + (q.z - o.z) * t];
    };
    // Nothing there answers, and the finger points at the street behind the house: at a wall, or past a folded one.
    const bare = [...spots(20)].filter((s) => !insidePlan(walls, ...beyond(s), -2.2) && !finds(p, s));
    const high = bare.filter((s) => insidePlan(walls, ...v.floorAt(...s)!));
    expect(high.length).toBeGreaterThan(2);
    for (const s of high)
      expect(
        walls.some((q, i) => v.stands(i) && !insidePlan([q], ...beyond(s))),
        s.join(),
      ).toBe(true);
    const at = high[high.length >> 1]!;
    const to = v.floorAt(...at)!;
    const off = () => Math.hypot(to[0] - p.stage.walker!.x, to[1] - p.stage.walker!.z);
    const was = off();
    p.tap(...at);
    w.run(9000);
    expect(off(), `${at.join()}: nearer`).toBeLessThan(Math.max(0.6, was - 0.5));
    // Out in the street there is nothing to go to.
    const street = bare.find((s) => !high.includes(s) && !insidePlan(walls, ...beyond(s), -4));
    if (!street) return;
    const { x, z } = p.stage.walker!;
    p.tap(...street);
    w.run(1500);
    expect(Math.hypot(p.stage.walker!.x - x, p.stage.walker!.z - z)).toBeLessThan(0.05);
  });

  it('every line is a new one, also after the last has run out', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    const its = [...spots(3, p.toys[toyOf(p, 'gnome')]!.spots[0])].find((s) => under(p, s) >= 0)!;
    const seen: number[] = [];
    for (const wait of [300, 300, 9000, 300]) {
      p.tap(...its);
      seen.push(p.stage.state().by!.n);
      w.run(wait);
    }
    expect(seen).toEqual([...new Set(seen)].sort((a, b) => a - b));
  });

  it('while the next room is on its way nothing of the last one is taken along', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    const chair = p.stage.opened!.ground.places.findIndex((q) => q.pose === 'sit');
    const last = toyOf(p, 'gnome');
    const its = [...spots(3, p.toys[last]!.spots[0])].find((s) => under(p, s) === last)!;
    reach(p, last);
    w.run(100);
    expect(p.stage.hand).toEqual({ toy: last });
    Object.assign((p.stage as unknown as { to: { pretend: object } }).to.pretend, { design: 'R022-3' });
    const next = p.stage.enter(1);
    expect(p.stage.phase).toBe('coming');
    w.run(300);
    p.tap(...its);
    p.tap(...seatOn(p, chair));
    p.stage.controls.press('enter');
    w.run(100);
    expect(on(p, last), 'the room that is gone').toBe(false);
    await next;
    expect(p.stage.phase).toBe('open');
    expect([p.stage.said, p.stage.hand, p.stage.handWords]).toEqual([null, null, null]);
    w.run(4000);
    expect(p.stage.seat).toBeNull();
  });

  it('the big button is there for a finger on its way, a moment after the toy is out of reach', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    const toy = toyOf(p, 'gnome');
    reach(p, toy);
    w.run(100);
    expect(p.stage.hand).toEqual({ toy });
    const { x, z } = p.stage.opened!.ground.start;
    stand(p, { x: x + 40, z: z - 40 });
    w.run(100);
    expect(p.stage.hand).toEqual({ toy });
    p.stage.controls.press('enter');
    w.run(20);
    expect(on(p, toy)).toBe(true);
    stand(p, { x: x + 42, z: z - 40 });
    w.run(500);
    expect(p.stage.hand).toBeNull();
  });
});

describe('fingers', () => {
  it('mean what they were put on, though the picture goes on under them as the other thumb walks', async () => {
    const w = new Together();
    const p = await w.enter('R003-3', 1, null);
    w.run(1500);
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 874 });
    const heard = new Map<string, (e: unknown) => void>();
    const hands = new Hands(
      {
        addEventListener: (type: string, fn: (e: unknown) => void) => heard.set(type, fn),
        ...{ removeEventListener: () => {}, setPointerCapture: () => {} },
        getBoundingClientRect: () => ({ left: 0, top: 0, width: SIDEWAYS.w, height: SIDEWAYS.h }),
      } as unknown as HTMLElement,
      p.stage,
    );
    const send = (type: string, [x, y]: Spot, t: number) =>
      heard.get(`pointer${type}`)!({
        ...{ pointerId: 2, clientX: x, clientY: y, timeStamp: t, isPrimary: false },
        ...{ pointerType: 'touch', button: 0 },
      });
    const used = vi.spyOn(p.stage as unknown as { use(i: number, aloud?: boolean): void }, 'use');
    const { stick } = p.stage.controls;
    let [moved, tried] = [0, 0];
    p.toys.forEach((t, i) => {
      Object.assign(stick, { x: 0, y: 0, held: false });
      stand(p, p.stage.opened!.ground.start);
      w.run(400);
      Object.assign(stick, { x: i % 2 ? 0.9 : -0.9, y: 0.4, held: true });
      w.run(300);
      const its = p.toys[i]!.spots.flatMap((box) => [...spots(6, box)]);
      const { found } = p.stage.state(its);
      const at = its.filter((_, k) => found[k] === i).at(-1);
      if (!at) return;
      tried++;
      used.mockClear();
      send('down', at, 0);
      w.run(130);
      if (p.stage.state([at]).found[0] !== i) moved++;
      send('up', at, 130);
      // (By foot some more may go as they walk over them: those are none of the finger's.)
      expect(
        used.mock.calls.filter(([, aloud]) => aloud !== false).map(([k]) => k),
        t.name,
      ).toEqual([i]);
    });
    expect(tried).toBeGreaterThan(8);
    expect(moved, 'something else was under it when it was lifted').toBeGreaterThan(0);
    // A finger that has rested there means what is under it now.
    const last = [...spots(12)].find((s) => under(p, s) >= 0)!;
    const tap = vi.spyOn(p.stage, 'tap');
    send('down', last, 0);
    send('up', last, 900);
    expect(tap.mock.calls[0]![3]).toBeUndefined();
    hands.stop();
  });

  function glass(capture: () => void = () => {}) {
    const heard = new Map<string, (e: unknown) => void>();
    const el = {
      addEventListener: (type: string, fn: (e: unknown) => void) => heard.set(type, fn),
      removeEventListener: () => {},
      setPointerCapture: capture,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 844, height: 390 }),
    } as unknown as HTMLElement;
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 844 });
    const did = { taps: [] as Spot[], zoomed: 0, turned: 0 };
    const stick = { x: 0, y: 0, held: false };
    new Hands(el, {
      ...{ leftHanded: false, aim: () => null, tap: (x: number, y: number) => did.taps.push([x, y]) },
      controls: { stick, look: () => did.turned++, release: () => {} },
      view: { zoom: () => did.zoomed++ },
    } as unknown as RoomStage);
    const send = (type: string, id: number, x: number, y: number, t: number) =>
      heard.get(`pointer${type}`)!({
        ...{ pointerId: id, clientX: x, clientY: y, timeStamp: t, isPrimary: id === 1 },
        ...{ pointerType: 'touch', button: 0 },
      });
    return { did, stick, send };
  }

  it('one the browser has already forgotten is still a tap', () => {
    const { did, send } = glass(() => {
      throw new DOMException('No active pointer with the given id is found.', 'NotFoundError');
    });
    send('down', 1, 500, 200, 0);
    send('up', 1, 500, 200, 30);
    expect(did.taps).toEqual([[500, 200]]);
  });

  it('beside a thumb that rests on the glass, on either side of it, a tap is a tap and the thumb walks on', () => {
    for (const rests of [150, 600]) {
      const { did, stick, send } = glass();
      send('down', 1, rests, 300, 0);
      send('down', 2, 500, 200, 900);
      send('move', 2, 503, 201, 930);
      send('up', 2, 503, 201, 960);
      expect(did.taps).toEqual([[503, 201]]);
      send('move', 1, rests, 260, 1200);
      expect([stick.held, did.turned > 0, did.zoomed]).toEqual([rests === 150, rests !== 150, 0]);
      send('up', 1, rests, 260, 1300);
      expect(did.taps).toHaveLength(1);
    }
  });

  it('two that come down together, or are both drawn, still pinch, and nothing is tapped', () => {
    for (const [a, b, gap] of [
      [420, 600, 20],
      [600, 420, 20],
      [200, 600, 60],
      [600, 200, 60],
      [500, 600, 800],
    ] as const) {
      const { did, stick, send } = glass();
      send('down', 1, a, 200, 0);
      send('down', 2, b, 200, gap);
      for (let k = 1; k <= 6; k++) {
        send('move', 1, a + (a < b ? -5 : 5) * k, 200, gap + k * 16);
        send('move', 2, b + (a < b ? 5 : -5) * k, 200, gap + k * 16);
      }
      send('up', 1, a, 200, gap + 200);
      send('up', 2, b, 200, gap + 210);
      expect(did.zoomed, `${a} ${b} ${gap}`).toBeGreaterThan(3);
      expect([did.taps, stick.held]).toEqual([[], false]);
    }
  });
});
