import {
  Color,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  SphereGeometry,
  Vector3,
} from 'three';
import * as bath from '../../models/park/haunted/bath';
import * as bedroom from '../../models/park/haunted/bedroom';
import { DROP, frontShape, sideShape } from '../../models/park/haunted/outside';
import * as hall from '../../models/park/haunted/hall';
import * as tea from '../../models/park/haunted/tea';
import { Crayon, SlowCrayon } from '../../models/park/crayon';
import { duckShape } from '../../models/park/teacup';
import type { Coloured } from '../../models/park/train';
import type { V3 } from '../../models/kit/geometry';
import { byLamps } from '../../render/parkTrain';
import { FRIGHT, HOUSE, ROOMS } from './bedway';
import { Toy, ToyPaint } from './machine';

/**
 * The inside of the haunted house (docs/plans/theme-park.md, "The haunted house"): four rooms, everybody who lives in them,
 * and the light to see them by. Everything there goes by the ride's own time, so friends see the same thing at the same
 * moment. Nothing flashes: lamps come up and go down slowly. It is made a piece at a time (`make`), while they get on.
 */

const M = new Matrix4();
const M2 = new Matrix4();
const V = new Vector3();
const P = new Vector3();
/** How far off the day is that is seen through the doors (m), and its lawn by night. */
const OUTSIDE = 6.5;
const NIGHT_LAWN = new Color('#16323a');
const Q = Math.PI / 2;
export const clamp = (u: number): number => Math.min(1, Math.max(0, u));
export const smooth = (u: number): number => u * u * (3 - 2 * u);
/** Up from `a` to `b`, and down again from `c` to `d` (s; 0 to 1). */
export const during = (t: number, a: number, b: number, c: number, d: number): number =>
  smooth(clamp((t - a) / (b - a))) * smooth(clamp((d - t) / (d - c)));
/** There with a little too much of a spring. */
const springs = (u: number): number => (u <= 0 ? 0 : 1 - Math.exp(-u * 6) * Math.cos(u * 12));

/** The dark between the lamps, and how far one sees in it (m). */
const DARK = new Color('#150d24');
export const haze = (): Fog => new Fog(DARK, 5, 30);

/** Which room is so far along. */
const roomAt = (s: number): number => ROOMS.filter((d) => s >= d).length;

/** The lamp of each room: where, what colour, how bright; and a second one at its other end. */
const LAMPS: readonly { at: V3; also: V3; colour: string; much: number }[] = [
  { at: [-6.2, 3.7, -5.6], also: [-6, 3.4, 0.2], colour: '#ffc98a', much: 9 },
  { at: [-6.6, 3.9, 6.6], also: [-0.2, 3.7, 6.6], colour: '#d9f6ff', much: 10 },
  { at: [6.9, 3.2, 6.1], also: [6.6, 3.4, 0.3], colour: '#ffd79a', much: 9.5 },
  { at: [5.2, 3.6, -5.6], also: bedroom.LAMP, colour: '#9fb4ff', much: 4.5 },
];

/**
 * A thing to look at on the way: where it is, and from when to when (s) it is before those who look ahead, and before those
 * who sit at the front of the bed and look back. `much`: how far the player's own view goes round to it (1: as ever).
 */
export interface Sight {
  what: string;
  at: V3;
  ahead: readonly [number, number] | null;
  back: readonly [number, number] | null;
  much?: number;
}
export const SIGHTS: readonly Sight[] = [
  { what: 'pirate', at: [-3.06, 2.0, -5.2], ahead: [6.6, 7.4], back: null },
  { what: 'judge', at: [-9.94, 2.0, -6.3], ahead: null, back: [8.4, 9.4] },
  { what: 'aunt', at: [-9.94, 2.0, -3.1], ahead: [8.9, 9.7], back: [10.9, 12.1] },
  { what: 'clock', at: [-3.42, 2.3, 0.55], ahead: [10.7, 12.2], back: [12.9, 13.7] },
  { what: 'bather', at: [-7.7, 1.3, 7.3], ahead: [14.2, 15.6], back: [16.5, 18] },
  { what: 'mummy', at: [0.1, 1.35, 8.4], ahead: [17.6, 20.1], back: [20.7, 23.1] },
  { what: 'tea', at: [7.4, 1.25, 7.35], ahead: [23.9, 25.2], back: [26.2, 28.4] },
  { what: 'spider', at: [7.75, 1.9, -0.35], ahead: [28.4, 30.7], back: [31, 32.9] },
  { what: 'sleeper', at: [0, 1.15, -8.4], ahead: [36.6, 40.6], back: [38.6, 40.6] },
  { what: 'monster', at: [0, 2.2, -8.7], ahead: [42, 46.6], back: [42, 46.6], much: 1.6 },
];

