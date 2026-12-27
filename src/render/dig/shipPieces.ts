import { Matrix4, Quaternion, Vector3 } from 'three';
import { PIT_STATES } from '../../data/dig';
import { DEEPEST, FLOORS, floorAt } from './pit';
import { BRACE, half, MAST, MIZZEN, poopRail, POOP_UP, RISE, type shipBits, STERN } from './shipBody';
import { PLANK, type thingBits } from './shipThings';

/**
 * How the ship lies in the pit and how she stands once nothing holds her any more (docs/plans/the-dig.md); where each
 * thing of hers belongs, and which of them come out of the earth in which state, from where, and from which side one
 * pulls. In her own metres (`shipBody.ts`), and the pit's in the lot's.
 */

export type ShipBit =
  keyof ReturnType<typeof shipBits> | keyof ReturnType<typeof thingBits> | 'line' | 'lineUp' | 'jack';

// ---------------------------------------------------------------- how she lies

/** Her middle on the lot (m), and the way she lies there: her bow to the ramp. */
export const BERTH = { x: 2, z: 10.1, yaw: Math.PI + 0.05 } as const;

/** How she lies at a moment: how high her deck is over the pit's floor, how far her masts are up and her sails down. */
export interface Lie {
  deck: number;
  heel: number;
  pitch: number;
  /** 0: folded away, for bridges; 1: up. */
  mid: number;
  top: number;
  mizzen: number;
  main: number;
  course: number;
  lateen: number;
  /** She takes a breath: so much bigger than she lay. */
  size: number;
  /** The washing goes up with them. */
  line: number;
}
export const LAIN: Lie = { deck: 0.5, heel: 0.1, pitch: 0.03, mid: 0, top: 0, mizzen: 0, main: 0, course: 0, lateen: 0, size: 1, line: 0 }; // prettier-ignore
const UP: Lie = { deck: 2.3, heel: 0.11, pitch: 0.05, mid: 1, top: 1, mizzen: 1, main: 1, course: 1, lateen: 1, size: 1.16, line: 1 }; // prettier-ignore

/**
 * As soon as nothing holds her pole any more it shoots up out of the first hole, flag, barrel and all: one sees it from all
 * over the map, and still nobody knows what it is. So far up (of what she has in all), and in so long (s).
 */
const SPRINGS = { up: 0.46, long: 0.7 };
/** So long after its last piece landed: how far her pole is up as she lies (0 to 1). */
export const sprungAt = (t: number): number => SPRINGS.up * past(part(t, 0, SPRINGS.long), 2.2);

/** How long it takes from the last thing out until she stands there with everything up (s). */
export const POPS = 5.2;

const part = (t: number, from: number, long: number): number => Math.max(0, Math.min(1, (t - from) / long));
const smooth = (k: number): number => k * k * (3 - 2 * k);
/** There, a little past it, and back. */
const past = (k: number, by = 1.6): number => (k <= 0 ? 0 : 1 + (by + 1) * (k - 1) ** 3 + by * (k - 1) ** 2);

/**
 * So long after the last thing came out (s): she shivers, comes up like a cork, and everything folded unfolds. `pole`: how
 * far that was up before.
 */
