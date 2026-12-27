import { Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry } from 'three'; // prettier-ignore
import { DOWN_WORDS, MEALS, SUNDAE, type Meal } from '../../data/highWords';
import type { Table } from '../../render/high/plan';
import type { Offer, StreetHost } from '../parts';
import { BODY } from '../toys';
import { away, did, HAND, nameOf, Turns, type Here, type Mate, type Play } from './play';
import { highSound, loud } from './sounds';

/**
 * At one of the tables (docs/plans/high-street.md): one sits down, and something comes that nobody ordered. With a friend on
 * the other chair it is one sundae as high as they are, and two spoons.
 */
const { table: WORDS } = DOWN_WORDS;
const NEAR = 1.7;
/** A chair's seat and the table's top (m over the street); how far a table goes when it hops aside. */
const SEAT = 0.48;
const TOP = 0.76;
const HOP = 0.75;
/** The meal stands so far off the table's middle, towards the street (m): there is the parasol's pole. */
const ASIDE = 0.17;
/** So long until it comes, and until the next thing does (s). */
const COMES = { first: 1.6, race: 1.3, next: 5 };

/** A bite's shape: a scoop, a slice of something round, or that with a hole in it; all as wide and as high as 1. */
const SHAPES = {
  ball: () => new SphereGeometry(1, 12, 8),
  slice: () => new CylinderGeometry(1, 1, 2, 14),
  ring: () => new TorusGeometry(0.64, 0.36, 7, 14).rotateX(Math.PI / 2).scale(1, 1 / 0.36, 1),
};
/** What a bite of each looks like: how wide and how high, how far one lies over the next (m), and in which colours. */
const LOOKS: Record<
  string,
  { shape: keyof typeof SHAPES; r: number; h: number; up: number; cols: string[] }
> = {
  pancakes: { shape: 'slice', r: 0.2, h: 0.018, up: 0.04, cols: ['#e3b268', '#d69f52'] },
  'ice cream': {
    shape: 'ball',
    r: 0.095,
    h: 0.095,
    up: 0.13,
    cols: ['#f6e3c5', '#f2a9c0', '#7d4d31', '#b9e0b0'],
  },
  doughnuts: { shape: 'ring', r: 0.15, h: 0.045, up: 0.08, cols: ['#ef8fb4', '#7d4d31', '#fbf4e4'] },
  cake: { shape: 'slice', r: 0.17, h: 0.035, up: 0.07, cols: ['#fbf4e4', '#ef8fb4'] },
  sundae: {
    shape: 'ball',
    r: 0.105,
    h: 0.105,
    up: 0.135,
    cols: ['#f2a9c0', '#f6e3c5', '#7d4d31', '#b9e0b0', '#c9a6e4', '#f4d95a'],
  },
};

export class Tables implements Play {
  private readonly group = new Group();
  private readonly bits: InstancedMesh;
  private readonly shapes = new Map<keyof typeof SHAPES, BufferGeometry>();
  private readonly plate: Mesh;
  private readonly paint = new MeshLambertMaterial({ color: '#ffffff' });
  private readonly turns = new Turns();
  /** Where they sit: which table, which of its two chairs. */
  private at: { table: number; seat: 0 | 1 } | null = null;
  private meal: { what: Meal; left: number; mine: number; theirs: number } | null = null;
  /** Until something comes (s); below nothing: it is there, or nothing will. */
  private wait = -1;
  private partner: number | null = null;
  private age = 0;
  private dirty = false;
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();

  constructor(private readonly street: StreetHost) {
    this.bits = new InstancedMesh(this.shape('ball'), this.paint, SUNDAE.bites);
    this.bits.setColorAt(0, new Color('#ffffff'));
    this.bits.count = 0;
    this.bits.frustumCulled = false;
    this.bits.castShadow = true;
    this.plate = new Mesh(new CylinderGeometry(0.22, 0.15, 0.03, 14), this.paint);
    this.group.add(this.bits, this.plate);
    this.group.name = 'high-meal';
    this.group.visible = false;
    street.scene.add(this.group);
  }

  private shape(kind: keyof typeof SHAPES): BufferGeometry {
    const had = this.shapes.get(kind);
    if (had) return had;
    const g = SHAPES[kind]();
    this.shapes.set(kind, g);
    return g;
  }

  /** Both chairs of a table with a player at it are kept: nobody of the town takes the other. */
  private keep(h: Here): void {
    const { taken } = h.fx;
    taken.clear();
    for (const [i, t] of h.plan.tables.entries())
      if (this.at?.table === i || h.friends.some((m) => m.sits && away(m, t) < 1.3)) {
        taken.add(i * 2);
        taken.add(i * 2 + 1);
      }
  }

  frame(dt: number, h: Here): void {
    this.keep(h);
    const { at, street } = this;
    const t = at && h.plan.tables[at.table];
    if (!at || !t) {
      h.fx.meal = null;
      this.group.visible = false;
      return;
    }
    // (The table hops aside for an engine, and whoever sits there with it.)
    const out = Math.max(0, h.fx.hop(at.table)) * HOP;
    const seat = t.seats[at.seat]!;
    if (street.stay) Object.assign(street.stay, { x: seat.x + t.out.x * out, z: seat.z + t.out.z * out });
    const other = t.seats[1 - at.seat]!;
    const mate = h.friends.find((m) => m.sits && away(m, other) < 0.9);
    if ((mate?.id ?? null) !== this.partner) this.company(mate?.id ?? null);
    this.age += dt;
    if (this.wait >= 0 && (this.wait -= dt) < 0) this.serve();
    this.draw(t, out);
    const { meal } = this;
    h.fx.meal = meal && { name: meal.what.name, left: meal.left, mine: meal.mine, theirs: meal.theirs };
  }

