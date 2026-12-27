import { Group, Matrix4, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import { CUP, SEAT, WHEEL } from '../../models/park/teacup';
import type { Coloured } from '../../models/park/train';
import type { Role } from '../../models/roles';
import type { ParkPicture } from '../../render/parkPicture';
import { byLamps } from '../../render/parkTrain';
import type { ParkThing } from '../../sim/park/plan';
import { People, type Known, type Sitter } from '../crew';
import { square, type Eyes } from '../eyes';
import { guest } from '../guests';
import type { Hands } from '../hands';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat } from '../ridden';
import { GLOW, waveWith } from '../sit';
import { clamp, Cup, Foam, has, HATS, hatAt, overAt, Pot, smooth, TAU, wrap } from './cup';
import { Machine, ToyPaint } from './machine';
import { Watched } from './replay';
import {
  bubblesOver,
  CUPS,
  cupOf,
  OVER,
  settles,
  SETTLES,
  SPIN,
  Stir,
  surpriseOf,
  TEA,
  together,
  TO_A_CUP,
} from './stir';

/**
 * The teacups, sat in (docs/plans/theme-park.md, "The teacups"): four round a doughnut on a straw, which is the wheel. All
 * who hold it turn the cup together, until its tea bubbles over.
 */

/** The city's cups that players have, in the order they fill, as `park_teacups` counts them: those beside the pot's nose. */
const TAKEN: readonly (readonly [number, Role])[] = [
  [5, 'awning'],
  [4, 'door'],
  [0, 'door'],
];
/** Where in a cup each of its places is (quarters of the way round): the second one faces the first. */
const QUARTERS = [0, 2, 1, 3] as const;
/** So many places have one of the park's own guests in a cup without players. */
const GUESTS = 2;
/** Seconds in which it comes to a stop for whoever gets on; as it went round by itself in the city (radians a second). */
const COMES = 2.4;
const WENT = { floor: 0.23, cups: [-1.05, 1.36] } as const;

/**
 * From somebody's hips to the soles of their feet, and to their eyes (m: up, and before them). A player sees it from a
 * little further back than that, or the two beside them would be larger than the cup; and from higher up, while those two
 * sit so much lower for them alone (`LOWER`), or the brims of their hats would hide the teapot.
 */
const SOLES = 0.74;
const EYE = { x: -0.1, y: SEAT.y + 0.98 } as const;
const LOWER = 0.15;
/** From the top of a bare head down to the chin, and the chin before the neck (m). */
const CHIN = { up: 1.06, out: 0.17 } as const;
/** How far down they look by themselves (radians), by the shape of the picture. */
const NODS = { wide: -0.25, tall: -0.36 } as const;
/** Their own two hands: on the wheel so far round it from the middle, off it (x, y, z), and in the air. */
const GRIP = { round: 0.72, stroke: 0.42, lift: 0.07 } as const;
const REST = [0.34, 1.14, 0.3] as const;
const THROWN = [0.76, EYE.y + 0.22, 0.7] as const;
/** For a steady view the pot stays so far to the side of whoever sits opposite (radians): both its eyes are in the gap. */
const ASIDE = 0.56;
/** The photographer hangs over the cup, across from the player: so far out and up (m), and looks at this height. */
const PHOTO = { out: 1.95, y: 3.45, look: 1.44, to: 0.05, fov: 49 } as const;
/** The pot's spout is in the way there (radians to either side). */
const SPOUT = 0.75;
const CRANES = 1.4;
/** They lean so much further forward to have their hands on the wheel (radians). */
const REACH = 0.24;

const M = new Matrix4();
const V = new Vector3();
const A = new Vector3();
const B = new Vector3();
const UP = new Vector3(0, 1, 0);

interface Pose {
  /** On the wheel, and thrown into the air (0 to 1 each). */
  on: number;
  time: number;
  wave?: number;
  /** How far round their head is (radians to the left), and up. */
  look: number;
  nod: number;
  /** So much lower than their seat (m). */
  low?: number;
}

