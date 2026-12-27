import { Group } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { CivicData } from '../src/sim/protocol';
import type { Command, CommandResult } from '../src/sim/commands';
import { decodeSave, encodeSave } from '../src/client/saves';
import { fitsThere, HOME_KIND, HOME_KINDS, HOME_ROOMS, HU, type HomeThing } from '../src/data/homeThings';
import type { Game } from '../src/game';
import { Arranger } from '../src/home/arrange';
import { HomeRoom, type HomeStage } from '../src/home/homeRoom';
import { middleOf } from '../src/home/settle';
import type { Carried } from '../src/inside/carried';
import { Goings } from '../src/inside/motion';
import type { Built, RoomRecipe } from '../src/inside/recipe';
import type { Opened, Site } from '../src/inside/site';
import type { RoomView } from '../src/inside/view';
import down from '../src/models/recipes/inside/town/mayorhouse';
import up from '../src/models/recipes/inside/town/mayorhouse-2';
import { Sim } from '../src/sim/sim';
import { copyHome, homeIn } from '../src/sim/systems/home';
import { buildTown } from './helpers';
import { homeSite } from './homeTown';

/**
 * Furnishing the mayor's house by a finger that has never been told how (docs/plans/mayors-house.md): on a real city that
 * takes its time to answer, with a stand-in for the picture (the room seen from straight above, so many pixels to a metre).
 */

