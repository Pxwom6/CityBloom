import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { aimEye, framesOf } from '../../src/inside/eye';
import { Goings } from '../../src/inside/motion';
import { stir } from '../../src/inside/stir';
import { touched } from '../../src/inside/touch';
import { placeWords, type Frame, type Placed } from '../../src/ui/inside/bubble';
import { open as opened, rooms } from './house';

/**
 * What is said about a toy is never over the toy: the words are put where the game puts them, on a phone either way up and
 * on a laptop, and then lines of sight are sent through them, as a finger's would be, while the toy plays.
 */

const SCREENS = {
  'a phone held sideways': {
    ...{ w: 874, h: 402, free: { x: 59, y: 24, w: 756, h: 357 }, top: 8, wide: 272 },
    keep: [
      [62, 8, 304, 54],
      [640, 8, 853, 54],
      [73, 275, 169, 371],
      [763, 287, 847, 371],
      [640, 224, 847, 276],
    ],
  },
  'a phone held upright': {
    ...{ w: 390, h: 844, free: { x: 8, y: 163, w: 374, h: 643 }, top: 59, wide: 234 },
    keep: [
      [8, 59, 100, 105],
      [250, 59, 382, 105],
      [8, 111, 200, 157],
      [22, 700, 118, 796],
      [290, 712, 374, 796],
      [150, 640, 374, 700],
    ],
  },
  'a laptop': {
    ...{ w: 1280, h: 800, free: { x: 8, y: 58, w: 1264, h: 734 }, top: 8, wide: 272 },
    keep: [
      [8, 8, 320, 54],
      [1160, 8, 1272, 54],
      [1040, 720, 1264, 782],
    ],
  },
} as const;
type Screen = (typeof SCREENS)[keyof typeof SCREENS];

/** How big some words are on the page: the letters are 5.9 px apart, and the lines 17. */
const sizes = (text: string, wide: number): [number, number][] =>
  [wide, 168].map((most) => {
    const inner = most - 24;
    return [Math.min(most, text.length * 5.9 + 24), 15 + 17 * Math.ceil((text.length * 5.9) / inner)];
  });

/** (A room takes longer to make than to look at.) */
const made = new Map<string, ReturnType<typeof opened>>();
const open = (design: string) => {
  const r = made.get(design) ?? opened(design);
  made.set(design, r);
  return r;
};

