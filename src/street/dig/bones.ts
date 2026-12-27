import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { RIB_WORDS } from '../../data/digs/bones';
import { BonesShow, pieceAt } from '../../render/dig/bones';
import { RIBS, ribAt } from '../../render/dig/bonesShape';
import { DEEPEST, FLOORS, floorAt, RIM } from '../../render/dig/pit';
import type { P } from '../../render/dig/soup';
import type { DigEffects } from '../../render/dig/show';
import type { Lens, Offer, StreetHost } from '../parts';
import { Bent, type Sight } from './bent';
import type { Down, FindDoing, FindPlay, Mate } from './find';
import { bone, crumble } from './noises';

/**
 * The digger from down there (docs/plans/the-dig.md). Its crust is knocked off: every bit that goes rings another note, a
 * finger drawn over it plays them all, and when it is out they come back as a tune. Its ribs, once they are bare, are to be
 * played, and somebody else can play along; when all of it is out, the three of them brush to it.
 */

/** By itself, a bit so often (s); and at the end the notes come back so close behind one another. */
const EACH = { knock: 0.17, back: 0.065 };
/** The last so many bits can't hold on by themselves: one of them may well be round the back, where no finger gets. */
const LAST = 2;
/** Nobody knocks from further off than this (m). */
const FURTHEST = 12;
/** In a narrow picture, from further off than this (m) one tries so far round it as well (radians). */
const ROUND = { from: 5.2, by: [0.45, -0.45, 0.85, -0.85] } as const;
const UP = new Vector3(0, 1, 0);

export class Knocking extends Bent {
  private readonly show: BonesShow | null;
  private last: number | null = null;
  private next_ = 0;
  private notes: number[] = [];

  constructor(street: StreetHost, effects: DigEffects, view: Lens['View']) {
    super(street, effects, view);
    this.show = effects.find instanceof BonesShow ? effects.find : null;
    this.next();
  }

  /** The middle of its earth. */
  private readonly middle = new Vector3();

  private get from(): { at: Vector3; to: Vector3; out: number } {
    const { at, to, out } = pieceAt(this.show!.state, this.piece);
    const way = new Vector3(to[0], 0, to[1]).applyAxisAngle(UP, this.turned);
    return { at: new Vector3(this.middle.x, at[1], this.middle.z), to: way, out };
  }
  private open(): void {
    const { to } = this.from;
    const crust = this.show?.open(this.piece, new Vector3(to.x, 0.45, to.z).normalize());
    // (It may be two lumps, side by side: one looks between them.)
    if (crust) new Box3().setFromPoints([...crust.places]).getCenter(this.middle);
  }

  protected begin(): void {
    this.last = null;
    this.notes = [];
    this.next_ = 0;
    this.turned = 0;
    this.stood.key = '';
    this.open();
  }
  protected end(): void {
    this.show?.close();
  }

  /** So far off (m) one stands from this piece in this picture: close by, or as far as it takes to have all of it in it. */
  private readonly stood = { key: '', off: 0 };
  /** And so far round it (radians) from where one usually stands. */
  private turned = 0;

  protected sight(cam: PerspectiveCamera): Sight | null {
    const { show, stood } = this;
    if (!show || this.over) return null;
    const key = `${this.piece}:${cam.aspect.toFixed(2)}`;
    if (stood.key !== key) {
      stood.key = key;
      stood.off = this.far(cam);
      if (cam.aspect < 1 && stood.off > ROUND.from && show.crust?.left === show.crust?.all) this.round(cam);
    }
    return this.seen(stood.off);
  }

  /** Two lumps side by side are small in a narrow picture: from more along them they are closer together. */
  private round(cam: PerspectiveCamera): void {
    let best = { turned: 0, off: this.stood.off, by: this.stood.off };
    for (const turned of ROUND.by) {
      this.turned = turned;
      this.open();
      const off = this.far(cam);
      if (off + Math.abs(turned) < best.by) best = { turned, off, by: off + Math.abs(turned) };
    }
    this.turned = best.turned;
    this.stood.off = best.off;
    this.open();
  }

  /** So far off all of it is in the picture. */
  private far(cam: PerspectiveCamera): number {
    let off = 1.8 + this.from.out * 1.15;
    while (off < FURTHEST && !this.inPicture(this.seen(off), cam)) off += 0.2;
    return off;
  }

  /** What one sees from so far off, over a step or over the edge of the hole if it takes as far as that. */
  private seen(off: number): Sight {
    const { at, to, out } = this.from;
    const { state } = this.show!;
    const floor = FLOORS[state - 1]!;
    const y = Math.max(at.y + DEEPEST, floor);
    let up = Math.max(floor + 0.75, y + 0.35 + off * 0.18 + out * 0.15);
    for (let d = 0.8; d < off + 0.3; d += 0.2) {
      const ground = floorAt(state, at.x + to.x * d, at.z + to.z * d) ?? RIM;
      if (ground > floor + 0.01) up = Math.max(up, y + ((ground + 0.35 - y) * off) / d);
    }
    return {
      eye: new Vector3(at.x + to.x * off, up, at.z + to.z * off),
      at: new Vector3(at.x, y - 0.1, at.z),
    };
  }