export function lieAt(t: number, pole = 0): Lie {
  if (t <= 0) return pole ? { ...LAIN, top: pole } : LAIN;
  if (t >= POPS) return UP;
  const shiver = part(t, 0, 0.9) * (t < 0.9 ? 1 : 0);
  const rise = part(t, 0.9, 1.1);
  const roll = part(t, 0.9, 3.4);
  const wave =
    rise > 0 ? Math.sin(roll * Math.PI * 5) * 0.09 * (1 - roll) : Math.sin(t * 46) * 0.012 * shiver;
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  return {
    deck: mix(LAIN.deck, UP.deck, past(rise, 2.4)) + Math.abs(Math.sin(t * 38)) * 0.05 * shiver,
    heel: mix(LAIN.heel, UP.heel, smooth(rise)) + wave,
    pitch: mix(LAIN.pitch, UP.pitch, past(rise)) + wave * 0.3,
    mid: past(part(t, 2, 0.45)),
    top: mix(pole, 1, past(part(t, 2.4, 0.55))),
    mizzen: past(part(t, 2.25, 0.5)),
    main: past(part(t, 3.05, 0.7), 1),
    course: past(part(t, 3.45, 0.6), 1),
    lateen: past(part(t, 3.25, 0.6), 1),
    size: mix(LAIN.size, UP.size, smooth(rise)),
    line: smooth(part(t, 2.7, 0.6)),
  };
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const turned = (m: Matrix4, axis: Vector3, by: number): Matrix4 =>
  m.multiply(new Matrix4().makeRotationAxis(axis, by));

/** From her own metres to the lot's. */
export function berth(l: Lie): Matrix4 {
  const m = new Matrix4().makeTranslation(BERTH.x, DEEPEST + l.deck, BERTH.z);
  turned(m, Y, BERTH.yaw);
  turned(m, Z, l.pitch);
  return turned(m, X, l.heel).scale(new Vector3(l.size, l.size, l.size));
}

// ---------------------------------------------------------------- where everything belongs

/** What a thing is fixed to: her hull, the top of her mast, or the washing line. */
export type On = 'ship' | 'mid' | 'top' | 'tip' | 'mizzen';
export interface Spot {
  on: On;
  at: readonly [number, number, number];
  /** Turned about y, then leant about z and about x (radians). */
  yaw?: number;
  lean?: number;
  tip?: number;
  size?: number;
}
const on = (
  at: readonly [number, number, number],
  o: Omit<Spot, 'at' | 'on'> = {},
  what: On = 'ship',
): Spot => ({ on: what, at, ...o });

/**
 * The washing line: from the mizzen to the mast to a pole in her bow as she lay, at a man's height; and up over the top of
 * her mast and down to the end of her bowsprit once she stands, as any ship has her flags on a Sunday.
 */
export const LINE = {
  lay: [
    [MIZZEN.x, 2.45],
    [MAST.x, 2.45],
    [8.3, 2.45],
  ],
  up: [
    [MIZZEN.x, 5.75],
    [MAST.x, 8.35],
    [13.1, 2.5],
  ],
  sag: 0.16,
} as const;
/** A place on it: on which half, how far along that; as she lies. */
export function onLine(half0: 0 | 1, t: number, l: Lie): [x: number, y: number] {
  const at = (line: typeof LINE.lay | typeof LINE.up): [number, number] => {
    const [a, b] = [line[half0], line[half0 + 1]!] as const;
    const sag = LINE.sag * (line === LINE.up ? 2.6 : 1) * Math.sin(t * Math.PI);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag];
  };
  const [p, q, k] = [at(LINE.lay), at(LINE.up), l.line];
  return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
}
/** What hangs on it: on which half, and how far along. */
const WASHING: Partial<Record<ShipBit, readonly [0 | 1, number]>> = {
  sock1: [0, 0.23],
  pants: [0, 0.47],
  sock2: [0, 0.72],
  jersey: [1, 0.25],
  sock3: [1, 0.47],
  towel: [1, 0.68],
};

export const HOME: Partial<Record<ShipBit, Spot>> = {
  wheelPost: on([-8.3, POOP_UP, 0]),
  wheel: on([-8.3, POOP_UP + 1.06, 0]),
  bell: on([-3.9, 0, -2.2]),
  lantern: on([STERN + 0.12, poopRail(STERN), 0]),
  chair: on([6.1, 0, 1], { yaw: 0.35 }),
  flamingo: on([10.2, 0, 0]),
  cannon: on([3.4, 0, 2.05], { size: 1.35 }),
  gun: on([3.4, 0.88, 2.05], { size: 1.35 }),
  icebox: on([5, 0, -1.9], { yaw: 0.2 }),
  barrel: on([-1.1, 0, -2.6]),
  anchor: on([7.7, 1.02, half(7.7) + 0.24], { yaw: -0.62 }),
  rudder: on([STERN - 0.02, -0.55, 0], { yaw: 0.55 }),
  ball: on([1.7, 0, -2.4]),
  oar: on([0.4, 0.02, 2.75], { yaw: 0.03 }),
  board: on([STERN - 0.12, 1.53, 0], { yaw: -Math.PI / 2, size: 0.82 }),
  shade: on([7.1, 0, -0.5], { lean: -0.12 }),
  parrot: on([-1.55, 0.78, half(-1.55) - 0.1]),
  plank: on([-2.7, 0.02, half(-2.7) - 0.05]),
  // What is on her masts.
  knob: on([0, 0, 0], {}, 'tip'),
  nest: on([0, 1.75, 0], {}, 'top'),
  mast: on([MAST.x, 0, 0]),
  mastMid: on([0, 0, 0], {}, 'mid'),
  mastTop: on([0, 0, 0], {}, 'top'),
  mastTip: on([0, 0, 0], {}, 'tip'),
  mainYard: on([0, 2.45, 0], { yaw: BRACE }, 'mid'),
  courseYard: on([0, 1.3, 0], { yaw: BRACE + 0.12 }, 'top'),
  mizzen: on([MIZZEN.x, POOP_UP, 0]),
  mizzenTop: on([0, 0, 0], {}, 'mizzen'),
};

