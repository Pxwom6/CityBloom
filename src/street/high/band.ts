import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { Kit } from '../../audio/streetKit';
import { DOWN_WORDS } from '../../data/highWords';
import type { Offer, StreetHost } from '../parts';
import { away, by, did, front, HAND, nameOf, Turns, type Here, type Mate, type Play } from './play';
import { highSound, loud, play } from './sounds';
import { BEAT, beatOf, nextBeat, offBeat, sourness, type Played } from './tune';

/**
 * The dog and its accordion, heard from down there (docs/plans/high-street.md), and the band it has always wanted: one
 * stands beside it with a triangle, a friend with a drum, and a ring round one's feet closes on the beat.
 */
const { band: WORDS } = DOWN_WORDS;
/** Heard from so far (m); one may join in from so near. */
const HEARD = 48;
const NEAR = 3.6;
/** Beside the dog: one with the triangle, one with the drum, and the same again further out (m along). */
const PLACES = [1.25, -1.25, 2.2, -2.2] as const;
/** What is said once so many in a row were right. */
const PRAISE = [4, 10, 18, 30] as const;
/** So far off the beat is still on it (s); a page is told what to play so long before (s). */
const ON_IT = 0.15;
const AHEAD = 0.18;
const RING = { wide: 1.9, close: 0.42 };

/** A squeeze-box: a reed with another a hair beside it. */
const reed = (k: Kit, p: Played): void => {
  const o = { a: 0.02, hold: Math.max(0.02, p.long - 0.06), d: 0.06, lp: 2100 } as const;
  k.tone(p.at, { ...o, f: p.f, type: 'sawtooth', gain: 0.085 * p.gain });
  if (p.gain > 0.5) k.tone(p.at, { ...o, f: p.f * 1.006, type: 'square', gain: 0.03 * p.gain });
};

export class Band implements Play {
  private readonly ring: Mesh;
  private readonly paint = new MeshBasicMaterial({ color: '#ffd257', transparent: true, depthWrite: false, side: DoubleSide }); // prettier-ignore
  private at: number | null = null;
  /** The next beat the dog has yet to play. */
  private beat = NaN;
  private run = 0;
  private hits = 0;
  private hitAt = -Infinity;
  private now = 0;
  /** Who else was playing when last looked: a band is something to be told of once. */
  private with = new Set<number>();
  private readonly turns = new Turns();

