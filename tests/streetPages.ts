import { Object3D, Vector3 } from 'three';
import { vi } from 'vitest';
import { StreetDesk, type StreetNews } from '../relay/street';
import type { Game } from '../src/game';
import { PLAIN } from '../src/look/look';
import { StreetBox, type StreetLine, type StreetPerson } from '../src/net/streetLine';
import { OwnCar } from '../src/street/cars';
import { Mates } from '../src/street/mates/mates';
import type { Lift, StreetPart } from '../src/street/parts';
import { Figure } from '../src/street/people';
import type { StreetSelf } from '../src/street/self';
import type { Street } from '../src/street/street';
import type { CarModel } from '../src/street/toys';

/**
 * Several pages down in one street without a screen: the room's own desk between them (`relay/street.ts`), and each with
 * everything of `Mates` that isn't drawn. What the street itself does with a lift (`Street.along`, `ridden`, `alight`) is
 * stood in for by a few lines here; the browser tests have the real one.
 */
const NAMES = ['', 'Ada', 'Sam', 'Mia', 'Tom'];
const noop = () => undefined;

/** The page clock, which everything here reads: moved by hand. */
export class PageClock {
  t = 50_000;
  constructor() {
    vi.spyOn(performance, 'now').mockImplementation(() => this.t);
    const el = (): object =>
      Object.assign(new Object3D(), { style: {}, dataset: {}, appendChild: noop, insertBefore: noop });
    vi.stubGlobal('document', {
      ...{ createElement: el, addEventListener: noop, visibilityState: 'visible', body: el() },
    });
    vi.stubGlobal('window', { addEventListener: noop, removeEventListener: noop });
  }
}

export class Page {
  readonly box = new StreetBox();
  readonly said: string[] = [];
  readonly heard: string[] = [];
  readonly mates: Mates;
  readonly street: Street;
  readonly figure = new Figure({ shirt: '#2f7fd0' });
  /** The driver's job as the jobs would tell it, and what they heard of a friend's. */
  job: number[] | null = null;
  jobs: (readonly number[] | null)[] = [];
  /** The line to the room is there. */
  up = true;
  /** Who else is there, as the room last said: that stays as it was while the line is down (`RoomSession.players`). */
  private list: StreetPerson[] = [];
  /** Out of sight: nothing is drawn, and nothing moves by itself. */
  asleep = false;
  private readonly strangers: unknown[] = [];