/** The picture it takes of itself, and of who is behind it: from the end of its arm; where it sits for that, and turned how. */
export const SELFIE = { from: [-2.2, 2.05, -9.6] as V3, to: [0.28, 1.5, -6.55] as V3, fov: 56, at: [0.85, 0.72, -8.35] as V3, turn: -2.1 } as const; // prettier-ignore

/** How much whoever sleeps there is up (0 to 1); and how much of it is under its blanket again, but for one end. */
export const upAt = (t: number): number => (t < 44.9 ? springs((t - FRIGHT.up) * 1.6) : 0) * (1 - smooth(clamp((t - 44.4) / 0.45))); // prettier-ignore
export const hidesAt = (t: number): number => springs((t - 44.75) * 1.5);
/** How frightened everybody is of everybody else (0 to 1). */
export const frightAt = (t: number): number => during(t, FRIGHT.up + 0.12, FRIGHT.up + 0.4, 45, 46.2);

/** A teacup is at somebody's mouth (0 to 1), by turns; and what is in it comes out below a moment later. */
const sips = (t: number, k: number): number => {
  const u = (((t + k * 1.45) % 4.35) + 4.35) % 4.35;
  return during(u, 0.4, 1.1, 1.9, 2.6);
};
const drips = (t: number, k: number): number => {
  const u = (((t + k * 1.45) % 4.35) + 4.35) % 4.35;
  return during(u, 1.15, 1.45, 2.3, 2.9);
};

export class House {
  readonly group = new Group();
  private readonly paint = new ToyPaint(1);
  private readonly shines = new ToyPaint(1);
  /** What there is still to make: all of it at once was a quarter of a second on a phone. */
  private readonly jobs: (() => void)[] = [];
  private readonly rooms: Toy[] = [];
  private readonly toys = new Map<string, Toy>();
  /** Which room everything is in: from one of them there is only the next to be seen, and the one before. */
  private readonly lives = new Map<Toy, number>();
  private readonly days: Group[] = [];
  /** The house's own outside, about its two doors: by daylight, or by the park's lamps. */
  private readonly fronts: Toy[] = [];
  private readonly walls = new ToyPaint(1);
  private readonly hemi = new HemisphereLight('#a99bd8', '#4a3558', 1.1);
  readonly bedLamp = new PointLight('#ffd9a0', 6, 0, 1.4);
  private readonly lamp = new PointLight('#ffffff', 0, 0, 1.3);
  private readonly also = new PointLight('#ffffff', 0, 0, 1.3);
  /** All the eyes that look at somebody: portraits', and those of the small round ones, that open in the dark. */
  private readonly whites: InstancedMesh;
  private readonly pupils: InstancedMesh;
  private readonly white = new MeshBasicMaterial({ color: '#fffdf4' });
  private readonly black = new MeshBasicMaterial({ color: '#2a2029' });
  private readonly ball = new SphereGeometry(1, 14, 10);
  /** The day outside, through the mouth and under the cat flap. */
  private readonly day = new MeshBasicMaterial({ color: '#cfe9ff', fog: false });
  private readonly lawn = new MeshBasicMaterial({ color: '#7fb86a', fog: false });
  private readonly sheet = new PlaneGeometry(1, 1);
  /** The shade of the bedside lamp, as bright as what is in it. */
  private shade: Toy | null = null;
  private readonly glow = new ToyPaint(1);