/** A spot as a matrix, in the metres of whatever it is fixed to. */
export function matrixOf(s: Spot, out = new Matrix4()): Matrix4 {
  out.makeTranslation(...s.at);
  if (s.yaw) turned(out, Y, s.yaw);
  if (s.lean) turned(out, Z, s.lean);
  if (s.tip) turned(out, X, s.tip);
  if (s.size) out.scale(new Vector3(s.size, s.size, s.size));
  return out;
}

// ---------------------------------------------------------------- what comes out when

export interface ShipPiece {
  /** What moves: the first is what the rope is tied to. */
  bits: readonly ShipBit[];
  /** Where it is stuck, in the lot's metres and over the state's floor; none: where it belongs, so far down (m). */
  stuck?: { at: readonly [number, number, number]; yaw?: number; lean?: number; tip?: number };
  down?: number;
  /** How it leans while it is stuck (radians). */
  askew?: number;
  /** The way one looks at it from the front, on the lot (radians: a quarter turn less than nothing is from the road). */
  from: number;
  /** How big the heap is that it sits in: how wide, how high (m). */
  heap: readonly [number, number];
  /** Where on it the rope is tied: over its foot (m). */
  tie: number;
}

const ROAD = -Math.PI / 2;
const BACK = Math.PI / 2;

/** In each state, piece by piece. */
export const PIECES: readonly (readonly ShipPiece[])[] = [
  [
    { bits: ['knob', 'mastTip'], down: 0.42, from: BACK, heap: [1, 1.05], tie: 3.1 },
    { bits: ['flag'], down: 0.7, askew: 0.5, from: 2.6, heap: [0.95, 0.75], tie: 1.2 },
    { bits: ['nest'], down: 0.55, askew: 0.16, from: 0.6, heap: [1.15, 0.5], tie: 0.7 },
  ],
  [
    { bits: ['sock1'], stuck: { at: [6.4, -0.1, 7.6], lean: 2.7 }, from: ROAD, heap: [0.75, 0.8], tie: -0.9 },
    { bits: ['pants'], stuck: { at: [4.6, 0.7, 6.2], lean: 0.4 }, from: ROAD, heap: [1.05, 0.95], tie: 0 },
    { bits: ['sock2'], stuck: { at: [2.8, -0.1, 7.5], lean: 3.4 }, from: ROAD, heap: [0.75, 0.75], tie: -0.9 },
    { bits: ['jersey'], stuck: { at: [-0.5, 0.62, 6.6], lean: -0.5 }, from: ROAD, heap: [0.95, 0.9], tie: 0 },
    { bits: ['sock3'], stuck: { at: [-2.3, 0, 7.8], lean: 2.9 }, from: ROAD, heap: [0.6, 0.55], tie: -0.55 },
    { bits: ['towel'], stuck: { at: [-4.1, 0.8, 6.7], lean: 0.7 }, from: ROAD, heap: [1, 0.95], tie: 0 },
  ],
  [
    { bits: ['wheel', 'wheelPost'], down: 1.05, askew: 0.24, from: ROAD, heap: [1.25, 1], tie: 1 },
    { bits: ['bell'], down: 0.7, askew: -0.2, from: ROAD, heap: [0.9, 0.6], tie: 1.2 },
    { bits: ['cannon', 'gun'], down: 0.6, askew: 0.22, from: ROAD, heap: [1.15, 0.8], tie: 0.5 },
    { bits: ['chair'], down: 0.75, askew: 0.35, from: ROAD, heap: [1.05, 0.55], tie: 1.1 },
    { bits: ['flamingo'], down: 1.15, askew: -0.2, from: ROAD, heap: [1.5, 1.05], tie: 2.5 },
    { bits: ['lantern'], down: 1, askew: 0.3, from: -0.5, heap: [0.9, 1.5], tie: 1.3 },
  ],
  [
    { bits: ['anchor'], stuck: { at: [-6.4, 1.05, 5.6], lean: 0.5 }, from: ROAD, heap: [1.05, 0.75], tie: 0.1 },
    { bits: ['shade'], stuck: { at: [-3.2, -0.75, 4.7], lean: 0.4 }, from: ROAD, heap: [1, 0.7], tie: 2.1 },
    { bits: ['parrot'], stuck: { at: [-0.4, 0.18, 4.4], yaw: 3.3 }, from: ROAD, heap: [0.75, 0.62], tie: 1.1 },
    { bits: ['ball'], stuck: { at: [2, 0.1, 3.8] }, from: ROAD, heap: [0.8, 0.5], tie: 0.95 },
    { bits: ['plank'], stuck: { at: [5, 1.9, 5.1], tip: 1.2, yaw: 3 }, from: ROAD, heap: [1.15, 0.7], tie: 0.3 },
    { bits: ['rudder'], stuck: { at: [14.6, 1.2, 7.2], lean: -0.45 }, from: ROAD, heap: [1.1, 0.75], tie: -0.35 },
  ],
]; // prettier-ignore