export class TeacupsCarrier implements Carrier {
  readonly group = new Group();
  readonly open = true;
  private readonly machine: Machine;
  private readonly paint = new ToyPaint();
  private readonly people = new People();
  private readonly cups: Cup[];
  private readonly foam: Foam;
  private readonly pot: Pot;
  /** The floor's own turn, the cups' (as the city counts them), and how far round everything stood as they came. */
  private readonly floor: number;
  private readonly turns: number[];
  private readonly stood: number[];
  private came = 0;
  private was = 0;
  private begun = false;
  readonly stir = new Stir();
  private readonly watched = new Watched();
  private readonly deck = new Matrix4();
  /** How far each cup is from where it would be, for a view that stays steady (radians); and how steady it is (0 to 1). */
  private readonly off = Array.from({ length: CUPS }, () => 0);
  private steadied = 0;
  private settled = false;
  private spun = Array.from({ length: CUPS }, () => NaN);
  /** Cups that have bubbled over since the last picture. */
  news: number[] = [];
  /** The player's hands are on the wheel; they want a steady view; and everybody looks at the photographer. */
  mine = false;
  steady = false;
  posing = false;
  /** Their own head while the photo is taken: where it ends (m up from their soles). */
  crown = 0;
  /** Their eyes, for what hangs before them; and is the picture an upright one? */
  readonly eye = new Matrix4();
  tall = false;

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
  ) {
    const model = picture.models.get(t)!;
    const turns = model.turns!;
    this.machine = new Machine(model, picture.plain);
    this.floor = turns.findIndex((q) => !q.on);
    const on = turns.flatMap((q, i) => (q.on === this.floor + 1 ? [i] : []));
    // (By where they stand: a sixth of the way round from one to the next.)
    this.turns = Array.from({ length: on.length }, (_, k) => {
      const a = (k * TAU) / on.length;
      const far = (i: number) => Math.hypot(turns[i]!.at[0] + Math.sin(a) * 4.6, turns[i]!.at[2] + Math.cos(a) * 4.6); // prettier-ignore
      return on.reduce((p, q) => (far(q) < far(p) ? q : p));
    });
    this.stood = [...picture.angles(t.id)];
    const shapes = new Map<string, Coloured>();
    this.cups = TAKEN.map(([k, skin]) => {
      const i = this.turns[k]!;
      const [x, , z] = turns[i]!.at;
      return new Cup(this.group, this.paint, skin, x, z, shapes);
    });
    this.foam = new Foam(this.group, this.paint);
    this.pot = new Pot(this.group, this.paint, this.cups);
    this.group.add(this.machine.group, this.people.group);
    this.machine.group.name = 'machine';
    this.people.group.name = 'people';
  }

  show(a: Aboard): void {
    const { all, t, dt, time, mine = -1, eyes = false } = a;
    const { stir, foam } = this;
    this.came = Math.min(1, this.came + dt / COMES);
    if (t < this.was - 0.5) {
      stir.again();
      this.watched.again();
    }
    this.was = t;
    if (dt) this.news = [];
    stir.to(t, this.watched.riders(a, CUPS * TO_A_CUP, this.mine), (c) => this.news.push(c));

    const late = COMES * (this.came - this.came ** 2 / 2);
    const turns = this.machine.model.turns!;
    const angles = turns.map((_, i) => this.stood[i] ?? 0);
    angles[this.floor]! += WENT.floor * late + stir.floor;
    this.turns.forEach((i, k) => (angles[i]! += WENT.cups[k % 2]! * late + (k % 2 ? 1 : -1) * stir.idle));
    this.deck.makeRotationY(angles[this.floor]!).setPosition(turns[this.floor]!.at[0], 0, turns[this.floor]!.at[2]); // prettier-ignore

    const own = mine < 0 || !eyes ? -1 : cupOf(mine);
    this.steadied = clamp(this.steadied + (this.steady ? 1 : -1) * (this.begun ? dt / 1.2 : 1));
    this.cups.forEach((c, i) => {
      const k = this.turns[TAKEN[i]![0]]!;
      // (The city's own cup stays until this one is made.)
      this.machine.shows(k, !c.here);
      // (All of the players' cups the same way round, whatever the city's do.)
      const went = WENT.cups[TAKEN[i]![0] % 2]! * late + stir.idle + stir.round(i);
      const turned = (this.stood[k] ?? 0) + went;
      if (i === own) this.steadies(i, turned, went, mine % TO_A_CUP, dt);
      this.spun[i] = went;
      angles[k] = turned + (i === own ? this.off[i]! : 0);
      const { ago } = stir.cup(i);
      c.place(this.deck, angles[k]!, stir.round(i), stir.bubbles(i));
      if (i === 0) foam.begin();
      foam.cup(c.at, stir.bubbles(i), ago, stir.round(i), time);
      const eyesAt = i === own ? (QUARTERS[mine % TO_A_CUP]! * TAU) / 4 : null;
      if (has(this.threw(i), 'ducks')) foam.flock(c.at, i, ago, stir.round(i), time, eyesAt);
      foam.floats(c.at, i, ago);
    });
    this.machine.set(angles);
    this.picture.carry(this.t.id, this, angles);
    const looks = this.cups.map(({ x, z }, i) => ({ x, z, full: stir.bubbles(i), ago: stir.cup(i).ago }));
    this.pot.frame(this.deck, looks, dt, time);
    this.begun = true;

    const put = (o: Sitter, m: Known) => {
      const [i, k] = [cupOf(o.seat), o.seat % TO_A_CUP];
      const about = Math.sin(time * 0.43 + o.id * 2.3) + 0.6 * Math.sin(time * 0.9 + o.id);
      const [look, nod] = this.posing ? this.cheese(i, k) : [about * 0.28 * (1 - 0.7 * m.up), 0];
      const beside = i === own && !this.posing && QUARTERS[k]! % 2 !== QUARTERS[mine % TO_A_CUP]! % 2;
      const low = beside ? LOWER : 0;
      const leans = this.sits(m.p, i, k, { on: m.up, time, wave: m.wave, look, nod, low });
      if (!m.way) this.wears(i, k, { crown: m.p.crown, leans, look, low, seat: o.seat, time });
    };
    this.people.show(this.with(all, mine), dt, put, t > 0.8);
    if (mine >= 0 && this.posing) {
      const [i, k] = [cupOf(mine), mine % TO_A_CUP];
      this.wears(i, k, {
        crown: this.crown,
        leans: 0.02,
        look: this.cheese(i, k)[0],
        low: 0,
        seat: mine,
        time,
      });
    } else if (own >= 0) {
      const [{ ago }, came] = [stir.cup(own), this.threw(own)];
      if (has(came, 'hats')) foam.fringe(this.eye, ago, this.tall);
      if (has(came, 'beards')) foam.fringe(this.eye, ago, this.tall, true);
      if (has(came, 'ducks')) foam.peek(this.eye, ago, this.tall, time);
    }
    foam.end();
  }

  /** The players, and the park's own guests on what is free: they lend a hand where a player has begun. */
  private with(all: readonly Sitter[], mine: number): Sitter[] {
    const taken = new Set(all.map((o) => o.seat % (CUPS * TO_A_CUP)));
    if (mine >= 0) taken.add(mine % (CUPS * TO_A_CUP));
    const out = [...all];
    for (let i = 0; i < CUPS; i++) {
      const places = Array.from({ length: TO_A_CUP }, (_, k) => i * TO_A_CUP + k);
      const played = places.some((s) => taken.has(s));
      const { hands } = this.stir.cup(i);
      for (const s of played ? places : places.slice(0, GUESTS))
        if (!taken.has(s)) out.push(guest(this.t.id, s, hands > 0));
    }
    return out;
  }

  /** For whoever wants it the cup stays where it is, the pot before them: what turns is the wheel, and the tea. */
  private steadies(i: number, turned: number, went: number, place: number, dt: number): void {
    const { x, z } = this.cups[i]!;
    const a = (QUARTERS[place]! * TAU) / 4;
    const to = a - Math.atan2(z, x) + (z > 0 ? -ASIDE : ASIDE);
    const left = wrap(to - turned - this.off[i]!);
    // (As they get on it is so at once: they aren't in it yet to see it.)
    if (this.steady && !this.settled && this.came < 0.15) {
      this.off[i]! += left;
      this.steadied = 1;
      this.settled = true;
    }
    if (!this.begun || !dt) return;
    const k = smooth(this.steadied);
    const was = Number.isNaN(this.spun[i]!) ? went : this.spun[i]!;
    this.off[i]! -= (went - was) * k;
    const most = 0.5 * dt;
    this.off[i]! += k * Math.max(-most, Math.min(most, left * (1 - Math.exp(-dt * 1.2))));
  }

  cup(i: number): Cup {
    return this.cups[i]!;
  }
  /** The middle of the cup before them, `x` further on, `z` to their right: somebody's own metres there. */
  frame(i: number, place: number, out: Matrix4): Matrix4 {
    const a = (QUARTERS[place]! * TAU) / 4;
    out.makeRotationY(Math.PI - a).setPosition(Math.cos(a) * SEAT.out, 0, Math.sin(a) * SEAT.out);
    return out.premultiply(this.cups[i]!.at);
  }
  /** How far round the wheel a hand is (radians, to their right from where it is nearest them), and is it lifted? */
  grip(i: number, side: 1 | -1): { round: number; lift: number } {
    const turns = this.cups[i]!.wheel / (GRIP.stroke * 2) / 1.4 + (side > 0 ? 0 : 0.5);
    const u = turns - Math.floor(turns);
    // (Along with it, and back over it.)
    const [k, lift] = u < 0.7 ? [1 - (2 * u) / 0.7, 0] : [-1 + (2 * (u - 0.7)) / 0.3, Math.sin(((u - 0.7) / 0.3) * Math.PI)]; // prettier-ignore
    return { round: side * GRIP.round + k * GRIP.stroke, lift };
  }

  /** What this cup threw up the last time it bubbled over. */
  private threw(i: number) {
    return surpriseOf(this.stir.cup(i).times);
  }

  /** What has landed on somebody who leans forward by so much (radians) and ends that far up (`crown`, m from their soles). */
  private wears(
    i: number,
    place: number,
    o: { crown: number; leans: number; look: number; low: number; seat: number; time: number },
  ): void {
    const { ago } = this.stir.cup(i);
    const how = hatAt(ago);
    if (how <= 0) return;
    const { foam } = this;
    const came = this.threw(i);
    const [s, c] = [Math.sin(o.leans), Math.cos(o.leans)];
    const y = SEAT.y - o.low;
    const over = o.crown - SOLES;
    this.frame(i, place, HEAD);
    if (has(came, 'hats')) foam.hat(HEAD, s * over + 0.03, y + c * over - 0.05, how, o.seat);
    // (On top of the hat, where there is one.)
    const top = over + (came === 'all' ? 0.36 : 0);
    if (has(came, 'ducks')) foam.perch(HEAD, s * top + 0.02, y + c * top - 0.02, ago, o.seat, o.time);
    if (!has(came, 'beards')) return;
    const chin = CHIN.up - SOLES;
    foam.beard(HEAD, s * chin + CHIN.out * c, y + c * chin - CHIN.out * s, o.look, how, o.seat);
  }

  /** How far somebody turns their head to the photographer (radians to the left, and up), as far as a neck goes. */
  cheese(i: number, place: number): [number, number] {
    V.copy(this.lens).applyMatrix4(this.frame(i, place, M).invert());
    const round = Math.max(-CRANES, Math.min(CRANES, -Math.atan2(V.z, V.x)));
    return [round, Math.min(0.75, Math.atan2(V.y - EYE.y, Math.hypot(V.x, V.z)))];
  }
  private readonly lens = new Vector3();
  /** Where the photographer is for whoever has this seat; and (`sees`) the spot they look at. */
  photographer(seat: number, at: Vector3, sees: Vector3): void {
    const c = this.cups[cupOf(seat)]!;
    const a = (QUARTERS[seat % TO_A_CUP]! * TAU) / 4;
    // Across from them and between the two who sit there, who only look over a shoulder then; where the pot's nose leaves room.
    const nose = Math.atan2(-c.z, 3.31 - c.x);
    const turned = Math.atan2(-c.at.elements[2], c.at.elements[0]) - Math.atan2(-this.deck.elements[2]!, this.deck.elements[0]!); // prettier-ignore
    let best = Math.PI;
    for (const by of [0.78, -0.78, 0.5, -0.5, 1.1, -1.1]) {
      best = a + Math.PI + by;
      if (Math.abs(wrap(best - turned - nose)) > SPOUT) break;
    }
    at.set(Math.cos(best) * PHOTO.out, PHOTO.y, Math.sin(best) * PHOTO.out).applyMatrix4(c.at);
    sees.set(Math.cos(a) * PHOTO.to, PHOTO.look, Math.sin(a) * PHOTO.to).applyMatrix4(c.at);
    this.lens.copy(at);
  }

  /** How far forward they lean comes back (radians). */
  sits(p: Person, i: number, place: number, to: Pose): number {
    const { on, time } = to;
    const c = this.stir.cup(i);
    const over = overAt(c.ago);
    const spins = clamp(c.spin / SPIN.most);
    const dizzy = settles(c) ? Math.sin(((c.ago - OVER) / SETTLES) * Math.PI) : 0;
    for (const [n, leg] of (['legL', 'legR'] as const).entries())
      p.joint(leg, 0.98 + 0.1 * Math.sin(time * 2.3 + place * 2 + n * 3) * (1 - over), 0, n ? -0.1 : 0.1);
    for (const [arm, side] of [
      ['armL', 1],
      ['armR', -1],
    ] as const) {
      const { round, lift } = this.grip(i, side);
      const wheel = clamp(on) * (1 - over);
      const wave = Math.sin(time * 11 + place * 2 + side) * 0.22 * over;
      // (Hands on their knees, or reached out to the wheel; or right up.)
      const swing = 0.78 + (1.34 + 0.22 * lift - 0.78) * wheel;
      const out = side * (0.06 - 0.06 * wheel);
      const turn = side * 0.05 + (side * 0.32 - round * 0.72 - side * 0.05) * wheel;
      p.joint(arm, swing + (2.85 - swing) * over + wave, out + (side * 0.32 - out) * over, turn * (1 - over));
    }
    if (to.wave && !over) waveWith(p, -1, to.wave);
    const roll = time * 5 + place;
    p.joint(
      'head',
      to.nod + (this.posing ? 0 : 0.3 * over + 0.16 * dizzy * Math.cos(roll)),
      this.posing ? 0 : 0.26 * dizzy * Math.sin(roll),
      to.look * (1 - 0.6 * over),
    );
    const leans = this.posing ? 0.02 : 0.1 + REACH * clamp(on) * (1 - over) - 0.16 * over * spins;
    p.lean(leans);
    p.glow(byLamps.value * GLOW);
    p.moved({ speed: 1 + spins * 3, air: false, sit: true, time: time || 1 });
    this.frame(i, place, p.group.matrix);
    p.group.matrix.multiply(M.makeTranslation(0, SEAT.y - SOLES - (to.low ?? 0), 0));
    p.group.matrixWorldNeedsUpdate = true;
    return leans;
  }

  over(seat: number, out: Vector3): Vector3 {
    this.frame(cupOf(seat), seat % TO_A_CUP, M);
    return out.set(0, SEAT.y + 1.4, 0).applyMatrix4(M);
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    for (const c of this.cups) c.dispose();
    this.foam.dispose();
    this.pot.dispose();
    this.people.dispose();
    this.machine.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}
