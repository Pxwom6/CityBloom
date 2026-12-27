import { BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3 } from 'three'; // prettier-ignore
import { DECK_WORDS } from '../../data/digs/ship';
import type { DigEffects } from '../../render/dig/show';
import { DEEPEST } from '../../render/dig/pit';
import { ShipShow } from '../../render/dig/shipShow';
import { berth, POPS } from '../../render/dig/shipPieces';
import { looseSock } from '../../render/dig/shipThings';
import { Soup, type P } from '../../render/dig/soup';
import type { Offer, StreetHost } from '../parts';
import type { Down, FindPlay, Mate } from './find';
import { shipSound } from './shipSounds';

/**
 * On her deck, once nothing holds her any more (docs/plans/the-dig.md): a cannon that fires one sock at a time, at a friend
 * if there is one and into the washing basket if there isn't, a wheel that turns left, and a parrot on duty. Every page
 * works out by itself where a sock goes: all it hears is that somebody fired.
 */

/** What a friend's page is told of (`Hands.did`). */
export const PART = { sock: 1, wheel: 2 } as const;
/** Where each thing is done, in her own metres, and from how near (m): at the wheel from before it as from behind. */
const AT = { cannon: [3.4, 0.4], wheel: [-8.3, 0], parrot: [-1.7, 2.9] } as const;
const NEAR = 2;
/** The washing basket, on the lot. */
export const BASKET = { x: 3.4, z: -2.6 } as const;

const SOCK = {
  /** So long in the air (s), so high over the higher end (m), and so long before the next. */
  flies: 1.15,
  high: 3.4,
  again: 1.3,
  /** It stays on a head for so long (s), and so many at once; and so many lie about in all. */
  worn: 16,
  stack: 3,
  most: 24,
};
/** One sees it, and then one is told (s). */
const PAUSE = 0.7;
/** The wheel goes round so far (radians) in so long (s). */
const TURN = { by: Math.PI * 4, long: 2.4 };

interface Flying {
  from: Vector3;
  /** On whose head: a friend's number, 0 for the player, or null: at the basket (`beside`: or not quite). */
  whom: number | null;
  beside: boolean;
  mine: boolean;
  age: number;
}

/** Whom a sock flies at: whoever is nearest to the cannon and didn't fire it; null: nobody else is there. */
export function targetOf(
  cannon: { x: number; z: number },
  by: number,
  all: readonly { id: number; x: number; z: number }[],
): number | null {
  const near = all
    .filter((o) => o.id !== by)
    .map((o) => ({ id: o.id, d: Math.hypot(o.x - cannon.x, o.z - cannon.z) }))
    .filter((o) => o.d < 40)
    .sort((a, b) => a.d - b.d || a.id - b.id);
  return near[0]?.id ?? null;
}

export class ShipPlay implements FindPlay {
  private readonly scene = new Group();
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly socks: InstancedMesh;
  private readonly basket: Mesh;
  private readonly flying: Flying[] = [];
  /** Socks on heads: whose (0: the player's), and until when. */
  private readonly worn: { whom: number; till: number }[] = [];
  /** Those in the basket, and those beside it. */
  private readonly lying: Matrix4[] = [];
  private inside = 0;
  private clock = 0;
  private ready = 0;
  private aim = 0;
  private aimed = 0;
  private kick = 0;
  private turning = 0;
  private aboard = false;
  private readonly said = new Map<string, number>();
  /** Words to come: one sees what has happened first, as they stand right before one's own head. */
  private soon: { words: string; at: number } | null = null;
  private was: number;
  private sprang: number;
  private show: ShipShow | null = null;
  private down: Down | null = null;

  constructor(
    private readonly street: StreetHost,
    effects: DigEffects,
  ) {
    this.was = effects.find instanceof ShipShow ? effects.find.rising : Infinity;
    this.sprang = effects.find instanceof ShipShow ? effects.find.sprang : Infinity;
    this.socks = new InstancedMesh(geometry(looseSock()), this.material, SOCK.most);
    this.socks.count = 0;
    this.socks.frustumCulled = false;
    this.basket = new Mesh(geometry(basketSoup()), this.material);
    this.basket.position.set(BASKET.x, DEEPEST, BASKET.z);
    this.scene.add(this.socks, this.basket);
    this.scene.name = 'dig-ship-play';
    this.scene.visible = false;
    effects.find?.group.add(this.scene);
  }