  constructor() {
    // (By day and by night it is as dark in there: none of its paint goes by the park's lamps.)
    const { paint, shines, jobs } = this;
    /** Drawn piece by piece, whatever it is, and then made. */
    const slowly = (draw: (c: Crayon) => unknown, made: (c: Coloured) => void) => {
      const c = new SlowCrayon();
      draw(c);
      for (let i = c.left; i > 0; i--) jobs.push(() => c.next());
      jobs.push(...this.inTwo(() => c.done(), made));
    };
    const rooms = [hall.hallShape, bath.bathShape, tea.teaRoomShape, bedroom.bedroomShape];
    const doors = (c: Crayon) => [hall.firstDoor, bath.secondDoor, tea.thirdDoor].forEach((d) => d(c));
    [...rooms, doors].forEach((draw, i) =>
      slowly(draw, (shape) => {
        const toy = (this.rooms[i] = new Toy(shape, paint));
        toy.at(M.identity());
        this.group.add(toy.group);
      }),
    );
    let room = 0;
    const add = (name: string, shape: () => Coloured, by: ToyPaint = paint, round = true) => {
      const lives = room;
      const made = (c: Coloured) => {
        const toy = new Toy(c, by, round);
        toy.group.name = name;
        this.lives.set(toy, lives);
        this.toys.set(name, toy);
        this.group.add(toy.group);
      };
      jobs.push(...this.inTwo(shape, made));
    };
    add('cuckoo', hall.cuckooShape);
    add('pendulum', hall.pendulumShape);
    add('tongue', hall.tongueShape);
    add('duster', hall.dusterShape);
    room = 1;
    add('bather', bath.batherShape, shines);
    add('scrub', bath.scrubShape, shines);
    add('mummy', bath.mummyHead);
    add('news', bath.newsShape, paint, false);
    add('jaw', () => bath.teethShape(false));
    add('bite', () => bath.teethShape(true));
    const duck = once(duckShape);
    for (let i = 0; i < 3; i++) add(`duck${i}`, duck);
    room = 2;
    const [sip, drizzle] = [once(tea.sipShape), once(tea.drizzleShape)];
    tea.GUESTS.forEach(({ wears }, i) => {
      add(`sipper${i}`, () => tea.sipperShape(wears), shines);
      add(`sip${i}`, sip, shines);
      add(`drizzle${i}`, drizzle);
    });
    add('pot', tea.selfPourer);
    add('spider', tea.spiderShape);
    add('hat', tea.spiderHat);
    add('thread', () => new Crayon().part('snow', (t) => threadOf(t)).done(), paint, false);
    tea.BOOTS.forEach((c, i) => add(`boot${i}`, () => tea.spiderLeg(c)));
    room = 3;
    add('monster', bedroom.monsterShape);
    add('phone', () => bedroom.monsterArm(-1));
    add('teddy', () => bedroom.monsterArm(1));
    add('bottom', bedroom.bottomShape);
    add('hill', bedroom.hillShape, paint, false);
    add('cover', bedroom.coverShape, paint, false);
    add('flap', bedroom.flapShape);
    const lit = (c: Coloured) => {
      this.shade = new Toy(c, this.glow, true);
      this.shade.at(M.makeTranslation(...bedroom.LAMP));
      this.group.add(this.shade.group);
    };
    jobs.push(...this.inTwo(bedroom.shadeShape, lit));

    const eyes = hall.PORTRAITS.length * 2 + bedroom.FLUFFS.length * 2;
    this.whites = new InstancedMesh(this.ball, this.white, eyes);
    this.pupils = new InstancedMesh(this.ball, this.black, eyes);
    this.whites.frustumCulled = this.pupils.frustumCulled = false;
    this.whites.name = this.pupils.name = 'eyes';
    this.group.add(this.whites, this.pupils, this.hemi, this.bedLamp, this.lamp, this.also);
    // (Further off than a bed is long: they sat behind the sky, those who are out first.)
    for (const [x, z, turn, drop, shape] of [
      [-HOUSE.mid, -HOUSE.out, 0, DROP.mouth, frontShape],
      [bedroom.FLAP.x, bedroom.FLAP.z, Q, DROP.flap, sideShape],
    ] as const) {
      const out = new Group();
      const sky = new Mesh(this.sheet, this.day);
      const lawn = new Mesh(this.sheet, this.lawn);
      sky.scale.set(40, 16, 1);
      sky.position.set(0, 6, -OUTSIDE);
      lawn.scale.set(40, OUTSIDE, 1);
      lawn.position.set(0, -drop, -OUTSIDE / 2);
      lawn.rotation.x = -Q;
      out.add(sky, lawn);
      out.position.set(x, 0, z);
      out.rotation.y = turn;
      out.name = 'day';
      this.days.push(out);
      this.group.add(out);
      const made = (c: Coloured) => {
        const face = new Toy(c, this.walls);
        face.group.name = 'front';
        face.at(M.identity());
        this.fronts.push(face);
        this.group.add(face.group);
      };
      jobs.push(...this.inTwo(shape, made));
    }
    this.group.name = 'house';
    this.hemi.position.set(0, 1, 0);
  }