  /** Is every bit of its crust where a thumb gets to: clear of the edges, and of the button under it? */
  private inPicture({ eye, at }: Sight, { fov, aspect }: PerspectiveCamera): boolean {
    const cam = new PerspectiveCamera(fov, aspect, 0.1, 100);
    cam.position.copy(eye);
    cam.lookAt(at);
    cam.updateMatrixWorld();
    return (this.show?.crust?.places ?? []).every((p) => {
      const o = new Vector3(p.x, p.y + DEEPEST, p.z).project(cam);
      return Math.abs(o.x) < 0.74 && o.y < 0.72 && o.y > -0.52;
    });
  }

  press(x: number, y: number): void {
    this.last = null;
    this.drag(x, y);
  }
  drag(x: number, y: number): void {
    if (!this.ready || !this.show?.crust) return;
    const ray = this.ray(x, y);
    if (!ray) return;
    // (The crust is drawn from the pit's deepest floor up.)
    ray.from.y -= DEEPEST;
    const bit = this.show.crust.under(ray.from, ray.way);
    if (bit === null || bit === this.last) return;
    this.last = bit;
    this.knock(bit);
  }
  protected byItself(dt: number): void {
    this.next_ -= dt;
    if (this.next_ > 0 || !this.ready) return;
    this.next_ = EACH.knock;
    const bit = this.show?.crust?.first ?? null;
    if (bit !== null) this.knock(bit);
  }

  override frame(dt: number): void {
    super.frame(dt);
    const { crust } = this.show ?? {};
    if (!crust || this.held || crust.left > LAST) return;
    this.byItself(dt);
  }

  private knock(bit: number): void {
    const { show, street } = this;
    if (!show?.crust) return;
    this.next_ = EACH.knock;
    show.knock(bit);
    this.notes.push(bit);
    bone(street.sound(), bit, 0.9);
    crumble(street.sound(), 0.8);
    if (!show.crust.left) this.out();
  }

  protected override out(): void {
    if (this.said) return;
    super.out();
    const bus = this.street.sound();
    [...this.notes].sort((a, b) => a - b).forEach((k, i) => bone(bus, k, 0.75, 0.22 + i * EACH.back));
    this.notes = [];
  }
}

// ---------------------------------------------------------------- played

/** Near enough to its ribs to play them (m); two have played together within so long (s); a tune is so many notes. */
const BAND = { reach: 4.5, together: 4, tune: 4 };
/** One pair of them has always been a little flat. */
const FLAT = { rib: 5, by: 0.4 };
/** What it plays by itself, for whoever holds the space bar: so many a second. */
const SONG = [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 6, 3, 7, 4, 2, 0];
const BEAT = 0.21;

/** Who has played what down there: the player, and friends. */
class Band implements FindPlay {
  private show: BonesShow | null = null;
  private me = { x: 0, z: 0 };
  private clock = 0;
  /** When each of them last struck a rib: 0 is the player. */
  private readonly last = new Map<number, number>();
  private struck = 0;
  private readonly told = new Set<string>();

  constructor(
    private readonly street: StreetHost,
    private readonly effects: DigEffects,
    private readonly view: Lens['View'],
  ) {}

  frame(dt: number, o: Down): void {
    this.clock += dt;
    this.show = o.show instanceof BonesShow ? o.show : null;
    this.me = o.me;
  }

  /** Whose ribs they play. */
  get of(): BonesShow | null {
    return this.show;
  }

  offer(me: { x: number; z: number }): Offer | null {
    if (!this.show?.tuned) return null;
    const away = Math.min(...RIBS.map((o) => Math.hypot(o.at[0] - me.x, o.at[2] - me.z) - o.wide));
    if (away > BAND.reach) return null;
    const { street, effects } = this;
    const go = () => {
      street.lens = new Playing(street, effects, this.view, this);
      street.game.drawNow();
    };
    return { label: RIB_WORDS.label, note: RIB_WORDS.note, away: Math.max(0, away), go };
  }

  /** The player strikes a pair of ribs: here, and on their friends' pages. */
  play(k: number): void {
    this.strike(k, 0, 1);
    this.street.game.mates.here?.did(k + 1);
  }
  heard(who: Mate, part: number): void {
    if (part > RIBS.length) return;
    const off = Math.hypot(who.x - this.me.x, who.z - this.me.z);
    this.strike(part - 1, who.id, 0.8 * Math.min(1, 9 / Math.max(9, off)));
  }

  private strike(k: number, who: number, gain: number): void {
    const { show, last, clock } = this;
    if (!show?.tuned) return;
    this.struck = clock - Math.max(-9, ...last.values()) < BAND.together ? this.struck + 1 : 1;
    last.set(who, clock);
    const together = [...last.values()].filter((t) => clock - t < BAND.together).length > 1;
    bone(this.street.sound(), k, gain, 0, k === FLAT.rib ? FLAT.by : 0);
    show.ring(k, together);
    if (together) this.say('two');
    else if (show.ready && this.struck >= BAND.tune) this.say('first');
  }
  private say(what: 'first' | 'two'): void {
    if (this.told.has(what)) return;
    this.told.add(what);
    const { lens } = this.street;
    if (lens instanceof Playing) lens.tell(RIB_WORDS[what]);
    else this.street.say(RIB_WORDS[what]);
  }
}

