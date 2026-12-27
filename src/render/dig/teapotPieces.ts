import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { PIT_STATES } from '../../data/dig';
import { DEEPEST, FLOORS } from './pit';
import { RIM, TIP, type Sight } from './teapotBody';
import { BISCUIT, CUP, type Thing } from './teapotThings';

/**
 * How the teapot lies in the pit and how it hops out of the ground once its steam is up (docs/plans/the-dig.md); where each
 * thing about it belongs, and what comes out of the earth in which state. In the lot's metres, but for the pot's own.
 */

export type PotBit = Thing | 'pot' | 'arms' | 'trim' | 'tea' | 'lid' | 'smudge' | `${Sight}${number}`;

/** Its middle on the lot (m): its spout looks along the road, over the cup. */
export const POT = { x: -1.9, z: 10.8 } as const;
/** So deep under the pit's last floor its foot is before it comes up (m). */
export const SUNK = 3.05;
/** Where the cup stands: under the spout, once that bows. */
export const CUP_AT = { x: 8.2, z: 10.8, yaw: -0.6 } as const;

const part = (t: number, from: number, long: number): number => Math.max(0, Math.min(1, (t - from) / long));
const smooth = (k: number): number => k * k * (3 - 2 * k);
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** How long it takes from the last thing out until it stands there with its lid on (s). */
export const POPS = 5.1;
/** When it hops, for so long, from how high to how high (m over where it lay), how far over that, and which way it leans. */
export const HOPS = [
  { at: 1.1, long: 0.55, from: 0, to: 0.95, over: 0.6, lean: 0.11 },
  { at: 1.65, long: 0.55, from: 0.95, to: 1.9, over: 0.65, lean: -0.1 },
  { at: 2.2, long: 0.95, from: 1.9, to: SUNK, over: 1.7, lean: 0.06 },
] as const;
export const LANDS = HOPS[2].at + HOPS[2].long;
/** The lid takes off, and has come down again on the pot. */
export const LID = { from: 1.5, on: 4.35 } as const;

/** The pot at a moment: how far it has come up (m), how it leans (radians), and how flat it is for having landed. */
export interface Pose {
  up: number;
  lean: number;
  tall: number;
}
export function poseAt(t: number): Pose {
  if (t <= 0) return { up: 0, lean: 0, tall: 1 };
  if (t >= POPS) return { up: SUNK, lean: 0, tall: 1 };
  if (t < HOPS[0].at) {
    // It rattles: the longer the worse.
    const k = t / HOPS[0].at;
    return {
      up: Math.abs(Math.sin(t * 40)) * 0.07 * k,
      lean: Math.sin(t * 33) * 0.016 * k,
      tall: 1 + Math.sin(t * 47) * 0.008 * k,
    };
  }
  const landed = (since: number) => (since < 0.22 ? 1 - 0.09 * Math.sin((since / 0.22) * Math.PI) : 1);
  for (const [i, h] of HOPS.entries()) {
    const k = (t - h.at) / h.long;
    if (k < 0 || k >= 1) continue;
    const up = mix(h.from, h.to, k) + 4 * k * (1 - k) * h.over;
    return { up, lean: h.lean * Math.sin(k * Math.PI), tall: i ? landed(t - h.at) : 1 };
  }
  // It has got there, and rocks until it is still.
  const since = t - LANDS;
  return {
    up: SUNK,
    lean: 0.07 * Math.sin(since * 12) * Math.exp(-3.2 * since) * (1 - part(t, POPS - 0.4, 0.4)),
    tall: landed(since),
  };
}

const move = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z);
/** It bows over the edge of its foot, so far (radians). */
const BOWS = { x: 2.4, by: 0.3 } as const;
/** From the pot's own metres to the lot's. `bow`: 0 to 1, as it pours. */
export function potAt(p: Pose, bow = 0): Matrix4 {
  const m = move(POT.x, DEEPEST - SUNK + p.up, POT.z);
  if (bow)
    m.multiply(move(BOWS.x, 0, 0))
      .multiply(new Matrix4().makeRotationZ(-BOWS.by * bow))
      .multiply(move(-BOWS.x, 0, 0));
  m.multiply(new Matrix4().makeRotationZ(p.lean));
  const wide = 1 / Math.sqrt(p.tall);
  return m.scale(new Vector3(wide, p.tall, wide));
}