  /** First its shape, and what is drawn of it another time. */
  private inTwo(shape: () => Coloured, made: (c: Coloured) => void): (() => void)[] {
    let c: Coloured | null = null;
    return [() => (c = shape()), () => made(c!)];
  }

  /** Makes what there is still to make for about so long (ms), a piece at the least: is it all there now? */
  make(ms = Infinity): boolean {
    const till = performance.now() + ms;
    do this.jobs.shift()?.();
    while (this.jobs.length && performance.now() < till);
    return !this.jobs.length;
  }

  private toy(name: string): Toy {
    return this.toys.get(name)!;
  }
  /** Something at a place, turned about the way up (and then as `M2` says, if it is given). */
  private put(name: string, at: V3 | Vector3, turn = 0, tilt?: Matrix4): Matrix4 {
    M.makeRotationY(turn);
    if (tilt) M.multiply(tilt);
    const [x, y, z] = at instanceof Vector3 ? [at.x, at.y, at.z] : at;
    M.setPosition(x, y, z);
    this.toy(name).at(M);
    return M;
  }

  /**
   * `t`: seconds into the round; `s`: how far along the first bed is (m); `time`: what sways goes by; `open`: how much of the
   * dark is off one's eyes (0 to 1); `eye`: where everybody looks who looks at anybody; `selfie`: for the photo.
   */
  frame(t: number, s: number, time: number, open: number, eye: Vector3, calm: boolean, selfie = false): void {
    const room = roomAt(s);
    for (const toy of this.toys.values()) toy.group.visible = true;
    this.lights(t, s, open);
    if (selfie) {
      // (Its telephone has a lamp.)
      this.lamp.position.set(SELFIE.from[0] - 0.3, SELFIE.from[1] + 0.5, SELFIE.from[2] + 0.1);
      this.lamp.color.set('#fff3df');
      this.lamp.intensity = 9;
    }
    const night = clamp(byLamps.value * 1.4);
    this.day.color.set('#cfe9ff').lerp(NIGHT, night);
    this.lawn.color.set('#7fb86a').lerp(NIGHT_LAWN, night);
    this.walls.shines(0.55 - 0.3 * night);
    const slow = calm ? 0.35 : 1;

    // The hall.
    const [cx, , cz] = hall.CLOCK.at;
    const from = (p: V3): V3 => [cx + -p[2], p[1], cz + p[0]];
    const pops = [11.4, 12.4, 13.4].reduce((m, at) => Math.max(m, during(t, at, at + 0.14, at + 0.5, at + 0.72)), 0); // prettier-ignore
    const bat = from([hall.CLOCK.bat[0], hall.CLOCK.bat[1], hall.CLOCK.bat[2] - 0.35 + 0.72 * pops]);
    this.put('cuckoo', bat, -Q);
    this.toy('cuckoo').group.visible = pops > 0.02;
    this.put('pendulum', from(hall.CLOCK.swings), -Q, M2.makeRotationZ(0.2 * Math.sin(time * 2.4)));
    const aunt = hall.PORTRAITS[hall.TONGUE.who]!;
    const cheek = during(t, 10.9, 11.1, 12.6, 12.9);
    M2.makeScale(1, 0.05 + 0.95 * cheek, 1);
    this.put('tongue', [aunt.at[0] + 0.12, aunt.at[1] + hall.TONGUE.at[1], aunt.at[2]], aunt.turn, M2);
    this.toy('tongue').group.visible = cheek > 0.02;
    const dusts = 0.55 * Math.sin(time * 5 * slow) * during(time % 5, 0, 0.4, 3.4, 3.9);
    V.set(...hall.DUSTS).applyMatrix4(M.makeRotationY(hall.KNIGHT.turn));
    V.add(P.set(...hall.KNIGHT.at));
    this.put('duster', V, hall.KNIGHT.turn, M2.makeRotationZ(-0.35 + dusts * 0.6));

    // The bath.
    const [tx, , tz] = bath.TUB.at;
    const tub = (x: number, z: number): [number, number] => {
      const [c, q] = [Math.cos(bath.TUB.turn), Math.sin(bath.TUB.turn)];
      return [tx + x * c + z * q, tz - x * q + z * c];
    };
    const [bx, bz] = tub(bath.BATHER[0], bath.BATHER[2]);
    const sings = Math.sin(time * 2.1);
    const bobs = 0.02 * Math.sin(time * 4.2);
    // (Its bath stands sideways on; it has turned round to see who that is.)
    const faces = bath.TUB.turn + 1.25;
    this.put('bather', [bx, bath.BATHER[1] + bobs, bz], faces, M2.makeRotationZ(0.1 * sings));
    const [ax, az] = [0.21 * Math.cos(faces), -0.21 * Math.sin(faces)];
    this.put('scrub', [bx + ax, bath.BATHER[1] - 0.18 + bobs, bz + az], faces, M2.makeRotationZ(0.18 * Math.sin(time * 7 * slow))); // prettier-ignore
    for (const [i, [x, z, turn]] of ([[0.3, 0.35, 0.6], [-0.28, 0.6, 2.2], [0.1, 0.85, -1]] as const).entries()) {
      const [dx, dz] = tub(x + 0.05 * Math.sin(time * 0.7 + i), z);
      this.put(`duck${i}`, [dx, bath.TUB.foam + 0.1 + 0.02 * Math.sin(time * 2.6 + i * 2), dz], turn + 0.3 * Math.sin(time * 0.5 + i)); // prettier-ignore
    } // prettier-ignore
    const chatters = during(t, 15.8, 16.2, 18.8, 19.2);
    const bites = chatters * Math.abs(Math.sin(time * 15 * slow)) * 0.35;
    const hops = calm ? 0 : chatters * 0.05 * Math.abs(Math.sin(time * 7.5));
    const [jx, jy, jz] = bath.TEETH;
    this.put('bite', [jx, jy + hops + 0.05, jz], Math.PI, M2.makeRotationX(-bites));
    this.put('jaw', [jx, jy + hops + 0.05, jz], Math.PI, M2.makeRotationX(bites * 0.4));
    // It looks at what is left of the paper; then it sees them, and is behind its newspaper at once; and peeps.
    const [lx, , lz] = bath.LOO.at;
    const sees = smooth(clamp((t - 18.3) / 0.5));
    const hides = springs((t - 19) * 1.5) * (1 - smooth(clamp((t - 24.5) / 0.6)));
    const peeps = during(t, 22, 22.3, 23.1, 23.4);
    const look =
      -0.95 * (1 - sees) + Math.max(-1, Math.min(1, Math.atan2(-(eye.x - lx), -(eye.z - lz)))) * sees;
    this.put(
      'mummy',
      [lx, bath.MUMMY.head[1], lz - bath.MUMMY.head[2]],
      Math.PI + look,
      M2.makeRotationX(0.3 * (1 - sees)),
    );
    const up = 0.36 * hides - 0.16 * peeps * hides;
    this.put('news', [lx, bath.MUMMY.paper[1] + up, lz - bath.MUMMY.paper[2]], Math.PI + look * 0.5, M2.makeRotationX(-0.75 + 0.7 * hides)); // prettier-ignore

    // Tea.
    const [ox, , oz] = tea.TABLE.at;
    tea.GUESTS.forEach(({ a }, i) => {
      const [c, q] = [Math.cos(a), Math.sin(a)];
      const turn = -a - Q;
      const sip = sips(t, i);
      const wet = drips(t, i);
      const [x, z] = [ox + c * tea.SITS.out, oz + q * tea.SITS.out];
      const y = tea.SITS.y + 0.02 * Math.sin(time * 1.7 + i * 2);
      // (Bliss, every time.)
      this.put(`sipper${i}`, [x, y, z], turn, M2.makeRotationX(-0.14 * sip + 0.05));
      // Up from its saucer to the mouth, along the way it looks.
      const [far, high] = [0.6 + (0.3 - 0.6) * sip, tea.TABLE.y + (y - 0.14 - tea.TABLE.y) * sip];
      const aside = 0.12 * (1 - sip) + 0.02;
      this.put(`sip${i}`, [x - c * far + q * aside, high, z - q * far - c * aside], turn, M2.makeRotationX(-0.9 * sip)); // prettier-ignore
      const d = this.toy(`drizzle${i}`);
      d.group.visible = wet > 0.02;
      M2.makeScale(wet, 1, wet);
      this.put(
        `drizzle${i}`,
        [x + c * 0.06, y - 0.6, z + q * 0.06],
        turn,
        M2.multiply(M3.makeScale(1, 0.72, 1)),
      );
    });
    // The pot goes round by itself, to whoever has just had some.
    const k = ((t / 1.45) % 3) + 3;
    const round = tea.GUESTS[2]!.a - (Math.floor(k) + smooth(clamp((k % 1) * 1.6))) * 0.78 + 3 * 0.78;
    const pours = during(k % 1, 0.62, 0.74, 0.9, 0.99) * 0.55;
    this.put('pot', [ox + Math.cos(round) * 0.52, tea.TABLE.y + 0.52 + 0.04 * Math.sin(time * 2), oz + Math.sin(round) * 0.52], -round, M2.makeRotationZ(-pours)); // prettier-ignore

    this.spider(t, time, eye, calm);
    this.sleeper(t, time, calm, selfie);
    this.eyes(t, time, eye, room);

    // The flap flies up as they run out under it, and swings.
    const flies = during(t, FRIGHT.off + 0.5, FRIGHT.off + 0.95, 48.9, 49.6) + 0.1 * Math.sin(t * 5) * during(t, 49.4, 49.6, 50, 52); // prettier-ignore
    const { FLAP } = bedroom;
    this.put('flap', [FLAP.x, FLAP.high, FLAP.z], 0, M2.makeRotationZ(-1.45 * flies));

    this.rooms.forEach((r, i) => (r.group.visible = i > 3 || Math.abs(i - room) < 2));
    for (const [toy, i] of this.lives) if (Math.abs(i - room) > 1) toy.group.visible = false;
    this.shade!.group.visible = room > 1;
    this.days.forEach((d, i) => (d.visible = i ? room === 3 : room < 2));
    this.fronts.forEach((f, i) => (f.group.visible = this.days[i]!.visible));
  }