/**
 * Sideways the ribs go up through the left half of the picture, from the low notes to the high ones, and the right half is
 * the band's: the digger with its brush at the top, the small one and the smaller one before it. From over the band's side
 * of its back; a wider picture is nearer to it and lower (searched for by hand and by sums: tests/digBones.test.ts).
 */
function beside(aspect: number): Sight {
  const wide = Math.min(1, Math.max(0, (aspect - 1.5) / 0.66));
  const mix = (a: P, b: P) => a.map((v, k) => v + (b[k]! - v) * wide) as [number, number, number];
  const at = new Vector3(...mix([0.3, 1.3, 0.8], [-2, -0.8, 0.8]));
  const eye = new Vector3(...mix([8.6, 16.2, -0.2], [4.7, 13.1, 1.5]));
  eye
    .sub(at)
    .multiplyScalar(Math.max(1, 1.45 / aspect))
    .add(at);
  for (const v of [eye, at]) v.y += DEEPEST;
  return { eye, at };
}

/** Bent over its ribs, from above: from its hips up on a phone held upright, from left to right on anything wider. */
export class Playing extends Bent {
  private last: number | null = null;
  private wait = 0;
  private song = 0;
  private tells = 0;
  private played = false;

  constructor(
    street: StreetHost,
    effects: DigEffects,
    view: Lens['View'],
    private readonly band: Band,
  ) {
    super(street, effects, view);
    // (There is nothing to free here, and no next one.)
    this.over = true;
  }
  protected begin(): void {}
  protected end(): void {}
  override get count(): { out: number; all: number } {
    return { out: 0, all: 0 };
  }
  override get hint(): string | null {
    return this.played ? null : RIB_WORDS.how;
  }

  protected sight(): Sight {
    if (this.aspect >= 1) return beside(this.aspect);
    // Held upright: over the ribs from behind, low to high up the picture, and over them those who work to it.
    const [a, b] = [RIBS[0]!.at, RIBS[RIBS.length - 1]!.at];
    const mid = new Vector3((a[0] + b[0]) / 2, 2 + DEEPEST, (a[2] + b[2]) / 2);
    const way = new Vector3(b[0] - a[0], 0, b[2] - a[2]);
    way.normalize();
    const right = new Vector3(-way.z, 0, way.x);
    const to = (along: number, across: number, up: number) =>
      mid
        .clone()
        .addScaledVector(way, along)
        .addScaledVector(right, across)
        .add(new Vector3(0, up, 0));
    const far = Math.max(1, 0.46 / this.aspect);
    return { eye: to(-7.5 * far, -2, 11.5 * far), at: to(1.7, 1, 0) };
  }

  /** The rib under a finger, or the nearest to it in the picture. */
  private under(x: number, y: number): number | null {
    const group = this.effects.find?.group;
    if (!group) return null;
    let [best, near] = [null as number | null, 0.2];
    for (const o of RIBS)
      for (const side of [-1, 1])
        for (let u = 0; u <= 0.9; u += 0.15) {
          const p = ribAt(o.k, side, u);
          const at = group.localToWorld(new Vector3(p[0], p[1] + DEEPEST, p[2])).project(this.camera);
          const off = Math.hypot((at.x - x) * this.aspect, at.y - y);
          if (at.z < 1 && off < near) [best, near] = [o.k, off];
        }
    return best;
  }
  press(x: number, y: number): void {
    this.last = null;
    this.drag(x, y);
  }
  drag(x: number, y: number): void {
    if (this.leaving || this.lean < 0.6) return;
    const k = this.under(x, y);
    if (k === null || k === this.last) return;
    this.last = k;
    this.strike(k);
  }
  protected byItself(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = BEAT;
    this.strike(SONG[this.song++ % SONG.length]!);
  }
  private strike(k: number): void {
    if (!this.played) {
      this.played = true;
      this.street.game.drawNow();
    }
    this.band.play(k);
  }

  /** Something is said over it for a while. */
  tell(text: string): void {
    this.said = text;
    this.tells = 2.6;
    this.street.game.drawNow();
  }
  override frame(dt: number): void {
    const { find, pit } = this.effects;
    // (A friend may have dug on meanwhile: those ribs are gone, and there is another band by the new ones.)
    if (!(find instanceof BonesShow) || !find.tuned || !pit?.dig || this.band.of !== find)
      return this.leave();
    if (this.held && this.lean > 0.9) this.byItself(dt);
    if (!this.said) return;
    this.tells -= dt;
    if (this.tells > 0) return;
    this.said = null;
    this.street.game.drawNow();
  }
}

export const bones: FindDoing = {
  free: (street, effects, view) => new Knocking(street, effects, view),
  play: (street, effects, view) => new Band(street, effects, view),
};