  constructor(
    readonly town: Town,
    readonly id: number,
  ) {
    const self: StreetSelf = {
      ...{ x: id * 2, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand', car: null, street: null },
      ...{ look: { ...PLAIN }, colours: { cap: '#d8433b', shirt: '#2f7fd0' } },
    };
    const parts: StreetPart[] = [
      { tells: () => this.job, hears: (w) => void this.jobs.push(w && [...w]) } as StreetPart,
    ];
    const street = {
      ...{ self, parts, phase: 'on', car: null as OwnCar | null, guest: null as Lift | null },
      ...{ walker: self, indoors: { busy: true, phase: 'out', away: false } },
      // (An open field: nothing to be stopped by.)
      place: { walls: noop, posts: noop },
      say: (w: string) => void this.said.push(w),
      sounds: { play: (n: string) => void this.heard.push(n), horn: () => void this.heard.push('horn') },
      along: (lift: Lift) => {
        if (street.guest || !lift.car) return;
        street.guest = lift;
        self.doing = 'inside';
      },
    };
    this.street = street as unknown as Street;
    const line: StreetLine = {
      ...{ kind: 'room', box: this.box, color: id, comings: 0, eye: () => null, cheer: () => false },
      get you() {
        return page.up ? id : 0;
      },
      others: () => {
        if (page.up) page.list = town.pages.filter((p) => p !== page && p.up).map(person);
        return page.list;
      },
      send: (m) => town.send(this, m),
    };
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const page = this;
    const canvas = { parentElement: null, nextSibling: null };
    const renderer = {
      ...{ canvas, scene: new Object3D(), lampsToo: new Set(), calm: { soft: true } },
      ...{ camera: { position: new Vector3() }, life: { park: { busy: null, picture: null } } },
      traffic: { flow: { strangers: this.strangers, movers: [] } },
      home: { deep: () => 0 },
    };
    const game = {
      ...{
        renderer,
        world: { buildings: new Map(), civics: new Map() },
        settings: { shadows: true },
        lessMotion: true,
        photo: null,
      },
      ...{ notify: noop, drawNow: noop, street: this.street },
    };
    this.mates = new Mates(game as unknown as Game, line);
  }

  get at(): StreetSelf {
    return this.street.self as StreetSelf;
  }
  friend(id: number) {
    return this.mates.friends.get(id) ?? null;
  }

  /** On their feet, or at the wheel, for good: from now on whoever is in the same place as a friend makes room. */
  makesRoom(): void {
    (this.street.indoors as unknown as { busy: boolean }).busy = false;
  }

  /** Into a car of their own (null: out of it). */
  drive(model: CarModel | null): this {
    const s = this.street as unknown as { car: OwnCar | null };
    s.car = model && new OwnCar(model, '#445566');
    Object.assign(this.at, { car: model && { model, colour: '#445566' }, doing: model ? 'drive' : 'stand' });
    this.at.speed = 0;
    return this;
  }
  offer() {
    return this.mates.along.offer();
  }
  /** As the button does. */
  hopIn(): void {
    this.offer()!.go();
  }
  /** `Street.alight`. */
  hopOut(): void {
    const { street: s, figure } = this;
    const { guest } = s;
    if (!guest) return;
    const { car } = guest;
    (s as unknown as { guest: null }).guest = null;
    guest.over();
    car?.letGo(figure);
    this.at.doing = 'stand';
  }

  frame(dt: number): void {
    if (this.asleep) return;
    const { street: s, at, figure } = this;
    if (at.doing === 'drive') {
      at.x += Math.cos(at.heading) * at.speed * dt;
      at.z += Math.sin(at.heading) * at.speed * dt;
    }
    if (s.guest) {
      const to = s.guest.ride(dt);
      const { car } = s.guest;
      if (!to || !car) this.hopOut();
      else {
        Object.assign(at, { x: to.x, y: to.y, z: to.z, heading: to.heading, speed: to.speed });
        car.hold(s.guest.seat, figure);
      }
    }
    this.mates.frame(dt);
  }
}

const person = (p: Page): StreetPerson => ({
  ...{ id: p.id, name: NAMES[p.id]!, color: p.id },
  ...(p.id === 1 ? { owner: true as const } : {}),
});

export class Town {
  readonly clock = new PageClock();
  readonly pages: Page[] = [];
  readonly desk: StreetDesk;
  /** How long a word is on its way (ms). */
  delay = 60;
  /** Everything that was sent, by whom. */
  readonly words: { from: number; m: Record<string, unknown> }[] = [];
  private readonly post: { at: number; go: () => void }[] = [];

  constructor(n: number) {
    this.desk = new StreetDesk({ now: () => this.clock.t }, () =>
      this.pages
        .filter((p) => p.up)
        .map((p) => ({ id: p.id, send: (m: StreetNews) => this.later(() => p.up && p.box.hear(m)) })),
    );
    for (let id = 1; id <= n; id++) this.comes(id);
  }

  comes(id: number): Page {
    const p = new Page(this, id);
    this.pages.push(p);
    this.desk.came(id);
    return p;
  }

  private later(go: () => void): void {
    this.post.push({ at: this.clock.t + this.delay, go });
  }
  send(from: Page, m: object): void {
    if (!from.up) return;
    const said = structuredClone(m) as Record<string, unknown>;
    this.words.push({ from: from.id, m: said });
    this.later(() => this.desk.message(from.id, said as never));
  }

  /** One's line goes, or the page is shut: the room hears of it. */
  drops(p: Page): void {
    p.up = false;
    this.desk.left(p.id);
    p.box.hear({ t: 'gone' });
  }
  back(p: Page): void {
    p.up = true;
    this.desk.came(p.id);
  }

  /** So many seconds, a sixtieth at a time. */
  run(seconds: number, each?: () => void): void {
    for (let k = 0; k < seconds * 60; k++) {
      this.clock.t += 1000 / 60;
      while (this.post[0] && this.post[0].at <= this.clock.t) this.post.shift()!.go();
      for (const p of this.pages) p.frame(1 / 60);
      each?.();
    }
  }
}