  /** The lamps of a room come up as they come in, and go down behind them. */
  private lights(t: number, s: number, open: number): void {
    const n = roomAt(s);
    const door = Math.min(...ROOMS.map((d) => Math.abs(s - d)));
    // (Dark in the door itself: there it is another room's lamp from one moment to the next.)
    const there = smooth(clamp((door - 0.1) / 1.7));
    const { at, also, colour, much } = LAMPS[n]!;
    // In the last one somebody turns the light off; and on again.
    const off = smooth(clamp((t - 38.2) / 1.5));
    const on = smooth(clamp((t - 41.5) / 0.9));
    const lit = n < 3 ? 1 : 1 - 0.93 * off * (1 - on * 0.75);
    const bed = 1 - 0.72 * off * (1 - on);
    const bedside = n < 3 ? 1 : 0.55 * (1 - off) + 1.9 * on;
    this.lamp.position.set(...at);
    this.lamp.color.set(colour);
    this.lamp.intensity = much * there * lit * open;
    this.also.position.set(...also);
    if (n === 3) this.also.position.set(also[0] - 0.5, also[1] + 0.35, also[2] + 0.75);
    this.also.color.set(n === 3 ? '#ffcf8a' : colour);
    this.also.intensity = (n === 3 ? 5 : much * 0.8) * there * bedside * open;
    this.bedLamp.intensity = 5 * bed * (0.25 + 0.75 * open);
    this.hemi.intensity = 0.8 * open * (1 - 0.6 * off * (1 - on));
    this.white.color.setScalar(0.25 + 0.75 * open);
    this.shines.shines(0.95);
    this.glow.shines(n === 3 ? 0.4 + 4 * bedside * 0.55 : 0.4);
  }