const HEAD = new Matrix4();

/** From when on the button jumps for whoever hasn't touched it (s). */
const NUDGES = 8;
/** What is said when it bubbles over, time after time. */
const SAYS = [
  'It bubbles over! Foam hats for all!',
  'Again! Now it’s beards!',
  'Ducks! Who put ducks in the tea?',
  'Hats, beards AND ducks! You did it!',
  'The teapot can’t believe it.',
] as const;

export class TeacupsRide implements Ridden {
  readonly name: string;
  readonly seconds = TEA.seconds;
  readonly shouts = 0;
  readonly does = ['Spin!', 'Let go'] as const;
  readonly icon = 'wheel';
  readonly bare = true;
  readonly beats = true;
  readonly hint = { text: 'Hold “Spin!” More hands, more bubbles!', till: 14 };
  readonly carrier: TeacupsCarrier;
  /** Whoever wants it sits still, and has the world turn slowly (the seat's own screen says so). */
  steady = false;
  private seat = 0;
  private line: string | null = null;
  private drop = false;
  private organ = 0;
  /** What they last heard of the round (s): once, at the start of one, the organ begins again. */
  private heard = Infinity;
  private photo = 0;
  private tally = { turns: 0, times: 0 };
  private said = { sneeze: false, both: false };
  private fizz = 0;