  constructor(private readonly street: StreetHost) {
    this.ring = new Mesh(new RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), this.paint);
    this.ring.visible = false;
    this.ring.renderOrder = 3;
    this.ring.name = 'high-beat';
    street.scene.add(this.ring);
  }

  /** (The odd places have the drum, on the beat; the even ones the triangle, between.) */
  private get between(): boolean {
    return this.at !== null && this.at % 2 === 0;
  }

  frame(_dt: number, h: Here): void {
    const { busker } = h.plan;
    this.now = h.now;
    if (!busker) return void (this.ring.visible = false);
    this.music(h, loud(away(busker, h.me), HEARD));
    this.ring.visible = this.at !== null;
    if (this.at === null) return;
    for (const m of h.friends) {
      if (away(m, busker) > 2.8 || this.with.has(m.id)) continue;
      const spot = PLACES.findIndex((u) => away(m, by(busker, u, 0)) < 0.4);
      if (spot < 0) continue;
      this.with.add(m.id);
      this.street.say(WORDS.both(nameOf(this.street, m.id)));
    }
    // It closes on the beat that is theirs, and shines for a moment if they were on it.
    const left = nextBeat(h.now, this.between) / (BEAT * 2);
    const lit = Math.max(0, 1 - (h.now - this.hitAt) / 0.25);
    this.ring.scale.setScalar(RING.close + (RING.wide - RING.close) * left + lit * 0.25);
    this.ring.position.set(h.me.x, h.me.y + 0.04, h.me.z);
    this.paint.opacity = Math.max(lit, 0.85 * (1 - left * 0.7));
    this.paint.color.set(lit > 0 ? '#ffffff' : '#ffd257');
  }

  /** The dog plays by the room's clock, whether anybody listens or not; the more do, the better. */
  private music(h: Here, gain: number): void {
    const next = Math.ceil(h.now / BEAT);
    // (Come into hearing, or away for a while: it is somewhere else by now.)
    if (!(this.beat >= next - 1 && this.beat <= next + 4)) this.beat = next;
    const bus = this.street.sound();
    const sour = sourness(h.fx.listeners + (this.at === null ? 0 : 3));
    for (; this.beat * BEAT < h.now + AHEAD; this.beat++) {
      if (!bus || gain < 0.02) continue;
      const notes = beatOf(this.beat, sour);
      play(bus, (k) => notes.forEach((p) => reed(k, p)), { gain: gain * 0.9, after: Math.max(0, this.beat * BEAT - h.now) }); // prettier-ignore
    }
  }

  offer(h: Here): Offer | null {
    const { busker } = h.plan;
    if (!busker) return null;
    if (this.at !== null)
      return {
        label: this.between ? WORDS.triangle : WORDS.drum,
        note: this.hits < 3 ? WORDS.how : undefined,
        away: 0,
        go: () => this.hit(),
      };
    const off = away(busker, h.me);
    if (this.street.stay || off > NEAR || this.free(h) === null) return null;
    return { ...WORDS.join, away: Math.max(0, off - 1), go: () => this.join(h) };
  }

  private free(h: Here): number | null {
    const { busker } = h.plan;
    const i = PLACES.findIndex((u) => !h.friends.some((m) => away(m, by(busker!, u, 0)) < 0.5));
    return i < 0 ? null : i;
  }

  private join(h: Here): void {
    const { busker } = h.plan;
    const i = busker ? this.free(h) : null;
    if (!busker || i === null) return;
    const p = by(busker, PLACES[i]!, 0);
    const out = by(busker, PLACES[i]! + Math.sign(PLACES[i]!) * 0.9, -0.9);
    this.at = i;
    this.run = this.hits = 0;
    this.with = new Set();
    this.street.settle({
      ...{ x: p.x, y: this.street.place.floor(p.x, p.z, busker.y + 1) ?? busker.y, z: p.z },
      ...{ heading: front(busker.yaw), sits: false, out },
      up: () => {
        this.at = null;
        this.ring.visible = false;
      },
    });
  }

  private hit(): void {
    const { street, between } = this;
    const bus = street.sound();
    this.hits++;
    // (The ear forgives: what was nearly on it sounds on it.)
    const off = offBeat(this.now, between);
    if (Math.abs(off) > ON_IT) {
      this.run = 0;
      highSound(bus, 'clonk');
      if (this.hits > 2) street.say(this.turns.next(WORDS.off));
      return;
    }
    this.hitAt = this.now;
    this.run++;
    highSound(bus, between ? 'ting' : 'drum', { after: Math.max(0, -off) });
    did(street, between ? HAND.ting : HAND.drum);
    const k = PRAISE.indexOf(this.run as (typeof PRAISE)[number]);
    if (k < 0) return;
    street.say(WORDS.good[k]!);
    highSound(bus, 'clap', { gain: 0.5 + k * 0.15 });
    if (k > 1) highSound(bus, 'coin', { after: 0.5 });
  }

  heard(who: Mate, part: number, h: Here): void {
    if ((part !== HAND.ting && part !== HAND.drum) || !h.plan.busker) return;
    // (Word of it comes late: it sounds with the next beat of its kind, and nobody is the wiser.)
    const ting = part === HAND.ting;
    const gain = loud(away(who, h.me));
    highSound(this.street.sound(), ting ? 'ting' : 'drum', { gain, after: nextBeat(h.now, ting) });
  }

  anew(): void {
    if (this.at !== null) this.street.settle(null);
  }

  dispose(): void {
    this.ring.removeFromParent();
    this.ring.geometry.dispose();
    this.paint.dispose();
  }
}