  /** It lets itself down on its thread, lifts its hat, and goes up again. */
  private spider(t: number, time: number, eye: Vector3, calm: boolean): void {
    const [x, high, z] = tea.THREAD.at;
    const { size } = tea.THREAD;
    const down = during(t, 27, 29, 33, 35);
    const y = high - 0.5 - (tea.THREAD.down - 0.5) * down + (calm ? 0 : 0.05 * Math.sin(time * 1.9));
    const turn = Math.atan2(eye.x - x, eye.z - z);
    const face = Math.max(-1.9, Math.min(-0.4, turn)) + 0.08 * Math.sin(time * 0.9);
    const body = M4.copy(this.put('spider', [x, y, z], face, M2.makeScale(size, size, size)));
    M.makeScale(1, high + 0.1 - y - 0.2, 1).setPosition(x, y + 0.2, z);
    this.toy('thread').at(M);
    const hello = during(t, 29.4, 29.8, 32.2, 32.6);
    tea.BOOTS.forEach((_, i) => {
      const side = i % 2 ? -1 : 1;
      const row = i >> 1;
      // (One of them has the hat.)
      const holds = i === 0 ? hello : 0;
      const kicks = calm ? 0 : 0.16 * Math.sin(time * 3.4 + i * 1.7) * (1 - holds);
      M.makeRotationY((side > 0 ? 0 : Math.PI) + side * (0.95 - row * 0.62)).multiply(M2.makeRotationZ(0.1 + kicks + holds * 0.75)); // prettier-ignore
      M.setPosition(side * 0.13, 0.02, 0.2 - row * 0.12);
      this.toy(`boot${i}`).at(M.premultiply(body));
    });
    M.makeRotationZ(-0.1 - 0.55 * hello).setPosition(0.03 + 0.34 * hello, 0.165 + 0.3 * hello, 0.14);
    this.toy('hat').at(M.premultiply(body));
  }