// ---------------------------------------------------------------- the lid

/** Somebody pulls at its ropes: how far each side is up, and how far all of it (0 to 1). */
export interface Lift {
  l: number;
  r: number;
  open: number;
}
export const SHUT: Lift = { l: 0, r: 0, open: 0 };

/** Where it is while nobody has any use for it: a little over the ground, going round. It won't lie down. */
export const LID_AT = { x: 12.6, z: -0.3 } as const;
const ONE = new Vector3(1, 1, 1);
function hovers(floor: number, clock: number): Matrix4 {
  const y = floor + 0.62 + 0.11 * Math.sin(clock * 1.5);
  const turn = new Euler(0.05 * Math.sin(clock * 1.1), clock * 0.45, 0.05 * Math.cos(clock * 0.9), 'XZY');
  return new Matrix4().compose(new Vector3(LID_AT.x, y, LID_AT.z), new Quaternion().setFromEuler(turn), ONE);
}

/** The lid, so long after the last thing came out: once round the pot like what it was taken for, and on. */
export function lidAt(t: number, clock: number, pot: Matrix4, lift: Lift): Matrix4 {
  if (t >= POPS) {
    const shut = 1 - lift.open;
    const up = 0.34 * Math.max(lift.l, lift.r) * shut + 2.3 * smooth(lift.open);
    const loose = lift.open * 0.07;
    const lean = new Euler(
      loose * Math.sin(clock * 5),
      0,
      (lift.r - lift.l) * 0.2 * shut + loose * Math.cos(clock * 4),
    );
    return pot
      .clone()
      .multiply(move(0, RIM.y + up, 0))
      .multiply(new Matrix4().makeRotationFromEuler(lean));
  }
  const home = hovers(DEEPEST, clock);
  if (t <= LID.from) return home;
  const k = part(t, LID.from, LID.on - LID.from);
  const from = new Vector3().setFromMatrixPosition(home);
  const [dx, dz] = [from.x - POT.x, from.z - POT.z];
  const round = part(k, 0, 0.86);
  const a = Math.atan2(dz, dx) - smooth(round) * Math.PI * 1.35;
  const r = Math.hypot(dx, dz) * (1 - smooth(round)) ** 0.8;
  const top = DEEPEST + 10.2;
  const rim = DEEPEST - SUNK + poseAt(t).up + RIM.y;
  const drop = part(k, 0.86, 0.14);
  let y = drop > 0 ? mix(top, rim, drop * drop) : mix(from.y, top, smooth(part(k, 0, 0.4)));
  if (t > LID.on) {
    // It clatters.
    const since = t - LID.on;
    const last = 1 - part(t, POPS - 0.15, 0.15);
    y = rim + Math.abs(Math.sin(since * 9)) * 0.5 * Math.exp(-4.5 * since) * last;
  }
  const bank = 0.3 * Math.sin(round * Math.PI);
  const spins = t < LID.on ? (t - LID.from) * 8 : (LID.on - LID.from) * 8;
  const turn = new Euler(Math.sin(a) * bank, clock * 0.45 + spins, -Math.cos(a) * bank, 'XZY');
  const at = new Vector3(POT.x + Math.cos(a) * r, y, POT.z + Math.sin(a) * r);
  return new Matrix4().compose(at, new Quaternion().setFromEuler(turn), ONE);
}

/** Where a rope of the lid's hangs: over the pot's side, to the left and to the right of its front. */
export const SIDES = { l: -Math.PI / 2 - 0.9, r: -Math.PI / 2 + 0.9 } as const;
/** So far out it hangs (m from the pot's middle). */
export const HANGS = 4.5;
export const pullAt = (side: 'l' | 'r', out: number = HANGS): { x: number; z: number } => ({
  x: POT.x + Math.cos(SIDES[side]) * out,
  z: POT.z + Math.sin(SIDES[side]) * out,
});
/** Where the one from the spout hangs, in the pot's metres; and where one stands for it, on the lot. */
export const SPOUT_ROPE = { x: 6.05, y: 5.05, z: -0.75 } as const;
export const POURS = { x: 4.4, z: 8.7 } as const;
/** The end of the spout, on the lot. */
export const tipOf = (pot: Matrix4): Vector3 => new Vector3(TIP.at[0], TIP.at[1], 0).applyMatrix4(pot);