/** In which state there is first anything of it to see; whatever isn't named here comes with her hull. */
const SEEN: Partial<Record<ShipBit, number>> = { mastTop: 1, mastMid: 2, mast: 2, mizzenTop: 2, jack: 2, line: 2 }; // prettier-ignore
PIECES.forEach((list, k) => list.forEach((p) => p.bits.forEach((b) => (SEEN[b] = k + 1))));
export const seenFrom = (b: ShipBit): number => SEEN[b] ?? 3;

/** The piece a thing comes out with in a state, or -1: it is out already, or was never stuck. */
export const pieceOf = (state: number, b: ShipBit): number =>
  state > PIT_STATES ? -1 : PIECES[state - 1]!.findIndex((p) => p.bits.includes(b));

const decompose = (m: Matrix4) => {
  const [p, q, s] = [new Vector3(), new Quaternion(), new Vector3()];
  m.decompose(p, q, s);
  return { p, q, s };
};

/** What a thing is fixed to, as she lies: her masts slide, and the washing goes up with them. */
export function carrier(l: Lie, what: On): Matrix4 {
  const up = {
    ship: null,
    mid: [MAST.x, RISE.mid * l.mid],
    top: [MAST.x, RISE.top * l.top],
    tip: [MAST.x, RISE.top * l.top + RISE.tip * Math.min(1, l.top)],
    mizzen: [MIZZEN.x, POOP_UP + RISE.mizzen * l.mizzen],
  }[what];
  const m = berth(l);
  return up ? m.multiply(new Matrix4().makeTranslation(up[0]!, up[1]!, 0)) : m;
}

/** How far a sail is down, by which part of her it hangs from. */
const SAILS: Partial<Record<ShipBit, { of: 'main' | 'course' | 'lateen'; at: Spot }>> = {
  main: { of: 'main', at: on([0, 2.38, 0], { yaw: BRACE }, 'mid') },
  course: { of: 'course', at: on([0, 1.24, 0], { yaw: BRACE + 0.12 }, 'top') },
  lateen: { of: 'lateen', at: on([0, 2, 0], {}, 'mizzen') },
};

/** Where a thing belongs, on the lot, as she lies; null: it is folded away. */
export function homeOf(b: ShipBit, l: Lie): Matrix4 | null {
  const sail = SAILS[b];
  if (sail) {
    if (l[sail.of] < 0.02) return null;
    return carrier(l, sail.at.on)
      .multiply(matrixOf(sail.at))
      .scale(new Vector3(1, l[sail.of], 1));
  }
  if ((b === 'mainYard' && l.main <= 0) || (b === 'courseYard' && l.course <= 0)) return null;
  if (b === 'shrouds' && l.main < 1) return null;
  if (b === 'flag' || b === 'flagFar') {
    // (Small enough for the hole as she lay, and as big as a flag should be up there.)
    const size = 0.6 + 0.5 * Math.min(1, Math.max(0, l.top));
    return carrier(l, 'tip').multiply(matrixOf({ on: 'tip', at: [-0.08, 3.14 - 1.3 * size, 0], size }));
  }
  const washed = WASHING[b];
  if (washed) {
    const [x, y] = onLine(...washed, l);
    // (They are looked at from further off up there: a good deal bigger.)
    return carrier(l, 'ship').multiply(matrixOf(on([x, y, 0], { size: 1 + 0.45 * l.line })));
  }
  if (b === 'line' && l.line > 0) return null;
  if (b === 'lineUp' && l.line < 1) return null;
  if (b === 'jack' && l.line >= 1) return null;
  const s = HOME[b] ?? on([0, 0, 0]);
  const m = carrier(l, s.on).multiply(matrixOf(s));
  if (b !== 'plank') return m;
  // Its far end lies on the pit's floor, however high her side is.
  const edge = new Vector3().setFromMatrixPosition(m).y - DEEPEST;
  return turned(m, X, Math.asin(Math.min(0.9, edge / (PLANK.long * l.size))) - l.heel);
}
/** Where it belongs as she lay. */
const lain = (b: ShipBit): Matrix4 => homeOf(b, LAIN) ?? berth(LAIN);