  /** A place of hers, on the lot. */
  private spot(show: ShipShow, x: number, z: number): Vector3 {
    return show.deckAt(x, z);
  }

  /** The next of a list of words: each in its turn. */
  private say(name: string, list: readonly string[]): void {
    const n = this.said.get(name) ?? 0;
    this.said.set(name, n + 1);
    this.tell(list[n % list.length]!);
  }

  /** Said in a moment; whatever was still to be said is not any more. */
  private tell(words: string): void {
    this.soon = { words, at: this.clock + PAUSE };
  }

  frame(dt: number, o: Down): void {
    const show = o.show instanceof ShipShow ? o.show : null;
    this.down = o;
    this.show = show;
    this.clock += dt;
    this.ready -= dt;
    if (!show) return;
    this.rises(show);
    this.scene.visible = show.stands;
    if (!show.stands) return;
    const deck = this.spot(show, 0, 0).y;
    if (!this.aboard && o.me.y > deck - 0.9 && this.near(show, 'parrot', o.me) < 2.6) {
      this.aboard = true;
      this.street.sounds.play('parrot', { gain: 0.8 });
      this.street.say(DECK_WORDS.aboard);
    }
    if (this.turning > 0) {
      const t = Math.min(dt, this.turning);
      // (Fast at first, and slower and slower.)
      const k = this.turning / TURN.long;
      show.turnWheel((t / TURN.long) * TURN.by * 3 * k * k);
      this.turning -= t;
    }
    this.point(show, dt);
    this.fly(dt);
    this.draw();
    if (this.soon && this.clock >= this.soon.at) {
      this.street.say(this.soon.words);
      this.soon = null;
    }
  }

  /** What one hears as she comes up, for whoever is down there. */
  private rises(show: ShipShow): void {
    if (this.sprang < 0 && show.sprang >= 0) for (const [after, how] of [[0, 0.3], [0.2, 0.9]] as const) shipSound(this.street.sound(), 'mast', { after, how }); // prettier-ignore
    this.sprang = show.sprang;
    const [a, b] = [this.was, show.rising];
    this.was = b;
    if (a >= POPS || b <= a) return;
    const past = (t: number) => a < t && b >= t;
    const bus = this.street.sound();
    if (past(0)) shipSound(bus, 'groan');
    if (past(0.92)) shipSound(bus, 'cork');
    for (const [t, how] of [[2, 0.1], [2.25, 0.45], [2.42, 1]] as const) if (past(t)) shipSound(bus, 'mast', { how }); // prettier-ignore
    for (const t of [3.05, 3.28, 3.47]) if (past(t)) shipSound(bus, 'sail');
    if (past(4.3)) this.street.sounds.play('parrot', { gain: 0.9 });
    if (past(4.5)) this.street.sounds.play('wellDone');
  }

  private near(show: ShipShow, what: keyof typeof AT, me: { x: number; z: number }): number {
    const [x, z] = AT[what];
    const p = this.spot(show, x, z);
    return Math.hypot(p.x - me.x, p.z - me.z);
  }

  offer(me: { x: number; z: number }): Offer | null {
    const { show, down } = this;
    if (!show?.stands || !down) return null;
    const up = down.me.y > this.spot(show, 0, 0).y - 1;
    const near = (what: keyof typeof AT) => (up ? this.near(show, what, me) : Infinity);
    const list: Offer[] = [
      { ...DECK_WORDS.fire, away: near('cannon'), go: () => this.mine(show) },
      { ...DECK_WORDS.wheel, away: near('wheel'), go: () => this.steer(true) },
      { ...DECK_WORDS.parrot, away: near('parrot'), go: () => this.hello() },
    ];
    return list.filter((o) => o.away < NEAR).sort((a, b) => a.away - b.away)[0] ?? null;
  }

  private hello(): void {
    this.street.sounds.play('parrot', { gain: 0.9 });
    this.say('parrot', DECK_WORDS.parrots);
  }

  private steer(mine: boolean): void {
    if (this.turning > TURN.long * 0.4) return;
    this.turning = TURN.long;
    shipSound(this.street.sound(), 'wheel');
    if (!mine) return;
    this.say('wheel', DECK_WORDS.turned);
    this.street.game.mates.here?.did(PART.wheel);
  }

  private mine(show: ShipShow): void {
    if (this.ready > 0) return;
    this.fire(show, 0, true);
    this.street.game.mates.here?.did(PART.sock);
  }