  /** Whoever sleeps in the last room: a hill that breathes; then all of it at once; then one end of it. */
  private sleeper(t: number, time: number, calm: boolean, selfie: boolean): void {
    const [x, y, z] = bedroom.SITSUP;
    const up = selfie ? 1 : upAt(t);
    const hides = selfie ? 0 : clamp(hidesAt(t) * 1.2);
    const shakes =
      calm || selfie ? 0 : 0.018 * Math.sin(time * 37) * Math.max(up * clamp((t - 42.5) * 3), hides);
    const there = up > 0.03;
    for (const n of ['monster', 'phone', 'teddy']) this.toy(n).group.visible = there;
    // (For its own picture it has turned round, and has them behind it.)
    const turn = selfie ? SELFIE.turn : 0;
    const at = selfie ? V.set(...SELFIE.at) : V.set(x + shakes, y - 2.35 * (1 - up), z);
    const body = M4.copy(this.put('monster', at, turn, M2.makeRotationZ(selfie ? 0.1 : 0.05 * Math.sin(time * 3) * up))); // prettier-ignore
    const wild = selfie ? 0 : during(t, FRIGHT.up + 0.25, FRIGHT.up + 0.5, 44.2, 44.5);
    for (const [n, s] of [
      ['phone', -1],
      ['teddy', 1],
    ] as const) {
      // Paws in the air; and for the picture one of them held out before it.
      const waves = calm ? 0 : 0.18 * Math.sin(time * 21 + s) * wild;
      M.makeRotationZ(-s * (selfie ? (s < 0 ? 0.75 : 2.35) : 0.95 - 0.55 * wild + waves)).multiply(M2.makeRotationX(selfie && s < 0 ? 0.9 : 0.15)); // prettier-ignore
      M.setPosition(s * 0.62, 0.55, 0.05);
      this.toy(n).at(M.premultiply(body));
    }
    const [nx, , nz] = bedroom.NEST.at;
    const breath = 0.05 * Math.sin(time * 1.5) * (1 - up) * (1 - hides);
    const tall = 0.62 * (1 - up) + 0.16 * up + 0.12 * hides + breath;
    M.makeScale(1.28 - 0.1 * hides, tall, 0.92).setPosition(nx - 0.45 + (hides ? shakes * 1.5 : 0), bedroom.NEST.top + 0.02, nz + 0.02); // prettier-ignore
    this.toy('hill').at(M);
    const bottom = this.toy('bottom').group;
    bottom.visible = hides > 0.03;
    if (bottom.visible) {
      const wags = calm ? 0 : 0.14 * Math.sin(time * 9) * hides;
      this.put('bottom', [nx - 0.35 + shakes, bedroom.NEST.top - 0.55 + 0.75 * hides, nz + 0.42], wags);
    }
    this.toy('cover').at(M.identity());
  }

