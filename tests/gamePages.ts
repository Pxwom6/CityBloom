import { Object3D, Vector3 } from 'three';
import { vi } from 'vitest';
import { cleanStreet, StreetDesk, type StreetNews } from '../relay/street';
import type { Game } from '../src/game';
import { PLAIN } from '../src/look/look';
import { StreetBox, type StreetLine, type StreetPerson } from '../src/net/streetLine';
import { Sim } from '../src/sim/sim';
import { Mates } from '../src/street/mates/mates';
import type { Street } from '../src/street/street';
import { buildTown } from './helpers';

/**
 * Friends' pages down in one street, for the games they play there: `Mates` itself on each of them, the room's own desk between
 * them, and lines that may be slow or gone for a while. The street round each player is a few lines here: where they are, whether
 * they sit in a car, in a room or on a ride, and what they are put to.
 */
const sim = Sim.create({ seed: 'race', preset: 'river', cityName: 'Raceby' });
buildTown(sim);
/** On the avenue by the highway: a street to race on. */
const c = sim.state.net.nodes.get(sim.state.highway.connect)!;
export const HERE = { x: c.x + 100, z: c.z + 6 };

const noop = () => undefined;
const element = () => ({
  ...{ className: '', textContent: '', hidden: false, offsetWidth: 90, dataset: {} },
  style: { setProperty: noop },
  ...{ appendChild: noop, insertBefore: noop, remove: noop },
});

export class Player {
  readonly box = new StreetBox();
  readonly mates: Mates;
  /** Where they stand, and what they were put to: each time, with why (`put`), and what was said over the street. */
  readonly self = {
    ...{ x: HERE.x, y: 0, z: HERE.z, heading: 0, speed: 0, doing: 'stand', car: null as object | null },
    ...{ street: null, look: PLAIN, colours: { cap: '#d8433b' } },
  };
  readonly puts: { x: number; z: number }[] = [];
  readonly said: string[] = [];
  readonly rang: string[] = [];
  /** In a room; on a ride of the park's. */
  indoors = false;
  riding = false;
  online = true;
  /** So long a word is on its way, there and back again each (ms). */
  lag = 40;
  private readonly ears = new Map<string, () => void>();
  private list: StreetPerson[] = [];
  hidden = false;

  constructor(
    readonly town: Playground,
    readonly id: number,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const p = this;
    const { self } = this;
    const put = (_: unknown, x: number, z: number, _up: number, heading: number) => {
      Object.assign(self, { x, z, heading });
      p.puts.push({ x, z });
    };
    // (The car is where they are, whichever of the two is moved.)
    const body = Object.defineProperties(
      { size: { half: 2, wide: 1 }, put, v: 0 },
      Object.fromEntries(
        (['x', 'y', 'z', 'heading'] as const).map((k) => [
          k,
          { get: () => self[k], set: (v: number) => void (self[k] = v) },
        ]),
      ),
    );
    const street = {
      ...{ self, phase: 'on', parts: [], walker: Object.assign(self, { put, vx: 0, vz: 0 }) },
      get car() {
        return self.car && { body };
      },
      board: () => void (self.car = { model: 'hatch', colour: '#d8433b' }),
      // (Nobody here rides along: tests/streetPages.ts.)
      alight: noop,
      controls: { stick: { x: 0, y: 0 }, press: (what: string) => what === 'act' && (self.car = null) },
      place: { look: noop, walls: noop, posts: noop },
      view: { set: noop },
      indoors: {
        get busy() {
          return p.indoors;
        },
        drop: () => void (p.indoors = false),
      },
      say: (w: string) => p.said.push(w),
      sounds: { play: (w: string) => p.rang.push(w), horn: () => p.rang.push('horn') },
    };
    const line: StreetLine = {
      ...{ kind: 'room', box: this.box, color: id, comings: 0, eye: () => null, cheer: () => false },
      get you() {
        return p.online ? p.id : 0;
      },
      // (Who is there stays as the room last said while the line is down: `RoomSession.players`.)
      others: () => {
        if (p.online)
          p.list = town.players
            .filter((o) => o !== p && o.online)
            .map((o) => ({ id: o.id, name: `Friend ${o.id}`, color: o.id }));
        return p.list;
      },
      send: (m) => town.send(p, m),
    };
    const game = {
      ...{ street: street as unknown as Street, lessMotion: true, photo: null, settings: { shadows: true } },
      get seat() {
        return p.riding ? { leave: () => (p.riding = false) } : null;
      },
      world: {
        ...{ net: sim.net, netState: sim.state.net, roadsVersion: 1, roadHeight: () => 0 },
        ...{ ground: { h: () => 0 }, buildings: new Map(), civics: new Map(), park: { things: new Map() } },
      },
      renderer: {
        ...{ scene: new Object3D(), lampsToo: new Set(), calm: { soft: false } },
        canvas: { ...element(), parentElement: element() },
        ...{ camera: { position: new Vector3(0, 90, 0) }, traffic: { flow: { strangers: [] } } },
        life: { park: { picture: null, busy: null } },
        home: { deep: () => 0 },
      },
      ...{ notify: noop, drawNow: noop },
    };
    this.mates = town.as(this, () => new Mates(game as unknown as Game, line));
  }

