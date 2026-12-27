/**
 * The page `furnish.mjs` tries the furnishing on: the mayor's front room and the real tray, without a game round them.
 */
import { render } from 'preact';
import type { HomeThing } from '../../src/data/homeThings';
import { NEW } from '../../src/home/arrange';
import { furnished, homeRecipe } from '../../src/home/rooms';
import { buildRoom } from '../../src/inside/recipe';
import type { When } from '../../src/inside/sky';
import { RoomView } from '../../src/inside/view';
import down from '../../src/models/recipes/inside/town/mayorhouse';
import upstairs from '../../src/models/recipes/inside/town/mayorhouse-2';
import { Furnish, type FurnishRoom } from '../../src/ui/home/Furnish';
import '../../src/ui/styles/furnish.css';

const el = document.querySelector<HTMLElement>('#room')!;
const view = new RoomView(document.querySelector('canvas')!, {
  pixelRatio: devicePixelRatio,
  shadows: true,
  shadowSize: 1024,
});
let things: HomeThing[] = [
  { n: 1, kind: 'oldchair', room: 0, x: 24, z: 20, turn: 0 },
  { n: 2, kind: 'sofa', room: 0, x: 6, z: 36, turn: 0 },
  { n: 3, kind: 'rug', room: 0, x: 10, z: 18, turn: 0 },
  { n: 4, kind: 'lamp', room: 0, x: 26, z: 38, turn: 0 },
];
/** `UP`: the bedroom, with the way down out of its window. */
const up = 'UP' in window;
const base = homeRecipe(up ? upstairs : down, up ? 1 : 0, ['slide'], {
  ...{ page: true, wheel: true, jar: 'tornado', gnome: true },
});
let piece = new Map<number, number>();
const log: string[] = [];
const spent = { remake: [] as number[] };
let next = 50;
if (up)
  things = [
    { n: 1, kind: 'oldbed', room: 1, x: 20, z: 24, turn: 0 },
    { n: 2, kind: 'heartrug', room: 1, x: 18, z: 6, turn: 0 },
    { n: 3, kind: 'bookcase', room: 1, x: 2, z: 37, turn: 0 },
  ];
/** `#full`: a room with hardly any room left in it. */
const full = location.hash === '#full' || 'FULL' in window;
if (full)
  things = (
    [
      ['rug', 20, 16, 0],
      ['sofa', 4, 36, 0],
      ['lamp', 0, 40, 0],
      ['bookcase', 22, 41, 0],
      ['jukebox', 33, 39, 0],
      ['fish', 43, 40, 0],
      ['piano', 0, 0, 3],
      ['arcade', 49, 30, 1],
      ['fridge', 49, 23, 1],
      ['table', 23, 19, 0],
      ['chair', 25, 27, 2],
      ['chair', 31, 14, 0],
      ['cat', 19, 22, 0],
      ['armchair', 2, 22, 3],
    ] as const
  ).map(([kind, x, z, turn], i) => ({ n: i + 1, kind, room: 0, x, z, turn }));

const host: FurnishRoom = {
  view,
  arranger: null,
  money: full ? 90_000 : 9_000,
  whyNot: (k) => (k.cost > (full ? 90_000 : 9_000) ? 'Not enough money for that yet.' : null),
  fit: (w, h, free) => view.resize(w, h, free),
  end: () => void log.push('done'),
  // (What is sold here is sold: having it back is the game's to try.)
  back: null,
  putBack: () => undefined,
  room: up ? 1 : 0,
  things: () => things,
  remake(more) {
    const t0 = performance.now();
    const made = furnished(base, host.room, more ? [...things, more] : things);
    piece = made.piece;
    const built = buildRoom(made.recipe, { loose: true });
    // (Nothing in here is on that goes off again: which toy was which is the game's to know, `HomeRoom`.)
    view.show(built, view.room ? built.toys.map((_, i) => i) : null);
    spent.remake.push(performance.now() - t0);
  },
  moverOf: (n) => view.room?.loose?.[piece.get(n) ?? -1]?.mover ?? -1,
  move(n, to) {
    log.push(`move ${n} ${to.x},${to.z},${to.turn}`);
    things = things.map((t) => (t.n === n ? { ...t, ...to } : t));
  },
  buy(kind, at) {
    log.push(`buy ${kind} ${at.x},${at.z},${at.turn}`);
    const n = next++;
    things = [...things, { n, kind, room: host.room, ...at }];
    piece.set(n, piece.get(NEW)!);
    host.arranger!.bought(n);
  },
  sell(n) {
    log.push(`sell ${n}`);
    things = things.filter((t) => t.n !== n);
    host.remake();
  },
  play: (s) => void log.push(`(${s})`),
  changed: () => undefined,
};

const when = (w: When) => view.setWhen(w);
view.resize(innerWidth, innerHeight, { x: 0, y: 0, w: innerWidth, h: innerHeight });
view.setWhen({ hour: 15, season: 'summer', weather: 'clear' });
view.show(buildRoom(furnished(base, host.room, things).recipe, { loose: true }));
host.remake();
view.setPose({ yaw: 0.2, tilt: 0.86, near: 1 });
render(<Furnish room={host} />, el);
let last = 0;
let slowest = 0;
const frame = (t: number) => {
  const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
  if (last) slowest = Math.max(slowest, t - last);
  last = t;
  host.arranger?.frame(dt);
  view.draw(t);
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
Object.assign(window, {
  trial: {
    view,
    when,
    log,
    spent,
    things: () => things,
    at: (n: number) => {
      const box = view.boxOf(host.moverOf(n))!;
      const [x0, y0, x1, y1] = view.frameOf(box.min, box.max);
      return [(x0 + x1) / 2, (y0 + y1) / 2];
    },
    slowest: () => {
      const s = slowest;
      slowest = 0;
      return s;
    },
  },
});