  /** Eyes that follow them; and those that open when it is dark. */
  private eyes(t: number, time: number, eye: Vector3, room: number): void {
    let n = 0;
    const put = (at: Vector3, out: Vector3, r: number, open: number, white: boolean) => {
      // (Which way it is to them, no further round than an eye goes.)
      const to = LOOK.subVectors(eye, at).normalize();
      const off = to.addScaledVector(out, -to.dot(out));
      const far = off.length();
      off.multiplyScalar(Math.min(1, 0.75 / Math.max(far, 1e-6)));
      M.lookAt(out, ZERO, UP)
        .scale(V.set(r, r * open, r * 0.3))
        .setPosition(at);
      this.whites.setMatrixAt(n, white && open > 0.02 ? M : NONE);
      P.copy(at).addScaledVector(out, r * 0.26).addScaledVector(off, r * 0.62); // prettier-ignore
      M.lookAt(out, ZERO, UP)
        .scale(V.set(r * 0.44, r * 0.5 * open, r * 0.12))
        .setPosition(P);
      this.pupils.setMatrixAt(n++, open > 0.02 ? M : NONE);
    };
    const A = new Vector3();
    const B = new Vector3();
    for (const p of hall.PORTRAITS) {
      B.set(Math.sin(p.turn), 0, Math.cos(p.turn));
      for (const [x, y] of p.eyes) {
        A.set(p.at[0] + x * Math.cos(p.turn) + 0.098 * B.x, p.at[1] + y, p.at[2] - x * Math.sin(p.turn) + 0.098 * B.z); // prettier-ignore
        put(A, B, p.r, room > 1 ? 0 : (time + p.r * 30) % 5.3 < 0.13 ? 0.1 : 1, false);
      }
    }
    bedroom.FLUFFS.forEach((f, i) => {
      // One pair after the other; and a blink now and then.
      const opens = 40.1 + ((i * 5) % 12) * 0.11;
      const wide = springs((t - opens) * 1.6) * ((time + i * 0.7) % 3.9 < 0.14 ? 0.1 : 1);
      B.set(Math.sin(f.turn), 0, Math.cos(f.turn));
      for (const s of [-1, 1]) {
        A.set(f.at[0] + (B.z * s * 0.36 + B.x * 0.84) * f.r, f.at[1] + f.r * 0.22, f.at[2] + (-B.x * s * 0.36 + B.z * 0.84) * f.r); // prettier-ignore
        put(A, B, f.r * 0.31, Math.max(0, wide), true);
      }
    });
    this.whites.instanceMatrix.needsUpdate = this.pupils.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.jobs.length = 0;
    for (const t of [...this.rooms, ...this.toys.values(), ...this.fronts, this.shade]) t?.dispose();
    for (const p of [this.paint, this.shines, this.glow, this.walls]) p.dispose();
    for (const m of [this.white, this.black, this.day, this.lawn]) m.dispose();
    for (const e of [this.whites, this.pupils]) e.dispose();
    for (const l of [this.hemi, this.bedLamp, this.lamp, this.also]) l.dispose();
    this.ball.dispose();
    this.sheet.dispose();
  }
}
/** The same thing again, for whoever asks twice. */
function once<T>(make: () => T): () => T {
  let had: T | undefined;
  return () => (had ??= make());
}
const NIGHT = new Color('#2b3a66');
const NONE = new Matrix4().makeScale(0, 0, 0);
const M3 = new Matrix4();
const M4 = new Matrix4();
const LOOK = new Vector3();
const ZERO = new Vector3();
const UP = new Vector3(0, 1, 0);
function threadOf(t: number[]): void {
  const r = 0.008;
  const at = [[-r, -r], [r, -r], [r, r], [-r, r]] as const; // prettier-ignore
  at.forEach(([x, z], i) => {
    const [p, q] = at[(i + 1) % 4]!;
    t.push(x, 0, z, p, 1, q, p, 0, q, x, 0, z, x, 1, z, p, 1, q);
  });
}