/** Where a thing of a piece is stuck, on the lot. */
export function stuckOf(state: number, p: ShipPiece, b: ShipBit): Matrix4 {
  if (p.stuck) {
    const [x, y, z] = p.stuck.at;
    const m = new Matrix4().makeTranslation(x, FLOORS[state - 1]! + y, z);
    if (p.stuck.yaw) turned(m, Y, p.stuck.yaw);
    if (p.stuck.lean) turned(m, Z, p.stuck.lean);
    if (p.stuck.tip) turned(m, X, p.stuck.tip);
    const size = HOME[b]?.size;
    return size ? m.scale(new Vector3(size, size, size)) : m;
  }
  // Where it belongs, but down in the earth and askew: all of its bits about the foot of the first.
  const home = lain(b);
  const foot = decompose(lain(p.bits[0]!)).p;
  const m = new Matrix4().makeTranslation(foot.x, foot.y - (p.down ?? 0), foot.z);
  turned(m, new Vector3(Math.cos(p.from + BACK), 0, Math.sin(p.from + BACK)), p.askew ?? 0);
  return m.multiply(new Matrix4().makeTranslation(-foot.x, -foot.y, -foot.z)).multiply(home);
}

/**
 * Where a thing is that has been pulled so far (0 to 1: it comes a little way and hangs on), or that came free so many
 * seconds ago: up in an arc, over once, and to where it belongs.
 */
export const FLIES = 0.75;
export function onItsWay(stuck: Matrix4, home: Matrix4, pulled: number, free: number | null): Matrix4 {
  const [a, b] = [decompose(stuck), decompose(home)];
  const crept = 0.3 * pulled + 0.06 * Math.sin(pulled * 40) * pulled * (1 - pulled);
  if (free === null) {
    a.p.y += crept;
    a.q.slerp(b.q, pulled * 0.12);
    return new Matrix4().compose(a.p, a.q, a.s);
  }
  const k = Math.min(1, free / FLIES);
  const e = smooth(k);
  const far = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z);
  const p = a.p.clone().lerp(b.p, e);
  p.y = a.p.y + 0.3 + (b.p.y - a.p.y - 0.3) * e + Math.sin(k * Math.PI) * (0.9 + far * 0.16);
  // (It lands, and is a little less high for a moment.)
  const land = Math.max(0, free - FLIES);
  const squash = land < 0.3 ? 1 - 0.16 * Math.sin((land / 0.3) * Math.PI) : 1;
  const m = new Matrix4().compose(p, a.q.clone().slerp(b.q, e), b.s);
  return m.scale(new Vector3(1, squash, 1));
}

/** The foot of a piece's heap on the lot, on whatever floor there is: hers, on the poop. */
export function heapAt(state: number, k: number): { x: number; y: number; z: number } {
  const p = PIECES[state - 1]![k]!;
  const { p: at } = decompose(stuckOf(state, p, p.bits[0]!));
  const poop = state === 3 && k === 0;
  const own = decompose(lain('wheelPost')).p.y;
  if (state === 1) {
    // (Round the foot of the pole, one to each side of it.)
    const tip = decompose(lain('knob')).p;
    const [a, r] = k ? [p.from, 0.5] : [0, 0];
    return { x: tip.x + Math.cos(a) * r, y: FLOORS[0], z: tip.z + Math.sin(a) * r };
  }
  return { x: at.x, y: poop ? own : (floorAt(state, at.x, at.z) ?? FLOORS[state - 1]!), z: at.z };
}

/** Where the rope is tied to a thing: a place of its own metres, on the lot. */
export const tieOf = (p: ShipPiece, m: Matrix4): Vector3 => new Vector3(0, p.tie, 0).applyMatrix4(m);
