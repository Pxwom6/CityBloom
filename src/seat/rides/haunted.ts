import { Group, Matrix4, Scene, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import { BED } from '../../models/park/bed';
import { BED_FLAP } from '../../models/park/bedSizes';
import { FLAP as HATCH, flapShape } from '../../models/park/haunted/bedroom';
import type { ParkPicture } from '../../render/parkPicture';
import { byLamps, flashed } from '../../render/parkTrain';
import type { ParkThing } from '../../sim/park/plan';
import { People, type Known, type Sitter } from '../crew';
import { square, type Eyes } from '../eyes';
import { guest } from '../guests';
import type { Hands } from '../hands';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat, Stage } from '../ridden';
import { GLOW, waveWith } from '../sit';
import { Bed, pullsWith } from './bed';
import { DOORS, FLAP, FRIGHT, HAUNT, HOME, homeFrom, inside, MOUTH, outside, ringAt, speedAt, wayAt, type Spot } from './bedway'; // prettier-ignore
import { bedOf, BEDS, BOO, GONE, Ghosts, guestPulls, PLAY, SEATS, TO_A_BED, type Boo } from './ghosts'; // prettier-ignore
import { clamp, during, frightAt, haze, House, SELFIE, SIGHTS, smooth } from './house';
import { Machine, Toy, ToyPaint } from './machine';
import { SEATS as PLACES } from './quilt';
import { Watched, type Rider } from './replay';

/**
 * The haunted house, gone through (docs/plans/theme-park.md, "The haunted house"): in a bed that walks, four to a bed, with
 * a ghost in a box over them that whoever pulls a cord has drop out before somebody else's nose. The bed is the one that
 * walks round the house on the map all day (`BED_RING`); the inside is a place of its own (`Stage`), a good deal larger, and
 * only the player who is in it has it made.
 */

/** The second bed goes so far behind the first (m), and comes by so much later (s). */
const LAG = 3.7;
const LATER = 2.8;
/** From wherever it is on its way round, the bed runs to where they get on in so long (s). */
export const RUNS = 1.7;
/** So much of a bed is before its middle and behind it (m). */
const HALF = 1.5;
/** So far before the one door and beyond the other a bed is still seen from inside (m). */
const NEAR = 5;
/** From somebody's hips to the soles of their feet, and to their eyes (m). */
const SOLES = 0.74;
const EYE = { x: -0.06, y: 0.66 } as const;
/** How far down they look by themselves (radians), by the shape of the picture. */
const NODS = { wide: -0.12, tall: -0.2 } as const;
/** The carpet that is the house's tongue: how high it is at its tip and at the door (m), and where those are. */
const TONGUE = { tip: -6.4, low: 0.13, high: 0.51 } as const;
/** The step the house stands on. */
const STEP = { x: -5.05, high: 0.4 } as const;
/** It crouches so low to get in under the teeth, and out at the flap (m). */
const CROUCH = 0.36;
/** Their own two hands: in their lap (ahead, up and to the side of their hips; m), and thrown into the air. */
const LAP = [0.62, 0.2, 0.25] as const;
const THROWN = [0.7, 0.92, 0.84] as const;
/** As far round as a neck goes, and as far as the player's own view goes round by itself (radians). */
const NECK = { round: 1.25, up: 0.5 } as const;
const TURNS = { wide: 0.45, tall: 0.75, calm: 0.4 } as const;
/** So far forward somebody leans at most to see past their neighbour (m). */
const LEANS = 0.36;
/** Over the way in, on the edge of the roof: where the names are while they are in there (m, about the house). They keep off
 * the chimney, where there is something to see just then. */
const PORCH = new Vector3(0.6, 7.2, -4.2);
/** So much higher than ever the ghost in the chimney shoots up (its own ups and downs are 1). */
const SHOOTS = 1.6;

const M = new Matrix4();
const N = new Matrix4();
const V = new Vector3();
const A = new Vector3();
const B = new Vector3();
const UP = new Vector3(0, 1, 0);