  constructor(t: ParkThing, picture: ParkPicture) {
    this.name = rideName(t);
    this.carrier = new TeacupsCarrier(t, picture);
  }

  /** As it first bubbles over, once everybody has their hat; or late, if it never does. */
  get photoAt(): number {
    return this.photo || TEA.seconds - 12;
  }
  private get cup(): number {
    return cupOf(this.seat);
  }

  speedAt(): number {
    const { stir } = this.carrier;
    return stir.speed(this.cup) * CUP.out + stir.goes * SPIN.floor * 4.6;
  }
  gauge(): readonly [string, string] {
    return [`${Math.round(this.carrier.stir.bubbles(this.cup) * 100)}%`, 'bubbles'];
  }
  /** It has settled: the wheel is there again. */
  now(s: Sat): boolean {
    const { stir } = this.carrier;
    const c = stir.cup(this.cup);
    // (And whoever hasn't found out by then what the button is for: without them it is a quiet cup of tea.)
    return !s.handsUp && !bubblesOver(c) && !settles(c) && stir.goes > 0.5 && (c.times > 0 || this.heard > NUDGES); // prettier-ignore
  }

  place(a: Aboard): void {
    const { carrier } = this;
    carrier.posing = false;
    this.seat = (a.mine ?? 0) % (CUPS * TO_A_CUP);
    if (a.t < 0.5) {
      this.photo = 0;
      this.said = { sneeze: false, both: false };
    }
    carrier.show(a);
    const { stir, news } = carrier;
    const c = stir.cup(this.cup);
    if (news.includes(this.cup)) {
      this.line = SAYS[(c.times - 1) % SAYS.length]!;
      this.drop = carrier.mine;
      if (!this.photo) this.photo = a.t + HATS.lands + 0.55;
    }
    if (a.out && a.t > 0.5) this.tally = { turns: stir.turns(this.cup), times: c.times };
    if (settles(c) && !this.said.sneeze) {
      this.said.sneeze = true;
      this.line = 'Atchoo! The teapot tops you up.';
    }
    if (!this.said.both && together(c) && c.spin > 0.2) {
      this.said.both = true;
      this.line = 'All together now: much faster!';
    }
  }
  tells(): string | null {
    const { line } = this;
    this.line = null;
    return line;
  }
  /** It has thrown their hands off the wheel. */
  drops(): boolean {
    const { drop } = this;
    this.drop = false;
    return drop;
  }