  listen(what: string, ear: (() => void) | null): void {
    if (ear) this.ears.set(what, ear);
    else this.ears.delete(what);
  }
  /** Out of sight, or in it again. */
  hides(yes: boolean): void {
    this.hidden = yes;
    this.town.as(this, () => this.ears.get('visibilitychange')!());
  }
  goes(x: number, z: number): this {
    Object.assign(this.self, { x, z });
    return this;
  }
  does(what: (m: Mates) => void): void {
    this.town.as(this, () => what(this.mates));
  }
  get far(): number {
    const { at } = this.mates.game!;
    return Math.hypot(this.self.x - at[0], this.self.z - at[2]);
  }
}

export class Playground {
  t = 50_000;
  readonly players: Player[] = [];
  readonly desk: StreetDesk;
  private runs: Player | null = null;
  private readonly post: { at: number; n: number; go: () => void }[] = [];
  private n = 0;
  private readonly due: { at: number; fn: () => void }[] = [];

  constructor(count: number) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const town = this;
    vi.spyOn(performance, 'now').mockImplementation(() => this.t);
    const ears = {
      addEventListener: (what: string, ear: () => void) => this.runs?.listen(what, ear),
      removeEventListener: (what: string) => this.runs?.listen(what, null),
    };
    vi.stubGlobal('window', ears);
    vi.stubGlobal('document', {
      ...{ ...ears, createElement: element, body: element() },
      get visibilityState() {
        return town.runs?.hidden ? 'hidden' : 'visible';
      },
    });
    const later = (ms: number, fn: () => void) => {
      const job = { at: this.t + ms, fn };
      this.due.push(job);
      return () => void this.due.splice(this.due.indexOf(job), this.due.includes(job) ? 1 : 0);
    };
    // (The room's clock has nothing to do with the pages'.)
    this.desk = new StreetDesk(
      { now: () => this.t + 1.7e12, later },
      () =>
        this.players
          .filter((p) => p.online)
          .map((p) => ({
            id: p.id,
            send: (m: StreetNews) => {
              const w = JSON.stringify(m);
              this.later(
                p,
                'to',
                () => p.online && this.as(p, () => p.box.hear(JSON.parse(w) as StreetNews)),
              );
            },
          })),
      () => 0,
    );
    for (let id = 1; id <= count; id++) this.players.push(new Player(this, id));
    this.run(1);
  }

  as<T>(p: Player, what: () => T): T {
    const was = this.runs;
    this.runs = p;
    try {
      return what();
    } finally {
      this.runs = was;
    }
  }
  /** (What one connection carries comes in the order it was sent.) */
  private later(p: Player, way: 'to' | 'from', go: () => void): void {
    const at = Math.max(this.t + p.lag, this.quick.get(`${way} ${p.id}`) ?? 0);
    this.quick.set(`${way} ${p.id}`, at);
    this.post.push({ at, n: this.n++, go });
  }
  private readonly quick = new Map<string, number>();
  send(p: Player, m: object): void {
    if (!p.online) return;
    const w = JSON.stringify(m);
    this.later(p, 'from', () => {
      const c = cleanStreet(JSON.parse(w) as Record<string, unknown>);
      if (c.t !== 'none' && p.online) this.desk.message(p.id, c);
    });
  }
  /** Their line goes; and there is one again. */
  cuts(p: Player): void {
    p.online = false;
    this.desk.left(p.id);
    this.as(p, () => p.box.hear({ t: 'gone' }));
  }
  joins(p: Player): void {
    p.online = true;
    this.desk.came(p.id);
  }

  /** So many seconds, a sixtieth at a time, or until something is so. */
  run(seconds: number, till: () => boolean = () => false): boolean {
    for (let k = 0; k < seconds * 60 && !till(); k++) {
      this.t += 1000 / 60;
      for (const o of this.post.splice(0).sort((a, b) => a.at - b.at || a.n - b.n))
        if (o.at <= this.t) o.go();
        else this.post.push(o);
      for (const o of this.due.splice(0))
        if (o.at <= this.t) o.fn();
        else this.due.push(o);
      for (const p of this.players) if (!p.hidden) this.as(p, () => p.mates.frame(1 / 60));
    }
    return till();
  }
}