/** Throws that come out the same every time. */
function rolls(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SIZE = { w: 844, h: 390 };
const PX = 52;

/** What the arranging asks of a room's picture, and the room's toys as they really go. */
class FlatView {
  readonly over = new Group();
  readonly lifted = new Map<number, unknown>();
  readonly calm = false;
  room: Built | null = null;
  go = new Goings();
  made = 0;
  show(room: Built, was: readonly number[] | null): void {
    const { go } = this;
    this.room = room;
    this.lifted.clear();
    this.go = new Goings(room.toys, room.cues);
    if (was) this.go.carry(go, was);
    this.made++;
  }
  flatAt(x: number, y: number): [number, number] | null {
    // (Over the horizon.)
    return y < 4 ? null : [(SIZE.w / 2 - x) / PX, (SIZE.h / 2 - y) / PX];
  }
  px(x: number, z: number): [number, number] {
    return [SIZE.w / 2 - x * PX, SIZE.h / 2 - z * PX];
  }
  boxOf(mover: number): { min: number[]; max: number[] } | null {
    const { room } = this;
    if (!room) return null;
    const [min, max] = [
      [Infinity, Infinity, Infinity],
      [-Infinity, -Infinity, -Infinity],
    ];
    const its = (m: number): boolean => m >= 0 && (m === mover || its(room.movers[m]!.on));
    for (const p of room.parts)
      if (its(p.mover))
        for (let i = 0; i < p.t.length; i++) {
          min[i % 3] = Math.min(min[i % 3]!, p.t[i]!);
          max[i % 3] = Math.max(max[i % 3]!, p.t[i]!);
        }
    return min[0]! < Infinity ? { min, max } : null;
  }
  frameOf(min: readonly number[], max: readonly number[]): [number, number, number, number] {
    const [a, b] = [this.px(min[0]!, min[2]!), this.px(max[0]!, max[2]!)];
    return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  }
  boxAt(x: number, y: number, min: readonly number[], max: readonly number[]): number | null {
    const [x0, y0, x1, y1] = this.frameOf(min, max);
    return x >= x0 && x <= x1 && y >= y0 && y <= y1 ? 10 - max[1]! : null;
  }
  isOn(i: number): boolean {
    return this.go.toys[i]!.on;
  }
  turn = () => undefined;
  liftShade = () => undefined;
  setPose = () => undefined;
  /** What the camera looks at: whoever walks about, until things are put about. */
  at: [number, number] = [2, 2];
  follow = (x: number, z: number) => void (this.at = [x, z]);
  resize = () => undefined;
}

/** A city, and the line to it: everything takes a while, and what is new is told before or after the answer. */
class City {
  readonly pages: Page[] = [];
  private line: { at: number; run: () => void }[] = [];
  now = 0;
  spent = 0;
  constructor(
    readonly sim: Sim,
    readonly roll: () => number,
    private readonly slow: number,
  ) {}
  later(run: () => void, by = this.roll() * this.slow): void {
    this.line.push({ at: this.now + by, run });
  }
  order(cmd: Command, by: number): Promise<CommandResult> {
    return new Promise((answer) => {
      // (In the order they were given: a room keeps to that.)
      const after = Math.max(0, ...this.line.map((l) => l.at - this.now));
      this.later(
        () => {
          const r = this.sim.dispatch(cmd, by);
          if (r.ok) this.spent += r.cost;
          const tell = () => this.pages.forEach((p) => this.later(() => p.hear(), this.roll() * 0.05));
          if (this.roll() < 0.5) tell();
          answer(r);
          tell();
        },
        after + this.roll() * this.slow,
      );
    });
  }
  async step(dt: number): Promise<void> {
    this.now += dt;
    for (let k = 0; k < this.line.length; k++) {
      const l = this.line[k]!;
      if (l.at > this.now) continue;
      this.line.splice(k--, 1);
      l.run();
    }
    // (Whatever was waiting for an answer goes on.)
    for (let k = 0; k < 6; k++) await Promise.resolve();
  }
  get quiet(): boolean {
    return !this.line.length;
  }
}

/** One player's page: a room of the house, and the hand in it. */
class Page {
  readonly view = new FlatView();
  readonly room: HomeRoom;
  readonly civics = new Map<number, CivicData>();
  readonly stats = { treasury: 0 };
  hand!: Arranger;
  finger = 0;
  words: string[] = [];
  out = false;
  /** What this player has switched on or off, by the thing's number and the toy's place in it. */
  readonly set = new Map<string, boolean>();

  constructor(
    readonly city: City,
    readonly id: number,
    readonly which: number,
  ) {
    const civic = homeIn(city.sim.state)!.id;
    this.hear();
    const game = {
      world: { civics: this.civics, options: city.sim.state.options, stats: this.stats },
      readOnly: false,
      order: (cmd: Command) => city.order(cmd, id),
      home: { slide: () => undefined },
      toast: (text: string) => this.words.push(text),
      comeOut: () => (this.out = true),
    } as unknown as Game;
    const stage: HomeStage = {
      view: this.view as unknown as RoomView,
      redo: (opened: Opened, was: Carried) => this.view.show(opened.built, was.toys),
      settle: () => undefined,
      play: () => undefined,
      press: (toy) => void this.view.go.press(toy),
      refit: () => undefined,
      notify: () => undefined,
    };
    const site = {
      ...{ kind: 'civic', design: which ? 'mayorhouse-2' : 'mayorhouse', name: '', coat: {}, roll: 1 },
      ...{ door: which, doors: 2, guests: [], house: null },
      when: { hour: 12, season: 'summer', weather: 'clear' },
      home: { civic, room: which, shelf: { page: true, wheel: true, jar: 'flood', gnome: true } },
    } as unknown as Site;
    this.room = new HomeRoom(game, stage, site, (which ? up : down) as RoomRecipe);
    this.view.show(this.room.open().built, null);
    this.begin();
  }
  /** The city's news. */
  hear(): void {
    const c = homeIn(this.city.sim.state);
    this.civics.clear();
    if (c) this.civics.set(c.id, { id: c.id, home: copyHome(c.home!) } as CivicData);
    this.stats.treasury = this.city.sim.state.treasury;
  }
  begin(): void {
    this.room.begin();
    const h = this.room;
    this.hand = h.arranger = new Arranger({
      ...{ view: h.view, room: h.room, things: () => h.things(), remake: (m) => h.remake(m) },
      ...{ moverOf: (n) => h.moverOf(n), move: (n, to) => h.move(n, to), buy: (k, at) => h.buy(k, at) },
      ...{ sell: (n) => h.sell(n), whyNot: (k) => h.whyNot(k), play: () => undefined },
      changed: () => {
        if (this.hand?.note && this.words.at(-1) !== this.hand.note) this.words.push(this.hand.note);
      },
    });
  }
  end(): void {
    this.room.end();
    this.hand.stop();
    this.room.arranger = null;
    this.finger = 0;
  }
  frame(dt: number): void {
    this.view.go.step(dt);
    this.room.frame(dt);
    // (What a friend has sold, or what can't be had back, is off when it comes again.)
    const { sold } = this.room as unknown as { sold: { t: HomeThing }[] };
    const there = new Set([...this.room.things(), ...sold.map((s) => s.t)].map((t) => t.n));
    for (const key of this.set.keys()) if (!there.has(Number(key.split('/')[0]))) this.set.delete(key);
  }
  /** Where the toys of a thing are in the room as it is made now. */
  toysOf(n: number): number[] {
    const mover = this.room.moverOf(n);
    const l = this.view.room!.loose!.find((q) => q && q.mover === mover);
    return mover < 0 || !l ? [] : Array.from({ length: l.toys[1] - l.toys[0] }, (_, k) => l.toys[0] + k);
  }
  /** What was switched on is on, wherever it stands by now. */
  toysKept(): void {
    for (const [key, on] of this.set) {
      const [n, k] = key.split('/').map(Number) as [number, number];
      if (!this.room.things().some((t) => t.n === n && t.room === this.which)) this.set.delete(key);
      else expect(this.view.go.toys[this.toysOf(n)[k]!]!.on, `toy ${key} of ${this.id}`).toBe(on);
    }
  }
}

let file: Uint8Array;
beforeAll(() => {
  const sim = Sim.create({ seed: 'thumb', preset: 'river' });
  sim.testMode = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
  buildTown(sim, { length: 520, streets: 3 });
  expect(sim.dispatch(homeSite(sim)).ok).toBe(true);
  file = encodeSave(sim.save());
}, 120_000);

function city(seed: number, cash: number, slow = 0.35): City {
  const sim = Sim.fromSave(decodeSave(file));
  sim.testMode = true;
  expect(sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: cash - sim.state.treasury }).ok).toBe(true);
  sim.shared = true;
  return new City(sim, rolls(seed), slow);
}