  eyes(s: Sat, e: Eyes, _dt: number, aspect: number): void {
    const { carrier } = this;
    carrier.mine = s.handsUp;
    carrier.steady = this.steady || s.calm;
    carrier.tall = aspect < 1;
    carrier.frame(this.cup, s.seat % TO_A_CUP, M);
    e.at.set(EYE.x, EYE.y, 0).applyMatrix4(M);
    e.look.set(1, 0, 0).transformDirection(M);
    e.up.copy(UP);
    square(e);
    // (As they look, for the foam before their eyes: out of its metres into theirs, a little down.)
    carrier.eye
      .makeRotationY(-Math.PI / 2)
      .setPosition(EYE.x, EYE.y, 0)
      .premultiply(M);
    carrier.eye.multiply(TIPS.makeRotationX(this.nod(s, aspect)));
  }
  /** On the wheel, one hand over the other; in their lap; or up in the air. */
  holds(s: Sat, hands: Hands): void {
    const { carrier } = this;
    const over = overAt(carrier.stir.cup(this.cup).ago);
    carrier.frame(this.cup, s.seat % TO_A_CUP, M);
    M.multiply(TIPS.makeRotationY(-Math.PI / 2).setPosition(EYE.x, EYE.y, 0));
    const up = smooth(clamp(s.up)) * (1 - over);
    for (const [side, out] of [
      [-1, A],
      [1, B],
    ] as const) {
      const { round, lift } = carrier.grip(this.cup, side);
      V.set(
        SEAT.out - Math.cos(round) * WHEEL.r,
        WHEEL.y + 0.11 + lift * GRIP.lift,
        Math.sin(round) * WHEEL.r,
      );
      out.set(REST[0], REST[1], side * REST[2]).lerp(V, up);
      const wave = s.calm ? 0 : Math.sin(s.clock * 9 + side) * 0.04;
      V.set(THROWN[0], THROWN[1] + wave, side * (THROWN[2] * (carrier.tall ? 0.5 : 1) + wave));
      out.lerp(V, over);
      out.set(out.z, out.y - EYE.y, EYE.x - out.x);
    }
    hands.hold(M, A, B);
  }
  nod(_: Sat, aspect: number): number {
    return aspect < 1 ? NODS.tall : NODS.wide;
  }
  turned(): number {
    return 0;
  }
  view(_: Sat, aspect: number): number {
    return aspect > 1 ? 64 : 84;
  }
  towards(seat: number, s: Sat): number {
    if (cupOf(seat) !== cupOf(s.seat)) return 0;
    this.carrier.over(seat, V).applyMatrix4(this.carrier.frame(cupOf(s.seat), s.seat % TO_A_CUP, M).invert());
    const right = Math.atan2(V.z, V.x);
    return Math.abs(right) < 0.2 ? 0 : right * 0.7;
  }
  feet(legs: Person, s: Sat): void {
    const time = s.calm ? 0 : s.clock;
    this.carrier.sits(legs, this.cup, s.seat % TO_A_CUP, { on: 0, time, look: 0, nod: 0 });
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const { stir, news } = this.carrier;
    if (to < this.heard) this.organ = this.fizz = 0;
    this.heard = to;
    const c = stir.cup(this.cup);
    const full = stir.bubbles(this.cup);
    sounds.air(clamp(c.spin / SPIN.most) * stir.goes);
    // The organ goes as fast as the cup does, and higher and higher.
    const at = this.organ + Math.min(0.2, Math.max(0, to - from)) * stir.goes * (0.85 + 0.6 * full);
    if (stir.goes) sounds.tune(this.organ || -1e-3, at, 0.9, 0.94 + 0.32 * full);
    this.organ = at;
    // Bubbles: the fuller, the quicker they come.
    this.fizz += Math.min(0.2, Math.max(0, to - from)) * (bubblesOver(c) ? 13 : full * 9);
    if (this.fizz > 1) {
      this.fizz %= 1;
      sounds.play('pop', full);
    }
    for (const i of news) {
      sounds.play('froth', i === this.cup ? 1 : 0.35);
      if (i === this.cup) sounds.play('cheer', s.mates.length ? 0.6 : 0.35);
    }
    const sneezes = OVER + 0.1;
    if (c.ago >= sneezes && c.ago - Math.max(0, to - from) < sneezes) sounds.play('sneeze', 1);
    const stops = TEA.seconds - 3;
    if (from < stops && to >= stops) sounds.play('brakes');
  }