  heard(who: Mate, part: number): void {
    const { show } = this;
    if (!show?.stands) return;
    if (part === PART.sock) this.fire(show, who.id, false);
    if (part === PART.wheel) this.steer(false);
  }

  /** Everybody down there: the player is 0. (No friend has that number.) */
  private get everybody(): { id: number; x: number; z: number }[] {
    const o = this.down;
    return o ? [{ id: 0, x: o.me.x, z: o.me.z }, ...o.friends] : [];
  }

  private fire(show: ShipShow, by: number, mine: boolean): void {
    this.ready = SOCK.again;
    this.kick = 1;
    const muzzle = show.where('gun');
    const from = new Vector3(0, 0.15, 0.95).applyMatrix4(muzzle ?? new Matrix4());
    const whom = targetOf(this.spot(show, ...AT.cannon), by, this.everybody);
    // (A flight a page wasn't told of in time is no loss: each is its own.)
    if (this.flying.length > 5) this.flying.shift();
    this.flying.push({ from, whom, beside: whom === null && Math.random() < 0.3, mine, age: 0 });
    shipSound(this.street.sound(), 'bang', { gain: mine ? 1 : 0.8 });
  }

  /** Where the top of somebody's head is, on the lot; null: they have gone. */
  private head(id: number): Vector3 | null {
    const o = this.down;
    if (!o) return null;
    if (!id) return new Vector3(o.me.x, o.me.y + 1.72, o.me.z);
    const f = o.friends.find((m) => m.id === id);
    if (!f) return null;
    const y = this.street.game.mates.here?.friends.get(id)?.at?.y;
    return new Vector3(f.x, y === undefined ? DEEPEST + 1.72 : y - o.at.y + 1.72, f.z);
  }
  private way(id: number): number {
    const o = this.down;
    if (!o) return 0;
    if (id) return o.friends.find((m) => m.id === id)?.way ?? 0;
    return this.street.self.heading + o.at.yaw;
  }

  /** The cannon looks round after whoever it would hit. */
  private point(show: ShipShow, dt: number): void {
    this.kick = Math.max(0, this.kick - dt * 2.6);
    const at = this.spot(show, ...AT.cannon);
    const others = this.everybody.filter((o) => o.id);
    const id = targetOf(at, 0, others);
    const to = (id !== null && others.find((o) => o.id === id)) || BASKET;
    // (In her own metres: nought is over her side, towards the road.)
    const p = new Vector3(to.x, at.y, to.z).applyMatrix4(berth(show.lie).invert());
    this.aim = Math.max(-0.75, Math.min(0.75, Math.atan2(p.x - AT.cannon[0], Math.max(0.1, p.z - AT.cannon[1])))); // prettier-ignore
    this.aimed += (this.aim - this.aimed) * (1 - Math.exp(-dt * 3));
    // (Five times a second and as it jumps: the whole of her is told of it.)
    const k = this.kick > 0 ? Math.sin(this.kick * Math.PI) * 0.35 : 0;
    show.point(Math.round(this.aimed * 40) / 40, Math.round(k * 50) / 50);
  }

  private fly(dt: number): void {
    for (const f of [...this.flying]) {
      f.age += dt;
      if (f.age < SOCK.flies) continue;
      this.flying.splice(this.flying.indexOf(f), 1);
      const at = f.whom === null ? null : this.head(f.whom);
      if (f.whom !== null && at) this.lands(f, f.whom);
      else if (f.whom === null) this.drops(f);
    }
    for (let k = this.worn.length - 1; k >= 0; k--)
      if (this.worn[k]!.till < this.clock) this.worn.splice(k, 1);
  }

  private lands(f: Flying, whom: number): void {
    const his = this.worn.filter((w) => w.whom === whom);
    if (his.length >= SOCK.stack) this.worn.splice(this.worn.indexOf(his[0]!), 1);
    for (const w of his) w.till = this.clock + SOCK.worn;
    this.worn.push({ whom, till: this.clock + SOCK.worn });
    shipSound(this.street.sound(), 'flump', { gain: whom ? 0.7 : 1 });
    if (!whom) this.tell(DECK_WORDS.me[Math.min(his.length, 2)]!);
    else if (f.mine) this.say('friend', DECK_WORDS.friend);
  }