const things = (c: City, room: number): HomeThing[] =>
  homeIn(c.sim.state)!.home!.things.filter((t) => t.room === room);
const sorted = (l: readonly HomeThing[]) => [...l].sort((a, b) => a.n - b.n);

/** Everybody's hands are off, and the last word has come. */
async function rest(c: City): Promise<void> {
  for (const p of c.pages) p.hand.lost();
  for (let k = 0; k < 400 && (k < 120 || !c.quiet); k++) {
    await c.step(1 / 60);
    for (const p of c.pages) p.frame(1 / 60);
  }
  expect(c.quiet).toBe(true);
}

/** What must be so once nobody is touching anything. */
function sound(c: City): void {
  for (const p of c.pages) {
    const its = things(c, p.which);
    expect(sorted(p.room.things().filter((t) => t.room === p.which))).toEqual(sorted(its));
    expect([p.hand.busy, p.hand.over, p.view.lifted.size]).toEqual([false, false, 0]);
    for (const t of its) {
      const k = HOME_KIND.get(t.kind)!;
      expect(fitsThere(p.which, k, t, its, t.n), `${t.kind} ${t.n}`).toBe(true);
      // It is drawn where it stands.
      const box = p.view.boxOf(p.room.moverOf(t.n))!;
      const mid = middleOf(p.which, k, t);
      expect(Math.abs((box.min[0]! + box.max[0]!) / 2 - mid.x), `${t.kind} ${t.n}`).toBeLessThan(0.4);
      expect(Math.abs((box.min[2]! + box.max[2]!) / 2 - mid.z), `${t.kind} ${t.n}`).toBeLessThan(0.4);
    }
    p.toysKept();
  }
}