  pose(me: Person, s: Sat, brave: boolean): void {
    const { carrier } = this;
    carrier.posing = true;
    carrier.crown = me.crown;
    const place = this.seat % TO_A_CUP;
    carrier.photographer(this.seat, A, B);
    const [look, nod] = carrier.cheese(this.cup, place);
    carrier.sits(me, this.cup, place, { on: brave ? 1 : 0, time: s.clock || 1, look, nod });
  }
  photographer(_: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    this.carrier.photographer(this.seat, cam.position, look);
    look.sub(cam.position).normalize();
    up.copy(UP);
    return PHOTO.fov;
  }

  caption(): string {
    const { stir } = this.carrier;
    const how = bubblesOver(stir.cup(this.cup)) ? 'and over the rim' : 'and all calm';
    return `${this.gauge().join(' ')} · ${how}`;
  }
  words(brave: number): { fact: string; said: string } {
    const { turns, times } = this.tally;
    const n = Math.round(turns);
    const said =
      times > 4
        ? `It bubbled over ${times} times. What a mess!`
        : times > 1
          ? `And it bubbled over ${times === 2 ? 'twice' : `${times} times`}!`
          : times
            ? 'And foam in your hair.'
            : brave > 1
              ? 'Not enough bubbles, though.'
              : 'A quiet cup of tea.';
    return { fact: `${n} ${n === 1 ? 'turn' : 'turns'} in a teacup`, said };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}
const TIPS = new Matrix4();