// ---------------------------------------------------------------- where everything belongs

interface Place {
  x: number;
  z: number;
  /** Over the state's floor (m). */
  y?: number;
  yaw?: number;
  lean?: number;
  tip?: number;
}
const put = (floor: number, o: Place): Matrix4 =>
  new Matrix4().compose(
    new Vector3(o.x, floor + (o.y ?? 0), o.z),
    new Quaternion().setFromEuler(new Euler(o.tip ?? 0, o.yaw ?? 0, o.lean ?? 0, 'YXZ')),
    ONE,
  );

/** So steep the biscuit leans against the cup (radians), and where its foot is: it is the way up. */
export const RAMP = { by: 0.53, z: CUP_AT.z - CUP.r - 2.5 } as const;

/** Where a thing belongs once it is out, in a state; null: it isn't one of those that lie about. */
export function homeOf(b: PotBit, state: number, clock = 0): Matrix4 | null {
  const s = Math.min(state, PIT_STATES);
  const floor = FLOORS[s - 1]!;
  switch (b) {
    case 'sugar':
      return put(floor, s === 1 ? { x: 1.3, z: 14.9, yaw: 0.3 } : { x: 12.7, z: 13.6, yaw: 0.35 });
    case 'spoon':
      // (It stands in the sugar: one sees it from far off.)
      return homeOf('sugar', s)!.multiply(put(0, { x: 0.05, z: 0.05, y: 0.32, lean: -0.16, tip: 0.05 }));
    case 'biscuit':
      if (s < PIT_STATES) return put(floor, { x: 10.7, z: 4.6, yaw: 0.6 });
      return put(floor, { x: CUP_AT.x, z: RAMP.z, tip: -RAMP.by })
        .multiply(move(0, 0, BISCUIT.r))
        .multiply(new Matrix4().makeRotationY(Math.PI / 2));
    case 'bag':
      return put(floor, { x: -5.4, z: 3.4, yaw: 0.35 });
    case 'duck':
      return put(floor, { x: -0.7, z: 3.1, yaw: 0.25 });
    case 'cap':
      // (Somebody small will want that back. Till then it fits the duck.)
      return homeOf('duck', s)!.multiply(put(0, { x: 0, y: 0.98, z: -0.17, tip: 0.1 }));
    case 'saucer':
      return put(floor, { x: CUP_AT.x, z: CUP_AT.z });
    case 'cup':
      return put(floor, { x: CUP_AT.x, y: CUP.foot, z: CUP_AT.z, yaw: CUP_AT.yaw });
    case 'brush':
      return put(floor, { x: -11.8, z: 5.6, yaw: 1.1 });
    case 'jug':
      return put(floor, { x: 14.3, z: 7.4, yaw: 0.45 });
    case 'lid':
      return hovers(floor, clock);
    default:
      return null;
  }
}

// ---------------------------------------------------------------- what comes out when

export interface PotPiece {
  /** What moves; none: it is a part of the pot that shows. */
  bits: readonly PotBit[];
  /** Where it is stuck, over the state's floor. */
  stuck?: Place;
  /** The middle of its heap, for one with nothing in it but pot. */
  at?: readonly [x: number, z: number];
  /** How big the heap is: how wide, how high (m). */
  heap: readonly [number, number];
  /** The way one looks at it from the front (radians: a quarter turn less than nothing is from the road). */
  from: number;
}
const ROAD = -Math.PI / 2;