/** One finger's next idea. */
function fumble(p: Page, roll: () => number): void {
  const { hand, view } = p;
  const pick = <T>(l: readonly T[]): T => l[Math.floor(roll() * l.length)]!;
  const r = HOME_ROOMS[p.which]!;
  const spot = (): [number, number] => {
    // Anywhere on the screen, on something, or right into a corner of the room and past it.
    const what = roll();
    if (what < 0.3) return [roll() * SIZE.w, roll() * SIZE.h];
    const all = p.room.things().filter((t) => t.room === p.which);
    if (what < 0.65 && all.length) {
      const box = view.boxOf(p.room.moverOf(pick(all).n));
      if (box) return view.px((box.min[0]! + box.max[0]!) / 2, (box.min[2]! + box.max[2]!) / 2);
    }
    const past = roll() < 0.5 ? 0.45 : 0.6;
    return view.px(pick([-1, 1]) * (r.w / HU) * past, pick([-1, 1]) * (r.d / HU) * past);
  };
  if (roll() < 0.04) return p.room.putBack();
  const what = roll();
  if (p.finger) {
    if (what < 0.72) return hand.moved(p.finger, ...spot(), !!hand.carrying && roll() < 0.12);
    // A second finger, a call, or up.
    if (what < 0.77) return hand.press(99, ...spot(), true);
    if (what < 0.82) hand.lost();
    else hand.released(p.finger, roll() < 0.08);
    return void (p.finger = 0);
  }
  if (what < 0.5) {
    hand.press((p.finger = 7), ...spot(), roll() < 0.8);
    if (roll() < 0.5) {
      hand.released(7);
      p.finger = 0;
    }
  } else if (what < 0.62) hand.bring(pick(HOME_KINDS.slice(2)), null);
  else if (what < 0.74) {
    const [x, y] = spot();
    if (hand.bring(pick(HOME_KINDS.slice(2)), { id: 8, x, y })) p.finger = 8;
  } else if (what < 0.8) {
    // (Somebody switches a lamp on, or the stove off.)
    const t = pick(p.room.things().filter((t) => t.room === p.which && t.n > 0));
    const toys = t ? p.toysOf(t.n) : [];
    const k = Math.floor(roll() * toys.length);
    if (toys.length && p.view.room!.toys[toys[k]!]!.kind === 'switch')
      p.set.set(`${t.n}/${k}`, view.go.press(toys[k]!));
  } else if (what < 0.82) {
    p.end();
    p.begin();
  }
}

/** (More of them by hand: `THUMB_ROUNDS=40 npx vitest run tests/homeThumb.test.ts`.) */
const ROUNDS = Number(process.env.THUMB_ROUNDS ?? 2);

describe('a finger that has never been told how', () => {
  it.each([
    ['alone, with little money', 1, 1, 3_000],
    ['alone, with a great deal', 2, 1, 900_000],
    ['two in one room', 3, 2, 60_000],
    ['two in one room, with all the money there is', 4, 2, 900_000],
    ['two in one room who have next to nothing', 5, 2, 1_500],
  ])(
    '%s: it is always as the city has it',
    async (_, seed, players, cash) => {
      let [bought, moved, sold, words] = [0, 0, 0, 0];
      for (let round = 0; round < ROUNDS; round++) {
        const c = city(seed * 100 + round, cash);
        const which = round % 2;
        for (let k = 0; k < players; k++) c.pages.push(new Page(c, k + 1, which));
        const real = c.sim.dispatch.bind(c.sim);
        c.sim.dispatch = (cmd, by) => {
          const r = real(cmd, by);
          if (r.ok && cmd.type === 'homeSell') sold++;
          if (r.ok && cmd.type === 'homePut') {
            if (cmd.n === undefined) bought++;
            else moved++;
          }
          return r;
        };
        const start = c.sim.state.treasury;
        for (let k = 0; k < 900; k++) {
          for (const p of c.pages) if (c.roll() < 0.4) fumble(p, c.roll);
          const dt = c.roll() < 0.05 ? 0.05 : 1 / 60;
          await c.step(dt);
          for (const p of c.pages) p.frame(dt);
          if (k % 300 === 299) {
            await rest(c);
            for (const p of c.pages) p.finger = 0;
            sound(c);
          }
        }
        expect(start - c.sim.state.treasury).toBeCloseTo(c.spent, 6);
        words += c.pages.reduce((n, p) => n + p.words.length, 0);
      }
      // (It did do something.)
      expect(Math.min(bought, moved, sold), `${bought} ${moved} ${sold}`).toBeGreaterThan(0);
      if (cash < 5_000) expect(words).toBeGreaterThan(0);
    },
    1_200_000,
  );
});