  /** Somebody has sat down opposite, or got up again. */
  private company(id: number | null): void {
    this.partner = id;
    this.meal = null;
    this.dirty = true;
    this.wait = id === null ? COMES.first : COMES.race;
  }

  private serve(): void {
    const { street, partner } = this;
    const what = partner === null ? MEALS[Math.floor(Math.random() * MEALS.length)]! : SUNDAE;
    this.meal = { what, left: what.bites, mine: 0, theirs: 0 };
    this.age = 0;
    this.dirty = true;
    highSound(street.sound(), 'served');
    street.say(partner === null ? what.says : WORDS.race(nameOf(street, partner)));
  }

  offer(h: Here): Offer | null {
    const { street, meal } = this;
    if (this.at)
      return meal && meal.left > 0
        ? { label: WORDS.eat, note: meal.what.name, away: 0, go: () => this.bite(true) }
        : null;
    if (street.stay) return null;
    let best: { table: number; seat: 0 | 1; away: number } | null = null;
    for (const [i, t] of h.plan.tables.entries()) {
      if (away(t, h.me) > NEAR + 1 || h.fx.hop(i) > 0.05) continue;
      for (const seat of [0, 1] as const) {
        const off = away(t.seats[seat]!, h.me);
        if (off > NEAR || (best && off > best.away) || h.fx.sitting.has(i * 2 + seat)) continue;
        if (h.friends.some((m) => m.sits && away(m, t.seats[seat]!) < 0.6)) continue;
        best = { table: i, seat, away: off };
      }
    }
    if (!best) return null;
    const { table, seat, away: off } = best;
    return { ...WORDS.sit, away: off, go: () => this.sit(h, table, seat) };
  }

  private sit(h: Here, table: number, seat: 0 | 1): void {
    const t = h.plan.tables[table];
    if (!t) return;
    const c = t.seats[seat]!;
    // They get up on the side of the street the table isn't on.
    const out = { x: c.x - t.out.x * 1.1, z: c.z - t.out.z * 1.1 };
    this.at = { table, seat };
    this.partner = null;
    this.meal = null;
    this.wait = COMES.first;
    this.street.settle({
      ...{ x: c.x, y: c.y + SEAT - BODY.hip, z: c.z, heading: -c.yaw, sits: true, out },
      up: () => this.leave(),
    });
    highSound(this.street.sound(), 'served', { gain: 0.3 });
  }

  private leave(): void {
    this.at = this.meal = this.partner = null;
    this.wait = -1;
    this.group.visible = false;
  }

  /** One spoon less: this player's, or whoever's sits opposite. */
  private bite(mine: boolean): void {
    const { meal, street, partner } = this;
    if (!meal || meal.left <= 0) return;
    meal.left--;
    if (mine) meal.mine++;
    else meal.theirs++;
    this.dirty = true;
    highSound(street.sound(), 'munch', { gain: mine ? 1 : 0.6 });
    if (mine) did(street, HAND.bite);
    if (meal.left > 0) return;
    this.wait = COMES.next;
    highSound(street.sound(), 'burp', { after: 0.45 });
    street.say(
      partner === null
        ? this.turns.next(WORDS.gone)
        : WORDS.raced(meal.mine, meal.theirs, nameOf(street, partner)),
    );
    street.game.drawNow();
  }

  heard(who: Mate, part: number, h: Here): void {
    if (part !== HAND.bite) return;
    if (who.id === this.partner) this.bite(false);
    else highSound(this.street.sound(), 'munch', { gain: loud(away(who, h.me), 14) * 0.5 });
  }

  private draw(t: Table, out: number): void {
    const { meal, group, bits, plate } = this;
    group.visible = !!meal && meal.left > 0;
    if (!meal || !group.visible) return;
    const off = out - ASIDE;
    group.position.set(t.x + t.out.x * off, t.y + TOP, t.z + t.out.z * off);
    // (It comes down onto the table with a wobble; a high one goes on wobbling.)
    const look = LOOKS[meal.what.name]!;
    const down = Math.max(0, 1 - this.age / 0.25);
    group.position.y += down * down * 0.5;
    const high = meal.left * look.up;
    const sway = this.street.game.lessMotion ? 0 : Math.sin(this.age * 2.3) * 0.02 * high;
    plate.position.y = 0.015;
    for (let i = 0; i < meal.left; i++) {
      const y = 0.03 + look.h + i * look.up;
      const lean = sway * (y / Math.max(0.2, high)) * 3;
      this.p.set(lean + ((i * 7) % 3) * 0.006, y, (((i * 5) % 3) - 1) * 0.008);
      bits.setMatrixAt(i, this.m.compose(this.p, this.q, this.s.set(look.r, look.h, look.r)));
    }
    bits.count = meal.left;
    bits.instanceMatrix.needsUpdate = true;
    if (!this.dirty) return;
    this.dirty = false;
    bits.geometry = this.shape(look.shape);
    for (let i = 0; i < meal.what.bites; i++) bits.setColorAt(i, new Color(look.cols[i % look.cols.length]!));
    bits.instanceColor!.needsUpdate = true;
  }

  anew(): void {
    if (this.at) this.street.settle(null);
    this.leave();
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.shapes.values()) g.dispose();
    this.plate.geometry.dispose();
    this.paint.dispose();
    this.bits.dispose();
  }
}