  private drops(f: Flying): void {
    const at = this.goal(f);
    const turn = new Quaternion().setFromEuler(new Euler(Math.PI / 2 + (Math.random() - 0.5) * 0.5, Math.random() * 6, 0)); // prettier-ignore
    if (!f.beside) this.inside++;
    // (The basket fills to its brim, and stays as full as that.)
    at.y += f.beside ? 0.06 : Math.min(0.5, 0.16 + this.inside * 0.05);
    this.lying.push(new Matrix4().compose(at, turn, new Vector3(1, 1, 1)));
    if (this.lying.length > SOCK.most - 12) this.lying.shift();
    shipSound(this.street.sound(), 'flump');
    if (f.mine) this.say(f.beside ? 'beside' : 'basket', f.beside ? DECK_WORDS.beside : DECK_WORDS.basket);
  }

  /** Where one that isn't meant for anybody comes down. */
  private goal(f: Flying): Vector3 {
    const n = this.lying.length;
    const [a, r] = [n * 2.4, f.beside ? 1.3 + (n % 3) * 0.25 : 0.2];
    return new Vector3(BASKET.x + Math.cos(a) * r, DEEPEST, BASKET.z + Math.sin(a) * r);
  }

  private draw(): void {
    let n = 0;
    const put = (m: Matrix4) => {
      if (n < SOCK.most) this.socks.setMatrixAt(n++, m);
    };
    for (const f of this.flying) {
      const t = Math.min(1, f.age / SOCK.flies);
      const to = (f.whom === null ? null : this.head(f.whom)) ?? this.goal(f);
      const p = f.from.clone().lerp(to, t);
      const top = Math.max(f.from.y, to.y) + SOCK.high;
      const line = f.from.y + (to.y - f.from.y) * t;
      p.y = line + 4 * t * (1 - t) * (top - (f.from.y + to.y) / 2);
      const turn = new Quaternion().setFromEuler(new Euler(f.age * 9, f.age * 4, f.age * 2));
      const size = 0.7 + 0.8 * Math.min(1, t * 6);
      put(new Matrix4().compose(p, turn, new Vector3(size, size, size)));
    }
    const high = new Map<number, number>();
    for (const w of this.worn) {
      const at = this.head(w.whom);
      if (!at) continue;
      const k = high.get(w.whom) ?? 0;
      high.set(w.whom, k + 1);
      // On its side over the crown, its toe hanging down beside an ear.
      at.y += 0.02 + k * 0.13;
      const turn = new Quaternion().setFromEuler(
        new Euler(0, -this.way(w.whom) + k * 2.1, Math.PI / 2, 'YXZ'),
      );
      const m = new Matrix4().compose(at, turn, new Vector3(0.82, 0.82, 0.82));
      put(m.multiply(new Matrix4().makeTranslation(0, 0.36, 0)));
    }
    for (const m of this.lying) put(m);
    this.socks.count = n;
    this.socks.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.scene.removeFromParent();
    this.socks.geometry.dispose();
    this.socks.dispose();
    this.basket.geometry.dispose();
    this.material.dispose();
  }
}

function geometry(s: Soup): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(s.pos), 3));
  g.setAttribute('normal', new BufferAttribute(Float32Array.from(s.nrm), 3));
  g.setAttribute('color', new BufferAttribute(Float32Array.from(s.col), 3));
  return g;
}

/** A washing basket: wicker, with two handles, and a sign that says what it is for. */
function basketSoup(): Soup {
  const s = new Soup();
  const C = (hex: string) => new Color(hex);
  const [a, b, dark] = [C('#e8c07a'), C('#cf9f58'), C('#8a6234')];
  s.lathe([0, 0, 0], [[0.62, 0], [0.7, 0.2], [0.76, 0.4], [0.84, 0.62]], 10, (y) => (Math.round(y * 5) % 2 ? a : b)); // prettier-ignore
  s.lathe([0, 0.62, 0], [[0.84, 0], [0.9, 0.05], [0.84, 0.1], [0.74, 0.06], [0.64, -0.42], [0, -0.42]], 10, (y) => (y < -0.05 ? dark : a)); // prettier-ignore
  for (const k of [1, -1]) {
    const at = (t: number): P => [k * (0.86 + 0.24 * Math.sin(t * Math.PI)), 0.62 + 0.2 * Math.sin(t * Math.PI), (t - 0.5) * 0.5]; // prettier-ignore
    for (let i = 0; i < 4; i++) s.pipe(at(i / 4), at((i + 1) / 4), 0.045, b, 5);
  }
  return s;
}