describe('one thing at a time', () => {
  const at = (p: Page, n: number) => p.room.things().find((t) => t.n === n);
  const over = (p: Page, n: number): [number, number] => {
    const [x0, y0, x1, y1] = p.view.frameOf(
      p.view.boxOf(p.room.moverOf(n))!.min,
      p.view.boxOf(p.room.moverOf(n))!.max,
    );
    return [(x0 + x1) / 2, (y0 + y1) / 2];
  };
  const run = async (c: City, seconds: number) => {
    for (let k = 0; k < seconds * 60; k++) {
      await c.step(1 / 60);
      for (const p of c.pages) p.frame(1 / 60);
    }
  };
  const alone = (cash = 50_000) => {
    const c = city(9, cash, 0.1);
    c.pages.push(new Page(c, 1, 0));
    return { c, p: c.pages[0]! };
  };
  const tap = (p: Page, x: number, y: number) => {
    p.hand.press(1, x, y, true);
    p.hand.released(1);
  };

  it('a tap where it goes: what is in hand goes there, a second tap on it turns it, and one past the walls lets it be', async () => {
    const { c, p } = alone();
    expect(p.view.at).toEqual([0, 0]);
    p.hand.bring(HOME_KIND.get('beanbag')!, null);
    await run(c, 1.5);
    const n = things(c, 0).at(-1)!.n;
    expect(p.hand.picked).toBe(n);
    tap(p, ...p.view.px(-2.4, 1.1));
    await run(c, 1.5);
    const k = HOME_KIND.get('beanbag')!;
    const mid = middleOf(0, k, at(p, n)!);
    expect(Math.hypot(mid.x + 2.4, mid.z - 1.1)).toBeLessThan(0.2);
    expect(things(c, 0).at(-1)).toEqual(at(p, n));
    tap(p, ...over(p, n));
    await run(c, 1);
    expect(at(p, n)!.turn).toBe(1);
    tap(p, ...p.view.px(9, 0));
    expect(p.hand.picked).toBeNull();
    sound(c);
  });

  it('on to a rug, and not the rug itself', async () => {
    const { c, p } = alone();
    p.hand.bring(HOME_KIND.get('dance')!, null);
    await run(c, 1.5);
    p.hand.bring(HOME_KIND.get('beanbag')!, null);
    await run(c, 1.5);
    const [rug, bag] = structuredClone(things(c, 0).slice(-2));
    const [x0, y0] = p.view.frameOf(
      p.view.boxOf(p.room.moverOf(rug!.n))!.min,
      p.view.boxOf(p.room.moverOf(rug!.n))!.max,
    );
    tap(p, x0 + 30, y0 + 30);
    await run(c, 1.5);
    expect(at(p, rug!.n)).toEqual(rug);
    expect(at(p, bag!.n)).not.toEqual(bag);
    sound(c);
  });

  it('bare floor beside something is floor, with something in hand; without, it is that', async () => {
    const { c, p } = alone();
    const [x0, , , y1] = p.view.frameOf(
      p.view.boxOf(p.room.moverOf(1))!.min,
      p.view.boxOf(p.room.moverOf(1))!.max,
    );
    const beside = [x0 - 12, y1 - 8] as const;
    const { turn } = at(p, 1)!;
    tap(p, ...beside);
    await run(c, 1.5);
    expect([p.hand.picked, at(p, 1)!.turn]).toEqual([1, (turn + 1) % 4]);
    p.hand.bring(HOME_KIND.get('beanbag')!, null);
    await run(c, 1.5);
    const [chair, bag] = structuredClone([at(p, 1), things(c, 0).at(-1)!]);
    tap(p, ...beside);
    await run(c, 1.5);
    expect(p.hand.picked).toBe(bag!.n);
    expect(at(p, 1)).toEqual(chair);
    expect(at(p, bag!.n)).not.toEqual(bag);
    sound(c);
  });

  it('a call comes in while it is carried: it is where it was, and the next finger works', async () => {
    const { c, p } = alone();
    const before = structuredClone(at(p, 1));
    p.hand.press(1, ...over(p, 1), true);
    p.hand.moved(1, 100, 100);
    p.hand.moved(1, 120, 110, true);
    await run(c, 0.3);
    expect([!!p.hand.carrying, p.hand.over]).toEqual([true, true]);
    p.hand.lost();
    await run(c, 1.5);
    expect(at(p, 1)).toEqual(before);
    sound(c);
    // And something nobody had paid for yet is back in the tray.
    const money = c.sim.state.treasury;
    p.hand.bring(HOME_KIND.get('sofa')!, { id: 3, x: 300, y: 200 });
    await run(c, 0.2);
    p.hand.lost();
    await run(c, 1.5);
    expect(c.sim.state.treasury).toBe(money);
    expect(p.room.things()).toHaveLength(2);
    p.hand.press(4, ...over(p, 1), true);
    p.hand.moved(4, 200, 120);
    p.hand.released(4);
    await run(c, 1.5);
    expect(at(p, 1)).not.toEqual(before);
    sound(c);
  });

  it('a friend sells what is in hand, and puts something where it was going: it is said, or it finds another place', async () => {
    const c = city(11, 50_000, 0.1);
    c.pages.push(new Page(c, 1, 0), new Page(c, 2, 0));
    const [a, b] = c.pages as [Page, Page];
    a.hand.press(1, ...over(a, 1), true);
    a.hand.moved(1, 200, 200);
    await run(c, 0.3);
    b.room.sell(1);
    await run(c, 0.6);
    expect(a.hand.carrying).toBeNull();
    expect(a.words.at(-1)).toBe('Somebody has sold it.');
    a.hand.moved(1, 300, 220);
    a.hand.released(1);
    await run(c, 1);
    sound(c);

    a.hand.bring(HOME_KIND.get('beanbag')!, { id: 2, x: 0, y: 0 });
    a.hand.moved(2, ...a.view.px(1, 1));
    await run(c, 0.3);
    const free = b.room.things().length;
    b.hand.bring(HOME_KIND.get('beanbag')!, { id: 2, x: 0, y: 0 });
    b.hand.moved(2, ...b.view.px(1, 1));
    b.hand.released(2);
    await run(c, 0.8);
    // Theirs is to be seen while ours is still in the air.
    expect(a.room.things()).toHaveLength(free + 1);
    expect(a.hand.carrying?.id).toBe('beanbag');
    a.hand.released(2);
    await run(c, 1.5);
    expect(things(c, 0).filter((t) => t.kind === 'beanbag')).toHaveLength(2);
    sound(c);
  });

  it('a friend clears the house away: whoever is in it is outside, with a word, and nothing is left in the air', async () => {
    const { c, p } = alone();
    p.hand.press(1, ...over(p, 1), true);
    p.hand.moved(1, 200, 200);
    await run(c, 0.3);
    const { id } = homeIn(c.sim.state)!;
    void c.order({ type: 'bulldoze', target: { kind: 'civic', id } }, 2);
    await run(c, 0.3);
    expect(homeIn(c.sim.state)).toBeNull();
    await run(c, 0.5);
    expect(p.out).toBe(false);
    await run(c, 1.5);
    expect([p.out, p.hand.carrying, p.words]).toEqual([true, null, [expect.stringMatching(/cleared away/)]]);
    // And whoever only stood in it.
    const two = alone();
    two.p.end();
    void two.c.order({ type: 'bulldoze', target: { kind: 'civic', id } }, 2);
    await run(two.c, 2);
    expect([two.p.out, two.p.words]).toEqual([true, [expect.stringMatching(/cleared away/)]]);
  });

  it('what is on stays on, whoever moves it or anything else, and through opening and closing the tray', async () => {
    const c = city(12, 50_000, 0.1);
    c.pages.push(new Page(c, 1, 0), new Page(c, 2, 0));
    const [a, b] = c.pages as [Page, Page];
    a.hand.bring(HOME_KIND.get('lamp')!, null);
    await run(c, 1.5);
    const lamp = things(c, 0).at(-1)!.n;
    for (const p of [a, b]) {
      const toy = p.toysOf(lamp)[0]!;
      p.set.set(`${lamp}/0`, p.view.go.press(toy));
    }
    const since = a.view.go.toys[a.toysOf(lamp)[0]!]!.since;
    tap(b, ...b.view.px(2, -1));
    b.hand.bring(HOME_KIND.get('plant')!, null);
    await run(c, 1.5);
    tap(a, ...a.view.px(-2, -1));
    a.end();
    a.begin();
    b.room.sell(1);
    await run(c, 1.5);
    sound(c);
    // Not switched off and on: it has been on all the while.
    expect(a.view.go.toys[a.toysOf(lamp)[0]!]!.since).toBeGreaterThan(since + 2.8);
  });

  it('sold by a slip of the thumb: back where it stood, on as it was, for the money it fetched', async () => {
    const c = city(13, 50_000, 0.1);
    c.pages.push(new Page(c, 1, 0), new Page(c, 2, 0));
    const [a, b] = c.pages as [Page, Page];
    expect(a.room.back).toBeNull();
    a.hand.bring(HOME_KIND.get('lamp')!, null);
    await run(c, 1.5);
    const lamp = structuredClone(things(c, 0).at(-1)!);
    const [toy] = a.toysOf(lamp.n);
    const on = a.view.go.press(toy!);
    const money = c.sim.state.treasury;
    a.hand.press(1, ...over(a, lamp.n), true);
    a.hand.moved(1, 700, 100, true);
    a.hand.released(1);
    await run(c, 1);
    expect(things(c, 0).some((t) => t.n === lamp.n)).toBe(false);
    expect(c.sim.state.treasury).toBe(money + 100);
    expect([a.room.back, b.room.back]).toEqual([{ name: 'Lamp', price: 100 }, null]);
    a.room.putBack();
    await run(c, 1.5);
    expect(things(c, 0).at(-1)).toEqual(lamp);
    expect(c.sim.state.treasury).toBe(money);
    expect(a.view.go.toys[a.toysOf(lamp.n)[0]!]!.on).toBe(on);
    expect([a.room.back, a.hand.picked]).toEqual([null, lamp.n]);
    sound(c);

    // A friend has put something there meanwhile: beside it, then.
    a.room.sell(lamp.n);
    await run(c, 0.5);
    void c.order(
      {
        type: 'homePut',
        civic: homeIn(c.sim.state)!.id,
        kind: 'lamp',
        room: 0,
        x: lamp.x,
        z: lamp.z,
        turn: 0,
      },
      2,
    );
    await run(c, 0.5);
    a.room.putBack();
    await run(c, 1.5);
    const now = at(a, lamp.n)!;
    expect(now).not.toEqual(lamp);
    sound(c);

    // Before the shop has even answered: bought, sold and had back, in one breath, and paid for once.
    const before = c.sim.state.treasury;
    a.hand.bring(HOME_KIND.get('beanbag')!, null);
    const n0 = a.room.things().at(-1)!.n;
    a.room.sell(n0);
    a.room.putBack();
    await run(c, 1.5);
    expect(c.sim.state.treasury).toBe(before - HOME_KIND.get('beanbag')!.cost);
    expect(things(c, 0).filter((t) => t.kind === 'beanbag')).toHaveLength(1);
    sound(c);

    // Done is done.
    a.room.sell(lamp.n);
    await run(c, 0.5);
    expect(a.room.back).not.toBeNull();
    a.end();
    a.begin();
    expect(a.room.back).toBeNull();
    await run(c, 0.5);
    sound(c);
  });

  it('nothing to have it back with, or no room by now: it says so, and it can be tried again', async () => {
    const { c, p } = alone();
    p.hand.bring(HOME_KIND.get('sofa')!, null);
    await run(c, 1.5);
    const { n } = things(c, 0).at(-1)!;
    p.room.sell(n);
    await run(c, 0.5);
    const { treasury } = c.sim.state;
    const left = (n: number) => {
      // (Not a thing a shared city lets anybody do.)
      c.sim.shared = false;
      expect(c.sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: n - c.sim.state.treasury }).ok).toBe(
        true,
      );
      c.sim.shared = true;
    };
    left(10);
    p.room.putBack();
    await run(c, 1);
    expect([things(c, 0).some((t) => t.n === n), p.room.back?.name]).toEqual([false, 'Sofa']);
    sound(c);
    left(treasury);
    p.room.putBack();
    await run(c, 1.5);
    expect(things(c, 0).some((t) => t.n === n)).toBe(true);
    sound(c);
  });

  it('too little money, and a room that is full: it says so, and nothing happens', async () => {
    const { c, p } = alone(150);
    const made = p.view.made;
    expect(p.hand.bring(HOME_KIND.get('sofa')!, null)).toBe(false);
    expect(p.words).toEqual(['Not enough money for that yet.']);
    expect(p.view.made).toBe(made);
    const rich = alone(900_000);
    const lamp = HOME_KIND.get('lamp')!;
    let n = 0;
    while (rich.p.hand.bring(lamp, null) && n++ < 60) await run(rich.c, 0.8);
    expect(rich.p.words.at(-1)).toMatch(/^The room is full/);
    expect(things(rich.c, 0)).toHaveLength(24);
    await run(rich.c, 1);
    sound(rich.c);
    sound(c);
  }, 60_000);
});