/** How far round its ring the bed on the map is, by its turn's angle: the way it goes is the other way round (`Turn`). */
const ringOf = (angle: number): number => ((-angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
/** How far along the middle of a bed is (m). */
const sOf = (bed: number, t: number): number => wayAt(t) - bed * LAG;

/** What is behind the place it stands at is on its way there from the flap. */
const homeward = (s: number): number => (s < 0 ? s + HOME : s);
/** How high the floor is out of doors so far along (m). */
function floorAt(p: Spot, s: number): number {
  if (homeward(s) > (MOUTH + FLAP) / 2) return STEP.high * smooth(clamp((p.x - STEP.x + 0.35) / 0.7));
  const u = clamp((p.z - TONGUE.tip) / (DOORS.mouth.z - TONGUE.tip));
  return p.z < TONGUE.tip - 0.3 ? 0 : TONGUE.low * smooth(clamp((p.z - TONGUE.tip + 0.3) / 0.3)) + (TONGUE.high - TONGUE.low) * smooth(u); // prettier-ignore
}

/** The same from inside, where the floor is as high as it is at the doors. */
const floorIn = (s: number): number =>
  s < MOUTH ? floorAt(outside(s), s) - TONGUE.high : s > FLAP ? floorAt(outside(s), s) - STEP.high : 0;

export class HauntedCarrier implements Carrier {
  readonly group = new Group();
  private readonly machine: Machine;
  private readonly paint = new ToyPaint(1);
  private readonly shines = new ToyPaint(1);
  private readonly people = new People();
  readonly beds: (Bed | null)[] = Array.from({ length: BEDS }, () => null);
  private readonly hatch: Toy;
  /** What turns in the city's own model: pupils, the ghost in the chimney, the bats, the bed. */
  private readonly turns: { pupils: number[]; ghost: number; bats: number; bed: number };
  private stood: number[];
  private came = 0;
  /** So far from where it ought to be the first bed still is (m), and was when they sat down; and how fast it comes. */
  private off = 0;
  private from: number | null = null;
  private ran = 0;
  private hurry = 0;
  private was = 0;
  readonly ghosts = new Ghosts();
  private readonly watched = new Watched();
  /** Ghosts let loose since the last picture. */
  news: Boo[] = [];
  /** The inside, once it is the player's own ride; and is it seen from there just now? */
  house: House | null = null;
  within = false;
  /** Their own hand is on the cord; how far they have pulled it (0 to 1). */
  mine = false;
  pull = 0;
  steady = false;
  /** Whoever is to be in the photo of that moment, sitting in that seat; nobody, all the other time. */
  posing: { me: Person; seat: number } | null = null;
  /** Where everybody's eyes in the house look who looks at somebody. */
  readonly eye = new Vector3();
  /** How long their own eyes have been in there (s): it takes them a moment to see in the dark. */
  private sees = 1;

  /** The city's own bed and flap. */
  private readonly own: number[];

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
  ) {
    const model = picture.models.get(t)!;
    const turns = model.turns!;
    this.machine = new Machine(model, picture.plain);
    const free = turns.flatMap((q, i) => (q.on ? [] : [i]));
    // (A thing that bobs turns about a point a long way off.)
    const far = (i: number) => Math.abs(turns[i]!.at[0]) > 100;
    this.turns = {
      pupils: free.filter((i) => turns[i]!.swing && turns[i]!.axis[1]),
      ghost: free.find(far)!,
      bats: free.find((i) => !turns[i]!.swing && turns[i]!.at[0] > 0)!,
      bed: free.find((i) => !turns[i]!.swing && turns[i]!.at[0] < 0)!,
    };
    // The bed with its legs, and the cat flap: drawn here as somebody sees them who is in it.
    const flap = free.find((i) => turns[i]!.swing && turns[i]!.axis[2] && !far(i));
    this.own = turns.flatMap((q, i) =>
      [this.turns.bed, flap].includes(i) || q.on === this.turns.bed + 1 ? [i] : [],
    );
    this.stood = [...picture.angles(t.id)];
    this.beds[0] = new Bed(this.group, this.paint, this.shines);
    // The cat flap in the side of the house, where they come out.
    this.hatch = new Toy(flapShape, this.paint, true);
    this.group.add(this.hatch.group, this.machine.group, this.people.group);
    this.machine.group.name = 'machine';
    this.people.group.name = 'people';
  }

  /** (In the house nobody floats in by balloons.) */
  get open(): boolean {
    return !this.hides(0);
  }
  /** Is this bed in the house, all of it? */
  private hides(bed: number): boolean {
    const s = this.along(bed, this.was);
    return s > MOUTH + HALF && s < FLAP - HALF;
  }
  /** How far along a bed is: the first has to come from wherever it was on its way round first. */
  private along(bed: number, t: number): number {
    return sOf(bed, t) + (bed ? 0 : this.off);
  }
  /** Is there anything of it on show here: in the house, or out of doors? */
  private shown(bed: number): boolean {
    const s = this.along(bed, this.was);
    // (From in there one sees them come up to the mouth, and go off from the flap.)
    return this.within ? s > MOUTH - NEAR && s < FLAP + NEAR : !this.hides(bed);
  }

  show(a: Aboard): void {
    const { all, dt, time, mine = -1 } = a;
    const { ghosts, within } = this;
    // (Their photo is of that very moment, however late a page is that was put away meanwhile.)
    let { t } = a;
    this.came = Math.min(1, this.came + dt / 2.2);
    if (t < this.was - 0.5) {
      ghosts.again();
      this.watched.again();
    }
    this.was = t;
    if (dt) this.news = [];
    const quiet = this.steady && mine >= 0;
    this.comes(t, dt, quiet);

    // Who is there: players, and the park's own guests on what is free of a bed that has any.
    const seats = new Set(all.map((o) => o.seat % SEATS));
    if (mine >= 0) seats.add(mine % SEATS);
    const alone = seats.size < 2;
    const held = this.watched.riders(a, SEATS, this.mine);
    const sits: Sitter[] = [...all];
    const beds = [...new Set([0, ...[...seats].map(bedOf)])];
    for (const bed of beds)
      for (let k = 0; k < TO_A_BED; k++) {
        const seat = bed * TO_A_BED + k;
        if (seats.has(seat)) continue;
        const moves = guestPulls(seat);
        if (alone) held.set(seat, { player: false, moves } satisfies Rider);
        const on = alone && moves.findLast((m) => m.tick <= t * 60)?.out;
        sits.push(guest(this.t.id, seat, !!on));
      }
    ghosts.to(t, held, (b) => this.news.push(b));
    if (this.posing) this.was = t = FRIGHT.photo;

    const lamps = within ? flashed.value * 0.7 : byLamps.value;
    this.paint.shines(lamps);
    this.shines.shines(within ? 0.9 : Math.max(0.35, byLamps.value));
    this.around(t, time);

    const out = ghosts.out(t);
    const pulls = Array.from({ length: SEATS }, () => 0);
    const put = (o: Sitter, m: Known) => {
      const seat = o.seat % SEATS;
      const bed = this.beds[bedOf(seat)];
      m.p.group.visible = !!bed && this.shown(bedOf(seat));
      if (!bed || !m.p.group.visible) return;
      this.sits(m.p, seat, { t, time, up: m.up, wave: m.wave, id: o.id });
    };
    // (The cords go with the hands that have them: as they were the last time.)
    for (const o of sits) pulls[o.seat % SEATS] = this.hand.get(o.id) ?? 0;
    if (mine >= 0) pulls[mine % SEATS] = this.pull;
    this.hand.clear();
    for (let i = 0; i < BEDS; i++) {
      if (!beds.includes(i)) {
        this.beds[i]?.shows(false);
        continue;
      }
      const bed = (this.beds[i] ??= new Bed(this.group, this.paint, this.shines));
      const shown = this.shown(i);
      bed.shows(shown);
      if (!shown) continue;
      const s = this.along(i, t);
      const at = within ? inside(s) : outside(s);
      const [fore, aft] = [1.1, -1.1].map((d) => (within ? floorIn(s + d) : floorAt(outside(s + d), s + d))) as [number, number]; // prettier-ignore
      const places = Array.from({ length: TO_A_BED }, (_, k) => i * TO_A_BED + k);
      const ghost = out && bedOf(out.boo.at) === i ? { place: out.boo.at % TO_A_BED, ago: out.ago, kind: out.boo.kind } : null; // prettier-ignore
      bed.place({
        ...{ at, s, v: Math.max(speedAt(t), i ? 0 : this.hurry), time, boo: ghost, wound: ghosts.wound(t) },
        up: (fore + aft) / 2,
        climbs: Math.atan2(fore - aft, 2.2),
        ducks: CROUCH * Math.max(during(s, MOUTH - 2.1, MOUTH - 0.9, MOUTH + 1.4, MOUTH + 2.6), during(homeward(s), FLAP - 2, FLAP - 1, FLAP + 1.5, FLAP + 2.8)), // prettier-ignore
        // (Nobody sleeps while they run.)
        sleeps:
          t < 1.5
            ? (1 - smooth(clamp((t - 0.5) / 0.9))) * (1 - smooth(clamp(Math.abs(s) / 0.6)))
            : smooth(clamp((t - HAUNT.seconds + 1.8) / 1.4)),
        taken: places.map(() => true),
        pulls: places.map((q) => pulls[q]!),
        stirs: during(t, 8.5, 9.5, 38, 40) + 0.35,
        calm: quiet,
      });
    }
    // (The city's own bed stays until all of this one is made.)
    for (const i of this.own) this.machine.shows(i, !this.hatch.here);
    if (this.posing) this.sits(this.posing.me, this.posing.seat, { t, time, up: 0, wave: 0, id: 0 });
    this.people.show(sits, dt, put, !this.hides(0) && !within && t > 0.8);

    const { house } = this;
    if (house) {
      if (within) {
        this.sees = dt ? Math.min(1, this.sees + dt / 0.9) : this.sees;
        const own = this.beds[bedOf(Math.max(0, mine))] ?? this.beds[0]!;
        house.bedLamp.position.set(0, 1.95, 0).applyMatrix4(own.body);
        house.frame(t, sOf(bedOf(Math.max(0, mine)), t), time, this.posing ? 1 : smooth(this.sees), this.eye, quiet, !!this.posing); // prettier-ignore
      } else this.sees = 0;
    }
  }
  private readonly hand = new Map<number, number>();

  /** The bed on the map, wherever it is just then, runs to its place for whoever sits down. */
  private comes(t: number, dt: number, quiet: boolean): void {
    // (One that is on its way with others is where it is; and nobody runs who asked for less of that.)
    this.from ??= t > 1.4 || quiet ? 0 : homeFrom(ringOf(this.stood[this.turns.bed] ?? 0));
    const was = this.off;
    this.ran = Math.min(1, this.ran + dt / RUNS);
    this.off = this.from * (1 - smooth(this.ran));
    if (dt) this.hurry = Math.min(3, Math.abs(this.off - was) / dt);
  }

  /** What is to be seen of it from the street: it watches them come, and its own ghost has a laugh with every other one. */
  private around(t: number, time: number): void {
    const { within, machine, ghosts, turns } = this;
    machine.group.visible = this.hatch.group.visible = !within;
    const all = machine.model.turns!;
    const angles = all.map((_, i) => this.stood[i] ?? 0);
    const come = smooth(this.came);
    const s = homeward(this.along(0, t));
    const p = outside(s);
    for (const i of turns.pupils) {
      const [x, , z] = all[i]!.at;
      const looks = Math.max(-1, Math.min(1, Math.atan2(-(p.x - x), -(p.z - z)) / 1.1));
      angles[i] = all[i]!.swing! * (this.hides(0) ? 0.9 * Math.sin(time * 1.1) : looks) * come + (1 - come) * angles[i]!; // prettier-ignore
    }
    // Up it shoots with every boo in there; and right out of its pot at the big one.
    const out = ghosts.out(t);
    const boo = out ? during(out.ago, BOO.falls, BOO.falls + 0.2, BOO.falls + 0.7, GONE) : 0;
    const big = during(t, FRIGHT.up, FRIGHT.up + 0.25, FRIGHT.up + 2, FRIGHT.up + 3);
    const { swing = 0 } = all[turns.ghost]!;
    // (It goes up as the angle goes down: `Model.bob`.)
    angles[turns.ghost] = swing * (Math.sin(time * 1.9) * (1 - 0.7 * Math.max(boo, big)) - SHOOTS * Math.max(boo, big * 1.5)); // prettier-ignore
    angles[turns.bats] = (this.stood[turns.bats] ?? 0) + time * 1.1;
    all.forEach((q, i) => q.on && q.swing && (angles[i] = q.swing * Math.sin(time * 5 + i * 2)));
    // (From where they leave it, it walks on round the house by itself.)
    angles[turns.bed] = -ringAt(s);
    if (!within) machine.set(angles);
    this.picture.carry(this.t.id, this, angles);

    const flies = during(s, FLAP - 1.9, FLAP - 1.1, FLAP + 1.4, FLAP + 2.2);
    const swings = 0.16 * Math.sin(t * 5) * during(s, FLAP + 1.9, FLAP + 2.4, FLAP + 6, FLAP + 10);
    M.makeTranslation(BED_FLAP.x - HATCH.x, BED_FLAP.y + 0.05, BED_FLAP.z - HATCH.z);
    N.makeRotationZ(-1.5 * flies + swings).setPosition(HATCH.x - 0.04, HATCH.high, HATCH.z);
    this.hatch.at(N.premultiply(M));
  }

  /** Somebody in their seat: how they hold the cord, throw up their arms, and what they look at. */
  sits(p: Person, seat: number, o: { t: number; time: number; up: number; wave: number; id: number }): void {
    const { t, time } = o;
    const bed = this.beds[bedOf(seat)]!;
    const place = seat % TO_A_BED;
    const out = this.ghosts.out(t);
    const got = out?.boo.at === seat ? during(out.ago, BOO.falls, BOO.falls + 0.12, BOO.falls + 0.9, BOO.falls + 1.5) : 0; // prettier-ignore
    const aghast = Math.max(got, this.posing ? 1 : this.within ? frightAt(t) : 0);
    const laughs = out && out.boo.by === seat ? during(out.ago, 0.5, 0.7, 1.4, 2) : 0;
    for (const [n, leg] of (['legL', 'legR'] as const).entries()) p.joint(leg, 1.42, 0, n ? -0.05 : 0.05);
    const side = pullsWith(place);
    const pulls = clamp(o.up) * (1 - aghast);
    this.hand.set(o.id, clamp((pulls - 0.45) / 0.55));
    for (const [arm, s] of [
      ['armL', 1],
      ['armR', -1],
    ] as const) {
      const cord = s === side ? pulls : 0;
      const shakes = Math.sin(time * 15 + seat * 2 + s) * 0.13 * aghast;
      // (On the quilt; up at the cord; or both of them right up.)
      const swing = 0.92 + (2.15 - 0.35 * clamp((cord - 0.45) / 0.55) - 0.92) * smooth(clamp(cord * 2));
      const wide = s * (0.05 + 0.12 * cord);
      // (Towards whoever sits beside them an arm goes straight up: it was before their eyes.)
      const apart = s * (s === side ? 0.36 : 0.1);
      p.joint(arm, swing + (2.8 - swing) * aghast + shakes, wide + (apart - wide) * aghast);
    }
    if (o.wave && !aghast) waveWith(p, side > 0 ? -1 : 1, o.wave);
    const [round, high] = this.looks(seat, t);
    const about = Math.sin(time * 0.43 + o.id * 2.3) + 0.6 * Math.sin(time * 0.9 + o.id);
    p.joint('head', high * 0.9 + 0.12 * got + 0.1 * laughs * Math.sin(time * 12), 0, -round + about * 0.14 * (1 - aghast)); // prettier-ignore
    p.lean(-0.1 - 0.16 * aghast + 0.2 * laughs + 0.03 * laughs * Math.sin(time * 12));
    p.glow(this.within ? 0 : byLamps.value * GLOW);
    p.moved({ speed: 1.5, air: false, sit: true, time: time || 1 });
    bed.sits(place, p.group.matrix);
    p.group.matrix.multiply(M.makeTranslation(0, -SOLES, 0));
    p.group.matrixWorldNeedsUpdate = true;
  }

  /**
   * What there is to see just now: how far round it is (radians to the right) and how far up, for somebody who has turned to
   * it as far as they will; and how much it matters (1: as ever).
   */
  private sights(seat: number, t: number): (readonly [number, number, number])[] {
    const bed = this.beds[bedOf(seat)];
    if (!this.within || !bed) return [];
    N.copy(bed.sits(seat % TO_A_BED, N, true)).invert();
    if (this.posing) return [[...this.at(SELFIE.from, 1), 1]];
    const all = SIGHTS.flatMap((q) => {
      const seen = PLACES[seat % TO_A_BED]![0] < 0 ? q.ahead : q.back;
      if (!seen) return [];
      // (The second bed comes by everything a little later.)
      const u = t - (q.much ? 0 : bedOf(seat) * LATER);
      const how = during(u, seen[0] - 0.7, seen[0] + 0.35, seen[1] - 0.35, seen[1] + 0.7);
      return how > 0 ? [{ q, how }] : [];
    });
    // (From one to the next, never as far round as both of them together.)
    const most = Math.max(
      1,
      all.reduce((n, o) => n + o.how, 0),
    );
    return all.map(({ q, how }) => [...this.at(q.at, how / most), q.much ?? 1] as const);
  }
  /** How far round their head is to whatever there is to see (radians to the right), and up: not at all, most of the time. */
  looks(seat: number, t: number): [number, number] {
    const all = this.sights(seat, t);
    return [all.reduce((n, q) => n + q[0], 0), all.reduce((n, q) => n + q[1], 0)];
  }
  /** The same for the player's own view, that goes no further round than `most` for it. */
  view(seat: number, t: number, most: number): [number, number] {
    const all = this.sights(seat, t);
    const far = ([round, , much]: (typeof all)[number]) => most * much * Math.tanh(round / (most * much));
    return [all.reduce((n, q) => n + far(q), 0), all.reduce((n, q) => n + q[1] * Math.min(1, 0.6 * q[2]), 0)];
  }
  private at(spot: readonly [number, number, number], how: number): [number, number] {
    V.set(...spot).applyMatrix4(N);
    const round = Math.atan2(V.z, V.x);
    const up = Math.atan2(V.y - EYE.y, Math.hypot(V.x, V.z));
    // (What is right behind them they leave to the others.)
    const back = 1 - clamp((Math.abs(round) - 2.2) / 0.6);
    const far = (x: number, most: number) => Math.max(-most, Math.min(most, x));
    return [far(round, NECK.round) * how * back, far(up, NECK.up) * how * back];
  }

  over(seat: number, out: Vector3): Vector3 {
    const bed = this.beds[bedOf(seat)];
    if (!bed || !this.shown(bedOf(seat))) return out.copy(PORCH);
    bed.sits(seat % TO_A_BED, M, true);
    return out.set(0, 1.25, 0).applyMatrix4(M);
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    for (const b of this.beds) b?.dispose();
    this.hatch.dispose();
    this.house?.dispose();
    this.people.dispose();
    this.machine.dispose();
    this.paint.dispose();
    this.shines.dispose();
    this.group.removeFromParent();
  }
}

/** What is said on the way, and when (s into the round). */
const SAYS: readonly (readonly [number, string])[] = [
  [3.6, 'Mind your head!'],
  [9.6, 'Whose foot is that?'],
  [19.2, 'Occupied!'],
  [24.7, 'It goes straight through them!'],
  [29.6, 'How do you do?'],
  [37.6, 'Shh! Somebody’s asleep.'],
  [FRIGHT.up + 0.5, 'AAAH! PEOPLE!'],
  [FRIGHT.off - 0.2, 'Run!'],
];
/** What they are told who had a ghost before their nose and don't know whose fault it was. */
const NOBODY = ['Boo! Who pulled that?', 'Boo! Again?', 'Boo! It likes you.'] as const;
const GOT = ['Boo! Right in the face!', 'Boo! Look at them jump!', 'Boo! Do it again!'] as const;

export class HauntedRide implements Ridden {
  readonly name: string;
  readonly seconds = HAUNT.seconds;
  readonly photoAt = FRIGHT.photo;
  readonly shouts = 0;
  readonly does = ['Boo!', 'Let go'] as const;
  readonly icon = 'ghost';
  readonly bare = true;
  readonly beats = true;
  readonly hint = { text: 'Press “Boo!” to pull the cord', till: 15 };
  readonly carrier: HauntedCarrier;
  readonly stage: Stage;
  steady = false;
  private seat = 0;
  private sat: Sat | null = null;
  private line: string | null = null;
  private drop = false;
  /** The picture's width by its height. */
  private wide = 2;
  private waltz = 0;
  /** What they last heard of the round (s): once, at the start of one, the organ begins again. */
  private heard = Infinity;
  private was = 0;
  private tally = { gave: 0, got: 0 };

  constructor(t: ParkThing, picture: ParkPicture) {
    this.name = rideName(t);
    const carrier = (this.carrier = new HauntedCarrier(t, picture));
    const scene = new Scene();
    scene.name = 'haunted';
    scene.fog = haze();
    scene.background = (scene.fog as ReturnType<typeof haze>).color;
    this.stage = {
      scene,
      holds: (at, seat) => {
        const s = sOf(bedOf(seat % SEATS), at);
        const eye = s + PLACES[seat % TO_A_BED]![0] * BED.seat;
        // (Whoever looks at a door from outside it sees the others go through it: the park's own is only painted.)
        const [goes, comes] = eye < s ? [s + HALF - 0.05, eye - 0.1] : [eye + 0.2, s - HALF - 0.05];
        return goes > MOUTH && comes < FLAP;
      },
      within: (yes) => {
        carrier.within = yes;
        if (carrier.house) carrier.house.group.visible = yes;
        if (!yes) return;
        carrier.house ??= new House();
        carrier.house.make();
        carrier.group.add(carrier.house.group);
      },
      ready: (ms) => (carrier.house ??= new House()).make(ms),
    };
  }

  speedAt(t: number): number {
    return speedAt(t);
  }
  private get boos(): number {
    return this.carrier.ghosts.gave(this.seat);
  }
  gauge(): readonly [number, string] {
    const n = this.boos;
    return [n, n === 1 ? 'boo' : 'boos'];
  }
  now(s: Sat): boolean {
    const { ghosts } = this.carrier;
    const t = this.was;
    return !s.handsUp && t > PLAY.from && t < PLAY.to && ghosts.wound(t) >= 1 && ghosts.out(t)?.boo.at !== this.seat; // prettier-ignore
  }

  place(a: Aboard): void {
    const { carrier } = this;
    carrier.posing = null;
    this.seat = (a.mine ?? 0) % SEATS;
    if (a.t < this.was - 0.5) this.was = 0;
    if (a.dt) for (const [at, text] of SAYS) if (this.was < at && a.t >= at) this.line = text;
    carrier.show(a);
    for (const b of carrier.news) {
      this.line = this.says(b, a.all);
      if (b.by === this.seat) this.drop = carrier.mine;
    }
    this.was = a.t;
    if (a.out && a.t > 0.5) {
      this.tally = { gave: carrier.ghosts.gave(this.seat), got: carrier.ghosts.got(this.seat) };
    }
  }
  /** Who did that, and to whom. */
  private says(b: Boo, all: readonly Sitter[]): string {
    const name = (seat: number): string | null => {
      const o = all.find((q) => q.seat % SEATS === seat);
      return o ? (this.sat?.nameOf?.(o.id) ?? 'a friend') : null;
    };
    const [by, at] = [name(b.by), name(b.at)];
    const { ghosts } = this.carrier;
    if (b.by === this.seat) return at ? `Boo! You got ${at}!` : GOT[(ghosts.gave(b.by) - 1) % GOT.length]!;
    if (b.at === this.seat) return by ? `Boo! That was ${by}!` : NOBODY[(ghosts.got(b.at) - 1) % NOBODY.length]!; // prettier-ignore
    return by && at ? `${by} got ${at}!` : 'Boo!';
  }
  tells(): string | null {
    const { line } = this;
    this.line = null;
    return line;
  }
  /** The ghost is out: they let go of the cord. */
  drops(): boolean {
    const { drop } = this;
    this.drop = false;
    return drop;
  }

  /** How much a ghost is before their own nose (0 to 1): from when on they jump, or (0) from when on they look ahead for it. */
  private booed(from = 0): number {
    const out = this.carrier.ghosts.out(this.was);
    return out?.boo.at === this.seat ? during(out.ago, from, from + (from ? 0.15 : 0.65), 1.5, GONE) : 0;
  }

  /** From somebody's hips into the ride's own metres, for the player's own eyes and hands. */
  private own(s: Sat): Matrix4 {
    const quiet = this.steady || s.calm;
    return this.carrier.beds[bedOf(this.seat)]!.sits(this.seat % TO_A_BED, M, quiet);
  }
  eyes(s: Sat, e: Eyes, _dt: number, aspect: number): void {
    const { carrier } = this;
    this.wide = aspect;
    this.sat = s;
    carrier.mine = s.handsUp;
    carrier.steady = this.steady || s.calm;
    const back = carrier.steady
      ? 0
      : 0.1 * Math.max(this.booed(0.3), carrier.within ? frightAt(this.was) : 0);
    carrier.pull = clamp((s.up - 0.45) / 0.55) * (1 - this.booed(0.3));
    this.own(s);
    const leans = this.leans(s, aspect);
    e.at.set(EYE.x - back + leans, EYE.y + back * 0.2, 0).applyMatrix4(M);
    e.look.set(1, 0, 0).transformDirection(M);
    e.up.copy(UP).transformDirection(M);
    square(e);
    carrier.eye.copy(e.at);
  }
  /** On the quilt, on the cord of the box, or thrown into the air. */
  /** To see past whoever sits beside them they lean forward (m), as far as they look round that way. */
  private leans(s: Sat, aspect: number): number {
    const [x, z] = PLACES[this.seat % TO_A_BED]!;
    const [round] = this.glance(s, aspect);
    return LEANS * smooth(clamp((round * Math.sign(x * z)) / 0.42));
  }
  holds(s: Sat, hands: Hands): void {
    const { carrier } = this;
    const place = this.seat % TO_A_BED;
    const side = pullsWith(place);
    const bed = carrier.beds[bedOf(this.seat)]!;
    const yelps = Math.max(this.booed(0.3), carrier.within ? frightAt(this.was) : 0);
    const time = carrier.steady ? 0 : s.clock;
    // (Thrown up to either side of whatever they look at, not in front of it.)
    const g = this.glance(s, this.wide)[0] * yelps;
    const leans = this.leans(s, this.wide);
    const apart = this.wide < 1 ? THROWN[2] * 0.5 : THROWN[2];
    for (const [i, out] of [
      [-1, A],
      [1, B],
    ] as const) {
      out.set(LAP[0], LAP[1], i * LAP[2]);
      if (i === side) {
        bed.bobble(place, carrier.pull, V);
        V.y -= 0.05;
        out.lerp(V, smooth(clamp(s.up * 2.2)) * (1 - yelps));
      }
      // (Out of the bed's own metres into those of somebody who looks round so far.)
      out.x -= EYE.x;
      out.set(out.z * Math.cos(g) - out.x * Math.sin(g), out.y - EYE.y, -(out.x * Math.cos(g) + out.z * Math.sin(g))); // prettier-ignore
      const shakes = 0.03 * Math.sin(time * 15 + i);
      out.lerp(V.set(i * (apart + shakes), THROWN[1] - EYE.y + shakes, -THROWN[0] - leans), yelps);
    }
    this.own(s).multiply(N.makeRotationY(-Math.PI / 2 - g).setPosition(EYE.x, EYE.y, 0));
    hands.hold(M, A, B);
  }
  /** They look at whatever there is to see by themselves, a little way: at a ghost before them first of all. */
  private glance(s: Sat, aspect: number): [number, number] {
    const [round, up] = this.carrier.view(this.seat, this.was, aspect < 1 ? TURNS.tall : TURNS.wide);
    const k = (1 - this.booed()) * (this.steady || s.calm ? TURNS.calm : 1);
    return [round * k, up * k];
  }
  turned(s: Sat, aspect: number): number {
    return this.glance(s, aspect)[0];
  }
  nod(s: Sat, aspect: number): number {
    const down = aspect < 1 ? NODS.tall : NODS.wide;
    return down * (1 - 0.6 * this.booed()) + this.glance(s, aspect)[1];
  }
  view(_: Sat, aspect: number): number {
    return aspect > 1 ? 64 : 84;
  }
  towards(seat: number, s: Sat): number {
    if (bedOf(seat % SEATS) !== bedOf(this.seat)) return 0;
    this.carrier.over(seat % SEATS, V).applyMatrix4(this.own(s).invert());
    const right = Math.atan2(V.z, V.x);
    return Math.abs(right) < 0.2 ? 0 : right * 0.7;
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const { carrier } = this;
    if (to < this.heard) this.waltz = 0;
    this.heard = to;
    const [a, b] = [from, to].map((t) => Math.floor(sOf(bedOf(this.seat), t) / 0.72)) as [number, number];
    const v = speedAt(to);
    sounds.air(carrier.within ? 0.1 : 0.3);
    if (b > a && b - a < 4 && to > 1.5) sounds.play('pad', clamp(v / 3));
    // A little organ somewhere in the house, that has seen better days; it stops as they go on tiptoe.
    const goes = to < 37 ? clamp((to - 1) / 3) * clamp((37 - to) / 3) : clamp((to - FRIGHT.off) / 0.3) * clamp((HAUNT.seconds - 1.5 - to) / 1); // prettier-ignore
    const at = this.waltz + Math.min(0.2, Math.max(0, to - from)) * (to > FRIGHT.off ? 1.6 : 0.86);
    if (goes > 0.05) sounds.tune(this.waltz || -1e-3, at, 0.8 * goes, to > FRIGHT.off ? 1 : 0.84, true);
    this.waltz = at;
    const did = (t: number) => from < t && to >= t;
    for (const b of carrier.news) {
      sounds.play('boo', bedOf(b.at) === bedOf(this.seat) ? 1 : 0.35);
      sounds.play('gasp', b.at === this.seat ? 0.2 : 0);
    }
    if (did(0.7)) sounds.play('creak', 1);
    for (const t of [11.4, 12.4, 13.4]) if (did(t)) sounds.play('cuckoo', 1);
    for (const t of [16, 16.8, 17.6]) if (did(t)) sounds.play('teeth', 0.7);
    for (const t of [24.2, 25.7, 27.2]) if (did(t)) sounds.play('slurp', 0.8);
    for (const t of [34.4, 37.2, 39.8]) if (did(t)) sounds.play('snore', t > 37 ? 1 : 0.6);
    if (did(FRIGHT.up)) {
      sounds.play('boing', 0.8);
      sounds.play('yell', 1);
      sounds.play('cheer', s.mates.length ? 0.8 : 0.5);
    }
    if (did(FLAP_AT)) sounds.play('miaow', 1);
    if (did(HAUNT.seconds - 1.4)) sounds.play('creak', 1);
  }

  pose(me: Person): void {
    // (They sit down in it as soon as the bed is there: `HauntedCarrier.show`.)
    this.carrier.posing = { me, seat: this.seat };
  }
  photographer(_: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    cam.position.set(...SELFIE.from);
    look
      .set(...SELFIE.to)
      .sub(cam.position)
      .normalize();
    // (At arm's length nobody holds it straight.)
    up.set(0.1, 1, 0).normalize();
    return SELFIE.fov;
  }
  caption(): string {
    return `${this.gauge().join(' ')} · photo by the monster`;
  }
  words(): { fact: string; said: string } {
    const { gave, got } = this.tally;
    const count = (n: number) => `${n} ${n === 1 ? 'boo' : 'boos'}`;
    const said =
      gave > got + 1
        ? 'The ghost wants you to work here.'
        : got > gave + 1
          ? 'They’ll be sorry next time!'
          : gave
            ? 'The monster says sorry. You scared it!'
            : 'Pull a cord next time. The ghost is bored!';
    return { fact: `${count(gave)} given, ${got} got`, said };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}
/** When they come out at the flap (s). */
const FLAP_AT = 47.6;