// prettier-ignore
export const PIECES: readonly (readonly PotPiece[])[] = [
  [
    { bits: [], at: [POT.x + 6.1, POT.z], heap: [1.35, 0.95], from: Math.PI + 0.35 },
    { bits: ['sugar'], stuck: { x: 0.4, y: -0.42, z: 14.4, yaw: 0.5, lean: 0.3 }, heap: [1.15, 0.72], from: ROAD + 0.3 },
    { bits: ['spoon'], stuck: { x: -1.2, y: -0.7, z: 11.4, lean: 0.14 }, heap: [0.95, 0.75], from: Math.PI / 2 },
  ],
  [
    { bits: [], at: [POT.x - 6.2, POT.z - 0.1], heap: [1.75, 0.8], from: ROAD },
    { bits: ['biscuit'], stuck: { x: 9.6, y: 0.25, z: 5.2, lean: 1.15 }, heap: [1.45, 0.75], from: ROAD },
    { bits: ['bag'], stuck: { x: 3.4, y: 0, z: 4.6, lean: 0.6, yaw: 0.3 }, heap: [1.15, 0.65], from: ROAD },
    { bits: ['duck'], stuck: { x: -3.4, y: -0.22, z: 4.8, yaw: -0.35, lean: 0.2 }, heap: [0.85, 0.52], from: ROAD },
  ],
  [
    { bits: ['lid'], stuck: { x: 8.6, y: 0.35, z: -2.4, lean: 0.42 }, heap: [2.15, 0.72], from: ROAD },
    { bits: ['cup'], stuck: { x: -8.8, y: -0.25, z: -1.4, lean: -0.42, yaw: 0.4 }, heap: [1.75, 0.75], from: ROAD },
    { bits: ['saucer'], stuck: { x: 1.9, y: 1, z: -3.4, lean: 1.2, yaw: 0.3 }, heap: [1.5, 0.75], from: ROAD },
    { bits: ['brush'], stuck: { x: -3.3, y: 0.85, z: -2.6, lean: -1.25 }, heap: [0.8, 0.7], from: ROAD },
  ],
  [
    { bits: ['jug'], stuck: { x: 14, y: -0.62, z: 5.8, lean: 0.22, yaw: 0.3 }, heap: [1.35, 0.9], from: ROAD },
    { bits: ['cap'], stuck: { x: -8.7, y: 0.55, z: 4, lean: 0.4 }, heap: [0.8, 0.75], from: ROAD },
    { bits: [], at: [POT.x - 3.45, POT.z - 3.35], heap: [1.2, 0.95], from: ROAD - 0.35 },
    { bits: [], at: [POT.x + 3.45, POT.z - 3.35], heap: [1.2, 0.95], from: ROAD + 0.35 },
    { bits: [], at: [POT.x, POT.z - 4.75], heap: [1.35, 1.1], from: ROAD },
  ],
];

/** In which state there is first anything of it to see; whatever isn't named here comes with the pot. */
const SEEN: Partial<Record<PotBit, number>> = { trim: 3, tea: 3 };
for (const b of ['moles', 'pullL', 'pullR', 'pullS', 'stream', 'pool'] as const) SEEN[b] = PIT_STATES;
PIECES.forEach((list, k) => list.forEach((p) => p.bits.forEach((b) => (SEEN[b] = k + 1))));
export const seenFrom = (b: PotBit): number => SEEN[b] ?? 1;

/** The piece a thing comes out with in a state, or -1: it is out already, or was never stuck. */
export const pieceOf = (state: number, b: PotBit): number =>
  state > PIT_STATES ? -1 : PIECES[state - 1]!.findIndex((p) => p.bits.includes(b));
export const stuckOf = (state: number, p: PotPiece): Matrix4 => put(FLOORS[state - 1]!, p.stuck!);

/** The foot of a piece's heap on the lot. */
export function heapAt(state: number, k: number): { x: number; y: number; z: number } {
  const p = PIECES[state - 1]![k]!;
  const [x, z] = p.at ?? [p.stuck!.x, p.stuck!.z];
  return { x, y: FLOORS[state - 1]!, z };
}
/** A heap is three lumps, and each has a hole the steam comes out of: one toward whoever is bent over it, two behind. */
export const LUMPS = 3;
export const lumpWay = (p: PotPiece, i: number): number => p.from + [0, 2.1, -2.1][i]!;