const now = { hour: 15, folds: [] as number[], h: 3, calm: false };
/** Toys `on` are set going, `with` one of them, and `text` is said about it: where that is put, and what it hides. */
function said(
  design: string,
  on: readonly number[],
  text: string,
  screen: Screen,
  /** Put there, and not where the game would. */
  put?: (at: readonly [number, number], size: readonly [number, number]) => [number, number],
  /** For how long they are looked through, and how often (s). */
  { secs, every } = { secs: 5.2, every: 0.85 },
) {
  const { built, ground } = open(design);
  const { w, h, free, keep, top, wide } = screen;
  const camera = new PerspectiveCamera();
  aimEye(camera, built, { yaw: built.yaw, tilt: 0.62, near: 1, at: { x: 0, y: 0.7, z: 0 } }, w, h, free);
  const go = new Goings(built.toys, built.cues);
  go.step(1 / 60, true);
  for (const i of on) go.press(i);
  // (What is nearest to whoever set it going: they are on its mat, or have come in at the door.)
  const { pads, boxes } = built.toys[on[0]!]!;
  const [sx, sz] = pads
    ? [(pads[0]!.min[0] + pads[0]!.max[0]) / 2, (pads[0]!.min[2] + pads[0]!.max[2]) / 2]
    : [ground.start.x, ground.start.z];
  const off = ({ min, max }: (typeof boxes)[0]) =>
    Math.hypot((min[0] + max[0]) / 2 - sx, (min[2] + max[2]) / 2 - sz);
  const { min, max } = boxes.reduce((p, q) => (off(q) < off(p) ? q : p));
  const v = new Vector3((min[0] + max[0]) / 2, Math.min(max[1], 2.6), (min[2] + max[2]) / 2).project(camera);
  const busy = framesOf(
    stir(built, go.twin(), now, (q) => on.includes(q.toy), 5.2),
    camera,
    w,
    h,
  );
  const within: Frame = [free.x, top, free.x + free.w, free.y + free.h];
  const shapes = sizes(text, wide);
  const at = [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h] as const;
  const p = placeWords({ within, keep, at, shapes, busy, others: [] });
  if (put)
    Object.assign(p, { shape: 0 }, Object.fromEntries(put(at, shapes[0]!).map((v, i) => ['xy'[i], v])));
  const [bw, bh] = shapes[p.shape]!;
  // Lines of sight through the words, now and as it goes on.
  const only = { parts: built.parts.filter((q) => on.includes(q.toy)), movers: built.movers };
  const eye = camera.position;
  let [hits, all, worst] = [0, 0, 0];
  const steps = Math.ceil(every / 0.05);
  for (let time = 0; time < secs; time += every) {
    if (time) for (let k = 0; k < steps; k++) go.step(every / steps);
    const before = hits;
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 4; k++) {
        const [x, y] = [p.x + 2 + ((bw - 4) * i) / 5, p.y + 2 + ((bh - 4) * k) / 3];
        const q = new Vector3((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(camera).sub(eye).normalize();
        all++;
        if (touched(only, go, now, [eye.x, eye.y, eye.z], [q.x, q.y, q.z])) hits++;
      }
    worst = Math.max(worst, (hits - before) / 24);
  }
  return { p, hides: hits / all, worst, size: [bw, bh] as const, at, within };
}
const inside = (p: Placed, [w, h]: readonly [number, number], [x0, y0, x1, y1]: Frame) =>
  p.x >= x0 && p.y >= y0 && p.x + w <= x1 && p.y + h <= y1;
const over = (p: Placed, [w, h]: readonly [number, number], k: Frame) =>
  p.x < k[2] && p.x + w > k[0] && p.y < k[3] && p.y + h > k[1];

const PAIRS = [...rooms.keys()].flatMap((design) => {
  const { toys } = open(design).built;
  const a = toys.findIndex((t) => t.pair);
  return a < 0 ? [] : [[design, a] as const];
});

describe.each(Object.entries(SCREENS))('on %s', (_, screen) => {
  it.each(PAIRS)('%s: what two do together is seen, whatever is said of it', (design, a) => {
    const { toys } = open(design).built;
    const { pair } = toys[a]!;
    const longest = [...pair!.says].sort((p, q) => q.length - p.length)[0] ?? 'Hooray!';
    const { p, hides, size, within } = said(design, [a, pair!.with], longest, screen);
    expect(hides, 'over what moves').toBeLessThan(0.02);
    expect(inside(p, size, within), 'on the screen').toBe(true);
    for (const k of screen.keep) expect(over(p, size, k), `over a button at ${k.join()}`).toBe(false);
  });
});

it('nor does anything thrown fly under the words, frame by frame through the first second', () => {
  // (The paint, the hoops and the fish are in the air for less than two looks ahead: they got past in between.)
  for (const design of ['R022-3', 'R202-3', 'C103-4']) {
    const { toys } = open(design).built;
    const a = toys.findIndex((t) => t.pair);
    const { says, with: b } = toys[a]!.pair!;
    const either = [[a, b], [b, a]]; // prettier-ignore
    for (const on of either)
      for (const text of says) {
        const frames = { secs: 1, every: 1 / 60 };
        const { worst } = said(design, on, text, SCREENS['a phone held sideways'], undefined, frames);
        expect(worst, `${design}: “${text}”`).toBe(0);
      }
  }
});

it('would be seen to hide it, if it stood where it used to: right over the thing', () => {
  // (So the measure measures: the beanstalk, the pigeons' boat and the enormous turnip were behind their own jokes.)
  for (const design of ['R122', 'R203-6', 'R221-2']) {
    const { toys } = open(design).built;
    const a = toys.findIndex((t) => t.pair);
    const on = [a, toys[a]!.pair!.with];
    const screen = SCREENS['a phone held sideways'];
    const before = said(design, on, toys[a]!.pair!.says[0]!, screen, ([x, y], [w, h]) => [
      x - w / 2,
      y - 4 - h,
    ]);
    expect(before.hides, design).toBeGreaterThan(0.05);
  }
});

// (Each room on one of the screens, turn about: every toy there is, in a third of the time.)
it.each(Object.entries(SCREENS))(
  'every other toy, on %s: the words are beside it',
  (what, screen) => {
    const nth = Object.keys(SCREENS).indexOf(what);
    const bad: string[] = [];
    [...rooms.keys()].forEach((design, k) => {
      if (k % 3 !== nth) return;
      open(design).built.toys.forEach((t, i) => {
        if (!t.says.length || t.pair) return;
        const longest = [...t.says].sort((p, q) => q.length - p.length)[0]!;
        const { p, hides, size, within } = said(design, [i], longest, screen);
        if (hides >= 0.02)
          bad.push(`${design}: ${Math.round(hides * 100)} % of the words are over ${t.name}`);
        if (!inside(p, size, within) || screen.keep.some((q) => over(p, size, q)))
          bad.push(`${design}: the words about ${t.name} are over a button, or off the screen`);
      });
    });
    expect(bad).toEqual([]);
  },
  240_000,
);
